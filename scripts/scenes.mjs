/**
 * Turns the videos and pictures listed in scenes/list.json into the pack the "cena", "emojis", "jogo" and "anime" modes play, and uploads it.
 *
 *   pnpm run scenes            to the simulated bucket that `pnpm run dev:api` uses
 *   pnpm run scenes --remote   to the real one, for everybody who opens the site
 */
import { execFile, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { canFetchFilms, fetchPoster, fetchShot, fetchStills } from './stills.mjs'

const run = promisify(execFile)
const DIR = 'scenes'
const OUT = join(DIR, '.pack')
const BUCKET = 'cuebit-scenes'
/** What each clue shows, as in worker/quiz/scenes.ts. The reveal goes on up to MAX. */
const CLUES = [2, 3, 4]
const MAX = 15
/** Games: how much of the picture's width the first two clues show, in percent. The third shows all. */
const CROPS = [20, 48]
const remote = process.argv.includes('--remote')

const stop = (msg) => {
  console.error(msg)
  process.exit(1)
}

if (!existsSync(join(DIR, 'list.json'))) stop(`Crie ${DIR}/list.json. O formato está em docs/scenes.md.`)
let list
try {
  list = JSON.parse(readFileSync(join(DIR, 'list.json'), 'utf8').replace(/^\uFEFF/, ''))
} catch (e) {
  stop(`${DIR}/list.json não é um JSON válido: ${e.message}`)
}
if (!Array.isArray(list)) stop(`${DIR}/list.json precisa ser uma lista.`)

/** "1:02.5" or 62.5 */
const seconds = (t) => String(t ?? 0).split(':').reduce((sum, part) => sum * 60 + Number(part), 0)

const waiting = []
const problems = []
const scenes = []
for (const s of list) {
  const name = s.title || s.file || '(sem título)'
  const file = join(DIR, s.file ?? '')
  const video = !!s.file && existsSync(file)
  if (!video && !s.imdb && !s.tvmaze && !s.shot) {
    waiting.push(`${name}: falta ${s.file ?? 'o vídeo, o "imdb", o "tvmaze" ou o "shot"'}`)
    continue
  }
  // Without episodes the pictures would come from TMDB, which has no TVmaze numbers and is not credited in the anime mode.
  if (!video && !s.shot && !s.episodes && (s.anime || s.tvmaze)) {
    problems.push(`${name}: "anime" e "tvmaze" precisam de "episodes"`)
    continue
  }
  if (!video && !s.shot && !s.episodes && !canFetchFilms) {
    waiting.push(`${name}: falta a chave do TMDB`)
    continue
  }
  if (s.anime && s.shot) problems.push(`${name}: "anime" não combina com "shot"`)
  if (s.emojis && (s.anime || s.shot)) problems.push(`${name}: "emojis" é só para filmes e séries`)
  const start = seconds(s.start)
  if (!Number.isFinite(start) || start < 0) problems.push(`${name}: "start" deve ser como 12 ou "1:02"`)
  if (!s.title || !Array.isArray(s.wrong) || new Set([s.title, ...s.wrong]).size !== 4 || s.wrong.length !== 3)
    problems.push(`${name}: precisa de "title" e de três alternativas diferentes em "wrong"`)
  // Windows draws flags as two letters.
  const drawable = (e) => typeof e === 'string' && /^\p{RGI_Emoji}+$/v.test(e) && !/\p{Regional_Indicator}/u.test(e)
  if (s.emojis && !(Array.isArray(s.emojis) && s.emojis.length === 3 && s.emojis.every(drawable)))
    problems.push(`${name}: "emojis" precisa de três textos só com emojis, sem bandeiras de países`)
  if (s.shot) {
    const inside = (n) => Number.isFinite(n) && n >= 0 && n <= 100
    if (!/^\w+$/.test(s.shot) || !Array.isArray(s.focus) || s.focus.length !== 2 || !s.focus.every(inside))
      problems.push(`${name}: "shot" precisa de "focus" com dois números de 0 a 100, como [62, 40]`)
    if (s.zoom !== undefined && !(s.zoom >= 8 && s.zoom < CROPS[1])) problems.push(`${name}: "zoom" vai de 8 a ${CROPS[1] - 1}`)
  }
  scenes.push({ ...s, video, file, start })
}
if (problems.length) stop('Corrija antes de continuar:\n- ' + problems.join('\n- '))
if (waiting.length) console.log('Ficam de fora por enquanto:\n- ' + waiting.join('\n- '))
if (!scenes.length) stop('Nenhuma cena pronta.')

rmSync(OUT, { recursive: true, force: true })

/** From the content, so that the same scene keeps its id and a new cut gets another. */
const idOf = (files, extra) => {
  const hash = createHash('sha256')
  for (const f of files) hash.update(readFileSync(f))
  return hash.update(String(extra)).digest('hex').slice(0, 16)
}

async function pictures(s) {
  const files = await fetchStills(s, join(DIR, '.stills', s.imdb ?? `tvmaze-${s.tvmaze}`))
  s.id = idOf(files, 'stills')
  s.parts = ['1.jpg', '2.jpg', '3.jpg']
  mkdirSync(join(OUT, s.id), { recursive: true })
  for (const [i, name] of s.parts.entries()) {
    const to = join(OUT, s.id, name)
    // TMDB does not allow changed versions of its pictures, and already sends this size.
    if (!s.episodes) copyFileSync(files[i], to)
    else await run('ffmpeg', ['-v', 'error', '-y', '-i', files[i], '-map_metadata', '-1', '-vf', "scale='min(1280,iw)':-2", '-frames:v', '1', '-q:v', '4', to])
  }
}

/** From a detail to the whole picture. Cropped here and not on the page, where the rest would already be there to peek at. */
async function crops(s) {
  const file = await fetchShot(s.shot, join(DIR, '.shots'))
  const widths = [s.zoom ?? CROPS[0], CROPS[1], 100]
  s.id = idOf([file], `${s.focus} ${widths}`)
  s.parts = ['1.jpg', '2.jpg', '3.jpg']
  mkdirSync(join(OUT, s.id), { recursive: true })
  for (const [i, name] of s.parts.entries()) {
    const part = widths[i] / 100
    // Centred on the focus, but never past the edges.
    const at = (side, n) => `clip(${side}*${s.focus[n] / 100}-${side}*${part}/2,0,${side}*${1 - part})`
    const crop = `crop=iw*${part}:ih*${part}:'${at('iw', 0)}':'${at('ih', 1)}'`
    await run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-map_metadata', '-1', '-vf', `${crop},scale=1280:-2:flags=lanczos`, '-frames:v', '1', '-q:v', '4', join(OUT, s.id, name)])
  }
}

/** Without one, the reveal shows the last picture. */
async function poster(s) {
  const file = await fetchPoster(s, join(DIR, '.stills', s.imdb)).catch((e) => console.log(`${s.title}: sem cartaz, ${e.message}`))
  if (!file) return
  const to = join(OUT, s.id, 'poster.jpg')
  if (s.episodes) await run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-map_metadata', '-1', '-vf', "scale='min(500,iw)':-2", '-frames:v', '1', '-q:v', '4', to])
  else copyFileSync(file, to)
  s.parts.push('poster.jpg')
  s.poster = true
}

async function cut(s) {
  const { file, start } = s
  const id = (s.id = idOf([file], `${start} ${CLUES} ${MAX}`))
  s.parts = ['1.mp4', '2.mp4', '3.mp4', '4.mp4']
  const to = (name) => join(OUT, id, name)
  mkdirSync(join(OUT, id), { recursive: true })
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])
  const left = Number(stdout) - start
  if (left < CLUES.at(-1) - 0.1) throw new Error(`precisa de ${CLUES.at(-1)} segundos depois do início`)
  s.length = Math.min(MAX, Math.floor(left * 10) / 10)
  const from = ['-v', 'error', '-y', '-ss', String(start), '-i', file]
  const small = 'scale=854:480:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1'
  // Titles and tags inside the file would give the answer away.
  const clean = ['-map', '0:v:0', '-map_metadata', '-1', '-map_chapters', '-1']
  for (const [i, length] of [...CLUES, s.length].entries()) {
    await run('ffmpeg', [
      ...from, ...clean, '-t', String(length), '-vf', small + ',fps=24,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-movflags', '+faststart', to(s.parts[i]),
    ])
  }
}

