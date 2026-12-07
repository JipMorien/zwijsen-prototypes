
import { useEffect, useRef, useState } from 'react'

interface AudioRecorderProps {
  onAudioChunk: (chunk: Blob) => void
  onRecordingStart?: () => void
  onRecordingStop?: () => void
  onRecordingReady: (blob: Blob) => void
  disabled?: boolean
}

export default function AudioRecorder({
  onAudioChunk,
  onRecordingStart,
  onRecordingStop,
  onRecordingReady,
  disabled = false,
}: AudioRecorderProps) {
  const [recording, setRecording] = useState(false)
  const [error, setError] = useState('')

  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])

  useEffect(() => {
    return () => {
      const recorder = recorderRef.current

      if (recorder && recorder.state !== 'inactive') {
        recorder.ondataavailable = null
        recorder.onstop = null
        recorder.stop()
      }

      streamRef.current?.getTracks().forEach(track => track.stop())
    }
  }, [])

  async function startRecording() {
    setError('')

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          'Deze browser ondersteunt geen microfoonopname.',
        )
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })

      streamRef.current = stream
      chunksRef.current = []

      const supportedTypes = [
        'audio/webm;codecs=opus',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ]

      const mimeType = supportedTypes.find(type =>
        MediaRecorder.isTypeSupported(type),
      )

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)

      recorderRef.current = recorder

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size === 0) return

        chunksRef.current.push(event.data)

        try {
          onAudioChunk(event.data)
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'De opname kon niet naar Novo worden verstuurd.',
          )

          if (recorder.state === 'recording') {
            recorder.stop()
          }
        }
      }

      recorder.onerror = () => {
        setError('Er ging iets mis met de microfoonopname.')
      }

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'application/octet-stream',
        })

        console.debug('[Recorder] Recording finished', {
          mimeType: blob.type,
          size: blob.size,
          chunks: chunksRef.current.length,
        })

        onRecordingReady(blob)
        onRecordingStop?.()

        stream.getTracks().forEach(track => track.stop())

        streamRef.current = null
        recorderRef.current = null
        chunksRef.current = []

        setRecording(false)
      }

      recorder.start(250)
      setRecording(true)
      onRecordingStart?.()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'De microfoonopname kon niet worden gestart.',
      )

      streamRef.current?.getTracks().forEach(track => track.stop())
      streamRef.current = null
      setRecording(false)
    }
  }

  function stopRecording() {
    const recorder = recorderRef.current

    if (recorder && recorder.state === 'recording') {
      recorder.stop()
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
            Start voorlezen
          </button>
        ) : (
          <button type="button" onClick={stopRecording}>
            Stop voorlezen
          </button>
        )}
      </div>

      {recording && (
        <p>Je leest voor en Novo luistert mee.</p>
      )}

      {error && (
        <p role="alert" style={{ color: 'red' }}>
          {error}
        </p>
      )}
    </div>
  )
}
