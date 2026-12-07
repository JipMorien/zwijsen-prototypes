import { useCallback, useEffect, useRef, useState } from 'react'
import { connectNovoLive, createNovoSession, type NovoLiveConnection, type NovoLiveMessage } from '../../api/NovoSourceApi'
import AudioRecorder from '../../compenents/AudioRecorder'
import {
  countHeardWords,
  getRecognizedWordText,
  mergeRecognizedWords,
} from './live-read-progress'

type NovoRecognitionResult = {
  recognized: Record<string, unknown>[]
}

const LIVE_RESULT_REQUEST_INTERVAL_MS = 1000

function isMessageObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNovoRecognitionResult(value: unknown): value is NovoRecognitionResult {
  return isMessageObject(value) && Array.isArray(value.recognized) && value.recognized.every(isMessageObject)
}

function findNovoRecognition(message: unknown, depth = 0): NovoRecognitionResult | null {
  if (depth > 4 || !isMessageObject(message)) return null
  if (isNovoRecognitionResult(message)) return message
  for (const key of ['result', 'data']) {
    const result = findNovoRecognition(message[key], depth + 1)
    if (result) return result
  }
  return null
}

export default function LiveReadAlong({
  text,
  onReadProgress,
}: {
  text: string
  onReadProgress: (count: number) => void
}) {
  const [connected, setConnected] = useState(false)
  const [awaitingResult, setAwaitingResult] = useState(false)
  const [error, setError] = useState('')
  const connection = useRef<NovoLiveConnection | null>(null)
  const connectionAbortController = useRef<AbortController | null>(null)
  const connectionAttempt = useRef(0)
  const onReadProgressRef = useRef(onReadProgress)
  const heardWordsRef = useRef<string[]>([])
  const lastProgressRequestAt = useRef(0)
  const lastLoggedRecognition = useRef('')

  useEffect(() => {
    onReadProgressRef.current = onReadProgress
  }, [onReadProgress])

  const connect = useCallback(async () => {
    const attempt = ++connectionAttempt.current
    const abortController = new AbortController()
    connectionAbortController.current = abortController
    try {
      const userId = crypto.randomUUID()
      await createNovoSession(userId, abortController.signal)
      const liveConnection = await connectNovoLive({
        userId,
        prompt: text,
        signal: abortController.signal,
        onMessage: (message: NovoLiveMessage) => {
          if (attempt !== connectionAttempt.current) return
          const recognition = findNovoRecognition(message)
          if (recognition) {
            const count = countHeardWords(recognition.recognized)
            const incomingWords = getRecognizedWordText(recognition.recognized)
            const mergedWords = mergeRecognizedWords(heardWordsRef.current, incomingWords)
            heardWordsRef.current = mergedWords
            const readWordCount = Math.max(count, mergedWords.length)
            if (import.meta.env.DEV) {
              const details = JSON.stringify({
                count,
                incomingWords,
                mergedWords,
                recognized: recognition.recognized,
              })
              if (details !== lastLoggedRecognition.current) {
                console.debug('[Telltale Novo] Read progress', {
                  readWordCount,
                  incomingWords,
                  mergedWords,
                  recognized: recognition.recognized,
                })
                lastLoggedRecognition.current = details
              }
            }
            if (readWordCount > 0) onReadProgressRef.current(readWordCount)
            setAwaitingResult(false)
          }
        },
        onError: cause => {
          if (attempt !== connectionAttempt.current) return
          setAwaitingResult(false)
          setError(cause.message)
        },
        onClose: () => {
          if (attempt !== connectionAttempt.current) return
          connection.current = null
          setConnected(false)
          setAwaitingResult(false)
        },
      })
      if (attempt !== connectionAttempt.current) {
        liveConnection.close()
        return
      }
      connection.current = liveConnection
      setConnected(true)
    } catch {
      if (attempt !== connectionAttempt.current) return
      connection.current?.close()
      connection.current = null
    }
  }, [text])

  useEffect(() => {
    let cancelled = false
    queueMicrotask(() => {
      if (!cancelled) void connect()
    })
    return () => {
      cancelled = true
      connectionAttempt.current += 1
      connectionAbortController.current?.abort()
      connectionAbortController.current = null
      connection.current?.close()
      connection.current = null
    }
  }, [connect])

  const sendAudioChunk = (chunk: Blob) => {
    const liveConnection = connection.current
    if (!liveConnection) throw new Error('Maak eerst verbinding met Novo.')
    liveConnection.sendAudioChunk(chunk)

    const now = Date.now()
    if (now - lastProgressRequestAt.current >= LIVE_RESULT_REQUEST_INTERVAL_MS) {
      liveConnection.requestResult()
      lastProgressRequestAt.current = now
    }
  }

  // Request the final analysis only after the recorder has sent its last audio chunk.
  const requestResult = () => {
    if (!connection.current) {
      setError('De verbinding met Novo is verbroken. Maak opnieuw verbinding.')
      return
    }
    setError('')
    setAwaitingResult(true)
    try {
      connection.current.requestResult()
    } catch (cause) {
      setAwaitingResult(false)
      setError(cause instanceof Error ? cause.message : 'De herkende woorden konden niet worden opgevraagd.')
    }
  }

  const recordingStarted = () => {
    setError('')
    setAwaitingResult(false)
    heardWordsRef.current = []
    lastLoggedRecognition.current = ''
    lastProgressRequestAt.current = Date.now()
    onReadProgressRef.current(0)
  }

  return (
    <div className="live-readalong">
      <div className="live-readalong-controls">

        {awaitingResult && <span className="live-readalong-status" role="status">Woorden bijwerken…</span>}
      </div>
      {connected && (
        <div className="live-readalong-recorder">
          <AudioRecorder
            onAudioChunk={sendAudioChunk}
            onRecordingStart={recordingStarted}
            onRecordingReady={requestResult}
          />
        </div>
      )}
      {error && <span className="live-readalong-error" role="alert">{error}</span>}
    </div>
  )
}
