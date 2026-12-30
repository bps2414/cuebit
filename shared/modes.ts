import { shuffle } from './random.ts'

export type Ask = 'song' | 'artist' | 'type' | 'cover' | 'pair' | 'lyrics'
export type Rule = 'race' | 'first' | 'lives' | 'duel' | 'sabotage' | 'bet' | 'bank' | 'coop' | 'steal'

/** How a round sounds and how it is answered. */
export interface Twist {
  ask: Ask
  rate: number
  reverse: boolean
  /** Seconds of music before it cuts; 0 plays through. */
  clip: number
  /** 'open' starts muffled and clears up along the round, 'stay' never clears. */
  muffle: 'none' | 'open' | 'stay'
  /** No covers and no artist names to lean on. */
  bare: boolean
}
export interface Mode {
  name: string
  text: string
  group: string
  rule: Rule
  solo: boolean
  /** Always played on the hard level. */
  hard?: boolean
  /** Speed never counts here, whatever the settings say. */
  calm?: boolean
  twist: Partial<Twist>
}

export const GROUPS = ['Reconhecer a faixa', 'Testar o ouvido', 'Correr riscos', 'Jogar com a galera'] as const

const MUSIC = {
  banco: {
    name: 'Guarda ou arrisca',
    text: 'Cada acerto dobra o que está em risco. Guarde antes de errar, ou perde tudo que não guardou.',
    group: 'Correr riscos',
    rule: 'bank',
    solo: true,
    calm: true,
    twist: {},
  },
  juntos: {
    name: 'Juntos',
    text: 'Vocês contra a playlist. Dá pra ver o palpite do outro, e se ninguém acertar o time perde uma vida.',
    group: 'Jogar com a galera',
    rule: 'coop',
    solo: false,
    calm: true,
    twist: {},
  },
  mashup: {
    name: 'Duas de uma vez',
    text: 'Duas músicas tocam juntas. Marque quais são. Acertar só uma vale um pouco.',
    group: 'Testar o ouvido',
    rule: 'race',
    solo: true,
    calm: true,
    twist: { ask: 'pair' },
  },
  capas: { name: 'Qual é a capa?', text: 'Sem nomes, só as capas. Bom pra quem conhece a música de vista.', group: 'Reconhecer a faixa', rule: 'race', solo: true, calm: true, twist: { ask: 'cover' } },
  aposta: {
    name: 'Tudo ou nada',
    text: 'Dobre ou triplique antes de responder. Se errar, perde pontos.',
    group: 'Correr riscos',
    rule: 'bet',
    solo: true,
    calm: true,
    twist: {},
  },
  duelo: {
    name: 'Duelo de gostos',
    text: 'Cada um traz a sua playlist e entra com a mesma quantidade de músicas. Acertar as dos outros vale o dobro.',
    group: 'Jogar com a galera',
    rule: 'duel',
    solo: false,
    twist: {},
  },
  assalto: { name: 'Assalto', text: 'Quem acerta rouba até 300 pontos de quem errou.', group: 'Jogar com a galera', rule: 'steal', solo: false, calm: true, twist: {} },
  sabotagem: {
    name: 'Sabotagem',
    text: 'Entre quem acertou, o que está mais atrás escolhe como os outros vão ouvir a próxima. Melhor com fone.',
    group: 'Jogar com a galera',
    rule: 'sabotage',
    solo: false,
    twist: {},
  },
  sobrevivencia: { name: 'Sobrevivência', text: 'Três vidas. Errou ou travou, perde uma.', group: 'Correr riscos', rule: 'lives', solo: true, twist: {} },
  primeiro: { name: 'Primeiro leva', text: 'Só pontua quem acertar primeiro. Errou, ficou de fora da rodada.', group: 'Jogar com a galera', rule: 'first', solo: false, twist: {} },
  classico: { name: 'Clássico', text: 'Ouça e escolha a música certa.', group: 'Reconhecer a faixa', rule: 'race', solo: true, twist: {} },
  letras: {
    name: 'Qual é a letra?',
    text: 'O Cuebit busca as letras da playlist. Leia os versos e escolha a música. O som só entra na resposta.',
    group: 'Reconhecer a faixa',
    rule: 'race',
    solo: true,
    twist: { ask: 'lyrics' },
  },
  foco: {
    name: 'Fora de foco',
    text: 'O som começa abafado e as capas borradas. Tudo vai ficando nítido junto.',
    group: 'Testar o ouvido',
    rule: 'race',
    solo: true,
    twist: { muffle: 'open' },
  },
  tiktok: { name: 'Versão TikTok', text: 'A música vem acelerada ou lentinha.', group: 'Testar o ouvido', rule: 'race', solo: true, twist: { rate: 1.3 } },
  relampago: { name: 'Relâmpago', text: 'Toca só 2 segundos. Pegou, pegou.', group: 'Testar o ouvido', rule: 'race', solo: true, twist: { clip: 2 } },
  contrario: { name: 'Ao contrário', text: 'A música toca de trás pra frente.', group: 'Testar o ouvido', rule: 'race', solo: true, twist: { reverse: true } },
  artista: { name: 'Quem canta?', text: 'Esqueça o nome. Diga de quem é a voz.', group: 'Reconhecer a faixa', rule: 'race', solo: true, twist: { ask: 'artist' } },
  digitar: { name: 'Sem opções', text: 'Nada de múltipla escolha: escreva o nome da música.', group: 'Reconhecer a faixa', rule: 'race', solo: true, twist: { ask: 'type' } },
  pesadelo: {
    name: 'Pesadelo',
    text: 'Difícil de propósito: som distorcido, poucos segundos, seis opções e nenhuma capa pra ajudar.',
    group: 'Testar o ouvido',
    rule: 'race',
    solo: true,
    hard: true,
    twist: {},
  },
  caos: { name: 'Caos', text: 'Cada rodada sorteia uma regra diferente.', group: 'Correr riscos', rule: 'race', solo: true, twist: {} },
} satisfies Record<string, Mode>

