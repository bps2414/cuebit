import type { Snapshot } from '../../shared/types.ts'
import { formatSeconds } from './format.ts'

export interface Award {
  n: number
  title: string
  text: string
}

/** What stood out in a finished game, besides who won it. */
export function awards(snap: Snapshot): Award[] {
  const rounds: Record<number, { hit: boolean; ms: number }>[] = snap.review
    ? snap.review.map((r) => r.results)
    : (snap.history ?? []).map((h) => Object.fromEntries(Object.entries(h.picks).map(([n, p]) => [n, { hit: p.i === h.correct, ms: p.ms }])))
  if (snap.players.length < 2) return []
  const people = snap.players.map(({ n }) => {
    const answers = rounds.map((r) => r[n])
    const right = answers.filter((a) => a?.hit)
    let run = 0
    let best = 0
    for (const a of answers) best = Math.max(best, (run = a?.hit ? run + 1 : 0))
    return {
      n,
      right: right.length,
      pace: right.reduce((sum, a) => sum + (a!.ms || 0), 0) / Math.max(1, right.length),
      best,
      alone: rounds.filter((r) => r[n]?.hit && Object.values(r).filter((a) => a.hit).length === 1).length,
      rash: answers.filter((a) => a && !a.hit && a.ms > 0 && a.ms < 3000).length,
    }
  })
  type Person = (typeof people)[number]
  const top = (value: (p: Person) => number, least: number) => {
    const first = [...people].sort((a, b) => value(b) - value(a))[0]!
    // Shared honours are no honour at all.
    return value(first) >= least && people.filter((p) => value(p) === value(first)).length === 1 ? first : null
  }
  const out: Award[] = []
  const quick = people.filter((p) => p.right > 1 && p.pace > 0).sort((a, b) => a.pace - b.pace)[0]
  if (quick) out.push({ n: quick.n, title: 'Dedo mais rápido', text: `acertou em ${formatSeconds(quick.pace)}, em média` })
  const streak = top((p) => p.best, 3)
  if (streak) out.push({ n: streak.n, title: 'Maior sequência', text: `${streak.best} acertos seguidos` })
  const alone = top((p) => p.alone, 1)
  if (alone) out.push({ n: alone.n, title: 'Só eu sabia', text: alone.alone === 1 ? 'acertou uma que ninguém mais acertou' : `acertou ${alone.alone} que ninguém mais acertou` })
  const rash = top((p) => p.rash, 2)
  if (rash) out.push({ n: rash.n, title: 'Foi no chute', text: `errou ${rash.rash} em menos de 3 segundos` })
  return out
}
