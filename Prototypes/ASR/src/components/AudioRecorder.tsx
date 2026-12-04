
import { useEffect, useRef, useState } from 'react';

interface AudioRecorderProps {
  onAudioChunk: (chunk: Blob) => void;
  onRecordingReady: (blob: Blob) => void;
  disabled?: boolean;
}

export default function AudioRecorder({
  onAudioChunk,
  onRecordingReady,
  disabled = false,
}: AudioRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState('');

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      if (recorderRef.current?.state === 'recording') {
        recorderRef.current.stop();
      }

      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function startRecording() {
    setError('');

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone access is not supported by this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;
      chunksRef.current = [];

      const supportedTypes = [
        'audio/webm;codecs=opus',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];

      const mimeType = supportedTypes.find((type) =>
        MediaRecorder.isTypeSupported(type)
      );

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size === 0) {
          return;
        }

        chunksRef.current.push(event.data);

        // Send this audio chunk immediately through the WebSocket.
        try {
          onAudioChunk(event.data);
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not send audio to Novo.'
          );

          if (recorder.state === 'recording') {
            recorder.stop();
          }
        }
      };

      recorder.onerror = () => {
        setError('An error occurred while recording audio.');
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'application/octet-stream',
        });

        console.log('Recording finished:', {
          mimeType: blob.type,
          size: blob.size,
        });

        onRecordingReady(blob);

        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        setRecording(false);
      };

      // Emit audio data every 250 milliseconds.
      recorder.start(250);
      setRecording(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not start microphone recording.'
      );

      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setRecording(false);
    }
  }

  function stopRecording() {
    const recorder = recorderRef.current;

    if (recorder && recorder.state === 'recording') {
      recorder.stop();
    }
  }

  return (
    <div>
      <div>
        {!recording ? (
          <button
            type="button"
            onClick={startRecording}
            disabled={disabled}
          >
            Start recording
          </button>
        ) : (
          <button type="button" onClick={stopRecording}>
            Stop recording
          </button>
        )}
      </div>

      {recording && <p>Recording and streaming audio to Novo...</p>}

      {error && (
        <p role="alert" style={{ color: 'red' }}>
          {error}
        </p>
      )}
    </div>
  );
}
