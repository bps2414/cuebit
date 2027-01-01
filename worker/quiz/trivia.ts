import { shuffle } from '../../shared/random.ts'
import type { Drawn } from './index.ts'
import { QUESTIONS, type Trivia } from './questions.ts'

/** Topics take turns, so a game never ends up being all about one. In each, what was seen longest ago comes first. */
export function drawTrivia(count: number, avoid: string[]): Drawn[] {
  const seen = new Map(avoid.map((id, at) => [id, at]))
  const last = (q: Trivia) => seen.get(q.id) ?? -1
  const topics = shuffle(Object.values(QUESTIONS)).map((list) => shuffle(list).sort((a, b) => last(a) - last(b)))
  const drawn: Trivia[] = []
  for (let nth = 0; drawn.length < count && topics.some((list) => nth < list.length); nth++)
    for (const list of topics) if (list[nth] && drawn.length < count) drawn.push(list[nth]!)
  return shuffle(drawn).map((q) => ({
    id: q.id,
    question: {
      prompt: q.prompt,
      // The question itself is the first clue.
      clues: ['', ...q.hints].map((text) => ({ text })),
      options: [q.answer, ...q.wrong],
      correct: 0,
      explanation: q.explanation,
    },
    files: [],
  }))
}
