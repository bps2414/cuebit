import { MODES } from '../../shared/modes.ts'
import type { PublicPlayer, Snapshot } from '../../shared/types.ts'

export function standings(snap: Snapshot) {
  const survival = MODES[snap.settings.mode].rule === 'lives'
  const survived = (p: PublicPlayer) => p.outAt ?? Infinity
  const ranking = snap.players
    .filter((p) => p.on || p.score || snap.history?.some((h) => h.picks[p.n]))
    .sort((a, b) => (survival ? survived(b) - survived(a) : 0) || b.score - a.score)
  const [first, second] = ranking
  const tie = !!first && !!second && first.score === second.score && (!survival || survived(first) === survived(second))
  return { ranking, tie }
}
