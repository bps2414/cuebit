import { norm } from './deezer.ts'
import { shuffle } from '../shared/random.ts'

interface Result {
  trackName: string
  artistName: string
  instrumental: boolean
  plainLyrics: string | null
  syncedLyrics: string | null
}

const filler = /^(?:a+h*|o+h*|u+h*|la+|na+|hey+|yeah+|woo+|hum+|mm+|instrumental|intro|outro|refrao|chorus)$/

/** Keep consecutive lines, including one private line for the hint. */
function excerpt(text: string, title: string, hard: boolean) {
  const min = hard ? 2 : 4
  const candidates: { lines: string[]; chorus: boolean }[] = []
  const seen = new Set<string>()
  let run: string[] = []
  let chorus = false
  for (const raw of text.slice(0, 24000).split(/\r\n?|\n/)) {
    if (raw.length > 300) {
      run = []
      continue
    }
    if (/\[[a-zÀ-ÿ]+/i.test(raw)) chorus = /\[(?:chorus|refrão|refrao|hook)/i.test(raw)
    const line = raw.replace(/\[[^\]]*\]|<\d+:\d+(?:\.\d+)?>/g, '').trim()
    const words = norm(line.replace(/[()]/g, ' '))
    if (!words || line.length > 100 || (' ' + words + ' ').includes(' ' + title + ' ') || words.split(' ').every((w) => filler.test(w))) {
      run = []
      continue
    }
    const repeated = seen.has(words)
    seen.add(words)
    const previous = run.findIndex((v) => norm(v) === words)
    if (previous >= 0) run = run.slice(previous + 1)
    run.push(line)
    if (run.length > min + 1) run.shift()
    if (run.length >= min) candidates.push({ lines: [...run], chorus: chorus || repeated })
  }
  const verse = hard ? candidates.filter((c) => !c.chorus) : []
  return shuffle(verse.length ? verse : candidates)[0]?.lines
}

let retryAt = 0

/** One text lookup per candidate, shared by everyone in the room. Discard full lyrics immediately. */
export async function findVerses(track: { title: string; artist: string }, hard: boolean) {
  if (Date.now() < retryAt) throw new Error('LRCLIB rate limit')
  const query = new URLSearchParams({ track_name: track.title, artist_name: track.artist })
  const response = await fetch('https://lrclib.net/api/search?' + query, {
    headers: { 'User-Agent': 'Cuebit/1.0 (https://cuebit.pages.dev)' },
    signal: AbortSignal.timeout(4000),
  })
  if (response.status === 429) retryAt = Date.now() + (Number(response.headers.get('Retry-After')) || 60) * 1000
  if (response.status === 404) return
  if (!response.ok) throw new Error('LRCLIB ' + response.status)
  const results = await response.json<Result[]>()
  const title = norm(track.title)
  const artist = norm(track.artist)
  for (const item of results) {
    if (item.instrumental || !item.trackName || !item.artistName || norm(item.trackName) !== title || norm(item.artistName) !== artist) continue
    const text = item.plainLyrics?.trim() || item.syncedLyrics
    if (!text) continue
    const lines = excerpt(text, title, hard)
    if (lines) return lines
  }
}
