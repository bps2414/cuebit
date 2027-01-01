import { categoryOf, isQuiz, MODE_IDS, MODES, type Mode, type ModeId } from '../../shared/modes.ts'
import { PAUSE_CHOICES, type ListSummary, type Settings } from '../../shared/types.ts'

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
  // The saved mode, or the length of a pause, may be gone in a newer version.
  if (!PAUSE_CHOICES.includes(rest.pause!)) delete rest.pause
  return mode && MODE_IDS.includes(mode) ? { ...rest, mode } : rest
}
export const saveSettings = (s: Partial<Settings>) => write('settings', s)
export function lastPlayed(category: string) {
  const id = read<ModeId | null>('last:' + category, null)
  return id && MODE_IDS.includes(id) && categoryOf(id) === category ? id : null
}
export function rememberMode(id: ModeId) {
  write('last:' + categoryOf(id), id)
  write('played:' + id, read('played:' + id, 0) + 1)
}

/** Nothing when the category has no other mode. */
export function suggestion(id: ModeId, solo: boolean): ModeId | undefined {
  const choices = MODE_IDS.filter((m) => m !== id && categoryOf(id) === categoryOf(m) && (!solo || MODES[m].solo))
  const count = (m: ModeId) => read('played:' + m, 0)
  if (id === 'classico' && !count('capas')) return 'capas'
  return choices.sort((a, b) => count(a) - count(b))[0]
}
export const loadVolume = () => read('volume', 0.7)
export const saveVolume = (v: number) => write('volume', v)
/** Scene rounds: this device was asked to stay quiet. */
export const loadQuiet = () => read('quiet', false)
export const saveQuiet = (quiet: boolean) => write('quiet', quiet)

/** The room to offer a way back to. */
export const loadRoom = () => read('room', '')
export const saveRoom = (code: string) => write('room', code)

/** Songs, scenes and questions of the last games, so new ones draw something else first. */
export const loadHeard = () => read<string[]>('heard', [])
export const addHeard = (vids: string[]) => write('heard', [...loadHeard().filter((v) => !vids.includes(v)), ...vids].slice(-1000))

/** Returns the previous best and stores the new one when it is higher. */
export function updateRecord(s: Settings, score: number): number {
  // Only what really changes the game separates records.
  const mode: Mode = MODES[s.mode]
  const speed = mode.calm ? 'off' : s.speed
  const level = mode.hard || mode.twist.muffle === 'open' ? 'fixed' : s.level
  const rounds = mode.rule === 'lives' ? 'all' : s.rounds
  // Records from before these points changed could no longer be beaten.
  const rules = speed !== 'off' || mode.rule === 'bet' || mode.twist.ask === 'pair' ? ':2' : ''
  const key = isQuiz(s.mode) ? `record:${s.mode}:${rounds}` : `record:${s.mode}:${rounds}:${s.seconds}:${speed}:${s.hints}:${level}${rules}`
  const best = read(key, 0)
  if (score > best) write(key, score)
  return best
}
