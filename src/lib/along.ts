import type { Game } from './game.svelte.ts'

/** Runs along a stretch of server time by itself, without the page redrawing. Starts over in the right spot when the clock is corrected. */
export const along = (game: Game, frames: Keyframe[], from: number, to: number) => (el: HTMLElement) => {
  if (to <= from) return
  const run = el.animate(frames, { duration: to - from, delay: from - game.clock(), fill: 'both' })
  return () => run.cancel()
}
export const DRAIN: Keyframe[] = [{ transform: 'none' }, { transform: 'scaleX(0)' }]
export const FADE: Keyframe[] = [{ opacity: 1 }, { opacity: 0 }]
