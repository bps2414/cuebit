import type { SourceTrack } from './sources/types.ts'

export interface Match {
  dz: number
  title: string
  artist: string
  cover: string
}
export class QuotaError extends Error {}

async function deezer(path: string): Promise<any> {
  const res = await fetch(`https://api.deezer.com/${path}`, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new QuotaError(`deezer ${res.status}`)
  const body: any = await res.json()
  if (body.error?.code === 4) throw new QuotaError('deezer quota')
  return body
}

export const norm = (s: string) => {
  const base = s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const words = (t: string) => t.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const short = words(base.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\s(feat|ft|part)\b.*/, ''))
  return short || words(base)
}

const JUNK =
  /\b(official|oficial|(video ?)?clip[es]?|videoclipe|(music|lyrics?) video|video( original)?|lyrics?|letra|legendado|traducao|visualizer|hd|hq|4k|sped ?up|speed ?up|speed(ed)?|slowed|reverb|tiktok|tik tok|version|versao|audios?|closed captioned|performance edit|com letra)\b/g

/** Lowercase, no accents, no brackets and none of the words uploaders pad titles with. */
const strip = (s: string) => {
  const base = s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const bare = base.replace(/\([^)]*\)|\[[^\]]*\]|\{[^}]*\}/g, ' ').replace(/\s(feat|ft|part)\b.*/, '')
  const words = (t: string) => t.replace(JUNK, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  return words(bare) || words(base)
}
const cleanArtist = (s: string) =>
  strip(s.replace(/ - topic$|vevo$/i, '').split(/,| & | e | x | feat\.? | ft\.? /i)[0]!)

function similarity(a: string, b: string) {
  if (a === b) return 1
  const x = new Set(a.split(' '))
  const y = new Set(b.split(' '))
  let shared = 0
  for (const w of x) if (y.has(w)) shared++
  return (2 * shared) / (x.size + y.size)
}

/** Whole-word containment of the second in the first. */
const holds = (a: string, b: string) => !!a && !!b && ` ${a} `.includes(` ${b} `)
const overlap = (a: string, b: string) => holds(a, b) || holds(b, a)

const VERSION = /karaoke|tribute|made famous|instrumental|cover|8.?bit|lullaby/i
/** Deezer popularity above which a bare title is safely "the" song. */
const FAMOUS = 550_000

/** What the player reads: no "feat.", "Remaster" or "Sped Up" tails. */
const tidy = (s: string) =>
  s
    .replace(/\s*[([](feat|ft|part|with|com)\b[^)\]]*[)\]]/gi, '')
    .replace(/\s*[-–(\[]+\s*(\d{4}\s*)?(digital(ly)?\s*)?remaster(ed)?\b.*$/i, '')
    .replace(/\s*[-–(\[]*\s*\b(sped ?up|speed ?up|slowed)\b.*$/i, '')
    .trim() || s

export async function match(t: SourceTrack): Promise<{ hit: Match | null; calls: number }> {
  const parts = t.title.split(/\s[-–—]\s|\s*(?:\/\/|\|+)\s*|,\s/).map(strip).filter(Boolean)
  const whole = strip(t.title.replace(/[|/]+/g, ' '))
  const uploader = cleanArtist(t.artist)
  // Titles arrive as "Song", "Artist - Song" or "Song - Artist", often from a channel that is not the artist.
  const queries = [...new Set([parts.length > 1 ? whole : `${uploader} ${whole}`.trim(), whole, parts[0] ?? ''])].filter(Boolean)
  const everything = `${strip(t.title.replace(/[()[\]{}|/]+/g, ' '))} ${strip(t.artist)}`

  let calls = 0
  for (const query of queries) {
    calls++
    const { data } = await deezer(`search?limit=15&q=${encodeURIComponent(query)}`)
    let best: { score: number; d: any } | null = null
    for (const d of data ?? []) {
      if (!d.preview || !d.album?.md5_image) continue
      const title = strip(d.title)
      const artist = strip(d.artist.name)
      if (!title || !artist) continue
      const drift = t.seconds ? Math.abs(d.duration - t.seconds) : 99
      const titleScore = Math.max(...[whole, ...parts].map((p) => similarity(title, p)), holds(everything, title) ? 0.8 : 0)
      if (titleScore < 0.65) continue
      const artistOk = holds(everything, artist) || overlap(artist, uploader) || (parts.length > 1 && parts.some((p) => overlap(artist, p)))
      const exact = whole === title || (parts.length > 1 && parts[0] === title)
      if (!artistOk && !(exact && (d.rank >= FAMOUS || (drift <= 3 && title.length >= 6)))) continue
      let score = titleScore + (artistOk ? 0.5 : 0) + (drift <= 4 ? 0.3 : drift <= 15 ? 0.1 : 0) + d.rank / 5_000_000
      if (VERSION.test(`${d.title} ${d.artist.name}`) && !VERSION.test(t.title)) score -= 1
      if (score > 0.6 && (!best || score > best.score)) best = { score, d }
    }
    if (best) {
      const { d } = best
      return { hit: { dz: d.id, title: tidy(String(d.title_short || d.title)), artist: d.artist.name, cover: d.album.md5_image }, calls }
    }
  }
  return { hit: null, calls }
}

/** Preview links expire in about 15 minutes, so they are read right before each round. */
export async function freshPreview(dz: number): Promise<string | null> {
  for (let attempt = 0; ; attempt++) {
    try {
      return (await deezer(`track/${dz}`)).preview || null
    } catch (e) {
      // Null means "this song has no preview"; an outage must not look like that.
      if (attempt === 2) throw e
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)))
    }
  }
}

const VERSION_TAG = /\b(live|ao vivo|remix|mix|version|versao|remaster(ed)?|edit|acoustic|acustico|feat|ft|from|deluxe)\b/

/** Every way someone could reasonably write a title, e.g. with, without or only the words in brackets. */
function titleForms(title: string): string[] {
  const flat = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '')
  const inner = [...title.matchAll(/[([]([^)\]]{4,})[)\]]/g)].map((m) => m[1]!).filter((s) => !VERSION_TAG.test(s.toLowerCase()))
  return [...new Set([norm(title), title, ...title.split(/\s\/\s/).map(norm), ...inner].map(flat))].filter(Boolean)
}

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]!
}

/** Forgives typos and accents, not a different song. */
export function guessMatches(guess: string, title: string) {
  const guesses = titleForms(guess)
  return titleForms(title).some((t) => guesses.some((g) => distance(g, t) <= Math.floor(t.length / 6)))
}
