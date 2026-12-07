
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5210'

export async function createNovoSession(
  userId: string,
  signal?: AbortSignal,
): Promise<unknown> {
  const response = await fetch(`${API_BASE_URL}/api/novo/session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ userId }),
    signal,
  })

  return readResponse(response)
}

async function readResponse(response: Response): Promise<unknown> {
  const text = await response.text()

  let data: unknown

  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }

  if (!response.ok) {
    const message =
      typeof data === 'object' &&
      data !== null &&
      'detail' in data
        ? String(data.detail)
        : `Request failed (${response.status})`

    throw new Error(message)
  }

  return data
}

export type NovoLiveMessage = unknown

export interface NovoLiveConnection {
  socket: WebSocket
  sendAudioChunk: (chunk: Blob) => void
  requestResult: () => number
  close: () => void
}

interface ConnectNovoLiveOptions {
  userId: string
  prompt: string
  signal?: AbortSignal
  onMessage: (message: NovoLiveMessage) => void
  onError: (error: Error) => void
  onClose?: () => void
}

function getWebSocketUrl(userId: string): string {
  const url = new URL('/api/novo/stream', API_BASE_URL)

  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  url.searchParams.set('userId', userId)

  return url.toString()
}

export function connectNovoLive({
  userId,
  prompt,
  signal,
  onMessage,
  onError,
  onClose,
}: ConnectNovoLiveOptions): Promise<NovoLiveConnection> {
  return new Promise((resolve, reject) => {
    const abortError = () => {
      if (signal?.reason instanceof Error) return signal.reason
      const error = new Error('Novo connection was aborted.')
      error.name = 'AbortError'
      return error
    }

    if (signal?.aborted) {
      reject(abortError())
      return
    }

    const socket = new WebSocket(getWebSocketUrl(userId))

    let settled = false
    let closed = false
    let pingTimer: ReturnType<typeof setInterval> | undefined
    let nextMessageId = 2

    const clearPingTimer = () => {
      if (pingTimer !== undefined) {
        clearInterval(pingTimer)
        pingTimer = undefined
      }
    }

    const removeAbortListener = () => {
      signal?.removeEventListener('abort', handleAbort)
    }

    const close = () => {
      if (closed) return
      closed = true
      clearPingTimer()
      removeAbortListener()

      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close()
      }
    }

    const handleAbort = () => {
      if (!settled) {
        settled = true
        reject(abortError())
      }
      close()
    }

    signal?.addEventListener('abort', handleAbort, { once: true })
    if (signal?.aborted) {
      handleAbort()
      return
    }

    const sendJson = (message: unknown) => {
      if (socket.readyState !== WebSocket.OPEN) {
        throw new Error('Novo WebSocket is not connected.')
      }

      socket.send(JSON.stringify(message))
    }

    socket.onopen = () => {
      if (closed) return
      try {
        sendJson({
          event: 'set_prompt',
          data: {
            id: 1,
            params: { prompt },
          },
        })
      } catch (error) {
        if (!settled) {
          settled = true
          reject(
            error instanceof Error
              ? error
              : new Error('Could not send Novo prompt.'),
          )
        }

        close()
      }
    }

    socket.onmessage = (event: MessageEvent) => {
      if (closed) return
      let message: NovoLiveMessage

      try {
        message =
          typeof event.data === 'string'
            ? JSON.parse(event.data)
            : event.data
      } catch {
        message = event.data
      }

      try {
        onMessage(message)
      } catch (error) {
        onError(
          error instanceof Error
            ? error
            : new Error('Failed to process Novo message.'),
        )
      }

      if (
        !settled &&
        typeof message === 'object' &&
        message !== null &&
        'event' in message &&
        message.event === 'set_prompt'
      ) {
        const data =
          'data' in message &&
          typeof message.data === 'object' &&
          message.data !== null
            ? message.data
            : null

        const result =
          data &&
          'result' in data &&
          typeof data.result === 'object' &&
          data.result !== null
            ? data.result
            : null

        const success =
          result && 'success' in result
            ? result.success
            : false

        if (success !== true) {
          settled = true
          reject(
            new Error('Novo did not accept the pronunciation prompt.'),
          )
          close()
          return
        }

        settled = true

        const connection: NovoLiveConnection = {
          socket,

          sendAudioChunk(chunk: Blob) {
            if (socket.readyState !== WebSocket.OPEN) {
              throw new Error('Novo WebSocket is not connected.')
            }

            if (chunk.size > 0) {
              console.debug('[Novo] Sending audio chunk', {
                size: chunk.size,
                type: chunk.type,
              })

              socket.send(chunk)
            }
          },

          requestResult() {
            const id = nextMessageId++

            sendJson({
              event: 'get_result',
              data: { id },
            })

            return id
          },

          close,
        }

        pingTimer = setInterval(() => {
          if (socket.readyState !== WebSocket.OPEN) {
            clearPingTimer()
            return
          }

          try {
            sendJson({
              event: 'ping',
              data: { id: nextMessageId++ },
            })
          } catch (error) {
            onError(
              error instanceof Error
                ? error
                : new Error('Failed to send Novo ping.'),
            )
          }
        }, 20000)

        resolve(connection)
      }
    }

    socket.onerror = () => {
      if (closed) return
      const error = new Error(
        'Could not connect to the Novo WebSocket.',
      )

      if (!settled) {
        settled = true
        reject(error)
        close()
      } else {
        onError(error)
        close()
      }
    }

    socket.onclose = () => {
      clearPingTimer()
      removeAbortListener()
      closed = true

      if (!settled) {
        settled = true
        reject(
          new Error(
            'Novo WebSocket closed before the prompt was accepted.',
          ),
        )
      }

      onClose?.()
    }
  })
}
