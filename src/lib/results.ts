import { MODES } from '../../shared/modes.ts'
import { pairOf, type Snapshot } from '../../shared/types.ts'

export interface Result {
  /** Options picked, two when the round asks for two. */
  choices: number[]
  hit: boolean
  gain: number
  ms: number
}

const NONE: Result = { choices: [], hit: false, gain: 0, ms: 0 }

/** What a player answered and how it went, whatever the kind of round. Nothing before the reveal. */
export function resultOf(snap: Snapshot, n: number): Result | null {
  const quiz = snap.quiz?.answer
  if (quiz) {
    const solved = quiz.results[n]
    return solved ? { choices: [solved.choice], hit: solved.hit, gain: solved.points, ms: solved.ms } : NONE
  }
  const answer = snap.round?.answer
  if (!answer) return null
  const pick = answer.picks[n]
  const gain = answer.gains[n] ?? 0
  if (!pick) return { ...NONE, gain }
  return { choices: answer.second ? pairOf(pick.i) : [pick.i], hit: pick.i === answer.correct, gain, ms: pick.ms }
}

/** Who can still answer this round. */
export const playing = (snap: Snapshot) => snap.players.filter((p) => p.on && p.outAt === null)

/** Everybody who took part in the round, those knocked out by it included. */
export function tookPart(snap: Snapshot) {
  const i = snap.round?.i
  return snap.players.filter((p) => (p.on && (p.outAt === null || p.outAt === i)) || !!resultOf(snap, p.n)?.choices.length)
}

/** Whether this round was the last one. */
export function isLast(snap: Snapshot) {
  const { rule } = MODES[snap.settings.mode]
  const i = (snap.round ?? snap.quiz)?.i ?? 0
  if (i + 1 >= snap.total) return true
  if (rule === 'lives') return snap.players.filter((p) => p.outAt === null).length <= (snap.solo ? 0 : 1)
  return rule === 'coop' && (snap.players[0]?.lives ?? 1) <= 0
}
