import { norm } from './norm.ts'
import { shuffle } from './random.ts'

/** Only short passages leave the importer's device. The last line is reserved for a hint. */
export interface LyricEntry {
  artist: string
  title: string
  blocks: string[][]
}

export const LYRIC_BYTES = 64_000
export const lyricKey = (song: { artist: string; title: string }) => norm(song.artist) + '|' + norm(song.title)

const filler = /^(?:a+h*|o+h*|u+h*|la+|na+|hey+|yeah+|woo+|hum+|mm+|instrumental|intro|outro|refrao|chorus)$/

function usable(line: string, title: string) {
  if (!line || line.length > 100 || /[\r\n[\]]/.test(line)) return false
  const words = norm(line.replace(/[()]/g, ' '))
  if (!words || (' ' + words + ' ').includes(' ' + title + ' ')) return false
  return words.split(' ').some((word) => !filler.test(word))
}

export function readLyrics(name: string, text: string): LyricEntry | null {
  const parts = name.replace(/\.(?:txt|lrc)$/i, '').split(/\s+[-–—]\s+/)
  const fileArtist = parts.shift()
  const artist = (text.match(/^[ \t]*\[ar:([^\]\r\n]+)\]/im)?.[1] ?? fileArtist ?? '').trim()
  const title = (text.match(/^[ \t]*\[ti:([^\]\r\n]+)\]/im)?.[1] ?? parts.join(' - ')).trim()
  if (!norm(artist) || !norm(title) || artist.length > 150 || title.length > 150) return null

  const key = norm(title)
  const candidates: { lines: string[]; chorus: boolean }[] = []
  const seen = new Set<string>()
  let run: string[] = []
  let chorus = false
  for (const raw of text.split(/\r\n?|\n/)) {
    if (raw.length > 300) {
      run = []
      continue
    }
    const line = raw.replace(/\[[^\]]*\]|<\d+:\d+(?:\.\d+)?>/g, '').trim()
    if (!usable(line, key)) {
      run = []
      if (/\[[a-zÀ-ÿ]+/i.test(raw)) chorus = /\[(?:chorus|refrão|refrao|hook)/i.test(raw)
      continue
    }
    const repeated = seen.has(norm(line))
    seen.add(norm(line))
    const previous = run.findIndex((verse) => norm(verse) === norm(line))
    if (previous >= 0) run = run.slice(previous + 1)
    run.push(line)
    if (run.length > 5) run.shift()
    if (run.length < 2) continue
    candidates.push({ lines: [...run], chorus: chorus || repeated })
  }
  // Prefer passages usable on both levels. Avoid repeated sections, especially on hard.
  const ranked = shuffle(candidates).sort((a, b) => Number(b.lines.length >= 4) - Number(a.lines.length >= 4) || Number(a.chorus) - Number(b.chorus))
  const first = ranked[0]
  if (!first) return null
  const other = ranked.find((c) => c.lines[0] !== first.lines[0] && !c.chorus && c.lines.length >= Math.min(first.lines.length, 4))
  return { artist, title, blocks: other ? [first.lines, other.lines] : [first.lines] }
}

/** Validate the wire format on both entry points. Never keep arbitrary extra fields. */
export function cleanLyrics(input: unknown): LyricEntry[] | null {
  if (!Array.isArray(input) || input.length > 200) return null
  const entries = new Map<string, LyricEntry>()
  for (const item of input) {
    const { artist, title, blocks } = item ?? {}
    if (typeof artist !== 'string' || typeof title !== 'string' || artist.length > 150 || title.length > 150 || !norm(artist) || !norm(title)) return null
    if (!Array.isArray(blocks) || !blocks.length || blocks.length > 2) return null
    for (const lines of blocks) {
      if (!Array.isArray(lines) || lines.length < 2 || lines.length > 5) return null
      if (!lines.every((line) => typeof line === 'string' && usable(line, norm(title))) || new Set(lines.map(norm)).size !== lines.length) return null
    }
    entries.set(lyricKey(item), { artist, title, blocks })
  }
  const result = [...entries.values()]
  if (result.length > 100 || new TextEncoder().encode(JSON.stringify(result)).length > LYRIC_BYTES) return null
  return result
}