function quiz(category: string, name: string, text: string, group: string) {
  return { category, name, text, group, solo: true, calm: true, rule: 'race', twist: {} } as const
}

export const QUIZZES = {
  elenco: quiz('Séries', 'Elenco cruzado', 'Quem trabalhou junto? Descubra a série pelos nomes do elenco.', 'Reconhecer a série'),
  temporadas: quiz('Séries', 'Raio-X de temporadas', 'Descubra a série pelo tamanho da maratona e pelas pistas que aparecem.', 'Reconhecer a série'),
  capaserie: quiz('Séries', 'Capa de qual temporada?', 'Associe a capa ilustrada à temporada certa.', 'Conhecer os detalhes'),
  intruso: quiz('Séries', 'Intruso no elenco', 'Encontre o único nome que não faz parte do elenco.', 'Conhecer os detalhes'),
  maratona: quiz('Séries', 'Vale uma maratona?', 'Compare estreias e episódios. Preste atenção ao critério da vez.', 'Conhecer os detalhes'),
  cenario: quiz('Séries', 'Onde a turma se encontra?', 'Três detalhes de um cenário entregam a série.', 'Reconhecer a série'),
  minimapa: quiz('Jogos', 'Minimapa', 'Reconheça o jogo por mapas de pistas ilustrados. A cada etapa, aparecem novas rotas e marcos.', 'Reconhecer de vista'),
  controle: quiz('Jogos', 'Controle às cegas', 'Experimente as ações e descubra que jogo você está controlando.', 'Explorar o jogo'),
  capajogo: quiz('Jogos', 'Capa na estante', 'A arte da caixa aparece aos poucos. Descubra qual jogo inspirou a ilustração.', 'Reconhecer de vista'),
  destinos: quiz('Jogos', 'Onde eu tô?', 'Visite lugares para descobrir o jogo pelas atividades de cada destino.', 'Explorar o jogo'),
  mochila: quiz('Jogos', 'Mochila perdida', 'Abra os bolsos e descubra de qual jogo vieram os itens.', 'Explorar o jogo'),
  retrocesso: quiz('Jogos', 'Últimos 10 segundos', 'Volte no tempo, do resultado à primeira jogada, e identifique o jogo.', 'Reconstruir a partida'),
  manual: quiz('Jogos', 'Manual com defeito', 'Encontre a regra inventada e identifique o jogo. Acerte o título para pontuar.', 'Reconstruir a partida'),
  profissao: quiz('Jogos', 'Profissão misteriosa', 'Investigue um turno de trabalho e diga em qual jogo você está.', 'Explorar o jogo'),
  poder: quiz('Anime', 'Lei do poder', 'Descubra o que faz uma habilidade funcionar. Cada experiência testa uma hipótese.', 'Decifrar as regras'),
  dimensional: quiz('Anime', 'Intruso dimensional', 'Ache o elemento de outro universo e escolha de qual anime ele veio.', 'Explorar os mundos'),
  fragmento: quiz('Anime', 'Falta um pedaço', 'Qual recorte completa a capa ilustrada? Compare os detalhes e escolha a peça.', 'Explorar os mundos'),
  recrutamento: quiz('Anime', 'Recrutamento', 'Combine cada candidato com seu grupo na ordem da lista.', 'Decifrar as regras'),
  isekai: quiz('Anime', 'Passaporte isekai', 'Investigue o mundo em que você acordou. Use até três perguntas para descobrir o anime.', 'Explorar os mundos'),
  dupla: quiz('Anime', 'Dupla improvável', 'Reúna dois parceiros pela forma como suas habilidades se completam.', 'Decifrar as regras'),
  tempoanime: quiz('Anime', 'Máquina do tempo', 'Coloque três animes na ordem de estreia na TV japonesa.', 'Explorar os mundos'),
  frames: quiz('Filmes', 'Que filme é esse?', 'Reconheça o filme por uma cena ilustrada que ganha detalhes a cada pista.', 'Olhar de cinema'),
  cartaz: quiz('Filmes', 'Da cena ao cartaz', 'Compare a cena com quatro cartazes ilustrados sem título e escolha o par.', 'Olhar de cinema'),
  focoFilme: quiz('Filmes', 'Cartaz em foco', 'Veja uma arte de cartaz ganhar forma e adivinhe o filme.', 'Olhar de cinema'),
  cena: quiz('Filmes', 'Que cena é essa?', 'Um quadro parado, depois a cena em movimento. Diga de que filme ou série ela veio.', 'Olhar de cinema'),
  montagem: quiz('Filmes', 'Montagem', 'Ligue três pistas, da época à história, e descubra o filme.', 'Decifrar pistas'),
  emojis: quiz('Filmes', 'Cinema em emojis', 'Traduza a sequência de emojis em um título de cinema.', 'Decifrar pistas'),
  estreia: quiz('Filmes', 'Ordem de estreia', 'Organize os filmes do mais antigo ao mais recente.', 'Por trás das câmeras'),
  direcao: quiz('Filmes', 'Na cadeira de direção', 'Três filmes, uma pessoa na direção. Quem é?', 'Por trás das câmeras'),
} satisfies Record<string, Mode & { category: string }>

