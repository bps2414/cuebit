export type QuizKind = 'fixed' | 'steps' | 'explore' | 'order' | 'match' | 'pair' | 'intruder' | 'manual'

/** A file served by the Worker under an address that says nothing about the answer. */
export interface Media {
  kind: 'image' | 'video'
  url: string
}

export interface Clue {
  text: string
  media?: Media
  /** Standalone original SVG. Render only as an image. */
  svg?: string
}

export interface Question {
  kind: QuizKind
  prompt: string
  /** Exactly 3 for steps. One per action for explore. All visible at once otherwise. */
  clues: Clue[]
  /** Buttons for explore, or the three subjects to associate in match. */
  actions?: string[]
  /** 4 choices by default. 3 for order, match and manual. 6 for pair. */
  options: string[]
  /** For visual answers, one SVG per option. Labels describe images without naming the answer. */
  images?: string[]
  /** 4 titles for intruder and manual. */
  extra?: string[]
  /** Zero-based indices. For intruder/manual: [option, extra]. For match/order: three indices in order. */
  correct: number[]
  explanation: string
  /** Optional aliases to mask in chat. */
  aliases?: string[]
}

export interface Result {
  choices: number[]
  points: number
  hit: boolean
}

export interface QuizView extends Omit<Question, 'aliases' | 'correct' | 'explanation'> {
  i: number
  startAt: number
  endsAt: number
  opened: number[]
  value: number
  mine?: number[]
  answer?: { correct: number[]; explanation: string; results: Record<number, Result>; until: number }
}

export interface QuizReview {
  prompt: string
  answer: string
  explanation: string
  results: Record<number, Result>
}

export function solution(q: Pick<Question, 'options' | 'extra' | 'actions' | 'kind'>, correct: number[]) {
  return correct.map((choice, i) => {
    if (q.kind === 'match') return q.actions![i] + ' → ' + q.options[choice]
    return (i === 1 && q.extra ? q.extra : q.options)[choice]!
  }).join(q.kind === 'order' ? ' → ' : ' · ')
}

export const cluePoints = [1000, 700, 400] as const
