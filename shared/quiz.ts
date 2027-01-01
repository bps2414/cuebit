/** A file served by the Worker under an address that says nothing about the answer. */
export interface Media {
  kind: 'image' | 'video'
  url: string
}

export interface Clue {
  /** What the picture is. Without one, the emojis or the hint this clue adds; empty when the prompt is all there is so far. */
  text: string
  media?: Media
}

/** The whole scene, for the reveal to go on from where the round stopped. */
export interface Rest {
  media: Media
  /** Seconds. */
  from: number
}

export interface Question {
  prompt: string
  /** Exactly 3, one every `stepOf(mode)` seconds. */
  clues: Clue[]
  options: string[]
  correct: number
  explanation: string
  /** Videos only: the whole scene, and how many seconds of it each clue shows. */
  whole?: { media: Media; length: number; seen: number[] }
  /** Shown only on the reveal. */
  poster?: Media
  /** Optional aliases to mask in chat. */
  aliases?: string[]
}

export interface Result {
  choice: number
  points: number
  hit: boolean
  ms: number
}

export interface QuizView extends Pick<Question, 'prompt' | 'clues' | 'options'> {
  i: number
  startAt: number
  endsAt: number
  /** What a right answer is worth now. */
  value: number
  mine?: number
  answer?: Pick<Question, 'correct' | 'explanation'> & { rest?: Rest; poster?: Media; /** For this device to remember what it has seen. */ id?: string; results: Record<number, Result>; until: number }
}

export interface QuizReview {
  prompt: string
  answer: string
  explanation: string
  results: Record<number, Result>
}

export const cluePoints = [1000, 700, 400] as const