export const MODES = { ...MUSIC, ...QUIZZES }
export type ModeId = keyof typeof MODES
export type QuizId = keyof typeof QUIZZES
export const isQuiz = (id: ModeId): id is QuizId => Object.hasOwn(QUIZZES, id)
export const categoryOf = (id: ModeId): string => isQuiz(id) ? QUIZZES[id].category : 'Música'
export const MODE_IDS = Object.keys(MODES) as ModeId[]
export const LIVES = 3

const PLAIN: Twist = { ask: 'song', rate: 1, reverse: false, clip: 0, muffle: 'none', bare: false }
const CHAOS: Partial<Twist>[] = [{}, { rate: 1.3 }, { rate: 0.78 }, { reverse: true }, { clip: 2 }, { muffle: 'open' }, { ask: 'artist' }, { ask: 'cover' }, { ask: 'type' }]
const NIGHTMARE: Partial<Twist>[] = [
  { rate: 1.5, clip: 4 },
  { rate: 0.62, clip: 4 },
  { reverse: true, clip: 5 },
  { reverse: true, rate: 1.3, clip: 6 },
  { muffle: 'stay', clip: 5 },
  { muffle: 'stay', rate: 1.35, clip: 6 },
  { clip: 1 },
]
const TIKTOK: Partial<Twist>[] = [{ rate: 1.3 }, { rate: 1.3 }, { rate: 0.78 }]

export const CURSES = {
  contrario: { name: 'De trás pra frente', twist: { reverse: true } },
  agua: { name: 'Debaixo d’água', twist: { muffle: 'stay' } },
  esquilo: { name: 'Voz de esquilo', twist: { rate: 1.6 } },
  lesma: { name: 'Câmera lenta', twist: { rate: 0.6 } },
  piscada: { name: 'Só 2 segundos', twist: { clip: 2 } },
} satisfies Record<string, { name: string; twist: Partial<Twist> }>
export type CurseId = keyof typeof CURSES
export const CURSE_IDS = Object.keys(CURSES) as CurseId[]

/** One twist per round. Mixed modes go through a shuffled deck, so everything shows up before anything repeats. */
export function twistsFor(mode: ModeId, count: number, hard: boolean, fits: (ask: Ask) => boolean): Twist[] {
  const deck = mode === 'caos' ? CHAOS.filter((t) => fits(t.ask ?? 'song')) : mode === 'tiktok' ? TIKTOK : mode === 'pesadelo' ? NIGHTMARE : [MODES[mode].twist as Partial<Twist>]
  const out: Twist[] = []
  while (out.length < count) out.push(...shuffle(deck).map((t) => ({ ...PLAIN, ...t })))
  // Where the covers coming into focus are the whole point, they stay.
  if (hard) for (const t of out) Object.assign(t, { bare: t.muffle !== 'open', clip: t.clip || (t.muffle === 'open' || t.ask === 'lyrics' ? 0 : 5) })
  return out.slice(0, count)
}

/** Short label for what is odd about the round, shown while it plays. */
export function twistLabel(t: Twist): string {
  if (t.ask === 'lyrics') return 'De que música é essa letra?'
  if (t.ask === 'type') return 'Escreva o nome da música'
  if (t.ask === 'artist') return 'Quem canta?'
  if (t.ask === 'cover') return 'Qual é a capa?'
  if (t.ask === 'pair') return 'Quais são as duas?'
  if (t.muffle === 'open') return 'Vai ficando nítida'
  const odd = [
    t.reverse && 'de trás pra frente',
    t.rate > 1 && 'acelerada',
    t.rate < 1 && 'lentinha',
    t.muffle === 'stay' && 'debaixo d’água',
    t.clip && `só ${t.clip} ${t.clip === 1 ? 'segundo' : 'segundos'}`,
  ].filter((s) => typeof s === 'string')
  if (odd.length) {
    const text = odd.join(', ')
    return text[0]!.toUpperCase() + text.slice(1)
  }
  return 'Qual é a música?'
}
