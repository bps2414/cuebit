import type { Collection, Parsed, Source } from './types.ts'

const HEADERS = {
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36',
}
const PREFIX = /^spotify-(playlist|album)-(\w{22})$/

const isSpotifyId = (id: string) => PREFIX.test(id)

/** Turns any Spotify link into an id such as spotify-playlist-37i9…; null when the text is not about Spotify. */
async function parseSpotify(input: string): Promise<Parsed | null> {
  let text = input.trim()
  if (isSpotifyId(text)) return { id: text }
  const short = text.match(/https?:\/\/(?:spotify\.link|spoti\.fi|spotify\.app\.link)\/[\w-]+/)?.[0]
  if (short) {
    const res = await fetch(short, { headers: HEADERS, signal: AbortSignal.timeout(8000) }).catch(() => null)
    if (res) text = `${res.url} ${/spotify\.com\/.*(playlist|album)\//.test(res.url) ? '' : await res.text()}`
  } else if (!/open\.spotify\.com|^spotify:/.test(text)) return null
  const found = text.match(/(playlist|album)[/:](\w{22})/)
  if (found) return { id: `spotify-${found[1]}-${found[2]}` }
  return {
    error: /collection|liked/.test(text)
      ? 'Suas músicas curtidas são privadas. Junte elas numa playlist pública e mande o link.'
      : 'Esse link do Spotify não é de playlist nem de álbum.',
  }
}

/** Reads the public embed page, which lists up to 100 songs without a login. Null when missing or private. */
async function fetchSpotify(id: string): Promise<Collection | null> {
  const [, kind, key] = id.match(PREFIX)!
  const res = await fetch(`https://open.spotify.com/embed/${kind}/${key}`, { headers: HEADERS, signal: AbortSignal.timeout(12_000) })
  if (!res.ok && res.status !== 404) throw new Error(`spotify ${res.status}`)
  const json = (await res.text()).match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)?.[1]
  if (!json) throw new Error('spotify: page changed')
  const page = JSON.parse(json)?.props?.pageProps
  const entity = page?.state?.data?.entity
  if (!entity?.trackList?.length) return null
  const tracks = entity.trackList
    .filter((t: any) => t.uri?.startsWith('spotify:track:') && t.title)
    .map((t: any) => ({ vid: t.uri.slice(14), title: t.title, artist: t.subtitle ?? '', seconds: Math.round((t.duration ?? 0) / 1000) }))
  return { title: entity.name ?? entity.title ?? 'Playlist', tracks, truncated: kind === 'playlist' && entity.trackList.length >= 100 }
}

export const spotify: Source = {
  name: 'Spotify',
  owns: isSpotifyId,
  parse: parseSpotify,
  fetch: fetchSpotify,
}
