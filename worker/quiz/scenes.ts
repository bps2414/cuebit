import type { Credit, Question } from '../../shared/quiz.ts'
import { shuffle } from '../../shared/random.ts'

/** One entry of the pack that `scripts/scenes.mjs` uploads next to the files. */
interface Scene {
  id: string
  title: string
  wrong: string[]
  /** Three pictures instead of a video. */
  stills?: boolean
  explanation?: string
  credit?: Credit
  aliases?: string[]
}

const PACK = 'pack.json'
const VIDEO = [
  { file: '1.jpg', kind: 'image', text: 'Um quadro da cena.' },
  { file: '2.mp4', kind: 'video', text: 'A cena começa a andar.' },
  { file: '3.mp4', kind: 'video', text: 'Um pedaço maior da cena.' },
] as const
const STILLS = [
  { file: '1.jpg', kind: 'image', text: 'Primeira imagem.' },
  { file: '2.jpg', kind: 'image', text: 'Outra imagem da mesma história.' },
  { file: '3.jpg', kind: 'image', text: 'Última imagem.' },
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
  // The same title twice in a game would give the second one away.
  const titles = new Set<string>()
  const drawn = fresh.filter((s) => !titles.has(s.title) && titles.add(s.title)).slice(0, count)
  return drawn.map((s) => {
    const stages = (s.stills ? STILLS : VIDEO).map((stage) => ({ ...stage, token: crypto.randomUUID() }))
    const question: Question = {
      prompt: 'Que filme ou série é?',
      clues: stages.map(({ kind, text, token }) => ({ text, media: { kind, url: `/api/scenes/${code}/${token}` } })),
      options: [s.title, ...s.wrong],
      correct: 0,
      explanation: s.explanation ?? '',
      credit: s.credit,
      aliases: s.aliases,
    }
    return { id: s.id, question, files: stages.map(({ file, token }) => ({ token, key: `${s.id}/${file}` })) }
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
