/**
 * Turns the videos listed in scenes/list.json into the pack the "cena" mode plays, and uploads it.
 *
 *   pnpm run scenes            to the simulated bucket that `pnpm run dev:api` uses
 *   pnpm run scenes --remote   to the real one, for everybody who opens the site
 */
import { execFile, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)
const DIR = 'scenes'
const OUT = join(DIR, '.pack')
const BUCKET = 'cuebit-scenes'
const SECONDS = 4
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
  if (!s.file || !existsSync(file)) {
    waiting.push(`${name}: falta ${s.file ?? 'o nome do arquivo'}`)
    continue
  }
  const start = seconds(s.start)
  if (!Number.isFinite(start) || start < 0) problems.push(`${name}: "start" deve ser como 12 ou "1:02"`)
  if (!s.title || !Array.isArray(s.wrong) || new Set([s.title, ...s.wrong]).size !== 4 || s.wrong.length !== 3)
    problems.push(`${name}: precisa de "title" e de três alternativas diferentes em "wrong"`)
  // From the content, so that the same scene keeps its id and a new cut gets another.
  const id = createHash('sha256').update(readFileSync(file)).update(String(start)).digest('hex').slice(0, 16)
  scenes.push({ ...s, id, file, start })
}
if (problems.length) stop('Corrija antes de continuar:\n- ' + problems.join('\n- '))
if (waiting.length) console.log('Ainda sem vídeo, ficam de fora:\n- ' + waiting.join('\n- '))
if (!scenes.length) stop('Nenhuma cena pronta.')

rmSync(OUT, { recursive: true, force: true })

async function cut({ id, file, start, title }) {
  const to = (name) => join(OUT, id, name)
  mkdirSync(join(OUT, id), { recursive: true })
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])
  if (Number(stdout) - start < SECONDS - 0.1) throw new Error(`${title}: precisa de ${SECONDS} segundos depois do início`)
  const from = ['-v', 'error', '-y', '-ss', String(start), '-i', file]
  const small = 'scale=854:480:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1'
  // Titles and tags inside the file would give the answer away.
  const clean = ['-map', '0:v:0', '-map_metadata', '-1', '-map_chapters', '-1']
  await run('ffmpeg', [...from, ...clean, '-frames:v', '1', '-vf', small, '-q:v', '4', to('1.jpg')])
  for (const [name, length] of [['2.mp4', 2], ['3.mp4', SECONDS]]) {
    await run('ffmpeg', [
      ...from, ...clean, '-t', String(length), '-vf', small + ',fps=24,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-movflags', '+faststart', to(name),
    ])
  }
}

try {
  // ffmpeg already uses every core, so one scene at a time.
  for (const [i, s] of scenes.entries()) {
    console.log(`[${i + 1}/${scenes.length}] ${s.title}`)
    await cut(s)
  }
} catch (e) {
  stop(e.code === 'ENOENT' ? 'Instale o ffmpeg: https://ffmpeg.org/download.html' : e.message)
}

const pack = scenes.map(({ id, title, wrong, explanation, aliases }) => ({ id, title, wrong, explanation, aliases }))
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
upload(scenes.flatMap(({ id }) => ['1.jpg', '2.mp4', '3.mp4'].map((f) => ({ key: `${id}/${f}`, file: join(OUT, id, f) }))))
upload([{ key: 'pack.json', file: join(OUT, 'pack.json') }])
console.log(`${scenes.length} cenas ${remote ? 'no ar' : 'prontas para testar'}.`)
