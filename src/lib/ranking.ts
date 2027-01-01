import { MODES } from '../../shared/modes.ts'
import type { PublicPlayer, Snapshot } from '../../shared/types.ts'

export function standings(snap: Snapshot) {
  const survival = MODES[snap.settings.mode].rule === 'lives'
  const survived = (p: PublicPlayer) => p.outAt ?? Infinity
  const ranking = snap.players
    .filter((p) => p.on || p.score || snap.history?.some((h) => h.picks[p.n]))
    .sort((a, b) => (survival ? survived(b) - survived(a) : 0) || b.score - a.score)
  const [first, second] = ranking
  const level = (a: PublicPlayer, b: PublicPlayer) => a.score === b.score && (!survival || survived(a) === survived(b))
  const tie = !!first && !!second && level(first, second)
  /** From 0. Who is level shares the better place. */
  const placeOf = (p: PublicPlayer) => ranking.findIndex((o) => level(o, p))
  return { ranking, tie, placeOf }
}
