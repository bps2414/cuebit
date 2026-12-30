import type { QuizId } from '../../shared/modes.ts'
import { cluePoints, solution, type Question, type QuizReview, type QuizView, type Result } from '../../shared/quiz.ts'
import { shuffle } from '../../shared/random.ts'
import { jogos } from './jogos.ts'
import { anime } from './anime.ts'
import { filmes } from './filmes.ts'
import { series } from './series.ts'

const bank: Record<Exclude<QuizId, 'cena'>, Question[]> = { ...jogos, ...anime, ...filmes, ...series }

export interface QuizRound {
  question: Question
  startAt: number
  endsAt: number
  opened: Record<number, number[]>
  results: Record<number, Result>
  /** Where the files of each clue really are. Never leaves the server. */
  files?: { token: string; key: string }[]
}

export function deal(q: Question): QuizRound {
  const order = shuffle(q.options.map((_, i) => i))
  const extra = q.extra && shuffle(q.extra.map((_, i) => i))
  return {
    question: {
      ...q,
      options: order.map((i) => q.options[i]!),
      images: q.images && order.map((i) => q.images![i]!),
      extra: extra?.map((i) => q.extra![i]!),
      correct: q.correct.map((c, i) => (i === 1 && extra ? extra : order).indexOf(c)),
    },
    startAt: 0, endsAt: 0, opened: {}, results: {},
  }
}

export function drawQuiz(id: keyof typeof bank, count: number) {
  return shuffle(bank[id]).slice(0, count).map(deal)
}

export function beginQuiz(r: QuizRound) {
  r.startAt = Date.now()
  const q = r.question
  r.endsAt = r.startAt + (q.kind === 'steps' || (q.kind === 'fixed' && !q.images) ? 15000 : 20000)
}

function step(r: QuizRound, now: number) {
  return Math.max(0, Math.min(2, Math.floor((now - r.startAt) / 5000)))
}

/** The file behind a scene address, only once its clue is out. */
export function sceneKey(r: QuizRound, token: string, phase: 'load' | 'play' | 'reveal') {
  const at = r.files?.findIndex((f) => f.token === token) ?? -1
  const open = phase === 'reveal' ? 2 : phase === 'load' ? 0 : step(r, Date.now())
  return at >= 0 && at <= open ? r.files![at]!.key : null
}

export function nextQuizEvent(r: QuizRound, now: number) {
  return r.question.kind === 'steps' ? r.startAt + 5000 * (step(r, now) + 1) : r.endsAt
}

function value(r: QuizRound, n: number, now: number) {
  if (r.question.kind === 'steps') return cluePoints[step(r, now)]!
  if (r.question.kind === 'explore') return cluePoints[Math.max(0, (r.opened[n]?.length ?? 0) - 1)]!
  return 1000
}

export function explore(r: QuizRound, n: number, action: number) {
  const q = r.question
  if (q.kind !== 'explore' || !Number.isInteger(action) || !q.actions?.[action]) return false
  const opened = r.opened[n] ??= []
  if (opened.length >= 3 || opened.includes(action)) return false
  opened.push(action)
  return true
}

export function solve(r: QuizRound, n: number, choices: number[], now: number) {
  const q = r.question
  if (q.kind === 'explore' && !r.opened[n]?.length) return false
  if (!Array.isArray(choices) || choices.length !== q.correct.length) return false
  if (choices.some((c, i) => !Number.isInteger(c) || !(i === 1 && q.extra ? q.extra : q.options)[c])) return false
  if (!q.extra && new Set(choices).size !== choices.length) return false

  const hits = choices.map((c, i) => q.kind === 'pair' ? q.correct.includes(c) : c === q.correct[i])
  const hit = hits.every(Boolean)
  let points = hit ? value(r, n, now) : 0
  if (!hit) {
    switch (q.kind) {
      case 'manual': points = hits[1] ? 700 : 0; break
      case 'intruder': points = hits[0] ? 600 : 0; break
      case 'pair': points = hits.some(Boolean) ? 400 : 0; break
      case 'match': points = hits.filter(Boolean).length * 300; break
      case 'order':
        for (const [i, a] of choices.entries()) {
          for (const b of choices.slice(i + 1)) if (q.correct.indexOf(a) < q.correct.indexOf(b)) points += 300
        }
    }
  }
  r.results[n] = { choices, points, hit }
  return true
}

export function quizView(r: QuizRound, i: number, me: number, reveal: boolean, until: number): QuizView {
  const q = r.question
  const opened = r.opened[me] ?? []
  const now = Date.now()
  let clues = q.clues
  if (!reveal && q.kind === 'steps') clues = clues.slice(0, step(r, now) + 1)
  if (!reveal && q.kind === 'explore') clues = opened.map((index) => q.clues[index]!)
  // Only send the latest illustration, never the unrevealed artwork or another player's investigation.
  if (q.kind === 'steps') {
    const latest = clues.findLastIndex((c) => c.svg || c.media)
    clues = clues.map((c, index) => index === latest ? c : { text: c.text })
  }
  return {
    i, startAt: r.startAt, endsAt: r.endsAt, kind: q.kind, prompt: q.prompt,
    actions: q.actions, options: q.options, images: q.images, extra: q.extra,
    clues, opened, value: value(r, me, now), mine: r.results[me]?.choices,
    answer: reveal ? { correct: q.correct, explanation: q.explanation, results: r.results, until } : undefined,
  }
}

export function reviewQuiz({ question: q, results }: QuizRound): QuizReview {
  return { prompt: q.prompt, answer: solution(q, q.correct), explanation: q.explanation, results }
}
