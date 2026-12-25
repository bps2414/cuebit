// Each stage is a standalone illustration.
type Etapas = [string, string, string]

function svg(body: string, box = '0 0 360 200') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`
}

function path(d: string, fill: string, stroke = 'none', width = 1) {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
}

function line(d: string, stroke: string, width = 2) {
  return path(d, 'none', stroke, width)
}

function dot(x: number, y: number, r: number, fill: string) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
}

const ink = '#102037'
const paper = '#fff3ce'
const gold = '#ffbf52'
const mint = '#75f0ce'
const reef = '#ff755f'

// Symbols use shape and color. Keep the scale fixed as markers appear.
function pin(x: number, y: number, icon: string, color = gold) {
  return `<g transform="translate(${x} ${y})">${dot(0, 0, 16, ink)}${dot(0, 0, 13, color)}${line(icon, ink, 2.5)}</g>`
}

function mapa(area: string, walls: string, routes: string, pins: string): Etapas {
  const base = `<defs><pattern id="g" width="16" height="16" patternUnits="userSpaceOnUse">${dot(4, 4, 1, '#37516a')}</pattern></defs>`
    + `<rect width="360" height="200" fill="${ink}"/><rect width="360" height="200" fill="url(#g)"/>`
    + path(area, '#235468', '#57949f', 7) + line(area, mint, 1.5)
    + path(walls, ink, '#87aabc', 1.5)
  const trails = line(routes, '#12354a', 8) + `<g stroke-dasharray="7 5">${line(routes, paper, 3)}</g>`
  return [svg(base), svg(base + trails), svg(base + trails + pins)]
}

const tower = 'M-6 -7v5l2 2-1 7H5L4 0l2-2v-5M0 -7v3M-6 -2H6'
const gem = 'M0 -8 6 0 0 8-6 0Z'
const gate = 'M-7 6V-6H7V6M-7 1H7'
const target = 'M-5 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0M0 -8v4M0 4v4M-8 0h4M4 0h4'
const house = 'M-8 0 0-7 8 0M-5 -2v8H5v-8M0 6V2'
const rails = 'M-6 7l3-14H3L6 7M-4 -2H4M-5 3H5'
const flag = 'M-4 8V-8L7-4-4 0'
const bomb = 'M-6 2a5 5 0 1 0 10 0 5 5 0 1 0-10 0M-1 -3q0-5 4-3M7-7v1'

export const mapas = {
  arena: mapa(
    'M20 134 50 38 266 16 340 61 311 161 94 184Z',
    'M86 116 104 65 190 57ZM171 142 255 83 245 132ZM201 53l48-5-34 23ZM112 151l35-29 13 22Z',
    'M58 142 76 52 276 34 304 57 278 148 76 165 58 142 304 57',
    pin(58, 142, gem, mint) + pin(304, 57, gem, reef)
      + pin(129, 47, tower) + pin(184, 98, tower) + pin(236, 152, tower),
  ),
  nave: mapa(
    'M20 57 70 24H243L294 48 340 92 296 126 280 164 233 179H79L20 141Z',
    'M57 68h45V46h38v67H85V94H57ZM211 52h36l35 33h-71ZM211 119h57v19h-57Z',
    'M39 101V38H175V156H76V125H39V101M175 102H310M105 155V132M175 156H237',
    pin(39, 101, 'M0 -8 7 5H-7ZM0 -2V1', reef) + pin(175, 53, 'M-7 4H7M-5 3V0a5 5 0 0 1 10 0v3')
      + pin(105, 132, 'M2 -8-5 1H1L-2 8 6-2H0Z') + pin(310, 102, 'M-7 6 0-8 7 6 0 3Z', mint),
  ),
  campo: mapa(
    'M58 22H302Q326 22 326 54V73H344V127H326V146Q326 178 302 178H58Q34 178 34 146V127H16V73H34V54Q34 22 58 22Z',
    'M45 55Q45 33 67 33ZM293 33Q315 33 315 55ZM45 145Q45 167 67 167ZM293 167Q315 167 315 145Z',
    'M32 100H328M90 100Q90 41 150 41H210Q270 41 270 100T210 159H150Q90 159 90 100Z',
    pin(32, 100, gate, mint) + pin(328, 100, gate, reef) + pin(180, 100, 'M0 -7 7-2 4 6H-4L-7-2ZM0-7V0L4 6M0 0-4 6')
      + pin(90, 41, 'M-6 0H6M0-6V6') + pin(270, 159, 'M-6 0H6M0-6V6'),
  ),
  vale: mapa(
    'M18 61 96 27 176 53 219 21 273 16 327 42 342 119 311 145 254 143 241 176 148 184 126 149 35 158Z',
    'M77 50 104 42 136 61 106 77ZM231 68 270 40 309 58 303 82ZM74 136l29-27 23 18-18 13ZM260 130l24-26 26 19Z',
    'M57 98H188V164M188 98V60L246 36M188 98H308M57 98 49 135',
    pin(57, 98, 'M0 7V0Q-7 0-7-6 0-6 0 0 0-6 7-6 7 0 0 0', mint) + pin(188, 98, house)
      + pin(246, 36, 'M-6 6 5-5M-2-7Q6-7 7 2') + pin(188, 164, 'M-7 0Q0-8 5 0 0 8-7 0ZM5 0 8-4V4Z'),
  ),
  deserto: mapa(
    'M23 30H127V52H222V22H319V90H337V166H252V142H205V179H111V158H28Z',
    'M78 65H133V111H94V92H78ZM209 70H270V116H246V91H209ZM85 130H139V143H85Z',
    'M168 161V70H57V48M168 161 154 120H57V48M168 161 185 126H302V46M185 126V58H302',
    pin(57, 48, target, reef) + pin(302, 46, target, reef) + pin(168, 161, bomb)
      + pin(168, 93, 'M-7 7V-6H7V7M0-6V7M-3 1h1M2 1h1', mint),
  ),
  templo: mapa(
    'M19 58 67 19 120 57 180 19 240 57 293 19 341 58 324 132 219 167 180 184 141 167 36 132Z',
    'M82 74l36 5 29-14v51H95ZM213 65l29 14 36-5-13 42H213Z',
    'M180 156V48M180 156 61 113V51M180 156 299 113V51M180 92 197 120 243 136',
    pin(61, 51, target) + pin(180, 48, target) + pin(299, 51, target) + pin(180, 156, 'M0-8 7 6H-7ZM0-2V6', reef),
  ),
  rio: mapa(
    'M24 31H145V60H215V31H336V169H215V140H145V169H24Z',
    'M145 85H215V115H145ZM49 65h35v14H49ZM276 121h35v14H276Z',
    'M62 100 107 61 180 72 253 61 298 100 253 139 180 128 107 139Z',
    pin(62, 100, 'M-6 5-7-5-3-2 0-7 3-2 7-5 6 5Z', mint) + pin(298, 100, 'M-6 5-7-5-3-2 0-7 3-2 7-5 6 5Z', reef)
      + pin(107, 61, tower, mint) + pin(107, 139, tower, mint) + pin(253, 61, tower, reef) + pin(253, 139, tower, reef),
  ),
  trilhos: mapa(
    'M17 29 343 29V171H17Z',
    'M118 37h82v21h-82ZM44 89h68v22H44ZM221 138h87v24h-87ZM271 89h46v22h-46Z',
    'M31 47H77L137 100H201L255 47H332M31 151H164L214 100H248',
    pin(43, 47, rails, mint) + pin(160, 100, gem) + pin(203, 112, gem) + pin(291, 47, rails, mint)
      + pin(92, 151, 'M-8 1Q-7 6-3 6H4Q7 6 8 1M-4 2l3-9 3 4 4-1', reef),
  ),
  portas: mapa(
    'M23 18H98L337 69V131L98 182H23Z',
    'M85 25h10v30H85ZM85 81h10v35H85ZM85 145h10v30H85ZM161 40h10v43h-10ZM161 110h10v50h-10ZM238 58h10v48h-10ZM238 131h10v13h-10Z',
    'M39 68H96L165 96 243 119 309 100M39 130H96L165 96',
    pin(90, 68, gate) + pin(90, 130, gate) + pin(166, 96, gate) + pin(243, 119, gate) + pin(309, 100, flag, mint),
  ),
  labirinto: mapa(
    'M24 16H336V184H24Z',
    'M65 52h30v30H65ZM165 52h30v30h-30ZM265 52h30v30h-30ZM65 118h30v30H65ZM165 118h30v30h-30ZM265 118h30v30h-30Z',
    'M44 35H316V164H44ZM44 100H316M130 35V164M230 35V164',
    pin(130, 100, bomb, reef) + pin(230, 35, bomb, reef) + pin(230, 164, 'M-6 0H6M0-6V6', mint)
      + pin(44, 100, 'M-7 0H7M0-7V7M-5-5 5 5M5-5-5 5'),
  ),
}

// Keep the background out of both early crops until the last frame.
function capa(sky: string, horizon: string, detail: string, middle: string, scene: string): Etapas {
  const background = `<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${horizon}"/></linearGradient></defs><rect width="360" height="200" fill="url(#s)"/>`
  return [
    svg(background + detail, '153 85 54 30'),
    svg(background + middle + detail, '90 50 180 100'),
    svg(background + scene + middle + detail),
  ]
}

