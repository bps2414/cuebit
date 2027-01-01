import type { Ask, Mode } from './modes.ts'
import type { Settings } from './types.ts'

type Speed = Settings['speed']

export const TOP = 1000
/** What a right answer is still worth in the very last second. */
const FLOOR: Record<Speed, number> = { off: 1000, light: 700, full: 300 }
/** Per right answer in a row before this one, up to four. */
const STREAK: Record<Speed, number> = { off: 0, light: 25, full: 50 }

export const speedOf = (mode: Mode, speed: Speed): Speed => (mode.calm || mode.rule === 'first' ? 'off' : speed)

/** Nobody recognises a song at once: the value only starts to fall after this long. */
const graceOf = (ask: Ask) => (ask === 'lyrics' ? 4000 : ask === 'type' ? 3000 : 1500)

/** The server pays by this and the phone shows it while the clock runs, so both always agree. */
export function valueAt(ms: number, span: number, speed: Speed, ask: Ask) {
  const grace = Math.min(graceOf(ask), span / 2)
  const gone = Math.min(1, Math.max(0, (ms - grace) / (span - grace)))
  return Math.round((TOP - (TOP - FLOOR[speed]) * gone) / 10) * 10
}
export const streakBonus = (streak: number, speed: Speed) => Math.min(streak, 4) * STREAK[speed]
