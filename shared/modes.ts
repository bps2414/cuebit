export type Ask = 'song' | 'artist' | 'type'
export type Rule = 'race' | 'first' | 'lives' | 'duel' | 'sabotage' | 'bet'

/** How a round sounds and how it is answered. */
export interface Twist {
  ask: Ask
  rate: number
  reverse: boolean
  /** Seconds of music before it cuts; 0 plays through. */
  clip: number
  /** 'open' starts muffled and clears up along the round, 'stay' never clears. */
  muffle: 'none' | 'open' | 'stay'
}
export interface Mode {
  name: string
  text: string
  rule: Rule
  solo: boolean
  twist: Partial<Twist>
}

export const MODES = {
  classico: { name: 'Clássico', text: 'Quatro opções. Quanto antes, mais pontos.', rule: 'race', solo: true, twist: {} },
  foco: {
    name: 'Fora de foco',
    text: 'O som começa abafado e a capa borrada. Os dois vão ficando nítidos juntos.',
    rule: 'race',
    solo: true,
    twist: { muffle: 'open' },
  },
  duelo: {
    name: 'Duelo de gostos',
    text: 'Cada um traz a sua playlist. Acertar música dos outros vale o dobro.',
    rule: 'duel',
    solo: false,
    twist: {},
  },
  sabotagem: {
    name: 'Sabotagem',
    text: 'Quem acerta mais rápido escolhe como os outros vão ouvir a próxima. Melhor com fone.',
    rule: 'sabotage',
    solo: false,
    twist: {},
  },
  aposta: {
    name: 'Tudo ou nada',
    text: 'Dobre ou triplique antes de responder. Se errar, perde pontos.',
    rule: 'bet',
    solo: true,
    twist: {},
  },
  primeiro: { name: 'Primeiro leva', text: 'Só pontua quem acertar primeiro. Errou, ficou de fora da rodada.', rule: 'first', solo: false, twist: {} },
  sobrevivencia: { name: 'Sobrevivência', text: 'Três vidas. Errou ou travou, perde uma.', rule: 'lives', solo: true, twist: {} },
  tiktok: { name: 'Versão TikTok', text: 'A música vem acelerada ou lentinha.', rule: 'race', solo: true, twist: { rate: 1.3 } },
  relampago: { name: 'Relâmpago', text: 'Toca só 2 segundos. Pegou, pegou.', rule: 'race', solo: true, twist: { clip: 2 } },
  contrario: { name: 'Ao contrário', text: 'A música toca de trás pra frente.', rule: 'race', solo: true, twist: { reverse: true } },
  artista: { name: 'Quem canta?', text: 'Esqueça o nome. Diga de quem é a voz.', rule: 'race', solo: true, twist: { ask: 'artist' } },
  digitar: { name: 'Sem opções', text: 'Nada de múltipla escolha: escreva o nome da música.', rule: 'race', solo: true, twist: { ask: 'type' } },
  caos: { name: 'Caos', text: 'Cada rodada sorteia uma regra diferente.', rule: 'race', solo: true, twist: {} },
} satisfies Record<string, Mode>

export type ModeId = keyof typeof MODES
export const MODE_IDS = Object.keys(MODES) as ModeId[]
export const LIVES = 3

const PLAIN: Twist = { ask: 'song', rate: 1, reverse: false, clip: 0, muffle: 'none' }
const CHAOS: Partial<Twist>[] = [{}, { rate: 1.3 }, { rate: 0.78 }, { reverse: true }, { clip: 2 }, { muffle: 'open' }, { ask: 'artist' }, { ask: 'type' }]

export const CURSES = {
  contrario: { name: 'De trás pra frente', twist: { reverse: true } },
  agua: { name: 'Debaixo d’água', twist: { muffle: 'stay' } },
  esquilo: { name: 'Voz de esquilo', twist: { rate: 1.6 } },
  lesma: { name: 'Câmera lenta', twist: { rate: 0.6 } },
  piscada: { name: 'Só 2 segundos', twist: { clip: 2 } },
} satisfies Record<string, { name: string; twist: Partial<Twist> }>
export type CurseId = keyof typeof CURSES
export const CURSE_IDS = Object.keys(CURSES) as CurseId[]

export function twistFor(mode: ModeId, manyArtists: boolean): Twist {
  if (mode === 'caos') {
    const deck = manyArtists ? CHAOS : CHAOS.filter((t) => t.ask !== 'artist')
    return { ...PLAIN, ...deck[Math.floor(Math.random() * deck.length)] }
  }
  if (mode === 'tiktok') return { ...PLAIN, rate: Math.random() < 0.6 ? 1.3 : 0.78 }
  return { ...PLAIN, ...MODES[mode].twist }
}

/** Short label for what is odd about the round, shown while it plays. */
export function twistLabel(t: Twist): string {
  if (t.ask === 'type') return 'Escreva o nome da música'
  if (t.ask === 'artist') return 'Quem canta?'
  if (t.reverse) return 'De trás pra frente'
  if (t.rate > 1) return 'Acelerada'
  if (t.rate < 1) return 'Lentinha'
  if (t.muffle === 'open') return 'Vai ficando nítida'
  if (t.muffle === 'stay') return 'Debaixo d’água'
  if (t.clip) return `Só ${t.clip} segundos`
  return 'Qual é a música?'
}
