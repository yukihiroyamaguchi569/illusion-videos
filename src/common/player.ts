export type Player = {
  toggle: () => void
  stop: () => void
  reset: () => void
  setRate: (rate: number) => void
}

type PlayerOptions = {
  // `elapsed` is the time since the last frame (MAX_ELAPSED at most), for fades that also run while stopped
  onFrame: (seconds: number, elapsed: number) => void
  onPlayingChange: (playing: boolean) => void
}

// Longest step for one frame, so returning to a hidden tab does not jump
const MAX_ELAPSED = 0.1

// Never starts by itself. Changing the rate keeps the current position.
export function createPlayer({ onFrame, onPlayingChange }: PlayerOptions): Player {
  let playing = false
  let seconds = 0
  let rate = 1
  let previous = performance.now()

  const setPlaying = (next: boolean) => {
    playing = next
    onPlayingChange(playing)
  }
  const tick = (now: number) => {
    const elapsed = Math.min(MAX_ELAPSED, Math.max(0, (now - previous) / 1000))
    previous = now
    if (playing) seconds += elapsed * rate
    onFrame(seconds, elapsed)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)

  return {
    toggle: () => setPlaying(!playing),
    stop: () => setPlaying(false),
    reset: () => {
      seconds = 0
      setPlaying(false)
    },
    setRate: (next) => {
      rate = next
    },
  }
}
