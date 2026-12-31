import { categoryOf, MODE_IDS, type ModeId } from '../../shared/modes.ts'

export const topics: Record<string, { hue: number; path: string }> = {
  Música: { hue: 277, path: 'M9 17V6l11-3v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0M20 15a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0' },
  'Filmes e séries': { hue: 32, path: 'M3 10h18v10H3zM3 10 2 6l18-4 1 4ZM7 5l4 3m3-4 4 3M11 13l4 2-4 2Z' },
}

export function topicModes(category: string): ModeId[] {
  return MODE_IDS.filter((id) => categoryOf(id) === category)
}

export const topicOf = (id: ModeId) => topics[categoryOf(id)]!
