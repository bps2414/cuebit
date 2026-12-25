import { CHAT_REACTIONS } from '../shared/types.ts'
import { norm } from './deezer.ts'

export const MAX_CHAT = 80
export const MAX_CHAT_LEN = 240

const REACTION_SET = new Set<string>(CHAT_REACTIONS)
const VERSION_TAG = /\b(live|ao vivo|remix|mix|version|versao|remaster(ed)?|edit|acoustic|acustico|feat|ft|from|deluxe)\b/

/** Common chat words that should only be censored as part of a full multi-word title, never alone. */
const STOP = new Set([
  // PT-BR
  'que', 'nao', 'sim', 'pra', 'pro', 'com', 'sem', 'por', 'mas', 'uma', 'uns', 'umas', 'dos', 'das', 'nos', 'nas',
  'seu', 'sua', 'seus', 'suas', 'meu', 'minha', 'meus', 'nem', 'vai', 'vou', 'foi', 'era', 'sao', 'tem', 'ter', 'ver',
  'dar', 'tao', 'bem', 'mal', 'bom', 'boa', 'dia', 'vez', 'sol', 'lua', 'dor', 'mar', 'ceu', 'cor', 'som', 'voz', 'rei',
  'lei', 'voce', 'voces', 'mais', 'menos', 'muito', 'pouco', 'esse', 'essa', 'isso', 'isto', 'aqui', 'ali', 'para',
  'como', 'tudo', 'nada', 'todo', 'toda', 'quando', 'onde', 'quem', 'qual', 'porque', 'sobre', 'entre', 'depois',
  'antes', 'agora', 'sempre', 'nunca', 'hoje', 'ontem', 'amanha', 'eles', 'elas', 'nosso', 'nossa', 'gente', 'mano',
  'cara', 'fala', 'acho', 'achei', 'sabia', 'sabe', 'acertei', 'errei', 'facil', 'dificil', 'ruim', 'musica', 'letra',
  'capa', 'tempo', 'vida', 'amor', 'noite', 'mundo', 'casa', 'hora', 'lado', 'nome', 'ponto', 'jogo', 'sala', 'modo',
  'kkkk', 'kkkkk', 'haha', 'hahaha', 'rsrs',
  // EN
  'the', 'and', 'for', 'you', 'your', 'are', 'not', 'but', 'all', 'one', 'two', 'out', 'who', 'why', 'how', 'yes',
  'nah', 'lol', 'with', 'that', 'this', 'from', 'they', 'them', 'have', 'been', 'will', 'dont', 'cant', 'just', 'like',
  'what', 'when', 'where', 'know', 'time', 'love', 'life', 'night', 'world', 'song', 'music', 'good', 'best', 'back',
  'down', 'into', 'over', 'only', 'make', 'more', 'some', 'than', 'very', 'here', 'there', 'were', 'then', 'about',
  'never', 'ever', 'still', 'feel', 'baby', 'girl', 'heart', 'mind', 'away', 'home', 'again',
])

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const wordsOf = (s: string) => fold(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean)

function distance(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 3) return 99
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]!
}

export function cleanChatText(raw: unknown): string {
  return String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_CHAT_LEN)
}

export function isReaction(text: string): boolean {
  return REACTION_SET.has(text)
}

export interface CensorCandidate {
  title: string
  artist: string
}

/**
 * Masks song titles and artist names from the active round (answer + all options, so censoring
 * never reveals which option is correct).
 */
