import { spotify } from './spotify.ts'
import type { Parsed, Source } from './types.ts'
import { youtube } from './youtube.ts'

/** Tried in order. YouTube stays last because its ids have no prefix, so it owns whatever is left. */
const SOURCES: Source[] = [spotify, youtube]

export async function parseLink(input: string): Promise<Parsed> {
  for (const source of SOURCES) {
    const parsed = await source.parse(input)
    if (parsed) return parsed
  }
  return { error: `Não achei uma playlist do ${new Intl.ListFormat('pt-BR', { type: 'disjunction' }).format(SOURCES.map((s) => s.name))} nesse link.` }
}

export const sourceOf = (id: string): Source => SOURCES.find((s) => s.owns(id))!
