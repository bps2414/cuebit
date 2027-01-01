import { categoryOf, MODE_IDS, type ModeId } from '../../shared/modes.ts'

export const topics: Record<string, { hue: number; path: string }> = {
  Música: { hue: 277, path: 'M9 17V6l11-3v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0M20 15a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0' },
  'Filmes e séries': { hue: 32, path: 'M3 10h18v10H3zM3 10 2 6l18-4 1 4ZM7 5l4 3m3-4 4 3M11 13l4 2-4 2Z' },
  Jogos: { hue: 206, path: 'M7 5h10q3 0 4 6l1 6q0 5-5 1l-2-2H9l-2 2q-5 4-5-1l1-6q1-6 4-6ZM6 10h4M8 8v4m7-1h.1m2.9-2h.1' },
  Anime: { hue: 338, path: 'M4 13 2 8l4 1 0-5 4 3 2-5 2 5 4-3 0 5 4-1-2 5M5 12q0 9 7 9t7-9l-4-2-3 2-3-2ZM9 15v1m6-1v1' },
  'Conhecimento geral': { hue: 148, path: 'M9 17q0-2-2-4a7 7 0 1 1 10 0q-2 2-2 4ZM9 17h6M10 21h4M12 17v-5m-2-2 2 2 2-2' },
}

export function topicModes(category: string): ModeId[] {
  return MODE_IDS.filter((id) => categoryOf(id) === category)
}

export const topicOf = (id: ModeId) => topics[categoryOf(id)]!
