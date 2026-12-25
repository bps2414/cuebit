import { MODES, type Mode } from '../../shared/modes.ts'
import type { ListSummary, Settings } from '../../shared/types.ts'

const read = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(`cuebit:${key}`) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(`cuebit:${key}`, JSON.stringify(value))
  } catch {
    // Private mode or full storage: the game still works, it just forgets.
  }
}

let pid = read('pid', '')
if (!pid) write('pid', (pid = crypto.randomUUID()))
export const playerId = pid

export const loadName = () => read('name', '')
export const saveName = (name: string) => write('name', name)
export const loadLists = () => read<ListSummary[]>('lists', [])
export const saveLists = (lists: ListSummary[]) => write('lists', lists)
export const loadChosen = () => read<string[]>('chosen', [])
export const saveChosen = (ids: string[]) => write('chosen', ids)
export const loadSettings = () => {
  const { mode, ...rest } = read<Partial<Settings>>('settings', {})
  // The saved mode may be gone in a newer version.
  return mode && mode in MODES ? { ...rest, mode } : rest
}
export const saveSettings = (s: Partial<Settings>) => write('settings', s)
export const loadVolume = () => read('volume', 0.7)
export const saveVolume = (v: number) => write('volume', v)

/** The room to offer a way back to. */
export const loadRoom = () => read('room', '')
export const saveRoom = (code: string) => write('room', code)

/** Songs heard lately, so new games draw fresh ones first. */
export const loadHeard = () => read<string[]>('heard', [])
export const addHeard = (vids: string[]) => write('heard', [...loadHeard().filter((v) => !vids.includes(v)), ...vids].slice(-400))

/** Returns the previous best and stores the new one when it is higher. */
export function updateRecord(s: Settings, score: number): number {
  // Only what really changes the game separates records.
  const mode: Mode = MODES[s.mode]
  const speed = mode.calm ? 'off' : s.speed
  const level = mode.hard || mode.twist.muffle === 'open' ? 'fixed' : s.level
  const rounds = mode.rule === 'lives' ? 'all' : s.rounds
  const key = `record:${s.mode}:${rounds}:${s.seconds}:${speed}:${s.hints}:${level}`
  const best = read(key, 0)
  if (score > best) write(key, score)
  return best
}
