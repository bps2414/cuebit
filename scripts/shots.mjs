/**
 * Downloads the screenshots IGDB has of some games, to choose one of each for scenes/list.json.
 *
 *   pnpm run shots hollow-knight stardew-valley
 *
 * The names are the last part of the game's address on igdb.com. Each picture is saved as
 * scenes/.shots/<game>/<shot>.jpg, and <shot> is what goes in the list.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { download, shotUrl } from './stills.mjs'

const { TWITCH_ID, TWITCH_SECRET } = process.env
const slugs = process.argv.slice(2)
const stop = (msg) => {
  console.error(msg)
  process.exit(1)
}
if (!TWITCH_ID || !TWITCH_SECRET) stop('Faltam TWITCH_ID e TWITCH_SECRET no .env. Veja docs/scenes.md.')
if (!slugs.length || slugs.some((s) => !/^[\w-]+$/.test(s))) stop('Diga os jogos como no endereço do igdb.com: pnpm run shots hollow-knight')

async function post(url, options) {
  const res = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(20_000), ...options })
  if (!res.ok) stop(`${new URL(url).host} respondeu ${res.status}`)
  return res.json()
}

const { access_token } = await post('https://id.twitch.tv/oauth2/token', {
  body: new URLSearchParams({ client_id: TWITCH_ID, client_secret: TWITCH_SECRET, grant_type: 'client_credentials' }),
})
const games = await post('https://api.igdb.com/v4/games', {
  headers: { 'client-id': TWITCH_ID, authorization: `Bearer ${access_token}` },
  body: `fields name,slug,screenshots.image_id; where slug = (${slugs.map((s) => `"${s}"`).join(',')}); limit 500;`,
})

const waiting = []
for (const slug of slugs) {
  const game = games.find((g) => g.slug === slug)
  if (!game?.screenshots) {
    console.log(`${slug}: ${game ? 'sem capturas' : 'não achei no IGDB'}`)
    continue
  }
  const dir = join('scenes', '.shots', slug)
  mkdirSync(dir, { recursive: true })
  for (const { image_id } of game.screenshots) {
    const file = join(dir, `${image_id}.jpg`)
    if (!existsSync(file)) waiting.push({ image_id, file })
  }
  console.log(`${game.name}: ${game.screenshots.length} capturas em ${dir}`)
}
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let next; (next = waiting.shift()); ) writeFileSync(next.file, await download(shotUrl(next.image_id)))
}))
