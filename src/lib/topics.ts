import { categoryOf, MODE_IDS, type ModeId } from '../../shared/modes.ts'

export const topics: Record<string, { hue: number; path: string }> = {
  Música: { hue: 277, path: 'M9 17V6l11-3v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0M20 15a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0' },
  Séries: { hue: 174, path: 'M5 5h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm3 16h8M10 9l5 2.5-5 2.5Z' },
}

export function topicModes(category: string): ModeId[] {
  return MODE_IDS.filter((id) => categoryOf(id) === category)
}

export const topicOf = (id: ModeId) => topics[categoryOf(id)]!