try {
  let done = 0
  const make = async (s, how) => {
    await how(s).then(() => s.emojis && s.imdb && poster(s)).catch((e) => {
      throw e.code === 'ENOENT' ? e : new Error(`${s.title}: ${e.message}`)
    })
    console.log(`[${++done}/${scenes.length}] ${s.title}`)
  }
  const all = (list, how, atOnce) => Promise.all(Array.from({ length: atOnce }, async () => {
    for (let s; (s = list.shift()); ) await make(s, how)
  }))
  // Pictures of films and series mostly wait for the network. For videos ffmpeg already uses every core, so one at a time.
  const stills = scenes.filter((s) => !s.video)
  await Promise.all([
    all(stills.filter((s) => !s.shot), pictures, 3),
    all(stills.filter((s) => s.shot), crops, Math.min(4, availableParallelism())),
  ])
  for (const s of scenes) if (s.video) await make(s, cut)
} catch (e) {
  stop(e.code === 'ENOENT' ? 'Instale o ffmpeg: https://ffmpeg.org/download.html' : `Parou aqui: ${e.message}`)
}

const pack = scenes.map(({ id, title, wrong, shot, anime, video, length, explanation, aliases, emojis, poster }) => ({ id, title, wrong, game: shot ? true : undefined, anime: anime ? true : undefined, stills: !video, length, explanation, aliases, emojis, poster }))
writeFileSync(join(OUT, 'pack.json'), JSON.stringify(pack))

function upload(entries) {
  const filename = join(OUT, 'upload.json')
  writeFileSync(filename, JSON.stringify(entries))
  const { status } = spawnSync(
    process.execPath,
    ['node_modules/wrangler/bin/wrangler.js', 'r2', 'bulk', 'put', BUCKET, '--filename', filename, remote ? '--remote' : '--local'],
    { stdio: 'inherit' },
  )
  if (status) stop('O envio falhou.')
}
// The list goes last: a game never draws a scene whose files are not there yet.
upload(scenes.flatMap(({ id, parts }) => parts.map((f) => ({ key: `${id}/${f}`, file: join(OUT, id, f) }))))
upload([{ key: 'pack.json', file: join(OUT, 'pack.json') }])
console.log(`${scenes.length} cenas ${remote ? 'no ar' : 'prontas para testar'}.`)
