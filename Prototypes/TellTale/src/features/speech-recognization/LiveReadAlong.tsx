import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { connectNovoLive, createNovoSession, type NovoLiveConnection, type NovoLiveMessage } from '../../api/NovoSourceApi'
import AudioRecorder from '../../compenents/AudioRecorder'
import { speechWordPattern } from '../../engine/reading'
import {
  countHeardWords,
  getCorrectWordIndexes,
  getRecognizedWordOffset,
  getRecognizedWordText,
  getWordTakingTooLong,
  mergeRecognizedWords,
  WORD_READ_TOO_LONG_MS,
} from './live-read-progress'

type NovoRecognitionResult = {
  recognized: unknown[] | string
  isEos?: boolean
  timeout?: boolean
  intermediate?: boolean
}

function isMessageObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNovoRecognitionResult(value: unknown): value is NovoRecognitionResult {
  return isMessageObject(value) &&
    (Array.isArray(value.recognized) || typeof value.recognized === 'string')
}

function findNovoRecognition(message: unknown, depth = 0): NovoRecognitionResult | null {
  if (depth > 4 || !isMessageObject(message)) return null
  if (
    message.event === 'intermediate_result' &&
    isNovoRecognitionResult(message.data)
  ) {
    return { ...message.data, intermediate: true }
  }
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
  onWordTookTooLong,
}: {
  text: string
  onReadProgress: (count: number, correctWordIndexes: number[]) => void
  onWordTookTooLong: (word: string) => void
}) {
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState('')
  const connection = useRef<NovoLiveConnection | null>(null)
  const connectionAbortController = useRef<AbortController | null>(null)
  const connectionAttempt = useRef(0)
  const onReadProgressRef = useRef(onReadProgress)
  const onWordTookTooLongRef = useRef(onWordTookTooLong)
  const heardWordsRef = useRef<string[]>([])
  const correctWordIndexesRef = useRef<number[]>([])
  const readWordCountRef = useRef(0)
  const recordingRef = useRef(false)
  const wordTimerRef = useRef<number | null>(null)
  const timedOutWordIndexesRef = useRef(new Set<number>())
  const lastLoggedRecognition = useRef('')
  const expectedWords = useMemo(() => text.match(speechWordPattern) ?? [], [text])

  useEffect(() => {
    onReadProgressRef.current = onReadProgress
  }, [onReadProgress])

  useEffect(() => {
    onWordTookTooLongRef.current = onWordTookTooLong
  }, [onWordTookTooLong])

  const clearWordTimer = useCallback(() => {
    if (wordTimerRef.current === null) return
    window.clearTimeout(wordTimerRef.current)
    wordTimerRef.current = null
  }, [])

  const startWordTimer = useCallback(() => {
    clearWordTimer()
    const wordIndex = readWordCountRef.current
    if (wordIndex >= expectedWords.length || timedOutWordIndexesRef.current.has(wordIndex)) return

    const startedAt = Date.now()
    wordTimerRef.current = window.setTimeout(() => {
      wordTimerRef.current = null
      const word = getWordTakingTooLong(expectedWords, wordIndex, startedAt, Date.now())
      if (!word) return
      timedOutWordIndexesRef.current.add(wordIndex)
      onWordTookTooLongRef.current(word)
    }, WORD_READ_TOO_LONG_MS + 1)
  }, [clearWordTimer, expectedWords])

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
            const recognizedWords = Array.isArray(recognition.recognized)
              ? recognition.recognized
              : recognition.recognized.match(speechWordPattern) ?? []
            const previousWords = heardWordsRef.current
            const incomingWords = getRecognizedWordText(recognizedWords, recognition.intermediate)
            const wordOffset = getRecognizedWordOffset(previousWords, incomingWords)
            const count = countHeardWords(recognizedWords, recognition.intermediate)
            const newlyCorrectWordIndexes = getCorrectWordIndexes(
              recognizedWords,
              expectedWords,
              recognition.intermediate,
              wordOffset,
            )
            const mergedWords = mergeRecognizedWords(previousWords, incomingWords)
            heardWordsRef.current = mergedWords
            const correctWordIndexes = Array.from(new Set([
              ...correctWordIndexesRef.current,
              ...newlyCorrectWordIndexes,
            ])).sort((left, right) => left - right)
            correctWordIndexesRef.current = correctWordIndexes
            const readWordCount = Math.max(count, mergedWords.length)
            if (readWordCount > readWordCountRef.current) {
              readWordCountRef.current = readWordCount
              if (recordingRef.current) startWordTimer()
            }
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
                  correctWordIndexes,
                  incomingWords,
                  mergedWords,
                  recognized: recognizedWords,
                })
                lastLoggedRecognition.current = details
              }
            }
            onReadProgressRef.current(readWordCount, correctWordIndexes)
          }
        },
        onError: cause => {
          if (attempt !== connectionAttempt.current) return
          setError(cause.message)
        },
        onClose: () => {
          if (attempt !== connectionAttempt.current) return
          connection.current = null
          setConnected(false)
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
  }, [expectedWords, startWordTimer, text])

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
      recordingRef.current = false
      clearWordTimer()
    }
  }, [clearWordTimer, connect])

  const sendAudioChunk = (chunk: Blob) => {
    const liveConnection = connection.current
    if (!liveConnection) throw new Error('Maak eerst verbinding met Novo.')
    liveConnection.sendAudioChunk(chunk)
  }

  const recordingStarted = () => {
    setError('')
    recordingRef.current = true
    startWordTimer()
  }

  const recordingStopped = () => {
    recordingRef.current = false
    clearWordTimer()
  }

  return (
    <div className="live-readalong">
      {connected && (
        <div className="live-readalong-recorder">
          <AudioRecorder
            onAudioChunk={sendAudioChunk}
            onRecordingStart={recordingStarted}
            onRecordingStop={recordingStopped}
          />
        </div>
      )}
      {error && <span className="live-readalong-error" role="alert">{error}</span>}
    </div>
  )
}
