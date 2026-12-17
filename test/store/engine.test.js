// @vitest-environment jsdom
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../src/lib/api', () => ({
  getStreamUrl: vi.fn(async () => 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='),
  searchBackend: vi.fn(async () => ({ ok: true, items: [] })),
}))

import { applySleepTimer, initEngine, next, playTrack, previous } from '../../src/audio/engine'
import { usePlayerStore, PLAYBACK } from '../../src/store/usePlayerStore'

const track = (id) => ({
  id,
  title: `Track ${id}`,
  artist: 'Artista',
  duration: 100,
  thumbnail: '',
})

const ctx = [track('aaaaaaaaaaa'), track('bbbbbbbbbbb'), track('ccccccccccc')]

beforeAll(() => {
  HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve())
  HTMLMediaElement.prototype.pause = vi.fn()
  window.turtune = { prefetch: vi.fn(async () => ({ ok: true })) }
  initEngine()
})

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  usePlayerStore.setState({
    current: null,
    queue: [],
    index: -1,
    playbackState: PLAYBACK.IDLE,
    currentTime: 0,
    duration: 0,
    shuffle: false,
    repeat: 'off',
    autoplay: false,
    sleepTimer: null,
    liked: [],
    history: [],
    toasts: [],
  })
})

describe('engine.js', () => {
  it('playTrack fija la pista y el contexto de la cola', async () => {
    playTrack(ctx[1], ctx)

    expect(usePlayerStore.getState().current.id).toBe('bbbbbbbbbbb')
    expect(usePlayerStore.getState().index).toBe(1)
    expect(usePlayerStore.getState().queue).toHaveLength(3)

    await vi.waitFor(() => expect(HTMLMediaElement.prototype.play).toHaveBeenCalled())
  })

  it('next con repeat=all vuelve al inicio de la cola', async () => {
    usePlayerStore.setState({ queue: ctx, index: ctx.length - 1, repeat: 'all' })

    next()

    await vi.waitFor(() => expect(usePlayerStore.getState().current.id).toBe('aaaaaaaaaaa'))
    expect(usePlayerStore.getState().index).toBe(0)
  })

  it('previous reinicia la pista si lleva más de 4 s', () => {
    usePlayerStore.setState({ queue: ctx, index: 1, current: ctx[1], currentTime: 10 })

    previous()

    expect(usePlayerStore.getState().current.id).toBe('bbbbbbbbbbb')
    expect(usePlayerStore.getState().currentTime).toBe(0)
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled()
  })

  it('applySleepTimer pausa la reproducción y limpia el temporizador', async () => {
    vi.useFakeTimers()
    usePlayerStore.setState({ playbackState: PLAYBACK.PLAYING, sleepTimer: 15 })

    applySleepTimer(15)
    await vi.advanceTimersByTimeAsync(15 * 60 * 1000)

    expect(usePlayerStore.getState().playbackState).toBe(PLAYBACK.PAUSED)
    expect(usePlayerStore.getState().sleepTimer).toBeNull()
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled()
    vi.useRealTimers()
  })
})
