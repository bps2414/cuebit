import type { QuizId } from '../../shared/modes.ts'
import type { Question } from '../../shared/quiz.ts'
import { shuffle } from '../../shared/random.ts'
import type { Drawn } from './index.ts'

/** One entry of the pack that `scripts/scenes.mjs` uploads next to the files. */
interface Scene {
  id: string
  title: string
  wrong: string[]
  /** A video game: three crops of one picture. */
  game?: boolean
  /** An anime. Without this or `game`, a film or a series. */
  anime?: boolean
  /** Three pictures instead of a video. */
  stills?: boolean
  /** Videos only: seconds of the whole scene. */
  length?: number
  explanation?: string
  aliases?: string[]
  /** What each clue of the emoji mode adds. Without them the title stays out of that mode. */
  emojis?: string[]
  /** There is a poster next to the files. */
  poster?: boolean
}

const PACK = 'pack.json'
const VIDEO = [
  { file: '1.mp4', kind: 'video', text: 'Os 2 primeiros segundos da cena.' },
  { file: '2.mp4', kind: 'video', text: 'Os 3 primeiros segundos.' },
  { file: '3.mp4', kind: 'video', text: 'Os 4 primeiros segundos.' },
] as const
const SEEN = [2, 3, 4]
const WHOLE = '4.mp4'
const STILLS = [
  { file: '1.jpg', kind: 'image', text: 'Primeira imagem.' },
  { file: '2.jpg', kind: 'image', text: 'Outra imagem da mesma história.' },
  { file: '3.jpg', kind: 'image', text: 'Última imagem.' },
] as const
const CROPS = [
  { file: '1.jpg', kind: 'image', text: 'Um detalhe da cena.' },
  { file: '2.jpg', kind: 'image', text: 'O que está em volta.' },
  { file: '3.jpg', kind: 'image', text: 'A cena inteira.' },
] as const

const isScene = (s: Partial<Scene> | null): s is Scene =>
  !!s && /^[\w-]+$/.test(s.id ?? '') && !!s.title && (!!s.stills || Number(s.length) > 0) && Array.isArray(s.wrong) && new Set([s.title, ...s.wrong]).size === 4

/** Each category only draws its own: an anime never shows up among the series, nor a game among the films. */
const belongs = (s: Scene, mode: QuizId) => (s.game ? mode === 'jogo' : s.anime ? mode === 'anime' : mode !== 'jogo' && mode !== 'anime')

function emojiRound(s: Scene, code: string) {
  const file = s.poster ? 'poster.jpg' : s.stills ? '3.jpg' : null
  const token = crypto.randomUUID()
  const question: Question = {
    prompt: 'Que filme ou série é?',
    clues: s.emojis!.map((text) => ({ text })),
    options: [s.title, ...s.wrong],
    correct: 0,
    explanation: s.explanation ?? '',
    poster: file ? { kind: 'image', url: `/api/scenes/${code}/${token}` } : undefined,
    aliases: s.aliases,
  }
  return { id: s.id, question, files: file ? [{ token, key: `${s.id}/${file}`, late: true }] : [] }
}

/**
 * Scenes live in a bucket, not in the code, so adding one needs no deploy.
 * Their addresses are random: the name of a file must not tell anything about the film.
 */
export async function drawScenes(bucket: R2Bucket, mode: QuizId, code: string, count: number, avoid: string[]): Promise<Drawn[]> {
  const pack = await bucket.get(PACK)
  const all = pack ? (await pack.json<Partial<Scene>[]>()).filter(isScene).filter((s) => belongs(s, mode)) : []
  // Pictures only fill in while there are not enough videos for a whole game.
  const videos = all.filter((s) => !s.stills)
  const scenes = mode === 'emojis' ? all.filter((s) => s.emojis?.length === 3) : new Set(videos.map((s) => s.title)).size >= count ? videos : all
  const seen = new Set(avoid)
  const fresh = shuffle(scenes).sort((a, b) => Number(seen.has(a.id)) - Number(seen.has(b.id)))
  // The same title twice in a game would give the second one away.
  const titles = new Set<string>()
  const drawn = fresh.filter((s) => !titles.has(s.title) && titles.add(s.title)).slice(0, count)
  if (mode === 'emojis') return drawn.map((s) => emojiRound(s, code))
  return drawn.map((s) => {
    const stages = (!s.stills ? VIDEO : s.game ? CROPS : STILLS).map((stage) => ({ ...stage, token: crypto.randomUUID() }))
    const files = stages.map(({ file, token }) => ({ token, key: `${s.id}/${file}` }))
    let whole: Question['whole']
    if (!s.stills) {
      // After the clues, so sceneKey() keeps it closed until the reveal.
      const token = crypto.randomUUID()
      files.push({ token, key: `${s.id}/${WHOLE}` })
      whole = { media: { kind: 'video', url: `/api/scenes/${code}/${token}` }, length: s.length!, seen: SEEN }
    }
    const question: Question = {
      prompt: s.game ? 'Que jogo é?' : s.anime ? 'Que anime é?' : 'Que filme ou série é?',
      clues: stages.map(({ kind, text, token }) => ({ text, media: { kind, url: `/api/scenes/${code}/${token}` } })),
      options: [s.title, ...s.wrong],
      correct: 0,
      explanation: s.explanation ?? '',
      whole,
      aliases: s.aliases,
    }
    return { id: s.id, question, files }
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