export function censorChat(text: string, candidates: CensorCandidate[]): { text: string; censored: boolean } {
  const tokens: { clean: string; start: number; end: number }[] = []
  for (const m of text.matchAll(/[\p{L}\p{N}]+/gu)) {
    tokens.push({ clean: fold(m[0]), start: m.index!, end: m.index! + m[0].length })
  }
  if (!tokens.length || !candidates.length) return { text, censored: false }

  const phrases = new Map<string, string[]>()
  const flats = new Set<string>()
  const singles = new Set<string>()

  const addPhrase = (raw: string) => {
    const ws = wordsOf(raw)
    if (!ws.length) return
    if (ws.length === 1) {
      const w = ws[0]!
      if (w.length >= 3 && !STOP.has(w)) singles.add(w)
      return
    }
    const key = ws.join(' ')
    phrases.set(key, ws)
    const flat = ws.join('')
    if (flat.length >= 5) flats.add(flat)
    for (const w of ws) {
      if (w.length >= 4 && !STOP.has(w)) singles.add(w)
    }
  }

  for (const c of candidates) {
    if (c.title) {
      addPhrase(norm(c.title))
      addPhrase(c.title)
      for (const part of c.title.split(/\s\/\s|\s[-–—]\s/)) addPhrase(norm(part))
      for (const m of c.title.matchAll(/[([]([^)\]]{4,})[)\]]/g)) {
        if (!VERSION_TAG.test(m[1]!.toLowerCase())) addPhrase(m[1]!)
      }
    }
    if (c.artist) {
      addPhrase(norm(c.artist))
      addPhrase(c.artist)
      for (const part of c.artist.split(/,| & | e | x | feat\.? | ft\.? | part\.? /i)) addPhrase(part)
    }
  }

  const hits: [number, number][] = []
  const phraseList = [...phrases.values()]
  const singleList = [...singles]
  const flatList = [...flats]

  // 1. Multi-word phrase matches (exact or small typo on longer titles/artists).
  for (const pw of phraseList) {
    const len = pw.length
    if (len > tokens.length) continue
    const pFlat = pw.join('')
    const maxErr = pFlat.length >= 7 ? Math.floor(pFlat.length / 6) : 0
    for (let i = 0; i <= tokens.length - len; i++) {
      let exact = true
      for (let k = 0; k < len; k++) {
        if (tokens[i + k]!.clean !== pw[k]) {
          exact = false
          break
        }
      }
      if (exact) {
        hits.push([tokens[i]!.start, tokens[i + len - 1]!.end])
        continue
      }
      if (maxErr > 0) {
        let wFlat = ''
        for (let k = 0; k < len; k++) wFlat += tokens[i + k]!.clean
        if (Math.abs(wFlat.length - pFlat.length) <= maxErr && distance(wFlat, pFlat) <= maxErr) {
          hits.push([tokens[i]!.start, tokens[i + len - 1]!.end])
        }
      }
    }
  }

  // 2. Single-token matches (distinctive words, glued titles like "blindinglights", or 1-typo matches).
  for (const tok of tokens) {
    const w = tok.clean
    if (w.length < 3) continue
    let bad = singles.has(w) || flats.has(w)
    if (!bad && w.length >= 5) {
      for (const s of singleList) {
        if (s.length >= 6 && Math.abs(s.length - w.length) <= 1 && distance(w, s) <= 1) {
          bad = true
          break
        }
      }
    }
    if (!bad && w.length >= 6) {
      for (const f of flatList) {
        const tol = Math.floor(f.length / 6)
        if (Math.abs(f.length - w.length) <= tol && distance(w, f) <= tol) {
          bad = true
          break
        }
      }
    }
    if (bad) hits.push([tok.start, tok.end])
  }

  if (!hits.length) return { text, censored: false }

  // Merge overlapping spans or censored tokens separated only by spaces/punctuation so word count is not leaked.
  hits.sort((a, b) => a[0] - b[0])
  const merged: [number, number][] = [hits[0]!]
  for (let i = 1; i < hits.length; i++) {
    const [s, e] = hits[i]!
    const prev = merged[merged.length - 1]!
    const between = text.slice(prev[1], s)
    if (s <= prev[1] || /^[\s.,;:!?\-–—'"()[\]/&]+$/.test(between)) {
      prev[1] = Math.max(prev[1], e)
    } else {
      merged.push([s, e])
    }
  }

  let out = ''
  let cursor = 0
  for (const [s, e] of merged) {
    out += text.slice(cursor, s) + '••••'
    cursor = e
  }
  out += text.slice(cursor)
  return { text: out, censored: true }
}
