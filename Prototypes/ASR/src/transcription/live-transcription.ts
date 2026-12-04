
const API_URL = "http://localhost:8000/transcribe";

const CHUNK_SECONDS = 1.5;
const OVERLAP_SECONDS = 0.3;
const TARGET_SAMPLE_RATE = 16000;

export type WordResult = {
  expected: string | null;
  spoken: string | null;
  correct: boolean;
};

export type LiveResult = {
  text: string;
  words: WordResult[];
};

type LiveSession = {
  stream: MediaStream;
  context: AudioContext;
  source: MediaStreamAudioSourceNode;
  processor: AudioWorkletNode;
  silentGain: GainNode;

  // Only keep audio that has not yet been added to a chunk.
  samples: Float32Array[];
  samplesStart: number;
  totalSamples: number;

  nextChunkEnd: number;
  nextChunkStart: number;

  queue: Float32Array[];
  processing: boolean;
  stopping: boolean;

  expectedText: string;
  transcript: string;
  onUpdate: (result: LiveResult) => void;

  idleWaiters: (() => void)[];
  flushResolver?: () => void;
};

let session: LiveSession | null = null;

// --------------------------------------------------
// WAV creation
// --------------------------------------------------

function createWav(
  samples: Float32Array,
  sampleRate: number
): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  function writeString(offset: number, value: string) {
    for (let i = 0; i < value.length; i++) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  }

  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;

  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]));

    const value =
      sample < 0
        ? sample * 32768
        : sample * 32767;

    view.setInt16(offset, value, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

// --------------------------------------------------
// Resample microphone audio to 16 kHz
// --------------------------------------------------

function resample(
  input: Float32Array,
  inputRate: number
): Float32Array {
  if (inputRate === TARGET_SAMPLE_RATE) {
    return input;
  }

  const ratio = inputRate / TARGET_SAMPLE_RATE;
  const outputLength = Math.floor(input.length / ratio);
  const output = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const position = i * ratio;
    const index = Math.floor(position);
    const fraction = position - index;

    const a = input[index] ?? 0;
    const b = input[index + 1] ?? a;

    output[i] = a + (b - a) * fraction;
  }

  return output;
}

// --------------------------------------------------
// Extract audio from the remaining buffered samples
// --------------------------------------------------

function extractSamples(
  blocks: Float32Array[],
  blocksStart: number,
  start: number,
  end: number
): Float32Array {
  const output = new Float32Array(end - start);

  let blockPosition = blocksStart;
  let outputPosition = 0;

  for (const block of blocks) {
    const blockEnd = blockPosition + block.length;

    const overlapStart = Math.max(start, blockPosition);
    const overlapEnd = Math.min(end, blockEnd);

    if (overlapStart < overlapEnd) {
      const from = overlapStart - blockPosition;
      const length = overlapEnd - overlapStart;

      output.set(
        block.subarray(from, from + length),
        outputPosition
      );

      outputPosition += length;
    }

    blockPosition = blockEnd;

    if (blockPosition >= end) {
      break;
    }
  }

  return output;
}

// Discard audio that is no longer needed.
// The overlap is preserved because nextChunkStart includes it.

function discardBefore(s: LiveSession, position: number) {
  while (s.samples.length > 0) {
    const first = s.samples[0];
    const firstEnd = s.samplesStart + first.length;

    if (firstEnd <= position) {
      s.samples.shift();
      s.samplesStart = firstEnd;
    } else {
      if (s.samplesStart < position) {
        const removeCount = position - s.samplesStart;

        s.samples[0] = first.subarray(removeCount);
        s.samplesStart = position;
      }

      break;
    }
  }
}

// --------------------------------------------------
// Word comparison
// --------------------------------------------------