const peaks = (color: string) => path('M0 96 39 78 67 91 136 53 195 107 229 77 263 89 293 64 360 105V200H0Z', color)
const city = (color: string) => path('M0 35H38V86H47V60H70V23H86V117H109V88H129V146H221V112H257V52H269V36H282V92H304V72H321V17H360V200H0Z', color)
const rays = (color: string) => path('M0 0H43L171 160ZM135 0H157L180 151ZM292 0H355L205 166Z', color)

export const capas = {
  oeste: capa('#ab2937', '#ffd370',
    path('M133 111Q143 103 145 76Q150 64 168 72Q180 78 197 68Q214 63 219 111Z', '#663326', ink, 3)
      + path('M141 92Q175 101 216 89L218 104Q176 115 138 105Z', ink)
      + path('M176 96l6 5-6 5-6-5Z', gold) + line('M152 85l3-8 13 3', '#dda063', 3),
    path('M81 96Q172 121 270 92Q254 129 192 126Q98 126 81 96Z', '#6e362a', ink, 4)
      + path('M162 126H198V200H162Z', ink) + line('M169 133v34M191 142v37', '#965438', 3),
    dot(258, 66, 48, '#ffdb83') + path('M0 69 21 65 28 36H65L71 87 114 106 149 113 238 94 290 81 294 53H311L318 78 360 93V200H0Z', '#ac4031')
      + path('M0 125 133 146 248 131 360 112V200H0Z', '#532134')
      + line('M0 145 360 178M0 172 360 194M38 119V200M304 126V200', ink, 9)
      + line('M48 109V68M34 85v9h14M59 78v10H48', ink, 6),
  ),
  oceano: capa('#12becb', '#05234c',
    dot(180, 100, 23, paper) + dot(180, 100, 19, ink) + dot(180, 100, 14, '#1284a4')
      + line('M171 99q1-6 8-8', mint, 3) + dot(186, 105, 2, mint),
    path('M119 113Q118 59 180 58Q242 59 241 113Z', '#d9eee8', ink, 3)
      + path('M111 108H249L240 131H121Z', '#ff7835', ink, 3)
      + line('M138 125h84M145 79l8-4M208 75l8 4', paper, 3) + line('M214 65V39', ink, 3)
      + dot(214, 40, 4, reef),
    rays('#43d9d6') + path('M0 157Q46 113 99 156T236 172L360 110V200H0Z', '#055478')
      + line('M34 200Q70 165 42 119T52 53M55 200Q91 176 69 123M307 200Q273 114 322 83', ink, 11)
      + line('M300 198v-36l24-26M300 171l-21-19M323 137v-15M69 192l18-26 16-5M88 165v-15', reef, 6)
      + dot(75, 77, 5, mint) + dot(86, 61, 3, mint) + dot(279, 49, 6, mint),
  ),
  blocos: capa('#5d97d8', '#e1fff5',
    path('M128 74H232V156H128Z', '#915541') + path('M128 74H232V94H212V108H199V95H178V104H167V94H148V116H136V101H128Z', '#62983b')
      + path('M135 79h22v8h-22ZM182 80h14v10h-14ZM205 81h19v7h-19Z', '#b7db50')
      + path('M148 121h18v9h-18ZM182 106h11v11h-11ZM212 118h11v20h-11ZM175 139h21v9h-21Z', '#683e34'),
    path('M128 74 154 49H257L232 74Z', '#a5d444') + path('M232 74 257 49V131L232 156Z', '#5c4035')
      + path('M232 74 257 49V73L232 98Z', '#446a36') + path('M164 57h20v8h-20ZM203 61h14v8h-14Z', '#76b03c'),
    path('M28 26h44v26H28ZM267 17h47v8h24v10h-71Z', paper)
      + path('M0 119H39V99H96V136H273V112H316V79H360V200H0Z', '#58965b')
      + path('M0 153H86V176H260V141H360V200H0Z', '#3e702e')
      + path('M54 85h17v68H54ZM283 103h14v46h-14Z', '#754c32')
      + path('M23 70H46V56H80V70H100V99H23ZM262 92H277V76H308V92H319V115H262Z', '#29532c'),
  ),
  festival: capa('#6844ae', '#ffcb59',
    path('M111 93 149 88 177 70H215L241 92 258 97 251 117H104Z', '#f95987', ink, 3)
      + path('M157 89 179 75H210L229 90Z', ink) + line('M196 76V90M114 100h17M224 100h23', paper, 3)
      + path('M166 101H207L197 110H157Z', '#b92f66'),
    dot(143, 117, 18, ink) + dot(143, 120, 9, paper) + dot(223, 117, 18, ink) + dot(223, 120, 9, paper)
      + line('M44 89H131M14 108H93M67 120H99', gold, 3)
      + path('M0 134 360 120V200H0Z', ink) + line('M0 153 360 136M0 180 360 156', '#b15d91', 3),
    dot(278, 52, 37, gold) + peaks('#943c73')
      + line('M43 134V59M25 79V94H43M60 65V86H43M294 125V64M309 86V97H294', ink, 9)
      + line('M80 127V20L49 34 80 45M332 123V24L304 40 332 49', mint, 4)
      + path('M123 17Q110 37 146 69Q180 38 167 17Q145-3 123 17Z', reef) + line('M138 35h16M142 70h7', paper, 4),
  ),
  tesouro: capa('#15789c', '#ffe48c',
    dot(180, 100, 30, gold) + dot(180, 100, 26, ink) + dot(180, 100, 22, paper)
      + path('M196 84 185 105 164 116 175 95Z', ink) + path('M196 84 185 105 175 95Z', reef) + dot(180, 100, 3, gold),
    path('M90 61 123 68 161 52 210 65 254 58 276 137 238 132 182 151 137 140 109 150Z', '#e9b966', ink, 3)
      + path('M105 83 134 77 140 97 128 118 117 108Z', '#619f78') + line('M223 82l22 20M245 82l-22 20', '#b33432', 5)
      + line('M133 124l5 4m11 4 5 1m63-13 5-5', ink, 3),
    dot(274, 49, 33, paper) + path('M0 104Q53 89 128 106T289 102L360 98V200H0Z', '#155279')
      + line('M47 128V23M18 47H71M283 111V42M263 58H304', ink, 4)
      + path('M21 50H71L79 92H12Q27 64 21 50ZM265 61H303L310 95H258Z', paper)
      + path('M5 115H89L68 135H25ZM252 107H321L300 124H265ZM0 152 360 135V200H0Z', ink)
      + line('M18 167 320 152M108 185 354 170', '#875341', 4),
  ),
  beco: capa('#512c7b', '#ff805b',
    path('M144 65H216V135H144Z', ink, '#eb568c', 4)
      + path('M164 112Q180 79 196 112Q200 126 180 120Q160 126 164 112Z', gold)
      + dot(160, 97, 5, gold) + dot(172, 86, 6, gold) + dot(188, 86, 6, gold) + dot(200, 97, 5, gold),
    line('M209 60H260M223 125H273M223 70l24-10', ink, 6) + line('M144 135H216V65', mint, 2)
      + path('M0 0H117V200H0ZM242 0H360V200H242Z', '#242243')
      + line('M38 37V67H72V37ZM47 46V54M62 46V54M298 144H331M298 155H321', mint, 4)
      + line('M103 61V120H79M251 97H293M253 105H322M91 132H111', '#ff687c', 3),
    line('M0 4Q151 115 360 0M31 0Q241 84 310 4', ink, 4)
      + path('M112 186 180 138 247 186 213 200H142Z', '#b04d86')
      + line('M145 175h55m-78 12h80m-31-29h19', gold, 3)
      + line('M146 43V23H159V36H174M199 24H214V42H231', mint, 3),
  ),
  palco: capa('#421067', '#fa6351',
    path('M157 82 171 88 185 70 204 87 192 120 164 129 152 110Z', '#ed3c4d', ink, 3)
      + line('M162 117 201 78M169 121 207 83', paper, 2) + line('M167 99l12 12M177 89l12 12', ink, 5),
    path('M151 86Q114 72 127 99Q131 107 112 114Q88 130 131 155Q157 175 167 145L213 113 183 115 265 37 248 21 172 83Z', '#a51349', ink, 4)
      + line('M196 87 246 37', ink, 14) + line('M198 85 247 36', paper, 3)
      + line('M205 68l8 8M214 59l8 8M223 50l8 8', gold, 3),
    rays('#bf456e') + path('M0 53 80 84 39 95 105 131 10 102 42 89ZM338 54 294 106 321 98 247 163 291 111 262 124Z', gold)
      + line('M15 174H343', ink, 26) + dot(100, 174, 10, mint) + dot(140, 174, 10, reef) + dot(180, 174, 10, gold)
      + dot(220, 174, 10, '#5193ff') + dot(260, 174, 10, '#ff8837'),
  ),
  laboratorio: capa('#2f4457', '#dbded2',
    path('M141 75 193 75 218 91V138H161L141 120Z', paper, ink, 2)
      + path('M141 75 161 91H218L193 75Z', '#b4c3cc') + path('M141 75 161 91V138L141 120Z', '#8394a0')
      + line('M169 91 178 100H200L208 91M169 138 178 128H200L208 138M141 97 161 114H218', ink, 2)
      + dot(189, 114, 13, ink) + dot(189, 114, 9, mint),
    path('M90 0H270V134H90Z', '#bccbd3') + line('M90 134H270M90 65H270M110 0V134L31 200M250 0V134L329 200M180 0V134', '#687987', 2)
      + path('M145 141 224 141 253 151 124 151Z', '#405361'),
    path('M0 0H90V200H0ZM270 0H360V200H270Z', '#314555')
      + line('M47 34a24 64 0 1 1-1 0M314 34a24 64 0 1 1-1 0', ink, 18)
      + line('M47 34a24 64 0 1 1-1 0', '#32cdfa', 8) + line('M314 34a24 64 0 1 1-1 0', '#ff9d32', 8),
  ),
  quarentena: capa('#859b86', '#ffdea4',
    path('M142 68Q180 36 218 68L210 112 180 145 150 112Z', '#554e3e', ink, 4)
      + dot(161, 89, 16, ink) + dot(199, 89, 16, ink) + dot(161, 89, 12, '#7c9481') + dot(199, 89, 12, '#7c9481')
      + line('M154 89l6-7M193 90l7-8', paper, 3) + dot(180, 121, 16, ink) + line('M174 116h12M172 122h16M174 128h12', '#aaab88', 3),
    path('M106 170 128 90 175 45 224 84 244 170Z', '#373d32') + dot(139, 120, 18, ink) + dot(139, 120, 13, '#95905b')
      + line('M130 116h16M130 122h16', ink, 3) + dot(112, 73, 3, paper) + dot(232, 57, 2, paper) + dot(240, 111, 4, paper),
    city('#45584a') + line('M20 0Q30 54 7 83M80 23Q81 107 50 130M341 5Q292 56 325 145', '#233b34', 8)
      + path('M0 137 135 152 284 140 360 117V200H0Z', '#182d28')
      + line('M312 156 270 82M292 126l19-6M281 102l-21 12M74 187l30-46M82 175l-13-22', '#a6b05f', 7)
      + dot(54, 90, 3, paper) + dot(267, 33, 3, paper) + dot(33, 145, 2, paper),
  ),
  vigia: capa('#ac3e46', '#ffd370',
    path('M138 83 180 59 222 83Z', ink) + path('M145 83H215V109H145Z', gold, ink, 4)
      + line('M160 83V109M180 83V109M200 83V109M131 104H229M131 104V114H229V104', ink, 3)
      + path('M148 86h8v10h-8ZM184 86h12v10h-12Z', paper),
    line('M151 113 135 183M209 113 225 183M151 113 224 168M209 113 138 168M180 60V31', ink, 5)
      + line('M198 70V40M190 49h16M195 43h6', ink, 2),
    dot(107, 53, 32, paper) + peaks('#d26545') + path('M0 121 87 101 137 161 246 144 360 73V200H0Z', '#823449')
      + path('M0 138 72 164 188 153 259 162 360 133V200H0ZM38 56 15 118H26L5 151H70L51 118H61ZM311 49 288 118H299L275 151H347L323 118H334Z', ink)
      + line('M246 72q16-9 2-26t15-31M267 66q10-6 4-18', '#f4b285', 7),
  ),
}
