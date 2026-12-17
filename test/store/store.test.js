// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { usePlayerStore, PLAYBACK } from '../../src/store/usePlayerStore'

const track = (id) => ({
  id,
  title: `Track ${id}`,
  artist: 'Artista',
  duration: 100,
  thumbnail: '',
})

beforeEach(() => {
  localStorage.clear()
  usePlayerStore.setState({
    current: null,
    queue: [],
    index: -1,
    playbackState: PLAYBACK.IDLE,
    currentTime: 0,
    volume: 0.8,
    muted: false,
    shuffle: false,
    repeat: 'off',
    autoplay: true,
    eqPreset: 'flat',
    eqBands: [0, 0, 0, 0, 0, 0, 0],
    liked: [],
    history: [],
    recentSearches: [],
    myPlaylists: [],
    toasts: [],
  })
})

describe('usePlayerStore', () => {
  it('beginTrack fija contexto, índice y estado LOADING', () => {
    const ctx = [track('aaaaaaaaaaa'), track('bbbbbbbbbbb'), track('ccccccccccc')]

    usePlayerStore.getState().beginTrack(ctx[1], ctx, 1)

    const s = usePlayerStore.getState()
    expect(s.current.id).toBe('bbbbbbbbbbb')
    expect(s.queue).toHaveLength(3)
    expect(s.index).toBe(1)
    expect(s.playbackState).toBe(PLAYBACK.LOADING)
    expect(s.currentTime).toBe(0)
    expect(s.history[0].id).toBe('bbbbbbbbbbb')
  })

  it('cycleRepeat rota off → all → one → off', () => {
    const { cycleRepeat } = usePlayerStore.getState()

    expect(usePlayerStore.getState().repeat).toBe('off')
    cycleRepeat()
    expect(usePlayerStore.getState().repeat).toBe('all')
    cycleRepeat()
    expect(usePlayerStore.getState().repeat).toBe('one')
    cycleRepeat()
    expect(usePlayerStore.getState().repeat).toBe('off')
  })

  it('setEqPreset actualiza el nombre y las 7 bandas', () => {
    usePlayerStore.getState().setEqPreset('bass')

    const s = usePlayerStore.getState()
    expect(s.eqPreset).toBe('bass')
    expect(s.eqBands).toHaveLength(7)
    expect(s.eqBands[0]).toBe(6)
    expect(s.eqBands[6]).toBe(0)
  })

  it('addToQueue añade al final sin cambiar la pista actual', () => {
    const first = track('aaaaaaaaaaa')
    usePlayerStore.getState().beginTrack(first, [first], 0)
    usePlayerStore.getState().addToQueue(track('bbbbbbbbbbb'))

    const s = usePlayerStore.getState()
    expect(s.current.id).toBe('aaaaaaaaaaa')
    expect(s.queue.map((t) => t.id)).toEqual(['aaaaaaaaaaa', 'bbbbbbbbbbb'])
  })

  it('toggleLike y likeMany deduplican por id', () => {
    const a = track('aaaaaaaaaaa')
    const b = track('bbbbbbbbbbb')

    usePlayerStore.getState().toggleLike(a)
    usePlayerStore.getState().toggleLike(a)
    expect(usePlayerStore.getState().liked.map((t) => t.id)).toEqual([])

    usePlayerStore.getState().likeMany([a, b, a])
    expect(usePlayerStore.getState().liked.map((t) => t.id)).toEqual(['aaaaaaaaaaa', 'bbbbbbbbbbb'])
  })

  it('recordHistory deduplica y conserva como máximo 40 entradas', () => {
    const record = usePlayerStore.getState().recordHistory
    for (let i = 0; i < 45; i += 1) record({ id: `id-${String(i).padStart(11, '0')}`, title: 'x' })

    const history = usePlayerStore.getState().history
    expect(history).toHaveLength(40)
    expect(new Set(history.map((t) => t.id)).size).toBe(40)
  })

  it('persiste volumen y cola bajo la clave legada octave-storage', () => {
    usePlayerStore.getState().setVolume(0.42)
    usePlayerStore.getState().addToQueue(track('aaaaaaaaaaa'))

    const raw = localStorage.getItem('octave-storage')
    expect(raw).toBeTruthy()

    const persisted = JSON.parse(raw)
    expect(persisted.state.volume).toBe(0.42)
    expect(persisted.state.queue).toHaveLength(1)
    expect(persisted.state.currentTime).toBeUndefined()
    expect(persisted.state.playbackState).toBeUndefined()
  })
})