function normalize(word: string): string {
  return word
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function tokenize(text: string): string[] {
  return (
    text.match(
      /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu
    ) ?? []
  );
}

function compareWords(
  expectedText: string,
  spokenText: string
): WordResult[] {
  const expected = tokenize(expectedText);
  const spoken = tokenize(spokenText);

  const m = expected.length;
  const n = spoken.length;

  const dp: number[][] = Array.from(
    { length: m + 1 },
    () => Array(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost =
        normalize(expected[i - 1]) === normalize(spoken[j - 1])
          ? 0
          : 1;

      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }

  const result: WordResult[] = [];

  let i = m;
  let j = n;

  while (i > 0 || j > 0) {
    if (
      i > 0 &&
      j > 0 &&
      normalize(expected[i - 1]) === normalize(spoken[j - 1]) &&
      dp[i][j] === dp[i - 1][j - 1]
    ) {
      result.push({
        expected: expected[i - 1],
        spoken: spoken[j - 1],
        correct: true
      });

      i--;
      j--;
    } else if (
      i > 0 &&
      j > 0 &&
      dp[i][j] === dp[i - 1][j - 1] + 1
    ) {
      result.push({
        expected: expected[i - 1],
        spoken: spoken[j - 1],
        correct: false
      });

      i--;
      j--;
    } else if (
      i > 0 &&
      dp[i][j] === dp[i - 1][j] + 1
    ) {
      result.push({
        expected: expected[i - 1],
        spoken: null,
        correct: false
      });

      i--;
    } else {
      result.push({
        expected: null,
        spoken: spoken[j - 1],
        correct: false
      });

      j--;
    }
  }

  return result.reverse();
}

// --------------------------------------------------
// Merge overlapping transcripts
// --------------------------------------------------

function mergeTranscript(
  previous: string,
  next: string
): string {
  const oldWords = previous.trim().split(/\s+/).filter(Boolean);
  const newWords = next.trim().split(/\s+/).filter(Boolean);

  if (oldWords.length === 0) return next.trim();
  if (newWords.length === 0) return previous;

  const maxOverlap = Math.min(
    6,
    oldWords.length,
    newWords.length
  );

  for (let count = maxOverlap; count >= 1; count--) {
    const oldEnd = oldWords
      .slice(-count)
      .map(normalize);

    const newStart = newWords
      .slice(0, count)
      .map(normalize);

    if (
      oldEnd.every(
        (word, index) => word === newStart[index]
      )
    ) {
      return [
        ...oldWords,
        ...newWords.slice(count)
      ].join(" ");
    }
  }

  return [...oldWords, ...newWords].join(" ");
}

// --------------------------------------------------
// Send one audio chunk to FastAPI
// --------------------------------------------------

async function transcribeChunk(
  samples: Float32Array,
  sampleRate: number,
  expectedText: string
): Promise<string> {
  const wavSamples = resample(samples, sampleRate);
  const wav = createWav(wavSamples, TARGET_SAMPLE_RATE);

  const formData = new FormData();

  formData.append("file", wav, "chunk.wav");
  formData.append("expected_text", expectedText);

  const response = await fetch(API_URL, {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    throw new Error(
      `Transcription failed: ${response.status}`
    );
  }

  const data = await response.json();

  return data.text ?? "";
}

// --------------------------------------------------
// Process the transcription queue
// --------------------------------------------------

async function processQueue(s: LiveSession) {
  if (s.processing) return;

  s.processing = true;

  try {
    while (s.queue.length > 0) {
      const chunk = s.queue.shift()!;

      try {
        const recognized = await transcribeChunk(
          chunk,
          s.context.sampleRate,
          s.expectedText
        );

        if (recognized.trim()) {
          s.transcript = mergeTranscript(
            s.transcript,
            recognized
          );

          s.onUpdate({
            text: s.transcript,
            words: compareWords(
              s.expectedText,
              s.transcript
            )
          });
        }
      } catch (error) {
        console.error(
          "Chunk transcription error:",
          error
        );
      }
    }
  } finally {
    s.processing = false;

    if (s.queue.length > 0) {
      void processQueue(s);
    } else {
      const waiters = [...s.idleWaiters];
      s.idleWaiters = [];

      waiters.forEach(resolve => resolve());
    }
  }
}

function waitForQueue(s: LiveSession): Promise<void> {
  if (!s.processing && s.queue.length === 0) {
    return Promise.resolve();
  }

  return new Promise(resolve => {
    s.idleWaiters.push(resolve);
  });
}

// --------------------------------------------------
// Start live recording with AudioWorklet
// --------------------------------------------------

export async function startLiveRecording(
  expectedText: string,
  onUpdate: (result: LiveResult) => void
): Promise<void> {
  if (session) {
    await stopLiveRecording();
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    }
  });

  const context = new AudioContext();

  try {
    await context.audioWorklet.addModule(
      "/audio-processor.js"
    );

    const source = context.createMediaStreamSource(stream);

    const processor = new AudioWorkletNode(
      context,
      "audio-capture-processor",
      {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [1]
      }
    );

    const silentGain = context.createGain();
    silentGain.gain.value = 0;

    const s: LiveSession = {
      stream,
      context,
      source,
      processor,
      silentGain,

      samples: [],
      samplesStart: 0,
      totalSamples: 0,

      nextChunkEnd: Math.floor(
        CHUNK_SECONDS * context.sampleRate
      ),

      nextChunkStart: 0,

      queue: [],
      processing: false,
      stopping: false,

      expectedText,
      transcript: "",
      onUpdate,

      idleWaiters: []
    };

    session = s;

    processor.port.onmessage = event => {
      const data = event.data;

      // The worklet sends this after flushing its final block.
      if (data?.type === "flushed") {
        s.flushResolver?.();
        s.flushResolver = undefined;
        return;
      }

      if (s.stopping) return;

      const copy = data as Float32Array;

      if (!(copy instanceof Float32Array) || copy.length === 0) {
        return;
      }

      s.samples.push(copy);
      s.totalSamples += copy.length;

      const chunkSize = Math.floor(
        CHUNK_SECONDS * context.sampleRate
      );

      const overlapSize = Math.floor(
        OVERLAP_SECONDS * context.sampleRate
      );

      while (s.totalSamples >= s.nextChunkEnd) {
        const chunk = extractSamples(
          s.samples,
          s.samplesStart,
          s.nextChunkStart,
          s.nextChunkEnd
        );

        s.queue.push(chunk);

        s.nextChunkStart =
          s.nextChunkEnd - overlapSize;

        s.nextChunkEnd += chunkSize - overlapSize;

        // Keep only audio needed for the next chunk.
        discardBefore(s, s.nextChunkStart);
      }

      if (s.queue.length > 0) {
        void processQueue(s);
      }
    };

    // The worklet outputs silence so the microphone graph
    // remains active without playing microphone audio.
    source.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(context.destination);

    if (context.state === "suspended") {
      await context.resume();
    }
  } catch (error) {
    stream.getTracks().forEach(track => track.stop());

    if (context.state !== "closed") {
      await context.close();
    }

    session = null;
    throw error;
  }
}

// --------------------------------------------------
// Stop recording and process the final audio
// --------------------------------------------------

export async function stopLiveRecording(): Promise<LiveResult> {
  const s = session;

  if (!s) {
    return { text: "", words: [] };
  }

  // Ask the worklet to send any remaining audio samples.
  await new Promise<void>(resolve => {
    s.flushResolver = resolve;
    s.processor.port.postMessage({ type: "flush" });
  });

  s.stopping = true;

  s.processor.port.onmessage = null;

  s.processor.disconnect();
  s.source.disconnect();
  s.silentGain.disconnect();

  s.stream.getTracks().forEach(track => track.stop());

  // Include the last, possibly shorter, audio section.
  const remainingSamples =
    s.totalSamples - s.nextChunkStart;

  const minimumSamples = Math.floor(
    0.5 * s.context.sampleRate
  );

  if (remainingSamples >= minimumSamples) {
    s.queue.push(
      extractSamples(
        s.samples,
        s.samplesStart,
        s.nextChunkStart,
        s.totalSamples
      )
    );
  }

  void processQueue(s);

  await waitForQueue(s);

  if (s.context.state !== "closed") {
    await s.context.close();
  }

  const result: LiveResult = {
    text: s.transcript,
    words: compareWords(
      s.expectedText,
      s.transcript
    )
  };

  session = null;

  return result;
}
