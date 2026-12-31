/**
 * Pictures of films (TMDB), series and anime (TVmaze) and video games (IGDB) for entries of scenes/list.json that have no video.
 * All are official public APIs. Their terms ask for the credits in src/lib/ModePicker.svelte.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

try {
  process.loadEnvFile('.env')
} catch {
  // No .env: only films, and looking for shots of games, need keys.
}
const KEY = process.env.TMDB_KEY?.trim()
export const canFetchFilms = !!KEY

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

async function get(url, headers = {}) {
  for (let tries = 0; ; tries++) {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) }).catch(() => null)
    if (res?.ok) return res
    // TVmaze allows about 20 calls every 10 seconds, and a connection may drop.
    if ((res && res.status !== 429) || tries === 4) throw new Error(`${new URL(url).host} ${res ? 'respondeu ' + res.status : 'não respondeu'}`)
    await wait(3000)
  }
}

export const download = async (url) => Buffer.from(await (await get(url)).arrayBuffer())
export const shotUrl = (shot) => `https://images.igdb.com/igdb/image/upload/t_1080p/${shot}.jpg`

/** The one picture of a game, which scenes.mjs crops. */
export async function fetchShot(shot, dir) {
  const file = join(dir, `${shot}.jpg`)
  if (!existsSync(file)) {
    mkdirSync(dir, { recursive: true })
    writeFileSync(file, await download(shotUrl(shot)))
  }
  return file
}

const tmdb = async (path) => {
  const url = new URL('https://api.themoviedb.org/3' + path)
  // TMDB gives two kinds of key: a short one for the address and a long token for the header.
  const token = KEY.length > 40
  if (!token) url.searchParams.set('api_key', KEY)
  return (await get(url, token ? { authorization: `Bearer ${KEY}` } : {})).json()
}

async function film({ imdb, pictures }) {
  const found = (await tmdb(`/find/${imdb}?external_source=imdb_id`)).movie_results?.[0]
  if (!found) throw new Error('o TMDB não achou esse filme')
  // "null" means no writing on the picture, so the title is not on it.
  const { backdrops } = await tmdb(`/movie/${found.id}/images?include_image_language=null`)
  const paths = pictures ?? backdrops.slice(0, 3).map((b) => b.file_path)
  return {
    names: [found.title, found.original_title],
    urls: paths.map((p) => `https://image.tmdb.org/t/p/w1280${p}`),
  }
}

async function series({ imdb, tvmaze, episodes }) {
  const id = tvmaze ?? (await (await get(`https://api.tvmaze.com/lookup/shows?imdb=${imdb}`)).json()).id
  const all = await (await get(`https://api.tvmaze.com/shows/${id}/episodes`)).json()
  const urls = episodes.map((code) => {
    const found = all.find((e) => `${e.season}x${e.number}` === code)
    if (!found?.image) throw new Error(`o TVmaze não tem imagem do episódio ${code}`)
    return found.image.original
  })
  return { urls }
}

/** The poster for the reveal of the emoji mode, or null when there is none. */
export async function fetchPoster({ imdb, episodes }, dir) {
  const file = join(dir, 'poster.jpg')
  if (existsSync(file)) return file
  let url
  if (episodes) url = (await (await get(`https://api.tvmaze.com/lookup/shows?imdb=${imdb}`)).json()).image?.original
  else if (canFetchFilms) {
    const path = (await tmdb(`/find/${imdb}?external_source=imdb_id&language=pt-BR`)).movie_results?.[0]?.poster_path
    url = path && `https://image.tmdb.org/t/p/w500${path}`
  }
  if (!url) return null
  const poster = await download(url)
  mkdirSync(dir, { recursive: true })
  writeFileSync(file, poster)
  return file
}

/** Asks and downloads once; the folder is the cache. Changing the choice in the list brings new pictures. */
export async function fetchStills(entry, dir) {
  const files = [1, 2, 3].map((n) => join(dir, `${n}.jpg`))
  const from = join(dir, 'from.json')
  const choice = JSON.stringify(entry.episodes ?? entry.pictures ?? 'first')
  let saved = existsSync(from) && files.every((f) => existsSync(f)) ? JSON.parse(readFileSync(from, 'utf8')) : null
  if (saved?.choice !== choice) {
    const { urls, names = [] } = await (entry.episodes ? series(entry) : film(entry))
    if (urls.length !== 3) throw new Error('precisa de três imagens')
    mkdirSync(dir, { recursive: true })
    await Promise.all(urls.map(async (url, i) => writeFileSync(files[i], await download(url))))
    saved = { choice, names }
    writeFileSync(from, JSON.stringify(saved))
  }
  // Film pictures go out untouched, and some carry a caption with the title inside the file.
  const hidden = saved.names.map((n) => n.toLowerCase().replace(/^the /, '')).filter((n) => n.length > 4)
  for (const [i, f] of files.entries()) {
    const inside = readFileSync(f, 'latin1').toLowerCase()
    if (hidden.some((n) => inside.includes(n))) throw new Error(`a imagem ${i + 1} traz o título dentro do arquivo, escolha outra em "pictures"`)
  }
  return files
}
