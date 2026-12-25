import type { Clue, Question } from '../../shared/quiz.ts'
import { COVER_ART, SCENE_ART, seasonBarsSvg, type CoverArtId, type SceneArtId } from './series-art.ts'

type Quad = readonly [string, string, string, string]
type Triple<T> = readonly [T, T, T]

function formatList(items: readonly (string | number)[]): string {
  if (items.length === 0) return ''
  if (items.length === 1) return String(items[0])
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`
}

// 1. Elenco cruzado (steps)

interface ElencoEntry {
  readonly title: string
  readonly credits: Triple<{ readonly actor: string; readonly otherWork: string }>
  readonly distractors: Triple<string>
  readonly explanation: string
  readonly aliases?: readonly string[]
}

const ELENCO_DATA: readonly ElencoEntry[] = [
  {
    title: 'Breaking Bad',
    credits: [
      { actor: 'Bryan Cranston', otherWork: 'Malcolm in the Middle' },
      { actor: 'Aaron Paul', otherWork: 'Westworld' },
      { actor: 'Giancarlo Esposito', otherWork: 'The Mandalorian' },
    ],
    distractors: ['Malcolm in the Middle', 'The Mandalorian', 'Ozark'],
    explanation:
      'Bryan Cranston (Walter White), Aaron Paul (Jesse Pinkman) e Giancarlo Esposito (Gus Fring) contracenaram em Breaking Bad.',
    aliases: ['A Química do Mal'],
  },
  {
    title: 'Stranger Things',
    credits: [
      { actor: 'Winona Ryder', otherWork: 'Os Fantasmas se Divertem' },
      { actor: 'David Harbour', otherWork: 'Viúva Negra' },
      { actor: 'Joe Keery', otherWork: 'Fargo' },
    ],
    distractors: ['Fargo', 'Dark', 'Wandinha'],
    explanation:
      'Winona Ryder (Joyce), David Harbour (Hopper) e Joe Keery (Steve) fazem parte do elenco principal de Stranger Things. Joe Keery também está na quinta temporada de Fargo.',
  },
  {
    title: 'Game of Thrones',
    credits: [
      { actor: 'Emilia Clarke', otherWork: 'Como Eu Era Antes de Você' },
      { actor: 'Pedro Pascal', otherWork: 'The Last of Us' },
      { actor: 'Peter Dinklage', otherWork: 'X-Men: Dias de Um Futuro Esquecido' },
    ],
    distractors: ['The Last of Us', 'The Witcher', 'Vikings'],
    explanation:
      'Emilia Clarke (Daenerys), Pedro Pascal (Oberyn Martell) e Peter Dinklage (Tyrion Lannister) se encontraram em Game of Thrones.',
    aliases: ['GoT', 'Guerra dos Tronos'],
  },
  {
    title: 'Friends',
    credits: [
      { actor: 'Jennifer Aniston', otherWork: 'The Morning Show' },
      { actor: 'Matt LeBlanc', otherWork: 'Episodes' },
      { actor: 'Courteney Cox', otherWork: 'Pânico' },
    ],
    distractors: ['The Morning Show', 'How I Met Your Mother', 'Brooklyn Nine-Nine'],
    explanation:
      'Jennifer Aniston (Rachel), Matt LeBlanc (Joey) e Courteney Cox (Monica) formaram o elenco central de Friends durante dez temporadas.',
  },
  {
    title: 'The Office (2005)',
    credits: [
      { actor: 'Steve Carell', otherWork: 'Space Force' },
      { actor: 'John Krasinski', otherWork: 'Jack Ryan' },
      { actor: 'Ed Helms', otherWork: 'Se Beber, Não Case!' },
    ],
    distractors: ['Jack Ryan', 'Parks and Recreation', 'Modern Family'],
    explanation:
      'Steve Carell (Michael Scott), John Krasinski (Jim) e Ed Helms (Andy) trabalharam juntos em The Office (2005).',
    aliases: ['The Office', 'The Office EUA'],
  },
  {
    title: 'A Grande Família (2001)',
    credits: [
      { actor: 'Marco Nanini', otherWork: 'O Auto da Compadecida' },
      { actor: 'Marieta Severo', otherWork: 'Verdades Secretas' },
      { actor: 'Pedro Cardoso', otherWork: 'O Que É Isso, Companheiro?' },
    ],
    distractors: ['Verdades Secretas', 'Tapas & Beijos', 'Sob Pressão'],
    explanation:
      'Marco Nanini (Lineu), Marieta Severo (Dona Nenê) e Pedro Cardoso (Agostinho) estrelaram A Grande Família (2001).',
    aliases: ['A Grande Família'],
  },
  {
    title: '3%',
    credits: [
      { actor: 'Bianca Comparato', otherWork: 'Avenida Brasil' },
      { actor: 'João Miguel', otherWork: 'Estômago' },
      { actor: 'Rodolfo Valente', otherWork: 'Malhação' },
    ],
    distractors: ['Avenida Brasil', 'Sintonia', 'Cidade Invisível'],
    explanation:
      'Bianca Comparato (Michele), João Miguel (Ezequiel) e Rodolfo Valente (Rafael) dividiram o protagonismo de 3%, a primeira produção brasileira original da Netflix.',
  },
  {
    title: 'Sob Pressão',
    credits: [
      { actor: 'Júlio Andrade', otherWork: '1 Contra Todos' },
      { actor: 'Marjorie Estiano', otherWork: 'Império' },
      { actor: 'Bruno Garcia', otherWork: 'Lisbela e o Prisioneiro' },
    ],
    distractors: ['1 Contra Todos', 'Bom Dia, Verônica', 'Os Outros'],
    explanation:
      'Júlio Andrade (Dr. Evandro), Marjorie Estiano (Dra. Carolina) e Bruno Garcia (Dr. Décio) lideraram o elenco médico de Sob Pressão.',
  },
  {
    title: 'The Boys',
    credits: [
      { actor: 'Karl Urban', otherWork: 'O Senhor dos Anéis: As Duas Torres' },
      { actor: 'Antony Starr', otherWork: 'Banshee' },
      { actor: 'Jack Quaid', otherWork: 'Oppenheimer' },
    ],
    distractors: ['Banshee', 'Pacificador', 'Demolidor'],
    explanation:
      'Karl Urban (Billy Bruto), Antony Starr (Capitão Pátria) e Jack Quaid (Hughie) integram o elenco principal de The Boys.',
  },
  {
    title: 'La Casa de Papel',
    credits: [
      { actor: 'Álvaro Morte', otherWork: 'A Roda do Tempo' },
      { actor: 'Úrsula Corberó', otherWork: 'O Corpo em Chamas' },
      { actor: 'Miguel Herrán', otherWork: 'Elite' },
    ],
    distractors: ['A Roda do Tempo', 'Elite', 'Lupin'],
    explanation:
      'Álvaro Morte (Professor), Úrsula Corberó (Tóquio) e Miguel Herrán (Rio) trabalharam juntos em La Casa de Papel.',
    aliases: ['Money Heist'],
  },
]

function buildElenco(entries: readonly ElencoEntry[]): Question[] {
  return entries.map((entry) => {
    const options = [entry.title, ...entry.distractors]
    const correct = [0]
    const clues: Clue[] = entry.credits.map(({ actor, otherWork }) => ({
      text: `${actor}, de ${otherWork}`,
    }))
    return {
      kind: 'steps',
      prompt: 'Em qual série essas pessoas trabalharam juntas?',
      clues,
      options,
      correct,
      explanation: entry.explanation,
      ...(entry.aliases ? { aliases: [...entry.aliases] } : {}),
    }
  })
}

// 2. Raio-X de temporadas (steps)

interface TemporadasEntry {
  readonly title: string
  readonly seasons: readonly number[]
  readonly country: string
  readonly years: string
  readonly genre: string
  readonly premise: string
  readonly distractors: Triple<string>
  readonly note?: string
  readonly aliases?: readonly string[]
}

const TEMPORADAS_DATA: readonly TemporadasEntry[] = [
  {
    title: 'Breaking Bad',
    seasons: [7, 13, 13, 13, 16],
    country: 'Estados Unidos',
    years: '2008 a 2013',
    genre: 'Drama criminal',
    premise: 'um professor de química do Novo México decide fabricar substâncias ilícitas após receber um diagnóstico grave.',
    distractors: ['Ozark', 'Narcos', 'Sons of Anarchy'],
    note: 'A 5ª temporada, exibida em duas partes de 8 episódios, entra consolidada com 16.',
    aliases: ['A Química do Mal'],
  },
  {
    title: 'Game of Thrones',
    seasons: [10, 10, 10, 10, 10, 10, 7, 6],
    country: 'Estados Unidos',
    years: '2011 a 2019',
    genre: 'Fantasia épica',
    premise: 'casas nobres disputam o poder em um continente fictício enquanto uma ameaça antiga desperta ao norte.',
    distractors: ['Vikings', 'The Last Kingdom', 'The Walking Dead'],
    aliases: ['GoT', 'Guerra dos Tronos'],
  },
  {
    title: 'Dark',
    seasons: [10, 8, 8],
    country: 'Alemanha',
    years: '2017 a 2020',
    genre: 'Suspense de ficção científica',
    premise: 'desaparecimentos em uma pequena cidade próxima a uma usina nuclear expõem segredos entre quatro famílias.',
    distractors: ['The Leftovers', '1899', 'Mr. Robot'],
  },
  {
    title: 'How I Met Your Mother',
    seasons: [22, 22, 20, 24, 24, 24, 24, 24, 24],
    country: 'Estados Unidos',
    years: '2005 a 2014',
    genre: 'Comédia',
    premise: 'em 2030, um arquiteto narra aos filhos a longa sequência de amizades e encontros em Nova York que o levou ao casamento.',
    distractors: ['Friends', 'Modern Family', 'The Big Bang Theory'],
    aliases: ['HIMYM', 'Como Eu Conheci Sua Mãe'],
  },
  {
    title: 'Peaky Blinders',
    seasons: [6, 6, 6, 6, 6, 6],
    country: 'Reino Unido',
    years: '2013 a 2022',
    genre: 'Drama criminal histórico',
    premise: 'na Birmingham pós-Primeira Guerra, uma gangue liderada pelos irmãos Shelby expande seus negócios clandestinos.',
    distractors: ['The Crown', 'Downton Abbey', 'Boardwalk Empire'],
  },
  {
    title: 'Brooklyn Nine-Nine',
    seasons: [22, 23, 23, 22, 22, 18, 13, 10],
    country: 'Estados Unidos',
    years: '2013 a 2021',
    genre: 'Comédia policial',
    premise: 'detetives excêntricos de uma delegacia de Nova York precisam se adaptar à chegada de um novo capitão rigoroso.',
    distractors: ['Parks and Recreation', 'New Girl', 'Community'],
    aliases: ['B99', 'Lei e Desordem'],
  },
  {
    title: 'Todo Mundo Odeia o Chris',
    seasons: [22, 22, 22, 22],
    country: 'Estados Unidos',
    years: '2005 a 2009',
    genre: 'Comédia autobiográfica',
    premise: 'um adolescente negro cresce no Brooklyn dos anos 1980 entre uma escola rígida e uma família extremamente econômica.',
    distractors: ['Eu, a Patroa e as Crianças', 'Um Maluco no Pedaço', 'Kenan & Kel'],
    aliases: ['Everybody Hates Chris'],
  },
  {
    title: '3%',
    seasons: [8, 10, 8, 7],
    country: 'Brasil',
    years: '2016 a 2020',
    genre: 'Ficção científica distópica',
    premise: 'jovens de vinte anos passam por provas eliminatórias para conquistar uma vaga rara em uma sociedade privilegiada.',
    distractors: ['Sintonia', 'Cidade Invisível', 'Bom Dia, Verônica'],
  },
  {
    title: 'Sherlock',
    seasons: [3, 3, 3, 3],
    country: 'Reino Unido',
    years: '2010 a 2017',
    genre: 'Mistério contemporâneo',
    premise: 'um detetive consultor brilhante e um ex-médico militar resolvem casos complexos na Londres atual.',
    distractors: ['Luther', 'Fleabag', 'Broadchurch'],
    note: 'Contagem restrita aos 12 episódios regulares das quatro temporadas, sem o especial de Ano-Novo.',
  },
  {
    title: 'Better Call Saul',
    seasons: [10, 10, 10, 10, 10, 13],
    country: 'Estados Unidos',
    years: '2015 a 2022',
    genre: 'Drama jurídico',
    premise: 'um advogado de pequenas causas em Albuquerque tenta se firmar na profissão anos antes dos eventos de Breaking Bad.',
    distractors: ['Succession', 'Mad Men', 'Família Soprano'],
    note: 'A 6ª temporada, dividida em duas partes (7 e 6 episódios), entra somada como 13.',
  },
]

function buildTemporadas(entries: readonly TemporadasEntry[]): Question[] {
  return entries.map((entry) => {
    const total = entry.seasons.reduce((sum, n) => sum + n, 0)
    const options = [entry.title, ...entry.distractors]
    const correct = [0]
    const countText = `${entry.seasons.length} temporadas: ${formatList(entry.seasons)} episódios (${total} regulares no total).`
    const explanation = [
      `${entry.title} (${entry.country}, ${entry.years}) encerrou com ${entry.seasons.length} temporadas e ${total} episódios regulares (${entry.seasons.join(' + ')}).`,
      entry.note,
    ]
      .filter((part): part is string => Boolean(part))
      .join(' ')

    return {
      kind: 'steps',
      prompt: 'Você reconhece a série pelo tamanho da maratona?',
      clues: [
        { text: countText, svg: seasonBarsSvg(entry.seasons) },
        { text: `${entry.country}, exibida de ${entry.years}.` },
        { text: `${entry.genre}: ${entry.premise}` },
      ],
      options,
      correct,
      explanation,
      ...(entry.aliases ? { aliases: [...entry.aliases] } : {}),
    }
  })
}

// 3. Capa de qual temporada? (fixed, authorial SVG landmarks)

interface CapaSerieEntry {
  readonly series: string
  readonly season: 1 | 2 | 3 | 4
  readonly art: CoverArtId
  readonly alt: string
  readonly detail: string
  readonly aliases?: readonly string[]
}

const SEASON_LABELS: Quad = ['1ª temporada', '2ª temporada', '3ª temporada', '4ª temporada']

const CAPASERIE_DATA: readonly CapaSerieEntry[] = [
  {
    series: 'Stranger Things',
    season: 3,
    art: 'neon-mall',
    alt: 'Ilustração noturna com fachada neon de shopping center em arco, roda-gigante iluminada ao lado e fogos de artifício no céu.',
    detail: 'o verão de 1985 em Hawkins, marcado pelo shopping Starcourt, pela feira de diversões e pelas comemorações de 4 de julho.',
  },
  {
    series: 'Breaking Bad',
    season: 1,
    art: 'desert-rv',
    alt: 'Ilustração de um trailer estacionado no deserto ao pôr do sol, com fumaça amarela subindo do teto e montanhas áridas ao fundo.',
    detail: 'o início da história no deserto do Novo México, onde o trailer serve como primeiro laboratório improvisado.',
    aliases: ['A Química do Mal'],
  },
  {
    series: 'Prison Break',
    season: 1,
    art: 'blueprint-origami',
    alt: 'Ilustração em estilo de planta arquitetônica azul com blocos de celas, torre de vigia e um pássaro branco de origami em destaque.',
    detail: 'a penitenciária de Fox River, o plano arquitetônico de fuga e os pássaros de origami deixados como sinal desde o começo da série.',
  },
  {
    series: 'The Walking Dead',
    season: 2,
    art: 'dusk-barn',
    alt: 'Ilustração rural ao entardecer com celeiro vermelho-escuro, cerca de madeira e moinho de vento em campo aberto.',
    detail: 'a fazenda da família Greene, cenário central que concentra o grupo ao longo de toda a 2ª temporada.',
    aliases: ['TWD'],
  },
  {
    series: 'American Horror Story',
    season: 4,
    art: 'vintage-circus',
    alt: 'Ilustração noturna de uma tenda de circo vintage listrada de vermelho e creme, cercada por bandeirolas sob lua cheia.',
    detail: 'a antologia Freak Show, ambientada em um circo itinerante na Flórida dos anos 1950.',
    aliases: ['AHS'],
  },
  {
    series: 'True Detective',
    season: 4,
    art: 'polar-station',
    alt: 'Ilustração de noite polar no gelo com estação de pesquisa iluminada diante de montanhas nevadas e aurora boreal verde no céu.',
    detail: 'a edição Terra Noturna (Night Country), passada durante a noite polar no Alasca em torno de uma estação científica.',
  },
  {
    series: 'Você (You)',
    season: 4,
    art: 'misty-london',
    alt: 'Ilustração envolta em névoa com ponte de torres gêmeas sobre o rio, torre de relógio gótica ao fundo e cabine telefônica vermelha.',
    detail: 'a mudança de cenário para Londres, onde o protagonista tenta recomeçar a vida como professor universitário.',
    aliases: ['You', 'Você'],
  },
  {
    series: 'Lost',
    season: 1,
    art: 'beach-wreck',
    alt: 'Ilustração de uma praia tropical com palmeiras, fuselagem partida de avião sobre a areia e coluna de fumaça subindo ao céu.',
    detail: 'os destroços do voo Oceanic 815 espalhados pela praia da ilha logo na abertura da série.',
  },
  {
    series: 'The Wire (A Escuta)',
    season: 2,
    art: 'cargo-port',
    alt: 'Ilustração de um porto marítimo com guindastes laranja, pilhas de contêineres coloridos e navio cargueiro atracado na baía.',
    detail: 'o foco no porto de Baltimore e nos estivadores da baía, eixo temático próprio da 2ª temporada.',
    aliases: ['The Wire', 'A Escuta'],
  },
  {
    series: 'Dexter',
    season: 1,
    art: 'miami-frost',
    alt: 'Ilustração de avenida litorânea com palmeiras ao pôr do sol tropical, caminhão frigorífico branco e cristais de gelo estilizados.',
    detail: 'a investigação central da estreia em Miami, ligada ao caminhão frigorífico e ao tema do gelo.',
  },
]

function buildCapaSerie(entries: readonly CapaSerieEntry[]): Question[] {
  return entries.map((entry) => ({
    kind: 'fixed',
    prompt: `Qual temporada de ${entry.series} esta arte representa?`,
    clues: [{ text: entry.alt, svg: COVER_ART[entry.art] }],
    options: [...SEASON_LABELS],
    correct: [entry.season - 1],
    explanation: `A arte da ${entry.season}ª temporada de ${entry.series} mostra ${entry.detail}`,
    ...(entry.aliases ? { aliases: [...entry.aliases] } : {}),
  }))
}

// 4. Intruso no elenco (fixed)

interface IntrusoEntry {
  readonly series: string
  readonly hint: string
  readonly cast: Triple<string>
  readonly intruder: string
  readonly intruderWork: string
  readonly aliases?: readonly string[]
}

const INTRUSO_DATA: readonly IntrusoEntry[] = [
  {
    series: 'Friends',
    hint: 'Sitcom clássica de Nova York exibida entre 1994 e 2004.',
    cast: ['Jennifer Aniston', 'David Schwimmer', 'Lisa Kudrow'],
    intruder: 'Neil Patrick Harris',
    intruderWork: 'How I Met Your Mother',
  },
  {
    series: 'Breaking Bad',
    hint: 'Drama criminal ambientado em Albuquerque entre 2008 e 2013.',
    cast: ['Bryan Cranston', 'Bob Odenkirk', 'Jonathan Banks'],
    intruder: 'Jason Bateman',
    intruderWork: 'Ozark',
    aliases: ['A Química do Mal'],
  },
  {
    series: 'Game of Thrones',
    hint: 'Fantasia épica baseada nos livros de George R. R. Martin.',
    cast: ['Peter Dinklage', 'Maisie Williams', 'Nikolaj Coster-Waldau'],
    intruder: 'Henry Cavill',
    intruderWork: 'The Witcher',
    aliases: ['GoT', 'Guerra dos Tronos'],
  },
  {
    series: 'Stranger Things',
    hint: 'Aventura de ficção científica ambientada na cidade fictícia de Hawkins.',
    cast: ['Millie Bobby Brown', 'Finn Wolfhard', 'Gaten Matarazzo'],
    intruder: 'Jenna Ortega',
    intruderWork: 'Wandinha',
  },
  {
    series: 'The Office (2005)',
    hint: 'Comédia em formato de documentário sobre a filial de Scranton da Dunder Mifflin.',
    cast: ['Steve Carell', 'Jenna Fischer', 'Rainn Wilson'],
    intruder: 'Amy Poehler',
    intruderWork: 'Parks and Recreation',
    aliases: ['The Office', 'The Office EUA'],
  },
  {
    series: 'La Casa de Papel',
    hint: 'Suspense espanhol sobre grandes assaltos planejados pelo Professor.',
    cast: ['Álvaro Morte', 'Itziar Ituño', 'Pedro Alonso'],
    intruder: 'Omar Sy',
    intruderWork: 'Lupin',
    aliases: ['Money Heist'],
  },
  {
    series: 'The Walking Dead',
    hint: 'Drama pós-apocalíptico baseado nos quadrinhos de Robert Kirkman.',
    cast: ['Andrew Lincoln', 'Norman Reedus', 'Melissa McBride'],
    intruder: 'Pedro Pascal',
    intruderWork: 'The Last of Us',
    aliases: ['TWD'],
  },
  {
    series: '3%',
    hint: 'Distopia brasileira sobre a seleção rigorosa conhecida como o Processo.',
    cast: ['Bianca Comparato', 'João Miguel', 'Rodolfo Valente'],
    intruder: 'Marco Pigossi',
    intruderWork: 'Cidade Invisível',
  },
  {
    series: 'Brooklyn Nine-Nine',
    hint: 'Comédia policial acompanhando os detetives da 99ª delegacia.',
    cast: ['Andy Samberg', 'Terry Crews', 'Andre Braugher'],
    intruder: 'Chris Pratt',
    intruderWork: 'Parks and Recreation',
    aliases: ['B99', 'Lei e Desordem'],
  },
  {
    series: 'The Boys',
    hint: 'Sátira de ação sobre um grupo que enfrenta super-heróis corporativos.',
    cast: ['Karl Urban', 'Antony Starr', 'Erin Moriarty'],
    intruder: 'Charlie Cox',
    intruderWork: 'Demolidor',
  },
]

function buildIntruso(entries: readonly IntrusoEntry[]): Question[] {
  return entries.map((entry) => {
    const options = [entry.intruder, ...entry.cast]
    const correct = [0]
    return {
      kind: 'fixed',
      prompt: `Quem NÃO atuou em ${entry.series}?`,
      clues: [{ text: entry.hint }],
      options,
      correct,
      explanation: `${entry.intruder} é a pessoa intrusa: destacou-se em ${entry.intruderWork} e nunca atuou em ${entry.series}. Já ${formatList(entry.cast)} integraram o elenco da série.`,
      ...(entry.aliases ? { aliases: [...entry.aliases] } : {}),
    }
  })
}

// 5. Vale uma maratona? (fixed)

interface MaratonaItem {
  readonly title: string
  readonly value: number
}

interface MaratonaEntry {
  readonly criterion: 'premiere' | 'episodes'
  readonly clue: string
  readonly items: readonly [MaratonaItem, MaratonaItem, MaratonaItem, MaratonaItem]
  readonly aliases?: readonly string[]
}

const MARATONA_DATA: readonly MaratonaEntry[] = [
  {
    criterion: 'premiere',
    clue: 'Critério: ano da estreia original na televisão.',
    items: [
      { title: 'Friends', value: 1994 },
      { title: 'Seinfeld', value: 1989 },
      { title: 'Lost', value: 2004 },
      { title: 'Família Soprano', value: 1999 },
    ],
  },
  {
    criterion: 'premiere',
    clue: 'Critério: ano da estreia original na televisão.',
    items: [
      { title: 'Eu, a Patroa e as Crianças', value: 2001 },
      { title: 'Todo Mundo Odeia o Chris', value: 2005 },
      { title: 'Um Maluco no Pedaço', value: 1990 },
      { title: 'The Big Bang Theory', value: 2007 },
    ],
    aliases: ['The Fresh Prince of Bel-Air'],
  },
  {
    criterion: 'premiere',
    clue: 'Critério: ano da estreia original na televisão.',
    items: [
      { title: 'Breaking Bad', value: 2008 },
      { title: 'Dexter (2006)', value: 2006 },
      { title: 'Game of Thrones', value: 2011 },
      { title: 'The Wire (A Escuta)', value: 2002 },
    ],
    aliases: ['The Wire', 'A Escuta'],
  },
  {
    criterion: 'premiere',
    clue: 'Critério: ano da estreia original na TV ou no streaming.',
    items: [
      { title: 'La Casa de Papel', value: 2017 },
      { title: 'The Boys', value: 2019 },
      { title: 'Stranger Things', value: 2016 },
      { title: 'Round 6', value: 2021 },
    ],
  },
  {
    criterion: 'premiere',
    clue: 'Critério: ano da estreia original no Brasil (versão indicada).',
    items: [
      { title: 'Tapas & Beijos', value: 2011 },
      { title: 'A Grande Família (2001)', value: 2001 },
      { title: 'Sintonia', value: 2019 },
      { title: '3%', value: 2016 },
    ],
    aliases: ['A Grande Família'],
  },
  {
    criterion: 'episodes',
    clue: 'Critério: total de episódios regulares de séries já encerradas (sem especiais).',
    items: [
      { title: 'Narcos', value: 30 },
      { title: 'Breaking Bad', value: 62 },
      { title: 'Dark', value: 26 },
      { title: 'Ozark', value: 44 },
    ],
    aliases: ['A Química do Mal'],
  },
  {
    criterion: 'episodes',
    clue: 'Critério: total de episódios regulares de séries já encerradas (sem especiais).',
    items: [
      { title: 'Peaky Blinders', value: 36 },
      { title: 'The Crown', value: 60 },
      { title: 'Game of Thrones', value: 73 },
      { title: 'Sherlock', value: 12 },
    ],
    aliases: ['GoT', 'Guerra dos Tronos'],
  },
  {
    criterion: 'episodes',
    clue: 'Critério: total de episódios regulares de séries já encerradas (sem especiais).',
    items: [
      { title: 'Modern Family', value: 250 },
      { title: 'Brooklyn Nine-Nine', value: 153 },
      { title: 'How I Met Your Mother', value: 208 },
      { title: 'The Big Bang Theory', value: 279 },
    ],
    aliases: ['Big Bang: A Teoria', 'TBBT'],
  },
  {
    criterion: 'episodes',
    clue: 'Critério: total de episódios regulares de séries já encerradas (sem especiais).',
    items: [
      { title: 'Lost', value: 121 },
      { title: 'Família Soprano', value: 86 },
      { title: 'Dexter (2006)', value: 96 },
      { title: 'Better Call Saul', value: 63 },
    ],
  },
  {
    criterion: 'episodes',
    clue: 'Critério: total de episódios regulares de séries já encerradas (sem especiais).',
    items: [
      { title: 'Vikings', value: 89 },
      { title: 'The Walking Dead', value: 177 },
      { title: 'The 100', value: 100 },
      { title: 'Supernatural', value: 327 },
    ],
    aliases: ['Sobrenatural'],
  },
]

function buildMaratona(entries: readonly MaratonaEntry[]): Question[] {
  return entries.map((entry) => {
    const sorted = [...entry.items].sort((a, b) =>
      entry.criterion === 'premiere' ? a.value - b.value : b.value - a.value,
    )
    const winner = sorted[0]
    const runnerUp = sorted[1]
    if (!winner || !runnerUp || winner.value === runnerUp.value) {
      throw new Error(`Invalid maratona entry: tie for first place`)
    }
    const correctIndex = entry.items.findIndex((item) => item.title === winner.title)
    const prompt =
      entry.criterion === 'premiere'
        ? 'Qual dessas séries estreou primeiro?'
        : 'Qual dessas séries encerradas tem mais episódios regulares?'
    const orderedText =
      entry.criterion === 'premiere'
        ? `Ordem de estreia: ${formatList(sorted.map((item) => `${item.title} (${item.value})`))}.`
        : `Ordem de episódios regulares: ${formatList(sorted.map((item) => `${item.title} (${item.value})`))}.`

    return {
      kind: 'fixed',
      prompt,
      clues: [{ text: entry.clue }],
      options: entry.items.map((item) => item.title),
      correct: [correctIndex],
      explanation: orderedText,
      ...(entry.aliases ? { aliases: [...entry.aliases] } : {}),
    }
  })
}

// 6. Onde a turma se encontra? (steps, object -> detail -> setting)

interface CenarioEntry {
  readonly title: string
  readonly art: SceneArtId
  readonly steps: Triple<string>
  readonly distractors: Triple<string>
  readonly explanation: string
  readonly aliases?: readonly string[]
}

const CENARIO_DATA: readonly CenarioEntry[] = [
  {
    title: 'Friends',
    art: 'coffee-couch',
    steps: [
      'Uma caneca gigante de cerâmica colorida apoiada sobre uma mesa baixa de madeira.',
      'Um sofá grande de veludo laranja com placa de "Reservado" sempre por perto.',
      'Uma cafeteria aconchegante de esquina em Nova York, com palco pequeno para violão e balcão de espresso ao fundo.',
    ],
    distractors: ['How I Met Your Mother', 'Seinfeld', 'Gilmore Girls'],
    explanation:
      'Os três detalhes pertencem ao Central Perk, a cafeteria de Friends onde o grupo se reúne no sofá laranja com canecas enormes de café entre conversas e apresentações improvisadas.',
  },
  {
    title: 'How I Met Your Mother',
    art: 'pub-booth',
    steps: [
      'Canecos altos de chope gelado alinhados sobre um tampo envernizado de madeira escura.',
      'Uma cabine estofada de couro vermelho ocupada quase toda noite pelo mesmo grupo.',
      'Um pub irlandês subterrâneo em Nova York que fica bem embaixo do prédio onde parte da turma mora.',
    ],
    distractors: ['Friends', 'Brooklyn Nine-Nine', 'New Girl'],
    explanation:
      'Os três elementos descrevem o MacLaren’s Pub, o bar no porão do prédio de Ted e Marshall em How I Met Your Mother, onde os cinco amigos ocupam quase sempre a mesma cabine vermelha.',
    aliases: ['HIMYM', 'Como Eu Conheci Sua Mãe'],
  },
  {
    title: 'The Office (2005)',
    art: 'office-desk',
    steps: [
      'Um grampeador preso dentro de uma gelatina translúcida sobre a mesa de trabalho.',
      'Uma caneca branca com um título autoelogioso de chefia ao lado de caixas de resmas de papel.',
      'Uma filial corporativa cinzenta em Scranton, com persianas voltadas para a sala da gerência e uma recepção logo na entrada.',
    ],
    distractors: ['Parks and Recreation', 'Brooklyn Nine-Nine', 'Ruptura'],
    explanation:
      'Os três detalhes remetem à filial de Scranton da Dunder Mifflin em The Office (2005): o grampeador na gelatina, a caneca de "melhor chefe do mundo" e a rotina de vendas de papel.',
    aliases: ['The Office', 'The Office EUA'],
  },
  {
    title: 'A Grande Família (2001)',
    art: 'suburb-house',
    steps: [
      'Um bule de café passado e uma toalha de mesa estampada prontos para o almoço de domingo.',
      'Um sofá de sala sempre disputado e um quintal que divide o mesmo terreno com a casa da filha e do genro.',
      'Uma casa simples no subúrbio carioca que vira ponto de encontro diário entre um fiscal sanitário, uma dona de casa e o genro taxista.',
    ],
    distractors: ['Tapas & Beijos', 'Sai de Baixo', 'Os Normais'],
    explanation:
      'Os três elementos compõem a casa dos Silva em A Grande Família (2001), no subúrbio do Rio de Janeiro, onde os cafés, almoços e confusões domésticas de Lineu, Dona Nenê e Agostinho acontecem.',
    aliases: ['A Grande Família'],
  },
  {
    title: 'The Big Bang Theory',
    art: 'nerd-apartment',
    steps: [
      'Caixinhas brancas de comida chinesa com hashis espalhadas em volta da mesa de centro.',
      'Quadros brancos cobertos por equações de física ao lado de prateleiras de quadrinhos e colecionáveis.',
      'Um apartamento em Pasadena com um sofá de couro cujo canto exato tem dono inegociável — e um elevador sempre quebrado no corredor.',
    ],
    distractors: ['Friends', 'Two and a Half Men', 'Silicon Valley'],
    explanation:
      'Os três detalhes identificam o apartamento 4A em The Big Bang Theory, onde os jantares de comida para viagem, os quadros de equações e o lugar fixo de Sheldon no sofá se repetem a cada episódio.',
    aliases: ['Big Bang: A Teoria', 'TBBT'],
  },
  {
    title: 'Stranger Things',
    art: 'retro-basement',
    steps: [
      'Dados multifacetados de RPG e miniaturas espalhados sobre um tabuleiro desenhado à mão.',
      'Um rádio comunicador walkie-talkie robusto e uma pilha de quadrinhos dos anos 1980.',
      'Um porão com paredes de madeira escura, sofá xadrez e uma cabana de lençóis que serve de quartel-general em Hawkins.',
    ],
    distractors: ['Dark', 'Locke & Key', 'The Umbrella Academy'],
    explanation:
      'Os três elementos representam o porão da casa dos Wheeler em Stranger Things, onde Mike, Lucas, Dustin e Will jogam RPG, se falam por walkie-talkie e montam seu refúgio.',
  },
  {
    title: 'Brooklyn Nine-Nine',
    art: 'precinct-bullpen',
    steps: [
      'Um distintivo policial apoiado ao lado de um pote de iogurte e uma caneca de café.',
      'Um quadro branco de investigações cheio de post-its coloridos e uma sala de descanso com geladeira disputada.',
      'Uma delegacia movimentada em Nova York com escrivaninhas agrupadas em ilhas, sala de reuniões matinais e o gabinete envidraçado do capitão.',
    ],
    distractors: ['The Office (2005)', 'Law & Order: SVU', 'Parks and Recreation'],
    explanation:
      'Os três detalhes pertencem à 99ª delegacia de Brooklyn Nine-Nine, marcada pelas reuniões matinais, pelo quadro de casos, pelo iogurte de Terry e pela sala envidraçada do capitão Holt.',
    aliases: ['B99', 'Lei e Desordem'],
  },
  {
    title: 'Chaves',
    art: 'courtyard-barrel',
    steps: [
      'Um barril grande de madeira encostado perto da escada, usado como esconderijo e refúgio.',
      'Um varal atravessado no alto, uma bola quicando no chão e vasos de flores junto às portas numeradas.',
      'Um pátio aberto de cortiço cercado por casinhas coloridas onde vizinhos discutem o aluguel atrasado e crianças brincam o dia inteiro.',
    ],
    distractors: ['Chapolin', 'Todo Mundo Odeia o Chris', 'A Grande Família (2001)'],
    explanation:
      'Os três elementos desenham o pátio da vila de Chaves: o barril de madeira no canto, os vasos e varais nas portas numeradas e a convivência diária dos vizinhos.',
    aliases: ['El Chavo del Ocho'],
  },
  {
    title: 'Gilmore Girls',
    art: 'smalltown-diner',
    steps: [
      'Uma caneca branca recém-enchida por uma jarra de café preto que nunca esfria.',
      'Uma placa redonda proibindo o uso de celulares pendurada perto do balcão de madeira.',
      'Uma lanchonete acolhedora de cidadezinha em Connecticut, com mesas de fórmica, panquecas no café da manhã e um dono mal-humorado de boné virado.',
    ],
    distractors: ['Friends', 'Twin Peaks', 'Virgin River'],
    explanation:
      'Os três detalhes pertencem à Luke’s Diner, a lanchonete de Gilmore Girls em Stars Hollow, famosa pelo café incessante de Lorelai e Rory e pela placa de "proibido celular".',
    aliases: ['Tal Mãe, Tal Filha'],
  },
  {
    title: 'Tapas & Beijos',
    art: 'bridal-shop',
    steps: [
      'Um buquê de flores artificiais e uma fita métrica apoiados sobre o balcão de atendimento.',
      'Manequins exibindo vestidos brancos rendados atrás de uma vitrine voltada para a calçada.',
      'Uma loja de aluguel de roupas de casamento em Copacabana onde duas vendedoras inseparáveis desabafam sobre seus romances entre um ajuste e outro.',
    ],
    distractors: ['A Grande Família (2001)', 'Os Normais', 'Sob Pressão'],
    explanation:
      'Os três elementos remetem à Djalma Noivas, a loja de aluguel de vestidos em Copacabana onde Fátima e Sueli trabalham e comentam suas trapalhadas amorosas em Tapas & Beijos.',
  },
]

function buildCenario(entries: readonly CenarioEntry[]): Question[] {
  return entries.map((entry) => {
    const options = [entry.title, ...entry.distractors]
    const correct = [0]
    const art = SCENE_ART[entry.art]
    const clues: Clue[] = [
      { text: entry.steps[0], svg: art[0] },
      { text: entry.steps[1], svg: art[1] },
      { text: entry.steps[2], svg: art[2] },
    ]
    return {
      kind: 'steps',
      prompt: 'Em qual série a turma se encontra neste cenário?',
      clues,
      options,
      correct,
      explanation: entry.explanation,
      ...(entry.aliases ? { aliases: [...entry.aliases] } : {}),
    }
  })
}

export const series = {
  elenco: buildElenco(ELENCO_DATA),
  temporadas: buildTemporadas(TEMPORADAS_DATA),
  capaserie: buildCapaSerie(CAPASERIE_DATA),
  intruso: buildIntruso(INTRUSO_DATA),
  maratona: buildMaratona(MARATONA_DATA),
  cenario: buildCenario(CENARIO_DATA),
} satisfies Record<string, Question[]>
