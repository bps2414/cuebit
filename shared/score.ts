import type { Ask, Mode } from './modes.ts'
import type { Settings } from './types.ts'

type Speed = Settings['speed']

export const TOP = 1000
/** What a right answer is still worth in the very last second. High enough that being quick rarely beats knowing one more. */
const FLOOR: Record<Speed, number> = { off: 1000, light: 800, full: 500 }
/** One song out of two. A quarter, so that knowing one for sure and guessing the other pays half, on average. */
export const HALF_PAIR = 250

export const speedOf = (mode: Mode, speed: Speed): Speed => (mode.calm || mode.rule === 'first' ? 'off' : speed)

/** Nobody recognises a song at once: the value only starts to fall after this long. */
const graceOf = (ask: Ask) => (ask === 'lyrics' ? 4000 : ask === 'type' ? 3000 : 1500)

/** The server pays by this and the phone shows it while the clock runs, so both always agree. */
export function valueAt(ms: number, span: number, speed: Speed, ask: Ask) {
  const grace = Math.min(graceOf(ask), span / 2)
  const gone = Math.min(1, Math.max(0, (ms - grace) / (span - grace)))
  return Math.round((TOP - (TOP - FLOOR[speed]) * gone) / 10) * 10
}

/** What a wrong answer costs: exactly what the bet would have added. So betting only pays for who is right more than half the time. */
export const stakeOf = (bet: number, hinted: boolean) => (TOP * (bet - 1)) / (hinted ? 2 : 1)
