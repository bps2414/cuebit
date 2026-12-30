import type { Question } from '../../shared/quiz.ts'
import { shuffle } from '../../shared/random.ts'

/** One entry of the pack that `scripts/scenes.mjs` uploads next to the files. */
interface Scene {
  id: string
  title: string
  wrong: string[]
  explanation?: string
  aliases?: string[]
}

export const PACK = 'pack.json'
const STAGES = [
  { file: '1.jpg', kind: 'image', text: 'Um quadro da cena.' },
  { file: '2.mp4', kind: 'video', text: 'A cena começa a andar.' },
  { file: '3.mp4', kind: 'video', text: 'Um pedaço maior da cena.' },
] as const

const isScene = (s: Partial<Scene> | null): s is Scene =>
  !!s && /^[\w-]+$/.test(s.id ?? '') && !!s.title && Array.isArray(s.wrong) && new Set([s.title, ...s.wrong]).size === 4

/**
 * Scenes live in a bucket, not in the code, so adding one needs no deploy.
 * Their addresses are random: the name of a file must not tell anything about the film.
 */
export async function drawScenes(bucket: R2Bucket, code: string, count: number, avoid: string[]) {
  const pack = await bucket.get(PACK)
  const scenes = pack ? (await pack.json<Partial<Scene>[]>()).filter(isScene) : []
  const seen = new Set(avoid)
  const fresh = shuffle(scenes).sort((a, b) => Number(seen.has(a.id)) - Number(seen.has(b.id)))
  // The same film twice in a game would give the second one away.
  const titles = new Set<string>()
  const drawn = fresh.filter((s) => !titles.has(s.title) && titles.add(s.title)).slice(0, count)
  return drawn.map((s) => {
    const tokens = STAGES.map(() => crypto.randomUUID())
    const question: Question = {
      kind: 'steps',
      prompt: 'Que cena é essa?',
      clues: STAGES.map(({ kind, text }, i) => ({ text, media: { kind, url: `/api/scenes/${code}/${tokens[i]}` } })),
      options: [s.title, ...s.wrong],
      correct: [0],
      explanation: s.explanation ?? '',
      aliases: s.aliases,
    }
    return { id: s.id, question, files: STAGES.map(({ file }, i) => ({ token: tokens[i]!, key: `${s.id}/${file}` })) }
  })
}

export async function serveScene(bucket: R2Bucket, key: string | null) {
  const file = key ? await bucket.get(key) : null
  if (!file) return null
  return new Response(file.body, {
    headers: {
      'content-type': key!.endsWith('.jpg') ? 'image/jpeg' : 'video/mp4',
      'cache-control': 'private, max-age=600',
      'x-content-type-options': 'nosniff',
    },
  })
}
