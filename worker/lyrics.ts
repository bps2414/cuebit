import { lyricKey, type LyricEntry } from '../shared/lyrics.ts'
import { shuffle } from '../shared/random.ts'

export function lyricDraw(entries: LyricEntry[], hard: boolean, previous: Map<string, string>) {
  const passages = new Map<string, string[]>()
  for (const entry of entries) {
    const blocks = entry.blocks.filter((lines) => lines.length >= (hard ? 2 : 4))
    const key = lyricKey(entry)
    const choices = blocks.flatMap((block) => {
      const min = hard ? 2 : 4
      return block.slice(min - 1).map((_, start) => block.slice(start, start + min + 1))
    })
    const fresh = choices.filter((lines) => lines[0] !== previous.get(key))
    const picked = shuffle(fresh.length ? fresh : choices)[0]
    if (picked) passages.set(key, picked)
  }
  return passages
}
