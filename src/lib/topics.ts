import { categoryOf, MODE_IDS, type ModeId } from '../../shared/modes.ts'

export const topics: Record<string, { hue: number; path: string }> = {
  Música: { hue: 277, path: 'M9 17V6l11-3v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0M20 15a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0' },
  Séries: { hue: 174, path: 'M5 5h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm3 16h8M10 9l5 2.5-5 2.5Z' },
  Filmes: { hue: 32, path: 'M3 10h18v10H3zM3 10 2 6l18-4 1 4ZM7 5l4 3m3-4 4 3M11 13l4 2-4 2Z' },
  Jogos: { hue: 206, path: 'M7 5h10q3 0 4 6l1 6q0 5-5 1l-2-2H9l-2 2q-5 4-5-1l1-6q1-6 4-6ZM6 10h4M8 8v4m7-1h.1m2.9-2h.1' },
  Anime: { hue: 338, path: 'M12 2l2.6 6L21 5l-3 6.4 4 3.6-7 1-3 6-2.5-6L2 15l5-4-3-6 6 3ZM10 12h4' },
}

export function topicModes(category: string): ModeId[] {
  return MODE_IDS.filter((id) => categoryOf(id) === category)
}

export const topicOf = (id: ModeId) => topics[categoryOf(id)]!
