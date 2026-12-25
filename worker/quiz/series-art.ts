const SVG_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" role="img">'

function wrap(body: string): string {
  return `${SVG_OPEN}${body}</svg>`
}

/** One horizontal bar per season with one dot per regular episode. */
export function seasonBarsSvg(seasons: readonly number[]): string {
  const count = seasons.length
  const maxEps = Math.max(...seasons, 1)
  const rowH = Math.min(24, Math.floor(144 / Math.max(count, 1)))
  const startY = Math.round((180 - count * rowH) / 2)
  const step = Math.min(14, 240 / maxEps)
  const r = Number(Math.max(2.3, Math.min(4.6, step * 0.34)).toFixed(2))
  const trackH = Math.max(10, Math.min(16, rowH - 4))
  const rows: string[] = [
    '<rect width="320" height="180" rx="14" fill="#101522"/>',
    '<rect x="6" y="6" width="308" height="168" rx="10" fill="none" stroke="#222d46" stroke-width="1.5"/>',
  ]

  const dots: string[] = []
  seasons.forEach((eps, idx) => {
    const cy = Math.round(startY + idx * rowH + rowH / 2)
    const barW = Math.round(eps * step + 10)
    const ty = Math.round(cy - trackH / 2)
    rows.push(
      `<text x="38" y="${cy + 3}" text-anchor="end" fill="#8b9ab8" font-family="system-ui,sans-serif" font-size="10" font-weight="600">T${idx + 1}</text>`,
      `<rect x="46" y="${ty}" width="${barW}" height="${trackH}" rx="${Math.round(trackH / 2)}" fill="#1a243b"/>`,
    )
    for (let i = 0; i < eps; i++) {
      const cx = Number((52 + i * step + step / 2).toFixed(1))
      dots.push(`<circle cx="${cx}" cy="${cy}" r="${r}"/>`)
    }
  })

  return wrap(`${rows.join('')}<g fill="#38bdf8">${dots.join('')}</g>`)
}

export type CoverArtId =
  | 'neon-mall'
  | 'desert-rv'
  | 'blueprint-origami'
  | 'dusk-barn'
  | 'vintage-circus'
  | 'polar-station'
  | 'misty-london'
  | 'beach-wreck'
  | 'cargo-port'
  | 'miami-frost'

