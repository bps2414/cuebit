import { isQuiz, MODES, type Mode } from '../../shared/modes.ts'
import { speedOf } from '../../shared/score.ts'
import type { Settings } from '../../shared/types.ts'

/** The rules of a game in one line, for when the controls are put away. */
export function settingsLine(s: Settings, room: boolean) {
  const mode: Mode = MODES[s.mode]
  const sound = room && s.sound !== 'all' && (s.sound === 'tv' ? 'som só na TV' : !isQuiz(s.mode) && 'som só no criador')
  if (isQuiz(s.mode)) return [`${s.rounds === 5 ? 5 : 10} rodadas`, `pausa de ${s.pause} s`, sound].filter(Boolean).join(', ')
  const hard = mode.hard || (s.level === 'hard' && mode.twist.muffle !== 'open')
  return [
    mode.rule === 'lives' ? 'três vidas' : `${s.rounds} músicas`,
    `${s.seconds} s pra responder`,
    hard && 'difícil',
    speedOf(mode, s.speed) !== 'off' && 'rapidez conta',
    sound,
  ]
    .filter(Boolean)
    .join(', ')
}
