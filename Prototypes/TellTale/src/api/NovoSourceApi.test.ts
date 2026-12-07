import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { connectNovoLive } from './NovoSourceApi'

const sockets: MockWebSocket[] = []

class MockWebSocket {
  static CONNECTING = 0
  static OPEN = 1
  static CLOSING = 2
  static CLOSED = 3

  readyState = MockWebSocket.CONNECTING
  onopen: ((event: Event) => void) | null = null
  onmessage: ((event: MessageEvent) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  onclose: ((event: CloseEvent) => void) | null = null
  send = vi.fn()
  readonly url: string
  close = vi.fn(() => {
    this.readyState = MockWebSocket.CLOSED
    this.onclose?.({} as CloseEvent)
  })

  constructor(url: string) {
    this.url = url
    sockets.push(this)
  }

  open() {
    this.readyState = MockWebSocket.OPEN
    this.onopen?.({} as Event)
  }

  acceptPrompt() {
    this.onmessage?.({
      data: JSON.stringify({
        event: 'set_prompt',
        data: { result: { success: true } },
      }),
    } as MessageEvent)
  }
}

describe('connectNovoLive', () => {
  beforeEach(() => {
    sockets.length = 0
    vi.stubGlobal('WebSocket', MockWebSocket)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('closes and rejects a pending connection when aborted', async () => {
    const controller = new AbortController()
    const onClose = vi.fn()
    const connection = connectNovoLive({
      userId: 'reader',
      prompt: 'Read this',
      signal: controller.signal,
      onMessage: vi.fn(),
      onError: vi.fn(),
      onClose,
    })

    controller.abort()

    await expect(connection).rejects.toMatchObject({ name: 'AbortError' })
    expect(sockets[0].close).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes an established connection when aborted', async () => {
    const controller = new AbortController()
    const onClose = vi.fn()
    const pendingConnection = connectNovoLive({
      userId: 'reader',
      prompt: 'Read this',
      signal: controller.signal,
      onMessage: vi.fn(),
      onError: vi.fn(),
      onClose,
    })
    const socket = sockets[0]

    socket.open()
    socket.acceptPrompt()
    const connection = await pendingConnection
    controller.abort()

    expect(socket.close).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
    expect(connection.socket).toBe(socket as unknown as WebSocket)
  })

  it('clears its heartbeat and closes only once', async () => {
    vi.useFakeTimers()
    const pendingConnection = connectNovoLive({
      userId: 'reader',
      prompt: 'Read this',
      onMessage: vi.fn(),
      onError: vi.fn(),
    })
    const socket = sockets[0]

    socket.open()
    socket.acceptPrompt()
    const connection = await pendingConnection

    expect(vi.getTimerCount()).toBe(1)
    connection.close()
    connection.close()

    expect(socket.close).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })
})
