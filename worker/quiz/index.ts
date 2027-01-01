import { cluePoints, clueValueAt, type Question, type QuizReview, type QuizView, type Result } from '../../shared/quiz.ts'
import { shuffle } from '../../shared/random.ts'

/** What a category draws for one round. */
export interface Drawn {
  id: string
  question: Question
  files: QuizRound['files']
}

export interface QuizRound {
  /** Absent in rooms saved by an earlier version, like `stepMs`. */
  id?: string
  stepMs?: number
  question: Question
  startAt: number
  endsAt: number
  results: Record<number, Result>
  /** The last clue that was out when the round ended. */
  last: number
  /** Where the file of each clue really is. Never leaves the server. */
  files: { token: string; key: string; /** Closed until the reveal. */ late?: boolean }[]
}

export function deal({ id, question: q, files }: Drawn, seconds: number): QuizRound {
  const order = shuffle(q.options.map((_, i) => i))
  return {
    id, stepMs: seconds * 1000,
    question: { ...q, options: order.map((i) => q.options[i]!), correct: order.indexOf(q.correct) },
    startAt: 0, endsAt: 0, results: {}, last: 0, files,
  }
}

const stepMs = (r: QuizRound) => r.stepMs ?? 5000

export function beginQuiz(r: QuizRound) {
  r.startAt = Date.now()
  r.endsAt = r.startAt + stepMs(r) * cluePoints.length
}

function step(r: QuizRound, now: number) {
  return Math.max(0, Math.min(cluePoints.length - 1, Math.floor((now - r.startAt) / stepMs(r))))
}

/** The file behind a scene address, only once its clue is out. */
export function sceneKey(r: QuizRound, token: string, phase: 'load' | 'play' | 'reveal') {
  const at = r.files.findIndex((f) => f.token === token)
  if (r.files[at]?.late && phase !== 'reveal') return null
  const open = phase === 'reveal' ? r.files.length - 1 : phase === 'load' ? 0 : step(r, Date.now())
  return at >= 0 && at <= open ? r.files[at]!.key : null
}

export function nextQuizEvent(r: QuizRound, now: number) {
  return r.startAt + stepMs(r) * (step(r, now) + 1)
}

export function solve(r: QuizRound, n: number, choice: number, now: number) {
  if (!Number.isInteger(choice) || r.question.options[choice] === undefined) return false
  const hit = choice === r.question.correct
  r.results[n] = { choice, points: hit ? clueValueAt(now - r.startAt, r.endsAt - r.startAt) : 0, hit, ms: Math.max(0, now - r.startAt) }
  return true
}

/** Closes the round. Gives how many seconds are left of the scene, for the reveal to wait for them. */
export function endQuiz(r: QuizRound) {
  r.last = step(r, Date.now())
  const { whole } = r.question
  return whole ? Math.max(0, whole.length - whole.seen[r.last]!) : 0
}

export function quizView(r: QuizRound, i: number, me: number, reveal: boolean, until: number): QuizView {
  const q = r.question
  const at = reveal ? r.last : step(r, Date.now())
  const rest = q.whole && { media: q.whole.media, from: q.whole.seen[at]! }
  return {
    i, startAt: r.startAt, endsAt: r.endsAt, prompt: q.prompt, options: q.options,
    // Pictures all show on the reveal; a video stays where it stopped, and goes on.
    clues: reveal && !q.whole ? q.clues : q.clues.slice(0, at + 1),
    mine: r.results[me]?.choice,
    answer: reveal ? { correct: q.correct, explanation: q.explanation, rest, poster: q.poster, id: r.id, results: r.results, until } : undefined,
  }
}

export function reviewQuiz({ question: q, results }: QuizRound): QuizReview {
  return { prompt: q.prompt, answer: q.options[q.correct]!, explanation: q.explanation, results }
}