/** Authorial symbolic illustrations of non-spoiler season landmarks (no text, numbers or logos). */
export const COVER_ART: Record<CoverArtId, string> = {
  // Summer 1985 neon mall facade, Ferris wheel and July 4th fireworks
  'neon-mall': wrap(
    '<defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#120b2e"/><stop offset="65%" stop-color="#2a1454"/><stop offset="100%" stop-color="#14182b"/></linearGradient></defs>' +
      '<rect width="320" height="180" rx="12" fill="url(#g1)"/>' +
      '<g stroke="#f472b6" stroke-width="1.5" stroke-linecap="round">' +
      '<line x1="74" y1="30" x2="74" y2="16"/><line x1="74" y1="30" x2="86" y2="21"/><line x1="74" y1="30" x2="88" y2="34"/>' +
      '<line x1="74" y1="30" x2="79" y2="44"/><line x1="74" y1="30" x2="62" y2="41"/><line x1="74" y1="30" x2="60" y2="27"/>' +
      '</g>' +
      '<g stroke="#38bdf8" stroke-width="1.4" stroke-linecap="round">' +
      '<line x1="252" y1="36" x2="252" y2="23"/><line x1="252" y1="36" x2="264" y2="30"/><line x1="252" y1="36" x2="262" y2="46"/>' +
      '<line x1="252" y1="36" x2="242" y2="46"/><line x1="252" y1="36" x2="240" y2="30"/>' +
      '</g>' +
      '<circle cx="72" cy="108" r="34" fill="none" stroke="#67e8f9" stroke-width="2" opacity="0.85"/>' +
      '<circle cx="72" cy="108" r="18" fill="none" stroke="#f472b6" stroke-width="1.4" opacity="0.7"/>' +
      '<path d="M72 74v68M38 108h68M48 84l48 48M96 84l-48 48" stroke="#67e8f9" stroke-width="1" opacity="0.55"/>' +
      '<path d="M56 154l16-46 16 46" fill="none" stroke="#94a3b8" stroke-width="2.5"/>' +
      '<rect x="132" y="88" width="154" height="66" rx="4" fill="#1e1b4b" stroke="#ec4899" stroke-width="2"/>' +
      '<path d="M164 154v-34a45 34 0 0 1 90 0v34" fill="#0f172a" stroke="#22d3ee" stroke-width="3"/>' +
      '<path d="M178 154v-28a31 24 0 0 1 62 0v28" fill="none" stroke="#f472b6" stroke-width="2"/>' +
      '<rect x="142" y="100" width="16" height="22" rx="2" fill="#22d3ee" opacity="0.45"/>' +
      '<rect x="260" y="100" width="16" height="22" rx="2" fill="#22d3ee" opacity="0.45"/>' +
      '<rect y="152" width="320" height="28" fill="#0b1020"/>' +
      '<line x1="128" y1="154" x2="290" y2="154" stroke="#ec4899" stroke-width="2" opacity="0.7"/>',
  ),

  // New Mexico desert sunset, parked RV silhouette and yellow rising vapor
  'desert-rv': wrap(
    '<defs><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7c2d12"/><stop offset="52%" stop-color="#ea580c"/><stop offset="100%" stop-color="#fbbf24"/></linearGradient></defs>' +
      '<rect width="320" height="180" rx="12" fill="url(#g2)"/>' +
      '<circle cx="242" cy="54" r="24" fill="#fef08a" opacity="0.9"/>' +
      '<path d="M0 116l42-22h34l18 22h40l26-16h44l20 16h96v64H0z" fill="#9a3412" opacity="0.7"/>' +
      '<rect y="132" width="320" height="48" fill="#78350f"/>' +
      '<g fill="#fef08a" opacity="0.65">' +
      '<circle cx="152" cy="76" r="10"/><circle cx="164" cy="60" r="13"/><circle cx="156" cy="40" r="15"/><circle cx="174" cy="26" r="11"/>' +
      '</g>' +
      '<rect x="148" y="84" width="6" height="10" fill="#451a03"/>' +
      '<path d="M84 134V96a6 6 0 0 1 6-6h104l20 16v28z" fill="#f5e6c8" stroke="#451a03" stroke-width="2"/>' +
      '<rect x="86" y="114" width="126" height="6" fill="#d97706"/>' +
      '<rect x="86" y="121" width="126" height="4" fill="#92400e"/>' +
      '<rect x="96" y="98" width="24" height="12" rx="2" fill="#334155"/>' +
      '<rect x="130" y="98" width="28" height="12" rx="2" fill="#334155"/>' +
      '<path d="M188 98h14l8 12h-22z" fill="#334155"/>' +
      '<circle cx="114" cy="136" r="11" fill="#1c1917" stroke="#d6d3d1" stroke-width="3"/>' +
      '<circle cx="188" cy="136" r="11" fill="#1c1917" stroke="#d6d3d1" stroke-width="3"/>' +
      '<path d="M36 144v-24m0 12h-8v-8m8 4h8v-10" stroke="#451a03" stroke-width="3.5" stroke-linecap="round" fill="none"/>',
  ),

  // Architectural prison blueprint grid, watchtower outline and white origami crane
  'blueprint-origami': wrap(
    '<rect width="320" height="180" rx="12" fill="#0f294a"/>' +
      '<g stroke="#1d4ed8" stroke-width="0.8" opacity="0.55">' +
      '<path d="M0 30h320M0 60h320M0 90h320M0 120h320M0 150h320"/>' +
      '<path d="M40 0v180M80 0v180M120 0v180M160 0v180M200 0v180M240 0v180M280 0v180"/>' +
      '</g>' +
      '<g fill="none" stroke="#93c5fd" stroke-width="1.6">' +
      '<rect x="26" y="76" width="140" height="72"/>' +
      '<rect x="26" y="76" width="32" height="24"/><rect x="58" y="76" width="32" height="24"/><rect x="90" y="76" width="32" height="24"/>' +
      '<rect x="26" y="124" width="32" height="24"/><rect x="58" y="124" width="32" height="24"/><rect x="90" y="124" width="32" height="24"/>' +
      '<line x1="122" y1="76" x2="122" y2="148"/>' +
      '<path d="M138 76V46h28v30M132 46l20-14 20 14"/>' +
      '<path d="M42 112h88" stroke-dasharray="4 4"/>' +
      '</g>' +
      '<g stroke="#e2e8f0" stroke-width="1.4" stroke-linejoin="round">' +
      '<polygon points="222,126 254,96 270,126" fill="#f8fafc"/>' +
      '<polygon points="254,96 292,64 268,112" fill="#e2e8f0"/>' +
      '<polygon points="222,126 196,86 244,104" fill="#cbd5e1"/>' +
      '<polygon points="222,126 200,118 206,102" fill="#f1f5f9"/>' +
      '<polygon points="268,112 288,128 256,126" fill="#cbd5e1"/>' +
      '</g>',
  ),

  // Isolated rural farm, red barn, windmill and wooden fence at dusk
  'dusk-barn': wrap(
    '<defs><linearGradient id="g4" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="55%" stop-color="#9a3412"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs>' +
      '<rect width="320" height="180" rx="12" fill="url(#g4)"/>' +
      '<path d="M0 124q90-14 170 0t150-4v60H0z" fill="#365314"/>' +
      '<path d="M0 144q120-12 320 6v30H0z" fill="#1a2e05"/>' +
      '<polygon points="108,136 108,88 134,64 176,64 202,88 202,136" fill="#7f1d1d" stroke="#450a0a" stroke-width="2"/>' +
      '<polyline points="102,90 134,62 176,62 208,90" fill="none" stroke="#fef3c7" stroke-width="2.5"/>' +
      '<rect x="136" y="102" width="38" height="34" fill="#450a0a" stroke="#fef3c7" stroke-width="1.6"/>' +
      '<path d="M136 102l38 34M174 102l-38 34" stroke="#fef3c7" stroke-width="1.4"/>' +
      '<rect x="148" y="76" width="14" height="14" fill="#fde68a" opacity="0.8"/>' +
      '<path d="M254 134l8-64 8 64M256 96h12M254 116h16" stroke="#1e293b" stroke-width="2" fill="none"/>' +
      '<circle cx="262" cy="68" r="14" fill="none" stroke="#1e293b" stroke-width="1.6"/>' +
      '<path d="M262 54v28M248 68h28M252 58l20 20M272 58l-20 20" stroke="#1e293b" stroke-width="1.4"/>' +
      '<path d="M10 156h300M10 166h300M26 146v28M76 146v28M126 146v28M176 146v28M226 146v28M276 146v28" stroke="#451a03" stroke-width="2.4"/>',
  ),

  // Vintage striped circus big-top tent under a full moon with bunting flags
  'vintage-circus': wrap(
    '<defs><linearGradient id="g5" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#312e81"/></linearGradient></defs>' +
      '<rect width="320" height="180" rx="12" fill="url(#g5)"/>' +
      '<circle cx="258" cy="42" r="22" fill="#fef3c7" opacity="0.92"/>' +
      '<circle cx="48" cy="34" r="1.5" fill="#e2e8f0"/><circle cx="94" cy="24" r="1.8" fill="#e2e8f0"/><circle cx="198" cy="28" r="1.5" fill="#e2e8f0"/>' +
      '<rect y="142" width="320" height="38" fill="#1e1b4b"/>' +
      '<path d="M160 36v14M160 36l16 5-16 5z" fill="#f59e0b" stroke="#f59e0b" stroke-width="1.5"/>' +
      '<polygon points="160,48 62,100 258,100" fill="#fef3c7"/>' +
      '<polygon points="160,48 62,100 96,100" fill="#b91c1c"/>' +
      '<polygon points="160,48 128,100 160,100" fill="#b91c1c"/>' +
      '<polygon points="160,48 192,100 224,100" fill="#b91c1c"/>' +
      '<rect x="74" y="100" width="172" height="44" fill="#fef3c7"/>' +
      '<rect x="74" y="100" width="24" height="44" fill="#b91c1c"/>' +
      '<rect x="122" y="100" width="24" height="44" fill="#b91c1c"/>' +
      '<rect x="174" y="100" width="24" height="44" fill="#b91c1c"/>' +
      '<rect x="222" y="100" width="24" height="44" fill="#b91c1c"/>' +
      '<path d="M142 144v-28q18-12 36 0v28z" fill="#0f172a"/>' +
      '<path d="M24 92q42 20 84 2M212 94q44 18 84-2" fill="none" stroke="#f59e0b" stroke-width="1.6"/>' +
      '<polygon points="44,100 50,108 56,100" fill="#ef4444"/><polygon points="74,101 80,109 86,101" fill="#fbbf24"/>' +
      '<polygon points="236,101 242,109 248,101" fill="#ef4444"/><polygon points="266,99 272,107 278,99" fill="#fbbf24"/>',
  ),

  // Arctic polar night, aurora borealis and glowing research station on ice
  'polar-station': wrap(
    '<defs><linearGradient id="g6" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#020617"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs>' +
      '<rect width="320" height="180" rx="12" fill="url(#g6)"/>' +
      '<path d="M14 58q68-36 140-8t152-18" fill="none" stroke="#2dd4bf" stroke-width="14" stroke-linecap="round" opacity="0.28"/>' +
      '<path d="M28 52q72-30 136-4t134-16" fill="none" stroke="#34d399" stroke-width="5" stroke-linecap="round" opacity="0.65"/>' +
      '<polygon points="0,124 58,76 116,124" fill="#1e293b"/>' +
      '<polygon points="88,124 162,64 236,124" fill="#334155"/>' +
      '<polygon points="196,124 268,78 320,124" fill="#1e293b"/>' +
      '<rect y="122" width="320" height="58" fill="#cbd5e1"/>' +
      '<path d="M0 144q110-10 320 4v32H0z" fill="#94a3b8"/>' +
      '<rect x="108" y="106" width="104" height="24" rx="3" fill="#1e293b" stroke="#64748b" stroke-width="1.5"/>' +
      '<rect x="118" y="112" width="14" height="10" rx="1" fill="#fde047"/>' +
      '<rect x="140" y="112" width="14" height="10" rx="1" fill="#fde047"/>' +
      '<rect x="166" y="112" width="14" height="10" rx="1" fill="#fde047"/>' +
      '<rect x="188" y="112" width="14" height="10" rx="1" fill="#fde047"/>' +
      '<path d="M124 130v8M196 130v8M160 106V88m-6 6l6-6 6 6" stroke="#94a3b8" stroke-width="2" fill="none"/>',
  ),

  // Misty London bridge, Gothic clock tower silhouette and red telephone booth
  'misty-london': wrap(
    '<defs><linearGradient id="g7" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="65%" stop-color="#475569"/><stop offset="100%" stop-color="#94a3b8"/></linearGradient></defs>' +
      '<rect width="320" height="180" rx="12" fill="url(#g7)"/>' +
      '<rect x="228" y="42" width="28" height="90" fill="#1e293b"/>' +
      '<polygon points="224,42 242,16 260,42" fill="#0f172a"/>' +
      '<circle cx="242" cy="58" r="8" fill="#fef3c7"/>' +
      '<path d="M242 58v-5m0 5l4 2" stroke="#1e293b" stroke-width="1.5"/>' +
      '<rect x="82" y="68" width="18" height="64" fill="#334155"/>' +
      '<rect x="164" y="68" width="18" height="64" fill="#334155"/>' +
      '<line x1="82" y1="84" x2="182" y2="84" stroke="#334155" stroke-width="4"/>' +
      '<path d="M16 122q36-30 66-38M182 84q30 8 66 38" fill="none" stroke="#334155" stroke-width="2.5"/>' +
      '<rect x="16" y="118" width="288" height="8" fill="#1e293b"/>' +
      '<rect y="126" width="320" height="54" fill="#0f172a" opacity="0.85"/>' +
      '<ellipse cx="160" cy="126" rx="150" ry="12" fill="#cbd5e1" opacity="0.28"/>' +
      '<rect x="40" y="96" width="26" height="52" rx="3" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.5"/>' +
      '<path d="M40 99q13-8 26 0" fill="#b91c1c"/>' +
      '<g fill="#fef2f2" opacity="0.85">' +
      '<rect x="45" y="106" width="6" height="8"/><rect x="55" y="106" width="6" height="8"/>' +
      '<rect x="45" y="118" width="6" height="8"/><rect x="55" y="118" width="6" height="8"/>' +
      '</g>',
  ),

  // Tropical beach with palm trees, broken airplane fuselage on sand and rising smoke
  'beach-wreck': wrap(
    '<defs><linearGradient id="g8" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0284c7"/><stop offset="55%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#bae6fd"/></linearGradient></defs>' +
      '<rect width="320" height="180" rx="12" fill="url(#g8)"/>' +
      '<rect y="104" width="320" height="30" fill="#0369a1"/>' +
      '<path d="M0 124q110-8 210 6t110-4v54H0z" fill="#fde68a"/>' +
      '<g fill="#475569" opacity="0.55">' +
      '<circle cx="176" cy="96" r="10"/><circle cx="186" cy="78" r="13"/><circle cx="196" cy="56" r="15"/><circle cx="212" cy="36" r="12"/>' +
      '</g>' +
      '<path d="M126 144l10-30h58l14 14-6 16z" fill="#f1f5f9" stroke="#64748b" stroke-width="2"/>' +
      '<polygon points="184,114 214,82 224,84 202,118" fill="#e2e8f0" stroke="#64748b" stroke-width="1.8"/>' +
      '<circle cx="146" cy="128" r="3" fill="#1e293b"/><circle cx="158" cy="128" r="3" fill="#1e293b"/><circle cx="170" cy="128" r="3" fill="#1e293b"/>' +
      '<path d="M48 152q8-36 18-76" fill="none" stroke="#78350f" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M66 76q-26-10-42 6M66 76q-16-22-36-14M66 76q20-20 42-6M66 76q26-4 38 14" fill="none" stroke="#15803d" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M276 156q-8-30-16-66" fill="none" stroke="#78350f" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M260 90q-22-8-34 8M260 90q16-14 34-2M260 90q20 2 30 16" fill="none" stroke="#166534" stroke-width="4.5" stroke-linecap="round"/>',
  ),

  // Maritime shipping port: cranes, stacked containers and cargo vessel on bay
  'cargo-port': wrap(
    '<defs><linearGradient id="g9" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#334155"/></linearGradient></defs>' +
      '<rect width="320" height="180" rx="12" fill="url(#g9)"/>' +
      '<rect y="132" width="320" height="48" fill="#0f172a"/>' +
      '<path d="M20 148h280M46 160h220" stroke="#38bdf8" stroke-width="1.5" opacity="0.35"/>' +
      '<g stroke="#f97316" stroke-width="2.6" fill="none">' +
      '<path d="M74 132V52h18v80M52 60h98M74 52l42 8M92 52l-30 8"/>' +
      '<path d="M214 132V58h16v74M190 66h92M214 58l36 8"/>' +
      '</g>' +
      '<rect x="26" y="114" width="40" height="18" fill="#dc2626" stroke="#7f1d1d"/>' +
      '<rect x="26" y="96" width="40" height="18" fill="#eab308" stroke="#713f12"/>' +
      '<rect x="68" y="114" width="42" height="18" fill="#2563eb" stroke="#1e3a8a"/>' +
      '<rect x="68" y="96" width="42" height="18" fill="#16a34a" stroke="#14532d"/>' +
      '<polygon points="132,124 282,124 270,142 142,142" fill="#475569" stroke="#cbd5e1" stroke-width="1.2"/>' +
      '<rect x="150" y="108" width="32" height="16" fill="#0ea5e9"/>' +
      '<rect x="184" y="108" width="32" height="16" fill="#ef4444"/>' +
      '<rect x="218" y="108" width="32" height="16" fill="#f59e0b"/>' +
      '<rect x="252" y="94" width="18" height="30" fill="#e2e8f0"/>',
  ),

  // Tropical Miami boulevard sunset with white refrigerated truck and stylized frost crystals
  'miami-frost': wrap(
    '<defs><linearGradient id="g10" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f43f5e"/><stop offset="52%" stop-color="#fb923c"/><stop offset="100%" stop-color="#0d9488"/></linearGradient></defs>' +
      '<rect width="320" height="180" rx="12" fill="url(#g10)"/>' +
      '<circle cx="72" cy="58" r="24" fill="#fef08a" opacity="0.9"/>' +
      '<rect y="126" width="320" height="54" fill="#134e4a"/>' +
      '<line x1="0" y1="154" x2="320" y2="154" stroke="#99f6e4" stroke-width="2" stroke-dasharray="14 10" opacity="0.6"/>' +
      '<path d="M38 134q6-34 14-64M52 70q-22-8-34 6M52 70q18-14 32-2" stroke="#0f172a" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<path d="M276 134q-6-34-14-64M262 70q-20-12-34 2M262 70q20-8 32 8" stroke="#0f172a" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<rect x="92" y="88" width="102" height="46" rx="4" fill="#f8fafc" stroke="#0ea5e9" stroke-width="2"/>' +
      '<path d="M194 102h24l12 14v18h-36z" fill="#e0f2fe" stroke="#0ea5e9" stroke-width="2"/>' +
      '<rect x="198" y="106" width="16" height="11" rx="1" fill="#0f172a"/>' +
      '<circle cx="116" cy="136" r="10" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.5"/>' +
      '<circle cx="210" cy="136" r="10" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.5"/>' +
      '<g stroke="#e0f2fe" stroke-width="1.8" stroke-linecap="round">' +
      '<path d="M143 99v24M131 111h24M135 103l16 16M151 103l-16 16"/>' +
      '<path d="M158 46v16M150 54h16M152 48l12 12M164 48l-12 12"/>' +
      '</g>',
  ),
}

