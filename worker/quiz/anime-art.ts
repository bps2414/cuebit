import type { Question } from '../../shared/quiz.ts'

// Render the incomplete illustration and the four candidate fragments independently.
const tinta = '#15182c'
const papel = '#fff4d8'

function svg(largura: number, altura: number, arte: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largura} ${altura}">${arte}</svg>`
}

const motivos = {
  'Barco a vela': '<path d="M10 61h76L72 78H26Z"/><path fill="currentColor" d="M45 13v42H16Q36 38 45 13Z"/><path d="M52 22v33h27Z"/><path fill="none" d="M10 84q9-5 19 0t19 0 19 0 19 0"/>',
  'Caderno fechado': '<path d="M21 22 67 10l9 62-46 13-9-6Z"/><path fill="currentColor" d="M20 20 65 9l9 56-46 13Z"/><path fill="none" d="m29 19 8 56m0-43 22-6m-21 13 14-4"/>',
  'Raio em zigue-zague': '<path fill="currentColor" d="M48 10h24L54 38h21L26 87l13-34H21Z"/><path d="m17 19 9 11M75 72l7 8M16 66l-6 5"/>',
  'Estrela de arremesso': '<path fill="currentColor" d="M46 8Q47 34 59 35L88 46Q62 47 61 59L50 88Q49 62 37 61L8 50Q34 49 35 37Z"/><circle cx="48" cy="48" r="8"/>',
  'Bola de vôlei': '<circle cx="48" cy="48" r="35"/><path fill="currentColor" d="M48 48Q34 29 50 13q15 1 23 10-23 1-25 25Q73 43 81 60q-4 11-16 18 1-17-17-30-10 23-31 16-5-11-3-22 12 18 34 6Z"/><path fill="none" d="M48 48Q43 21 63 17M48 48Q71 50 74 70M48 48Q28 64 14 53"/>',
  'Espada na diagonal': '<path fill="currentColor" d="M27 59 76 10l9-1-1 11-48 48Z"/><path d="m28 63-17 17 6 6 17-18M19 52l26 26"/><path fill="none" d="m39 58 35-35"/>',
  'Gancho preso a um cabo': '<path fill="none" d="M11 14q24 2 15 16T42 41"/><path fill="currentColor" d="m37 44 8-8 23 23q8-10 3-27L60 36l9-22 16 15-8 1q10 26-6 41T27 77l-1 8-15-16 22-9-4 11q16 5 28-4Z"/>',
  'Saxofone': '<path fill="currentColor" d="M29 16h18q10 0 10 13v37q0 10 9 3l4-14-9-7 26 6-7 6q-3 28-22 25-16-2-15-20l3-36q0-6-17-6Z"/><path d="m30 16-15 7 15 1M39 38h12M38 48h12M37 58h12"/>',
  'Lua crescente': '<path fill="currentColor" d="M57 11a37 37 0 1 0 27 51A33 33 0 0 1 57 11Z"/><path d="m69 20 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"/>',
  'Radar de bolso': '<path d="M40 17V8h16v9"/><circle cx="48" cy="51" r="34"/><circle fill="currentColor" cx="48" cy="51" r="26"/><path fill="none" stroke-width="2" d="M22 51h52M48 25v52m0-26 17-17"/><circle cx="38" cy="39" r="4"/><circle cx="57" cy="63" r="4"/>',
  'Chave antiga': '<path fill="currentColor" fill-rule="evenodd" d="M44 52a22 22 0 1 1 8-8l32 31-9 9-6-6-6 6-9-9 6-6ZM24 31a7 7 0 1 0 14 0 7 7 0 1 0-14 0"/>',
  'Ampulheta': '<path d="M24 14h48Q71 38 54 48q17 10 18 34H24q1-24 18-34Q25 38 24 14Z"/><path fill="currentColor" d="M33 30h30L48 46Zm-3 47 18-15 18 15Z"/><path d="M18 12h60M18 84h60M48 49v5"/>',
}

type Motivo = keyof typeof motivos
type Paleta = [ceu: string, luz: string, fundo: string]

function recorte(motivo: Motivo, cor: string) {
  return svg(96, 96, `<rect width="96" height="96" fill="${tinta}"/>
    <circle cx="48" cy="48" r="42" fill="${cor}" opacity=".35"/>
    <g fill="${papel}" color="${cor}" stroke="${tinta}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${motivos[motivo]}</g>`)
}

function capa([ceu, luz, fundo]: Paleta, cena: string) {
  return svg(320, 184, `<path fill="${ceu}" d="M0 0h320v184H0z"/>
    <circle cx="68" cy="60" r="38" fill="${luz}"/>
    <path fill="${papel}" opacity=".55" d="m6 71 90-5 21 5zm26-16 41-4 12 4zm181-4 84-6 18 6z"/>
    <path fill="${fundo}" d="M0 88 62 115 104 89 165 110 241 77 271 106 320 79V184H0Z"/>
    <g fill="${tinta}" color="${luz}">${cena}</g>
    <path fill="${tinta}" d="M0 159 67 150 155 162 242 149 320 156V184H0Z"/>
    <g fill="none" stroke="${papel}"><path d="M9 27V9h18m266 0h18v18M9 157v18h18m266 0h18v-18" stroke-width="2"/>
    <rect x="112" y="44" width="96" height="96" fill="${tinta}" stroke-dasharray="5 4" stroke-width="2"/></g>`)
}

