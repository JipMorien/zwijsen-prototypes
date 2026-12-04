
import { useEffect, useRef, useState } from 'react';

import AudioRecorder from './components/AudioRecorder';
import {
  connectNovoLive,
  createNovoSession,
  type NovoLiveConnection,
  type NovoLiveMessage,
} from './api/NovoSourceApi';
import NovoResultCard, {
  type NovoResult,
} from './components/NovoResultCard';

function isMessageObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNovoResult(value: unknown): value is NovoResult {
  if (!isMessageObject(value)) {
    return false;
  }

  const hasResultField =
    typeof value.phrase === 'string' ||
    typeof value.match === 'boolean' ||
    typeof value.correct === 'boolean' ||
    isMessageObject(value.score) ||
    Array.isArray(value.recognized);

  return (
    hasResultField &&
    (value.recognized === undefined ||
      (Array.isArray(value.recognized) &&
        value.recognized.every(isMessageObject)))
  );
}

function findNovoResult(message: unknown, depth = 0): NovoResult | null {
  if (depth > 4 || !isMessageObject(message)) {
    return null;
  }

  if (isNovoResult(message)) {
    return message;
  }

  for (const key of ['result', 'data']) {
    const result = findNovoResult(message[key], depth + 1);
    if (result) {
      return result;
    }
  }

  return null;
}

export default function App() {
  const [userId, setUserId] = useState('test-user');
  const [prompt, setPrompt] = useState('aardappel');

  const [connecting, setConnecting] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [liveConnected, setLiveConnected] = useState(false);

  const [error, setError] = useState('');
  const [messages, setMessages] = useState<NovoLiveMessage[]>([]);
  const [recordingInfo, setRecordingInfo] = useState('');

  const connectionRef = useRef<NovoLiveConnection | null>(null);
  const analysisResults = messages
    .map((message) => findNovoResult(message))
    .filter((result): result is NovoResult => result !== null);

  useEffect(() => {
    return () => {
      connectionRef.current?.close();
      connectionRef.current = null;
    };
  }, []);

  function handleNovoMessage(message: NovoLiveMessage) {
    console.log('Novo WebSocket message:', message);

    setMessages((previous) => [...previous, message]);
  }

  async function handleConnect() {
    setError('');
    setMessages([]);
    setRecordingInfo('');
    setConnecting(true);

    try {
      // First authenticate with your backend.
      await createNovoSession(userId.trim());
      setSessionReady(true);

      // Then connect to the backend WebSocket proxy.
      const connection = await connectNovoLive({
        userId: userId.trim(),
        prompt: prompt.trim(),

        onMessage: handleNovoMessage,

        onError: (err: Error) => {
          setError(err.message);
        },

        onClose: () => {
          connectionRef.current = null;
          setLiveConnected(false);
        },
      });

      connectionRef.current = connection;
      setLiveConnected(true);
    } catch (err) {
      setSessionReady(false);
      setLiveConnected(false);

      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect to Novo.'
      );
    } finally {
      setConnecting(false);
    }
  }

  function handleDisconnect() {
    connectionRef.current?.close();
    connectionRef.current = null;

    setLiveConnected(false);
  }

  function handleAudioChunk(chunk: Blob) {
    const connection = connectionRef.current;

    if (!connection) {
      throw new Error('Connect to Novo before recording.');
    }

    connection.sendAudioChunk(chunk);
  }

  function handleRecordingReady(blob: Blob) {
    setRecordingInfo(
      `Recording finished: ${(blob.size / 1024).toFixed(1)} KB (${blob.type || 'unknown format'})`
    );

    const connection = connectionRef.current;

    if (!connection) {
      setError('Novo connection is no longer available.');
      return;
    }

    try {
      // Ask Novo to analyze the audio that was streamed.
      const requestId = connection.requestResult();

      console.log('Requested Novo result:', requestId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not request the Novo analysis result.'
      );
    }
  }

  return (
    <main style={{ maxWidth: 700, margin: '40px auto', padding: 20 }}>
      <h1>Novo Speech Analysis</h1>

      <section>
        <h2>Exercise</h2>

        <label htmlFor="userId">User ID</label>
        <input
          id="userId"
          type="text"
          value={userId}
          onChange={(event) => setUserId(event.target.value)}
          disabled={connecting || liveConnected}
          style={{ display: 'block', width: '100%', marginBottom: 16 }}
        />

        <label htmlFor="prompt">Word to pronounce</label>
        <input
          id="prompt"
          type="text"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          disabled={connecting || liveConnected}
          style={{ display: 'block', width: '100%', marginBottom: 16 }}
        />

        {!liveConnected ? (
          <button
            type="button"
            onClick={handleConnect}
            disabled={
              connecting ||
              !userId.trim() ||
              !prompt.trim()
            }
          >
            {connecting
              ? 'Connecting...'
              : 'Create session and connect to Novo'}
          </button>
        ) : (
          <button type="button" onClick={handleDisconnect}>
            Disconnect
          </button>
        )}

        <p>
          Session: {sessionReady ? 'Created' : 'Not created'}
        </p>

        <p>
          WebSocket: {liveConnected ? 'Connected' : 'Disconnected'}
        </p>
      </section>

      <hr />

      <section>
        <h2>Microphone</h2>

        <AudioRecorder
          disabled={!liveConnected}
          onAudioChunk={handleAudioChunk}
          onRecordingReady={handleRecordingReady}
        />

        {recordingInfo && <p>{recordingInfo}</p>}
      </section>

      {error && (
        <section>
          <p role="alert" style={{ color: 'red' }}>
            {error}
          </p>
        </section>
      )}

      <hr />

      <section>
        <h2>Pronunciation results</h2>

        {analysisResults.length === 0 ? (
          <p>No assessment results received yet.</p>
        ) : (
          analysisResults.map((result, index) => (
            <NovoResultCard
              key={`${result.phrase ?? 'result'}-${index}`}
              result={result}
            />
          ))
        )}
      </section>

      <hr />

      <section>
        <h2>Novo messages</h2>

        {messages.length === 0 ? (
          <p>No messages received yet.</p>
        ) : (
          <pre
            style={{
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere',
              background: '#f4f4f4',
              padding: 16,
              borderRadius: 8,
              maxHeight: 500,
              overflowY: 'auto',
            }}
          >
            {JSON.stringify(messages, null, 2)}
          </pre>
        )}
      </section>
    </main>
  );
}
