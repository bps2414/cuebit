const ENDPOINT = 'https://music.youtube.com/youtubei/v1/browse?prettyPrint=false'
const CONTEXT = { client: { clientName: 'WEB_REMIX', clientVersion: '1.20261201.01.00', hl: 'pt', gl: 'BR' } }
const MAX_PAGES = 6

export interface YtTrack {
  vid: string
  title: string
  artist: string
  seconds: number
}
export interface YtPlaylist {
  title: string
  tracks: YtTrack[]
  truncated: boolean
}

export function parsePlaylistId(input: string): { id: string } | { error: string } {
  const text = input.trim()
  let id = text.match(/[?&]list=([\w-]+)/)?.[1] ?? text.match(/\/browse\/VL([\w-]+)/)?.[1]
  if (!id && /^[\w-]{12,60}$/.test(text)) id = text.replace(/^VL/, '')
  if (!id) {
    return /youtu/.test(text)
      ? { error: 'Esse link é de um vídeo só. Abra a playlist e copie o link dela.' }
      : { error: 'Não achei uma playlist do YouTube ou do Spotify nesse link.' }
  }
  if (/^(LL|LM|WL)$/.test(id)) return { error: 'Curtidas e "Assistir mais tarde" são privadas. Use uma playlist pública ou não listada.' }
  if (/^RD(?!CLAK)/.test(id)) return { error: 'Mix automático muda pra cada pessoa. Use uma playlist salva.' }
  if (id.length < 12 || id.length > 60) return { error: 'Esse link de playlist parece incompleto.' }
  return { id }
}

// The response is deeply nested and shifts often, so look nodes up by key instead of by path.
function find(node: unknown, key: string, out: any[] = []): any[] {
  if (Array.isArray(node)) for (const v of node) find(v, key, out)
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === key) out.push(v)
      find(v, key, out)
    }
  }
  return out
}

const runs = (column: any): string =>
  (column?.musicResponsiveListItemFlexColumnRenderer?.text?.runs ?? []).map((r: any) => r.text).join('')

function parseTracks(node: unknown): YtTrack[] {
  const tracks: YtTrack[] = []
  for (const item of find(node, 'musicResponsiveListItemRenderer')) {
    const vid = item.playlistItemData?.videoId
    const title = runs(item.flexColumns?.[0])
    if (!vid || !title) continue
    if (find(item, 'musicVideoType')[0] === 'MUSIC_VIDEO_TYPE_PODCAST_EPISODE') continue
    const time: string = find(item.fixedColumns, 'text')[0]?.runs?.[0]?.text ?? ''
    const seconds = time.split(':').reduce((sum, part) => sum * 60 + (Number(part) || 0), 0)
    tracks.push({ vid, title, artist: runs(item.flexColumns?.[1]), seconds })
  }
  return tracks
}

async function browse(body: object): Promise<any> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://music.youtube.com',
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36',
    },
    body: JSON.stringify({ context: CONTEXT, ...body }),
    signal: AbortSignal.timeout(12_000),
  })
  if (!res.ok && res.status !== 400 && res.status !== 404) throw new Error(`youtube ${res.status}`)
  return res.json()
}

/** Returns null when the playlist does not exist or is private. */
export async function fetchPlaylist(id: string): Promise<YtPlaylist | null> {
  let page = await browse({ browseId: `VL${id}` })
  // Restrict to the playlist shelf so "suggested songs" never leak into the quiz.
  let node = find(page, 'musicPlaylistShelfRenderer')[0] ?? page
  const seen = new Map<string, YtTrack>()
  let token: string | undefined
  for (let n = 1; ; n++) {
    for (const t of parseTracks(node)) if (!seen.has(t.vid)) seen.set(t.vid, t)
    token = find(node, 'continuationCommand')[0]?.token
    if (!token || n >= MAX_PAGES) break
    node = await browse({ continuation: token })
  }
  if (!seen.size) return null
  const header = find(page, 'musicResponsiveHeaderRenderer')[0]
  return { title: header?.title?.runs?.[0]?.text ?? 'Playlist', tracks: [...seen.values()], truncated: !!token }
}