export type SceneArtId =
  | 'coffee-couch'
  | 'pub-booth'
  | 'office-desk'
  | 'suburb-house'
  | 'nerd-apartment'
  | 'retro-basement'
  | 'precinct-bullpen'
  | 'courtyard-barrel'
  | 'smalltown-diner'
  | 'bridal-shop'

type SceneTriple = readonly [string, string, string]

function sceneSteps(
  bg: string,
  obj1: string,
  obj2: string,
  env: string,
): SceneTriple {
  const frame = `<rect width="320" height="180" rx="12" fill="${bg}"/>`
  return [
    wrap(`${frame}${obj1}`),
    wrap(`${frame}${obj1}${obj2}`),
    wrap(`${frame}${env}${obj1}${obj2}`),
  ]
}

/** Three progressive authorial vignettes per hangout: object -> second detail -> full setting. */
export const SCENE_ART: Record<SceneArtId, SceneTriple> = {
  // Friends: giant mug -> orange velvet sofa -> warm corner coffeehouse
  'coffee-couch': sceneSteps(
    '#221612',
    '<rect x="128" y="108" width="38" height="32" rx="6" fill="#f59e0b" stroke="#fef3c7" stroke-width="2"/>' +
      '<path d="M166 114h8a7 7 0 0 1 0 14h-8" fill="none" stroke="#fef3c7" stroke-width="3"/>' +
      '<path d="M138 100q4-8 0-14M150 100q4-8 0-14" fill="none" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/>',
    '<rect x="52" y="64" width="216" height="44" rx="12" fill="#ea580c" stroke="#9a3412" stroke-width="2"/>' +
      '<rect x="44" y="76" width="20" height="40" rx="6" fill="#c2410c"/>' +
      '<rect x="256" y="76" width="20" height="40" rx="6" fill="#c2410c"/>' +
      '<rect x="184" y="114" width="36" height="18" rx="3" fill="#fef3c7"/>',
    '<rect x="16" y="16" width="288" height="148" rx="8" fill="#352019"/>' +
      '<rect x="28" y="24" width="96" height="48" rx="4" fill="#1e293b" stroke="#78350f" stroke-width="3"/>' +
      '<rect x="196" y="24" width="96" height="48" rx="4" fill="#1e293b" stroke="#78350f" stroke-width="3"/>' +
      '<rect x="20" y="138" width="280" height="24" fill="#451a03"/>',
  ),

  // HIMYM: tall beer mugs -> red leather booth -> basement pub
  'pub-booth': sceneSteps(
    '#171216',
    '<rect x="126" y="96" width="22" height="38" rx="3" fill="#f59e0b" stroke="#fef3c7" stroke-width="1.6"/>' +
      '<rect x="126" y="92" width="22" height="8" rx="2" fill="#fef9c3"/>' +
      '<rect x="158" y="96" width="22" height="38" rx="3" fill="#d97706" stroke="#fef3c7" stroke-width="1.6"/>' +
      '<rect x="158" y="92" width="22" height="8" rx="2" fill="#fef9c3"/>',
    '<path d="M52 146V74a10 10 0 0 1 10-10h24v82M268 146V74a10 10 0 0 0-10-10h-24v82" fill="#991b1b" stroke="#450a0a" stroke-width="2"/>' +
      '<rect x="92" y="132" width="136" height="14" rx="3" fill="#78350f"/>',
    '<rect x="14" y="16" width="292" height="148" rx="8" fill="#261a14"/>' +
      '<circle cx="160" cy="34" r="14" fill="#fbbf24" opacity="0.25"/>' +
      '<path d="M160 16v14M144 36h32" stroke="#fbbf24" stroke-width="2.5"/>' +
      '<rect x="26" y="28" width="60" height="26" rx="3" fill="#14532d" opacity="0.6"/>' +
      '<rect x="234" y="28" width="60" height="26" rx="3" fill="#14532d" opacity="0.6"/>',
  ),

  // The Office: stapler in gelatin -> white mug & paper reams -> grey office with blinds
  'office-desk': sceneSteps(
    '#17202a',
    '<path d="M126 134q4-34 34-34t34 34z" fill="#fbbf24" opacity="0.72" stroke="#fde68a" stroke-width="1.8"/>' +
      '<path d="M142 124h36v6h-36zM146 116l30 4-2 5-28-4z" fill="#334155"/>',
    '<rect x="66" y="106" width="28" height="28" rx="4" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>' +
      '<path d="M94 112h6a5 5 0 0 1 0 10h-6" fill="none" stroke="#f8fafc" stroke-width="2.5"/>' +
      '<rect x="218" y="104" width="46" height="30" rx="2" fill="#e2e8f0" stroke="#64748b" stroke-width="1.5"/>' +
      '<line x1="218" y1="114" x2="264" y2="114" stroke="#94a3b8"/>',
    '<rect x="16" y="16" width="288" height="148" rx="8" fill="#334155"/>' +
      '<rect x="34" y="26" width="252" height="58" fill="#475569" stroke="#94a3b8" stroke-width="2"/>' +
      '<path d="M34 38h252M34 50h252M34 62h252M34 74h252" stroke="#cbd5e1" stroke-width="1.4" opacity="0.6"/>' +
      '<rect x="24" y="132" width="272" height="24" fill="#64748b"/>',
  ),

  // A Grande Família: coffee pot & patterned tablecloth -> living room sofa -> cozy Rio suburban house
  'suburb-house': sceneSteps(
    '#231c15',
    '<path d="M142 126h32l-4-26h-24z" fill="#e11d48" stroke="#fecdd3" stroke-width="1.6"/>' +
      '<path d="M172 106h8a6 6 0 0 1 0 12h-7M142 108l-10-4" fill="none" stroke="#fecdd3" stroke-width="2.2"/>' +
      '<rect x="110" y="126" width="100" height="14" rx="2" fill="#fef3c7"/>' +
      '<path d="M124 126v14M144 126v14M164 126v14M184 126v14" stroke="#f59e0b" stroke-width="2"/>',
    '<rect x="44" y="84" width="112" height="38" rx="8" fill="#2563eb" stroke="#1e3a8a" stroke-width="2"/>' +
      '<rect x="208" y="72" width="66" height="52" rx="3" fill="#fed7aa" stroke="#9a3412" stroke-width="2"/>' +
      '<polygon points="204,74 241,50 278,74" fill="#c2410c"/>',
    '<rect x="16" y="16" width="288" height="148" rx="8" fill="#422006"/>' +
      '<rect x="28" y="28" width="150" height="114" fill="#fef3c7" opacity="0.16"/>' +
      '<rect x="40" y="34" width="44" height="36" fill="#38bdf8" opacity="0.4" stroke="#fde68a" stroke-width="2"/>' +
      '<rect x="20" y="140" width="280" height="22" fill="#78350f"/>',
  ),

  // The Big Bang Theory: Chinese takeout boxes -> physics whiteboards -> Pasadena apartment & leather couch
  'nerd-apartment': sceneSteps(
    '#141a29',
    '<polygon points="122,134 118,108 150,108 146,134" fill="#f8fafc" stroke="#ef4444" stroke-width="1.6"/>' +
      '<polygon points="164,134 160,108 192,108 188,134" fill="#f8fafc" stroke="#ef4444" stroke-width="1.6"/>' +
      '<line x1="126" y1="108" x2="148" y2="94" stroke="#fbbf24" stroke-width="2"/>' +
      '<line x1="132" y1="108" x2="152" y2="96" stroke="#fbbf24" stroke-width="2"/>',
    '<rect x="38" y="36" width="96" height="52" rx="3" fill="#f8fafc" stroke="#64748b" stroke-width="2"/>' +
      '<path d="M48 52h24M48 64h40M96 52l16 20M112 52l-16 20" stroke="#2563eb" stroke-width="1.8"/>' +
      '<rect x="188" y="36" width="92" height="52" rx="3" fill="#f8fafc" stroke="#64748b" stroke-width="2"/>' +
      '<path d="M198 56q14-14 28 0t28 0M204 72h56" fill="none" stroke="#dc2626" stroke-width="1.8"/>',
    '<rect x="16" y="16" width="288" height="148" rx="8" fill="#1e293b"/>' +
      '<rect x="52" y="96" width="216" height="44" rx="8" fill="#92400e" stroke="#451a03" stroke-width="2"/>' +
      '<rect x="58" y="100" width="44" height="34" rx="4" fill="#b45309" stroke="#fde68a" stroke-width="1.5"/>' +
      '<rect x="20" y="140" width="280" height="22" fill="#334155"/>',
  ),

  // Stranger Things: polyhedral RPG dice -> walkie-talkie -> 80s wood-paneled basement & sheet fort
  'retro-basement': sceneSteps(
    '#161224',
    '<polygon points="160,92 184,106 184,132 160,146 136,132 136,106" fill="#dc2626" stroke="#fecaca" stroke-width="2"/>' +
      '<polyline points="160,92 160,118 184,132M160,118 136,132M136,106 160,118 184,106" fill="none" stroke="#fecaca" stroke-width="1.4"/>',
    '<rect x="64" y="88" width="32" height="52" rx="5" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>' +
      '<line x1="74" y1="88" x2="74" y2="54" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="70" y="96" width="20" height="14" rx="2" fill="#334155"/>' +
      '<circle cx="80" cy="124" r="6" fill="#475569"/>',
    '<rect x="16" y="16" width="288" height="148" rx="8" fill="#3f2718"/>' +
      '<path d="M52 16v148M88 16v148M124 16v148M160 16v148M196 16v148M232 16v148M268 16v148" stroke="#29180e" stroke-width="2"/>' +
      '<polygon points="204,144 244,68 292,144" fill="#fef3c7" opacity="0.75" stroke="#d97706" stroke-width="2"/>' +
      '<rect x="20" y="142" width="280" height="20" fill="#1c1917"/>',
  ),

  // Brooklyn Nine-Nine: police badge & yogurt -> sticky-note case board -> bullpen desks & glass office
  'precinct-bullpen': sceneSteps(
    '#111c2d',
    '<polygon points="150,94 166,102 162,126 150,136 138,126 134,102" fill="#facc15" stroke="#854d0e" stroke-width="2"/>' +
      '<circle cx="150" cy="113" r="5" fill="#1d4ed8"/>' +
      '<rect x="178" y="106" width="24" height="28" rx="3" fill="#f8fafc" stroke="#38bdf8" stroke-width="2"/>' +
      '<rect x="176" y="102" width="28" height="6" rx="2" fill="#38bdf8"/>',
    '<rect x="44" y="34" width="118" height="58" rx="3" fill="#f1f5f9" stroke="#475569" stroke-width="2"/>' +
      '<rect x="54" y="44" width="16" height="16" fill="#fde047"/>' +
      '<rect x="78" y="46" width="16" height="16" fill="#fb7185"/>' +
      '<rect x="104" y="44" width="16" height="16" fill="#67e8f9"/>' +
      '<rect x="66" y="68" width="16" height="16" fill="#86efac"/>' +
      '<path d="M70 52h8M94 54h10M74 68l12-8" stroke="#dc2626" stroke-width="1.4"/>',
    '<rect x="16" y="16" width="288" height="148" rx="8" fill="#1e293b"/>' +
      '<rect x="184" y="28" width="106" height="72" rx="3" fill="#0f172a" stroke="#64748b" stroke-width="2"/>' +
      '<line x1="218" y1="28" x2="218" y2="100" stroke="#64748b"/>' +
      '<line x1="254" y1="28" x2="254" y2="100" stroke="#64748b"/>' +
      '<rect x="24" y="132" width="272" height="24" fill="#334155"/>',
  ),

  // Chaves: wooden barrel -> clothesline & potted flowers -> open courtyard with colorful doors
  'courtyard-barrel': sceneSteps(
    '#231b14',
    '<ellipse cx="160" cy="118" rx="28" ry="34" fill="#92400e" stroke="#451a03" stroke-width="2.5"/>' +
      '<line x1="133" y1="104" x2="187" y2="104" stroke="#1c1917" stroke-width="3.5"/>' +
      '<line x1="133" y1="132" x2="187" y2="132" stroke="#1c1917" stroke-width="3.5"/>' +
      '<ellipse cx="160" cy="86" rx="21" ry="6" fill="#451a03"/>',
    '<path d="M24 44q136 22 272 0" fill="none" stroke="#e2e8f0" stroke-width="1.6"/>' +
      '<rect x="64" y="49" width="22" height="20" rx="2" fill="#38bdf8"/>' +
      '<rect x="228" y="48" width="22" height="22" rx="2" fill="#f472b6"/>' +
      '<polygon points="62,148 56,126 84,126 78,148" fill="#ea580c"/>' +
      '<circle cx="70" cy="118" r="10" fill="#22c55e"/><circle cx="70" cy="114" r="4" fill="#facc15"/>',
    '<rect x="16" y="16" width="288" height="148" rx="8" fill="#d6c5a9"/>' +
      '<rect x="34" y="64" width="44" height="84" fill="#15803d" stroke="#14532d" stroke-width="2"/>' +
      '<rect x="242" y="64" width="44" height="84" fill="#2563eb" stroke="#1e3a8a" stroke-width="2"/>' +
      '<rect x="16" y="144" width="288" height="20" fill="#78716c"/>',
  ),

  // Gilmore Girls: coffee mug & pot -> no-cellphone sign -> cozy small-town diner
  'smalltown-diner': sceneSteps(
    '#1f1916',
    '<rect x="116" y="106" width="28" height="28" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.8"/>' +
      '<path d="M144 112h7a5 5 0 0 1 0 10h-7" fill="none" stroke="#f8fafc" stroke-width="2.5"/>' +
      '<circle cx="182" cy="120" r="16" fill="#3f2718" stroke="#e2e8f0" stroke-width="2"/>' +
      '<rect x="174" y="96" width="16" height="10" fill="#1e293b"/>' +
      '<path d="M198 112h8v14h-8" fill="none" stroke="#1e293b" stroke-width="3"/>',
    '<circle cx="248" cy="64" r="24" fill="#f8fafc" stroke="#dc2626" stroke-width="5"/>' +
      '<rect x="241" y="52" width="14" height="24" rx="2" fill="#1e293b"/>' +
      '<line x1="232" y1="80" x2="264" y2="48" stroke="#dc2626" stroke-width="4"/>',
    '<rect x="16" y="16" width="288" height="148" rx="8" fill="#452c1e"/>' +
      '<rect x="28" y="28" width="170" height="58" rx="4" fill="#fef3c7" opacity="0.22" stroke="#78350f" stroke-width="3"/>' +
      '<rect x="24" y="132" width="272" height="24" fill="#92400e"/>' +
      '<ellipse cx="72" cy="128" rx="24" ry="7" fill="#fbbf24"/><ellipse cx="72" cy="122" rx="22" ry="6" fill="#f59e0b"/>',
  ),

  // Tapas & Beijos: bouquet & tape measure -> bridal mannequins in storefront -> Copacabana shop
  'bridal-shop': sceneSteps(
    '#241621',
    '<circle cx="148" cy="108" r="10" fill="#f472b6"/><circle cx="164" cy="104" r="10" fill="#fb7185"/><circle cx="158" cy="116" r="10" fill="#fbcfe8"/>' +
      '<path d="M150 124l6 20 8-20" fill="#22c55e"/>' +
      '<path d="M188 134q18-16 38-6t24-12" fill="none" stroke="#facc15" stroke-width="5" stroke-dasharray="4 3"/>',
    '<g fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5">' +
      '<path d="M68 62l12 24 12-24-4 28 18 46H54l18-46z"/>' +
      '<path d="M236 62l12 24 12-24-4 28 18 46h-52l18-46z"/>' +
      '</g>',
    '<rect x="16" y="16" width="288" height="148" rx="8" fill="#3b1d36"/>' +
      '<rect x="30" y="26" width="260" height="114" rx="4" fill="#1e293b" opacity="0.5" stroke="#f9a8d4" stroke-width="2.5"/>' +
      '<path d="M16 146q20-6 40 0t40 0 40 0 40 0 40 0 40 0 48 0v18H16z" fill="#e2e8f0" opacity="0.3"/>',
  ),
}