function fragmento(text: string, explanation: string, cores: Paleta, cena: string,
  options: [Motivo, Motivo, Motivo, Motivo]): Question {
  return {
    kind: 'fixed', prompt: 'Qual recorte completa a capa?', clues: [{ text, svg: capa(cores, cena) }],
    options, images: options.map(opcao => recorte(opcao, cores[1])), correct: [0], explanation,
  }
}

export const fragmentos: Question[] = [
  fragmento('As ondas cercam um tesouro. Falta o transporte da tripulação pirata.',
    'One Piece — o barco a vela leva o bando do Chapéu de Palha de ilha em ilha.',
    ['#ef7456', '#ffe49c', '#307897'],
    '<path d="M0 103q24-23 56 0t55 0v53H0Zm209 12q28-24 59-3t52-5v51H209Z"/><path fill="none" stroke="currentColor" stroke-width="3" d="M0 118q24-19 54 0t46 0m120 13q18-12 42 0t55-2M211 68l12 5 11-10m4-22 9 6 9-8"/><path d="M250 110V84q22-19 44 0v26Z"/><path stroke="currentColor" stroke-width="4" d="M250 93h44m-23-2v9"/>',
    ['Barco a vela', 'Gancho preso a um cabo', 'Chave antiga', 'Radar de bolso']),
  fragmento('Sobre os prédios, uma maçã e penas pretas. Falta o objeto em que se escrevem nomes.',
    'Death Note — escrever um nome no caderno exige ter em mente o rosto da pessoa.',
    ['#9d3049', '#ffab74', '#552a48'],
    '<path d="M0 168V82h28v32h9V93h16v38h16V80h31v86Zm214 0V94h17v29h12V79h20v14h29V67h28v100ZM243 44q-19-12-20 6 4 24 20 17 15 6 19-17-2-16-19-6m0-3q1-14 16-13-2 12-16 13M16 38Q36 13 69 23L43 39l3-7-9 9Z"/><path stroke="currentColor" stroke-width="5" stroke-dasharray="5 6" d="M74 93h23M74 104h23m176 4h22m-22 10h22"/>',
    ['Caderno fechado', 'Ampulheta', 'Lua crescente', 'Chave antiga']),
  fragmento('Há faíscas nos postes da estrada. Falta o símbolo do ataque elétrico do primeiro parceiro de Ash.',
    'Pokémon — o raio representa a descarga elétrica de Pikachu.',
    ['#4c78aa', '#ffd554', '#335377'],
    '<path d="M40 160V42h6v118ZM21 51h44v6H21Zm0 15h44v6H21Zm228 91V23h7v138Zm-21-116h49v6h-49Zm0 15h49v6h-49Z"/><path fill="none" stroke="#15182c" stroke-width="2" d="M0 58Q71 19 158 36T320 21M0 75Q70 52 101 69m111-5q57 2 108-25"/><path fill="currentColor" d="m73 89 11 8 10-12-3 15 12 6-16 1-4 15-4-14-14 1 12-8Zm205 4 6-12 1 12 11 3-11 3-3 13-2-13-10-4Z"/>',
    ['Raio em zigue-zague', 'Lua crescente', 'Bola de vôlei', 'Radar de bolso']),
  fragmento('Alvos de madeira marcam o campo de treino ninja. Falta a arma de quatro pontas.',
    'Naruto — a shuriken é uma arma de arremesso usada no treino dos ninjas.',
    ['#df7143', '#ffdc84', '#975055'],
    '<path d="M0 160V19l28 5 11 22-15 27 6 87Zm278 0 8-68-29-26 4-5 26 12 5-73h28v169ZM60 95h9v60h-9Zm166 9h9v53h-9Z"/><g stroke="currentColor" stroke-width="4"><circle cx="64" cy="92" r="28"/><circle cx="64" cy="92" r="14"/><circle cx="231" cy="103" r="19"/><circle cx="231" cy="103" r="7"/></g>',
    ['Estrela de arremesso', 'Espada na diagonal', 'Gancho preso a um cabo', 'Chave antiga']),
  fragmento('Rede alta, piso de quadra e penas de corvo. Falta o que o levantador manda para o atacante.',
    'Haikyu!! — o corvo lembra o Karasuno, time de vôlei de Hinata e Kageyama.',
    ['#f28538', '#ffedbc', '#b75433'],
    '<path d="M22 42h7v121h-7zm269 0h7v121h-7z"/><path stroke="#15182c" stroke-width="60" stroke-dasharray="2 11" d="M27 87h268"/><path stroke="#15182c" stroke-width="2" d="M26 70h267M26 83h267M26 96h267M26 109h267"/><path stroke="currentColor" stroke-width="7" d="M26 56h267"/><path d="M40 151q11-25 46-27l-16 13-1-6-5 9ZM242 41q10-22 38-20l-13 11-1-5-5 9Z"/>',
    ['Bola de vôlei', 'Radar de bolso', 'Estrela de arremesso', 'Ampulheta']),
  fragmento('Glicínias pendem sobre a trilha noturna. Falta a lâmina de nichirin que o caçador leva à cintura.',
    'Demon Slayer — os caçadores usam espadas de nichirin para enfrentar demônios.',
    ['#564682', '#ffc4ec', '#393762'],
    '<path d="M0 0h101L51 19 34 48l-5 112H6L17 39Zm320 0H196l69 19 21 20-4 120h26l-6-119Z"/><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="10" stroke-dasharray="3 10" d="M43 17v49m14-56v29m16-33v52m15-56v19m142-13v49m15-43v71m16-62v23m13-18v41"/>',
    ['Espada na diagonal', 'Gancho preso a um cabo', 'Estrela de arremesso', 'Saxofone']),
  fragmento('Muralhas cercam os telhados. Falta a peça que prende o cabo do equipamento de manobra a um prédio.',
    'Attack on Titan — os ganchos fixam os cabos que permitem aos soldados se deslocar pelo ar.',
    ['#d69d72', '#ffebaf', '#7d5860'],
    '<path d="M0 65h106v8H0Zm213 0h107v8H213ZM6 70h11v78H6zm38 0h11v78H44zm38 0h11v78H82zm145 0h11v78h-11zm38 0h11v78h-11zm38 0h11v78h-11Z"/><path d="M0 166v-48l25-21 36 29 22-16 28 24v33Zm210 0v-35l28-24 25 18 28-35 29 23v54Z"/><path stroke="currentColor" stroke-width="7" stroke-dasharray="6 6" d="M14 130h26m32 7h23m134-5h19m33-12h23"/>',
    ['Gancho preso a um cabo', 'Ampulheta', 'Caderno fechado', 'Radar de bolso']),
  fragmento('Entre um planeta e discos de vinil, falta o instrumento de sopro que traz o jazz aos caçadores de recompensas.',
    'Cowboy Bebop — o saxofone faz a ponte entre a trilha de jazz e as viagens da nave Bebop.',
    ['#28426d', '#f99664', '#253055'],
    '<ellipse cx="65" cy="60" rx="59" ry="10" transform="rotate(-24 65 60)" fill="none" stroke="#15182c" stroke-width="5"/><circle cx="267" cy="94" r="44"/><g fill="none" stroke="currentColor"><circle cx="267" cy="94" r="38"/><circle cx="267" cy="94" r="31"/><circle cx="267" cy="94" r="10" stroke-width="12"/><path d="M21 22v12m-6-6h12m59 84v16m-8-8h16m138-98v14m-7-7h14"/></g>',
    ['Saxofone', 'Barco a vela', 'Chave antiga', 'Espada na diagonal']),
  fragmento('No céu de Tóquio, falta o astro em forma de arco que também marca a testa da gata Luna.',
    'Sailor Moon — a lua crescente na testa de Luna liga a gata à guardiã da Lua.',
    ['#885289', '#ffe3a1', '#49376c'],
    '<path d="M0 164v-58h26v19h16V85h16v44h19v-26h17v62Zm213 0v-64h16v20h15l21-81 22 83h16V85h17v81Z"/><path d="M248 86h35m-20-65v31" stroke="#15182c" stroke-width="5"/><path fill="currentColor" d="m214 19 3 10 10 3-10 3-3 10-3-10-10-3 10-3Zm75 30 3 8 8 3-8 2-3 9-2-9-9-2 9-3Z"/><path stroke="currentColor" stroke-width="4" stroke-dasharray="4 5" d="M4 121h19m22-25h12m23 19h13m165-7h15m-18 10h21"/>',
    ['Lua crescente', 'Raio em zigue-zague', 'Estrela de arremesso', 'Ampulheta']),
  fragmento('Sete pontos espalhados pelas montanhas. Falta o aparelho que Bulma usa para localizar as esferas.',
    'Dragon Ball — o radar de Bulma mostra onde procurar as sete Esferas do Dragão.',
    ['#359aab', '#ffce6b', '#226279'],
    '<path d="M0 164V84l22-20 33 65 23-38 31 43v32Zm211 0v-41l28-52 20 32 25-67 36 70v60Z"/><g fill="currentColor" stroke="#15182c" stroke-width="2"><circle cx="24" cy="92" r="7"/><circle cx="52" cy="136" r="7"/><circle cx="81" cy="109" r="7"/><circle cx="132" cy="24" r="7"/><circle cx="235" cy="92" r="7"/><circle cx="279" cy="68" r="7"/><circle cx="301" cy="124" r="7"/></g>',
    ['Radar de bolso', 'Bola de vôlei', 'Ampulheta', 'Chave antiga']),
]
