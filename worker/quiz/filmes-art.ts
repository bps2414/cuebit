export type StepStage = 1 | 2 | 3

export type FrameKey =
  | 'f01'
  | 'f02'
  | 'f03'
  | 'f04'
  | 'f05'
  | 'f06'
  | 'f07'
  | 'f08'
  | 'f09'
  | 'f10'

export type SceneKey =
  | 'c01'
  | 'c02'
  | 'c03'
  | 'c04'
  | 'c05'
  | 'c06'
  | 'c07'
  | 'c08'
  | 'c09'
  | 'c10'

export type PosterKey =
  | 'pt01'
  | 'pt02'
  | 'pt03'
  | 'pt04'
  | 'pt05'
  | 'pt06'
  | 'pt07'
  | 'pt08'
  | 'pt09'
  | 'pt10'
  | 'pd01'
  | 'pd02'
  | 'pd03'
  | 'pd04'
  | 'pd05'
  | 'pd06'
  | 'pd07'
  | 'pd08'
  | 'pd09'
  | 'pd10'
  | 'pd11'
  | 'pd12'
  | 'pd13'
  | 'pd14'
  | 'pd15'
  | 'pd16'
  | 'pd17'
  | 'pd18'

export type FocusKey =
  | 'k01'
  | 'k02'
  | 'k03'
  | 'k04'
  | 'k05'
  | 'k06'
  | 'k07'
  | 'k08'
  | 'k09'
  | 'k10'

function widescreen(body: string, defs = ''): string {
  const d = defs ? `<defs>${defs}</defs>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">${d}${body}</svg>`
}

function poster(body: string, defs = ''): string {
  const d = defs ? `<defs>${defs}</defs>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 360">${d}${body}<rect x="6" y="6" width="228" height="348" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1"/></svg>`
}

function lg(id: string, x1: string, y1: string, x2: string, y2: string, stops: readonly [string, string, number?][]): string {
  const s = stops
    .map(([off, col, op]) => `<stop offset="${off}" stop-color="${col}"${op === undefined ? '' : ` stop-opacity="${op}"`}/>`)
    .join('')
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${s}</linearGradient>`
}

function rg(id: string, cx: string, cy: string, r: string, stops: readonly [string, string, number?][]): string {
  const s = stops
    .map(([off, col, op]) => `<stop offset="${off}" stop-color="${col}"${op === undefined ? '' : ` stop-opacity="${op}"`}/>`)
    .join('')
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${s}</radialGradient>`
}

function starfield(coords: readonly [number, number, number][], fill = '#fff7e8'): string {
  return coords.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${r > 1.3 ? 0.9 : 0.65}"/>`).join('')
}

function hexCarpetTile(cx: number, cy: number, s: number): string {
  const h = s * 0.866
  const outerPts: readonly [number, number][] = [
    [cx, cy - s],
    [cx + h, cy - s * 0.5],
    [cx + h, cy + s * 0.5],
    [cx, cy + s],
    [cx - h, cy + s * 0.5],
    [cx - h, cy - s * 0.5],
  ]
  const pts = outerPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const innerPts: readonly [number, number][] = [
    [cx, cy - s * 0.55],
    [cx + h * 0.55, cy - s * 0.275],
    [cx + h * 0.55, cy + s * 0.275],
    [cx, cy + s * 0.55],
    [cx - h * 0.55, cy + s * 0.275],
    [cx - h * 0.55, cy - s * 0.275],
  ]
  const inner = innerPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  return `<polygon points="${pts}" fill="none" stroke="#4a1d14" stroke-width="${(s * 0.14).toFixed(1)}"/><polygon points="${inner}" fill="#9c2119"/>`
}

// ============================================================================
// 1. FRAMES (Widescreen 640x360, 3 progressive stages per scene)
// ============================================================================

const FRAMES: Record<FrameKey, (stage: StepStage) => string> = {
  // f01: geometric hex carpet -> vintage corridor -> snowy mountain lodge view
  f01(stage) {
    if (stage === 1) {
      const tiles: string[] = []
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 8; c++) {
          const cx = c * 92 + (r % 2 ? 46 : 0)
          const cy = r * 82 + 24
          tiles.push(hexCarpetTile(cx, cy, 42))
        }
      }
      return widescreen(
        `<rect width="640" height="360" fill="#d96725"/>${tiles.join('')}<circle cx="540" cy="272" r="76" fill="#231815" stroke="#c8291d" stroke-width="18"/><circle cx="540" cy="272" r="24" fill="#e5d5c0"/><rect width="640" height="360" fill="url(#g1)"/>`,
        rg('g1', '50%', '50%', '72%', [
          ['0%', '#000000', 0],
          ['100%', '#180a06', 0.58],
        ]),
      )
    }
    if (stage === 2) {
      return widescreen(
        `<rect width="640" height="360" fill="#3a524c"/>` +
          `<polygon points="0,0 190,108 190,248 0,360" fill="url(#g1)"/>` +
          `<polygon points="640,0 450,108 450,248 640,360" fill="url(#g2)"/>` +
          `<polygon points="0,0 640,0 450,108 190,108" fill="#dfd5c2"/>` +
          `<polygon points="0,360 190,248 450,248 640,360" fill="#d86422"/>` +
          `<g opacity="0.88">${hexCarpetTile(320, 305, 34)}${hexCarpetTile(218, 326, 36)}${hexCarpetTile(422, 326, 36)}${hexCarpetTile(320, 266, 22)}</g>` +
          `<rect x="190" y="108" width="260" height="140" fill="#273230"/>` +
          `<polygon points="56,64 134,102 134,274 56,318" fill="#6b3b24" stroke="#422112" stroke-width="3"/>` +
          `<polygon points="584,64 506,102 506,274 584,318" fill="#6b3b24" stroke="#422112" stroke-width="3"/>` +
          `<circle cx="162" cy="140" r="18" fill="url(#r1)"/><rect x="158" y="138" width="8" height="14" rx="2" fill="#ffdf94"/>` +
          `<circle cx="478" cy="140" r="18" fill="url(#r1)"/><rect x="474" y="138" width="8" height="14" rx="2" fill="#ffdf94"/>` +
          `<rect width="640" height="360" fill="url(#r2)"/>`,
        lg('g1', '0%', '0%', '100%', '0%', [
          ['0%', '#49675f'],
          ['100%', '#2d403b'],
        ]) +
          lg('g2', '100%', '0%', '0%', '0%', [
            ['0%', '#49675f'],
            ['100%', '#2d403b'],
          ]) +
          rg('r1', '50%', '50%', '50%', [
            ['0%', '#ffe49e', 0.9],
            ['100%', '#ffe49e', 0],
          ]) +
          rg('r2', '50%', '50%', '72%', [
            ['40%', '#000000', 0],
            ['100%', '#110a08', 0.55],
          ]),
      )
    }
    return widescreen(
      `<rect width="640" height="360" fill="#1b2833"/>` +
        `<polygon points="0,0 205,112 205,244 0,360" fill="url(#g1)"/>` +
        `<polygon points="640,0 435,112 435,244 640,360" fill="url(#g2)"/>` +
        `<polygon points="0,0 640,0 435,112 205,112" fill="#cfc7b8"/>` +
        `<polygon points="0,360 205,244 435,244 640,360" fill="#d96725"/>` +
        `<g>${hexCarpetTile(320, 310, 32)}${hexCarpetTile(224, 330, 35)}${hexCarpetTile(416, 330, 35)}${hexCarpetTile(320, 266, 20)}${hexCarpetTile(264, 286, 22)}${hexCarpetTile(376, 286, 22)}</g>` +
        `<rect x="205" y="112" width="230" height="132" fill="#2c3c3a"/>` +
        `<path d="M242,244 L242,162 A78,52 0 0,1 398,162 L398,244 Z" fill="url(#g3)"/>` +
        `<polygon points="242,216 286,166 322,196 364,158 398,216" fill="#283d52"/>` +
        `<polygon points="286,166 298,180 278,182" fill="#d8ecff"/><polygon points="364,158 378,176 352,174" fill="#d8ecff"/>` +
        `<rect x="242" y="214" width="156" height="30" fill="#bcd6e8"/>` +
        `<path d="M254,238 L266,216 L278,238 M290,238 L302,218 L314,238 M352,238 L364,215 L376,238" fill="#1d3533"/>` +
        `<g stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.5"><line x1="262" y1="142" x2="254" y2="156"/><line x1="312" y1="136" x2="304" y2="152"/><line x1="358" y1="146" x2="350" y2="162"/><line x1="334" y1="176" x2="326" y2="192"/><line x1="286" y1="196" x2="278" y2="210"/></g>` +
        `<path d="M242,244 L242,162 A78,52 0 0,1 398,162 L398,244 M320,110 L320,244 M242,184 L398,184" fill="none" stroke="#47281a" stroke-width="5"/>` +
        `<polygon points="48,54 128,96 128,280 48,326" fill="#633620" stroke="#3c1e10" stroke-width="3"/>` +
        `<polygon points="592,54 512,96 512,280 592,326" fill="#633620" stroke="#3c1e10" stroke-width="3"/>` +
        `<circle cx="164" cy="144" r="22" fill="url(#r1)"/><circle cx="476" cy="144" r="22" fill="url(#r1)"/>` +
        `<rect width="640" height="360" fill="url(#r2)"/>`,
      lg('g1', '0%', '0%', '100%', '0%', [
        ['0%', '#425e57'],
        ['100%', '#253632'],
      ]) +
        lg('g2', '100%', '0%', '0%', '0%', [
          ['0%', '#425e57'],
          ['100%', '#253632'],
        ]) +
        lg('g3', '0%', '0%', '0%', '100%', [
          ['0%', '#4f7396'],
          ['100%', '#a9cbe6'],
        ]) +
        rg('r1', '50%', '50%', '50%', [
          ['0%', '#ffe092', 0.95],
          ['100%', '#ffe092', 0],
        ]) +
        rg('r2', '50%', '50%', '72%', [
          ['35%', '#000000', 0],
          ['100%', '#0d0908', 0.6],
        ]),
    )
  },

  // f02: water ripples -> stormy fence & jungle -> monumental torchlit rainforest gate
  f02(stage) {
    if (stage === 1) {
      return widescreen(
        `<rect width="640" height="360" fill="url(#g1)"/>` +
          `<rect x="0" y="254" width="640" height="106" fill="#15191c"/>` +
          `<path d="M210,72 L236,304 Q320,322 404,304 L430,72 Z" fill="url(#g2)" stroke="#88b8c9" stroke-opacity="0.45" stroke-width="3"/>` +
          `<ellipse cx="320" cy="156" rx="99" ry="26" fill="#2c6778" opacity="0.62"/>` +
          `<ellipse cx="320" cy="156" rx="82" ry="20" fill="none" stroke="#b5eefc" stroke-width="2.5" opacity="0.85"/>` +
          `<ellipse cx="320" cy="156" rx="54" ry="13" fill="none" stroke="#e2fbff" stroke-width="2.5"/>` +
          `<ellipse cx="320" cy="156" rx="26" ry="6" fill="none" stroke="#ffffff" stroke-width="2"/>` +
          `<ellipse cx="320" cy="72" rx="110" ry="22" fill="none" stroke="#bce8f5" stroke-opacity="0.55" stroke-width="3"/>` +
          `<line x1="252" y1="104" x2="266" y2="278" stroke="#ffffff" stroke-opacity="0.22" stroke-width="7" stroke-linecap="round"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#0a1419'],
          ['100%', '#1a282e'],
        ]) +
          lg('g2', '0%', '0%', '100%', '0%', [
            ['0%', '#2d535e', 0.45],
            ['50%', '#142a32', 0.72],
            ['100%', '#386b78', 0.5],
          ]),
      )
    }
    if (stage === 2) {
      return widescreen(
        `<rect width="640" height="360" fill="url(#g1)"/>` +
          `<path d="M0,250 Q90,190 175,245 Q260,170 350,240 Q460,180 640,248 L640,360 L0,360 Z" fill="#0d2419"/>` +
          `<path d="M40,260 Q110,130 220,118 Q150,175 110,275 Z" fill="#173d28"/>` +
          `<path d="M600,270 Q510,120 400,106 Q485,172 535,280 Z" fill="#173d28"/>` +
          `<rect x="195" y="40" width="14" height="320" fill="#3a454a"/><rect x="431" y="40" width="14" height="320" fill="#3a454a"/>` +
          `<g stroke="#6c7d85" stroke-width="3"><line x1="0" y1="110" x2="640" y2="110"/><line x1="0" y1="162" x2="640" y2="162"/><line x1="0" y1="214" x2="640" y2="214"/><line x1="0" y1="266" x2="640" y2="266"/></g>` +
          `<circle cx="202" cy="84" r="24" fill="url(#r1)"/><circle cx="202" cy="84" r="6" fill="#ff3b2f"/>` +
          `<circle cx="438" cy="84" r="24" fill="url(#r1)"/><circle cx="438" cy="84" r="6" fill="#ff3b2f"/>` +
          `<g stroke="#a8d8e6" stroke-opacity="0.34" stroke-width="2"><line x1="78" y1="0" x2="48" y2="130"/><line x1="164" y1="30" x2="128" y2="190"/><line x1="292" y1="0" x2="262" y2="150"/><line x1="398" y1="20" x2="366" y2="180"/><line x1="546" y1="0" x2="510" y2="160"/></g>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#0b1821'],
          ['100%', '#153129'],
        ]) +
          rg('r1', '50%', '50%', '50%', [
            ['0%', '#ff3b2f', 0.9],
            ['100%', '#ff3b2f', 0],
          ]),
      )
    }
    return widescreen(
      `<rect width="640" height="360" fill="url(#g1)"/>` +
        `<polyline points="478,0 452,66 476,84 438,162" fill="none" stroke="#d8f3ff" stroke-width="3" opacity="0.85"/>` +
        `<polygon points="0,256 125,134 226,214 345,126 480,206 584,140 640,224 640,360 0,360" fill="#102521"/>` +
        `<rect x="190" y="96" width="54" height="236" fill="#3a332b" stroke="#221e19" stroke-width="2"/>` +
        `<rect x="396" y="96" width="54" height="236" fill="#3a332b" stroke="#221e19" stroke-width="2"/>` +
        `<path d="M174,104 L217,64 L423,64 L466,104 L450,124 L190,124 Z" fill="#4d3d2f" stroke="#241c15" stroke-width="3"/>` +
        `<rect x="244" y="124" width="73" height="208" fill="#2c2218" stroke="#18120c" stroke-width="2"/>` +
        `<rect x="323" y="124" width="73" height="208" fill="#2c2218" stroke="#18120c" stroke-width="2"/>` +
        `<circle cx="217" cy="54" r="40" fill="url(#r1)"/><path d="M208,64 Q217,28 226,64 Z" fill="#ffbe42"/>` +
        `<circle cx="423" cy="54" r="40" fill="url(#r1)"/><path d="M414,64 Q423,28 432,64 Z" fill="#ffbe42"/>` +
        `<path d="M0,360 L0,220 Q92,238 158,312 L190,332 L450,332 L482,312 Q552,230 640,214 L640,360 Z" fill="#091a12"/>` +
        `<polygon points="258,360 286,312 354,312 382,360" fill="#1d2224"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#0a1624'],
        ['60%', '#18333a'],
        ['100%', '#0c1f19'],
      ]) +
        rg('r1', '50%', '50%', '50%', [
          ['0%', '#ff982b', 0.95],
          ['100%', '#ff6a00', 0],
        ]),
    )
  },

  // f03: wristwatch on dusty wood -> light through bookcase -> cosmic luminous accretion ring
  f03(stage) {
    if (stage === 1) {
      return widescreen(
        `<rect width="640" height="360" fill="url(#g1)"/>` +
          `<rect x="0" y="210" width="640" height="150" fill="#3a281d"/>` +
          `<rect x="130" y="162" width="380" height="44" rx="16" fill="#261912"/>` +
          `<circle cx="320" cy="184" r="88" fill="#8b7d6b" stroke="#c8b89d" stroke-width="6"/>` +
          `<circle cx="320" cy="184" r="74" fill="#171615"/>` +
          `<g stroke="#e8dec6" stroke-width="3"><line x1="320" y1="118" x2="320" y2="132"/><line x1="320" y1="236" x2="320" y2="250"/><line x1="254" y1="184" x2="268" y2="184"/><line x1="372" y1="184" x2="386" y2="184"/></g>` +
          `<line x1="320" y1="184" x2="284" y2="152" stroke="#f0e7d5" stroke-width="5" stroke-linecap="round"/>` +
          `<line x1="320" y1="184" x2="366" y2="150" stroke="#f0e7d5" stroke-width="3.5" stroke-linecap="round"/>` +
          `<line x1="320" y1="184" x2="352" y2="232" stroke="#ffb84d" stroke-width="2.5" stroke-linecap="round"/>` +
          `<path d="M356,226 A58,58 0 0,0 370,210" fill="none" stroke="#ffcf75" stroke-width="2" stroke-dasharray="4 4"/>` +
          `<circle cx="320" cy="184" r="6" fill="#ffb84d"/>`,
        lg('g1', '0%', '0%', '100%', '100%', [
          ['0%', '#241a13'],
          ['100%', '#120d0a'],
        ]),
      )
    }
    if (stage === 2) {
      return widescreen(
        `<rect width="640" height="360" fill="#120e0b"/>` +
          `<polygon points="240,0 410,0 465,360 190,360" fill="url(#g1)"/>` +
          `<g fill="#4c3322" stroke="#24160d" stroke-width="2"><rect x="44" y="42" width="34" height="118"/><rect x="82" y="54" width="28" height="106"/><rect x="114" y="36" width="40" height="124"/><rect x="158" y="48" width="30" height="112"/><rect x="442" y="40" width="38" height="120"/><rect x="484" y="56" width="28" height="104"/><rect x="516" y="34" width="42" height="126"/></g>` +
          `<g fill="#38251a" stroke="#1e120a" stroke-width="2"><rect x="44" y="196" width="38" height="124"/><rect x="86" y="206" width="30" height="114"/><rect x="120" y="192" width="36" height="128"/><rect x="436" y="198" width="42" height="122"/><rect x="482" y="190" width="34" height="130"/><rect x="520" y="208" width="38" height="112"/></g>` +
          `<rect x="0" y="160" width="640" height="18" fill="#5b3d28"/><rect x="0" y="320" width="640" height="22" fill="#5b3d28"/>` +
          `<g stroke="#ffd07b" stroke-opacity="0.45" stroke-width="1.5"><line x1="242" y1="0" x2="242" y2="360"/><line x1="292" y1="0" x2="292" y2="360"/><line x1="348" y1="0" x2="348" y2="360"/><line x1="398" y1="0" x2="398" y2="360"/></g>` +
          starfield([
            [260, 88, 1.5],
            [312, 128, 1.2],
            [368, 94, 1.8],
            [284, 240, 1.4],
            [340, 272, 1.6],
            [388, 224, 1.1],
          ], '#ffe2a6'),
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#ffb852', 0.32],
          ['100%', '#ffb852', 0.04],
        ]),
      )
    }
    return widescreen(
      `<rect width="640" height="360" fill="#05060a"/>` +
        starfield([
          [42, 48, 1.2],
          [96, 118, 1],
          [148, 36, 1.5],
          [512, 44, 1.4],
          [580, 92, 1.1],
          [540, 294, 1.5],
          [82, 298, 1.3],
          [176, 326, 1],
          [462, 320, 1.2],
        ]) +
        `<ellipse cx="320" cy="180" rx="250" ry="30" fill="url(#g1)" opacity="0.9"/>` +
        `<circle cx="320" cy="180" r="106" fill="none" stroke="url(#g2)" stroke-width="26" opacity="0.88"/>` +
        `<circle cx="320" cy="180" r="84" fill="#030306"/>` +
        `<ellipse cx="320" cy="180" rx="242" ry="18" fill="none" stroke="#fff2d2" stroke-width="7"/>` +
        `<ellipse cx="320" cy="180" rx="210" ry="10" fill="none" stroke="#ffb347" stroke-width="3" opacity="0.85"/>` +
        `<g transform="translate(152,216) rotate(-18)"><circle cx="0" cy="0" r="14" fill="none" stroke="#e9eef5" stroke-width="3" stroke-dasharray="5 3"/><circle cx="0" cy="0" r="3.5" fill="#ffffff"/></g>`,
      lg('g1', '0%', '50%', '100%', '50%', [
        ['0%', '#ff8c1a', 0],
        ['22%', '#ffb84d', 0.85],
        ['50%', '#fff5dc', 1],
        ['78%', '#ffb84d', 0.85],
        ['100%', '#ff8c1a', 0],
      ]) +
        rg('g2', '50%', '50%', '50%', [
          ['65%', '#fff3d6', 1],
          ['82%', '#f59e33', 0.9],
          ['100%', '#b34700', 0],
        ]),
    )
  },

  // f04: spinning metal top -> curving stone street -> city folded vertically into sky
  f04(stage) {
    if (stage === 1) {
      return widescreen(
        `<rect width="640" height="360" fill="url(#g1)"/>` +
          `<rect x="0" y="232" width="640" height="128" fill="url(#g2)"/>` +
          `<ellipse cx="320" cy="272" rx="72" ry="14" fill="#09080a" opacity="0.55"/>` +
          `<ellipse cx="320" cy="188" rx="92" ry="20" fill="none" stroke="#c8d6e5" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="18 10"/>` +
          `<path d="M312,92 L328,92 L332,146 L388,186 L326,268 L314,268 L252,186 L308,146 Z" fill="url(#g3)"/>` +
          `<ellipse cx="320" cy="186" rx="68" ry="12" fill="#e2ebf5" opacity="0.5"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#161b22'],
          ['100%', '#282d36'],
        ]) +
          lg('g2', '0%', '0%', '0%', '100%', [
            ['0%', '#42291c'],
            ['100%', '#1f120b'],
          ]) +
          lg('g3', '0%', '0%', '100%', '0%', [
            ['0%', '#5f6973'],
            ['45%', '#dde6ee'],
            ['100%', '#485159'],
          ]),
      )
    }
    if (stage === 2) {
      return widescreen(
        `<rect width="640" height="360" fill="url(#g1)"/>` +
          `<path d="M0,360 L0,210 Q320,175 640,95 L640,360 Z" fill="#3b414a"/>` +
          `<path d="M90,360 Q280,220 490,148" fill="none" stroke="#8592a1" stroke-width="3" stroke-dasharray="14 10"/>` +
          `<rect x="28" y="88" width="118" height="202" fill="#4f545c"/><rect x="46" y="114" width="24" height="38" fill="#d8b982"/><rect x="94" y="114" width="24" height="38" fill="#d8b982"/>` +
          `<circle cx="192" cy="184" r="24" fill="url(#r1)"/><line x1="192" y1="184" x2="192" y2="294" stroke="#1c2026" stroke-width="5"/>` +
          `<g transform="translate(520,126) rotate(-26)"><rect x="0" y="-96" width="90" height="118" fill="#59606b"/><rect x="16" y="-76" width="18" height="28" fill="#d8b982"/><rect x="52" y="-76" width="18" height="28" fill="#d8b982"/></g>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#7c8c9e'],
          ['100%', '#b4c0cc'],
        ]) +
          rg('r1', '50%', '50%', '50%', [
            ['0%', '#ffe29c', 0.9],
            ['100%', '#ffe29c', 0],
          ]),
      )
    }
    return widescreen(
      `<rect width="640" height="360" fill="url(#g1)"/>` +
        `<polygon points="0,360 156,226 484,226 640,360" fill="#3a404a"/>` +
        `<polygon points="292,360 314,226 326,226 348,360" fill="#6b7482"/>` +
        `<rect x="0" y="156" width="168" height="130" fill="#525a66"/><rect x="472" y="156" width="168" height="130" fill="#525a66"/>` +
        `<path d="M156,226 C156,82 220,24 320,24 C420,24 484,82 484,226 Z" fill="#707b8a" opacity="0.28"/>` +
        `<rect x="144" y="0" width="352" height="118" fill="#4a5360"/>` +
        `<g fill="#cfd8e3" opacity="0.65"><rect x="172" y="18" width="26" height="40"/><rect x="218" y="18" width="26" height="40"/><rect x="264" y="18" width="26" height="40"/><rect x="350" y="18" width="26" height="40"/><rect x="396" y="18" width="26" height="40"/><rect x="442" y="18" width="26" height="40"/></g>` +
        `<line x1="320" y1="0" x2="320" y2="118" stroke="#9aa6b5" stroke-width="10"/>` +
        `<line x1="252" y1="118" x2="252" y2="150" stroke="#222730" stroke-width="4"/><circle cx="252" cy="154" r="5" fill="#ffe29c"/>` +
        `<line x1="388" y1="118" x2="388" y2="150" stroke="#222730" stroke-width="4"/><circle cx="388" cy="154" r="5" fill="#ffe29c"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#8b99a8'],
        ['55%', '#c2cdd8'],
        ['100%', '#56606e'],
      ]),
    )
  },

  // f05: yellow barrel on swells -> fishing boat stern -> split waterline with rising giant silhouette
  f05(stage) {
    if (stage === 1) {
      return widescreen(
        `<rect width="640" height="360" fill="url(#g1)"/>` +
          `<g transform="translate(320,178) rotate(-16)"><rect x="-92" y="-58" width="184" height="116" rx="18" fill="#f0ba24" stroke="#8f6308" stroke-width="4"/><line x1="-36" y1="-58" x2="-36" y2="58" stroke="#b57d0b" stroke-width="6"/><line x1="36" y1="-58" x2="36" y2="58" stroke="#b57d0b" stroke-width="6"/></g>` +
          `<line x1="382" y1="204" x2="430" y2="360" stroke="#d8c8a8" stroke-width="6"/>` +
          `<path d="M0,218 Q80,192 160,218 T320,218 T480,218 T640,218 L640,360 L0,360 Z" fill="#0d3559" opacity="0.88"/>` +
          `<path d="M0,248 Q90,224 180,248 T360,248 T540,248 T640,240 L640,360 L0,360 Z" fill="#07223d"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#1b4f78'],
          ['100%', '#0a2947'],
        ]),
      )
    }
    if (stage === 2) {
      return widescreen(
        `<rect width="640" height="360" fill="url(#g1)"/>` +
          `<rect x="0" y="192" width="640" height="168" fill="#0b3154"/>` +
          `<polygon points="96,174 440,148 412,248 134,258" fill="#d9d5cc" stroke="#5c574f" stroke-width="3"/>` +
          `<rect x="148" y="92" width="136" height="82" fill="#e8e4dc"/><rect x="172" y="110" width="40" height="34" fill="#ffcf70"/><rect x="224" y="110" width="40" height="34" fill="#ffcf70"/>` +
          `<rect x="314" y="138" width="26" height="44" rx="4" fill="#f0ba24"/><rect x="348" y="136" width="26" height="44" rx="4" fill="#f0ba24"/>` +
          `<path d="M0,246 Q110,222 220,246 T440,246 T640,236 L640,360 L0,360 Z" fill="#07223d"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#2d4766'],
          ['55%', '#c97859'],
          ['100%', '#1c3b59'],
        ]),
      )
    }
    return widescreen(
      `<rect width="640" height="118" fill="url(#g1)"/>` +
        `<circle cx="496" cy="86" r="34" fill="#ffd27d"/>` +
        `<polygon points="256,96 362,96 350,118 268,118" fill="#1f252e"/>` +
        `<rect x="282" y="76" width="38" height="20" fill="#1f252e"/>` +
        `<rect x="0" y="118" width="640" height="242" fill="url(#g2)"/>` +
        `<path d="M0,118 Q80,108 160,118 T320,118 T480,118 T640,118" fill="none" stroke="#c7f0ff" stroke-width="3"/>` +
        `<path d="M320,164 C358,202 372,262 350,318 L398,354 L334,334 L320,358 L306,334 L242,354 L290,318 C268,262 282,202 320,164 Z" fill="#04111f"/>` +
        `<path d="M276,244 L224,268 L280,276 Z M364,244 L416,268 L360,276 Z" fill="#04111f"/>` +
        `<circle cx="294" cy="146" r="6" fill="#f0ba24"/><circle cx="348" cy="142" r="5" fill="#f0ba24"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#283d63'],
        ['65%', '#e07b54'],
        ['100%', '#ffba6b'],
      ]) +
        lg('g2', '0%', '0%', '0%', '100%', [
          ['0%', '#17668a'],
          ['40%', '#0a3354'],
          ['100%', '#020b14'],
        ]),
    )
  },

  // f06: twin flame tracks -> angular silver coupe under cable -> lightning striking clock tower
  f06(stage) {
    if (stage === 1) {
      return widescreen(
        `<rect width="640" height="360" fill="#0c111c"/>` +
          `<polygon points="150,360 284,0 356,0 490,360" fill="#181f2b"/>` +
          `<path d="M238,360 L294,48 L308,48 L272,360 Z" fill="url(#g1)"/>` +
          `<path d="M368,360 L332,48 L346,48 L402,360 Z" fill="url(#g1)"/>` +
          `<g fill="#ffdf7d" opacity="0.8"><circle cx="268" cy="240" r="3"/><circle cx="384" cy="264" r="3.5"/><circle cx="282" cy="150" r="2"/><circle cx="364" cy="176" r="2.5"/></g>`,
        lg('g1', '0%', '100%', '0%', '0%', [
          ['0%', '#fff4b8'],
          ['45%', '#ff841f'],
          ['100%', '#d92800', 0.15],
        ]),
      )
    }
    if (stage === 2) {
      return widescreen(
        `<rect width="640" height="360" fill="url(#g1)"/>` +
          `<polygon points="0,248 640,248 640,360 0,360" fill="#141a24"/>` +
          `<line x1="0" y1="112" x2="640" y2="128" stroke="#9ec4e8" stroke-width="3"/>` +
          `<polygon points="168,262 232,198 408,198 472,262" fill="#8f9aa8" stroke="#d5e1ed" stroke-width="2"/>` +
          `<rect x="196" y="246" width="248" height="22" fill="#222a36"/>` +
          `<rect x="218" y="250" width="46" height="12" fill="#ff3b2f"/><rect x="376" y="250" width="46" height="12" fill="#ff3b2f"/>` +
          `<rect x="282" y="218" width="76" height="18" fill="#5ce1ff"/>` +
          `<line x1="358" y1="198" x2="386" y2="122" stroke="#dceeff" stroke-width="4"/>` +
          `<circle cx="386" cy="122" r="20" fill="url(#r1)"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#091124'],
          ['100%', '#1b2b4a'],
        ]) +
          rg('r1', '50%', '50%', '50%', [
            ['0%', '#a6f4ff', 1],
            ['100%', '#2ca6ff', 0],
          ]),
      )
    }
    return widescreen(
      `<rect width="640" height="360" fill="url(#g1)"/>` +
        `<polygon points="222,360 222,124 320,66 418,124 418,360" fill="#323845" stroke="#535d70" stroke-width="2"/>` +
        `<rect x="164" y="242" width="312" height="118" fill="#282e3b"/>` +
        `<g fill="#454e61"><rect x="190" y="262" width="22" height="98"/><rect x="242" y="262" width="22" height="98"/><rect x="376" y="262" width="22" height="98"/><rect x="428" y="262" width="22" height="98"/></g>` +
        `<circle cx="320" cy="176" r="46" fill="#ebe5d5" stroke="#222630" stroke-width="6"/>` +
        `<line x1="320" y1="176" x2="294" y2="160" stroke="#1b1f26" stroke-width="5" stroke-linecap="round"/>` +
        `<line x1="320" y1="176" x2="342" y2="144" stroke="#1b1f26" stroke-width="3.5" stroke-linecap="round"/>` +
        `<polyline points="420,0 374,48 396,58 320,104" fill="none" stroke="#e0faff" stroke-width="5"/>` +
        `<circle cx="320" cy="104" r="34" fill="url(#r1)"/>` +
        `<path d="M320,104 Q470,180 640,224" fill="none" stroke="#8ceeff" stroke-width="3"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#070e1f'],
        ['65%', '#1b2d52'],
        ['100%', '#111929'],
      ]) +
        rg('r1', '50%', '50%', '50%', [
          ['0%', '#ffffff', 1],
          ['40%', '#7ee8ff', 0.85],
          ['100%', '#2a85ff', 0],
        ]),
    )
  },

  // f07: ornamental scholar's rock -> half-basement rainy window -> glass mansion over stone stairs
  f07(stage) {
    if (stage === 1) {
      return widescreen(
        `<rect width="640" height="360" fill="#1e2421"/>` +
          `<rect x="0" y="240" width="640" height="120" fill="#3a3d38"/>` +
          `<rect x="42" y="196" width="150" height="62" fill="#8f6d4a" stroke="#59422b" stroke-width="3"/>` +
          `<rect x="242" y="226" width="156" height="32" rx="4" fill="#332318"/>` +
          `<path d="M262,226 C252,162 284,104 316,96 C348,88 378,130 376,178 C374,202 386,216 378,226 Z" fill="url(#g1)"/>` +
          `<path d="M286,154 Q316,132 346,162 Q326,184 294,180 Z" fill="#2d3430" opacity="0.55"/>` +
          `<rect x="478" y="158" width="44" height="98" rx="8" fill="#296e4b" opacity="0.8"/>`,
        lg('g1', '0%', '0%', '100%', '100%', [
          ['0%', '#8c948b'],
          ['55%', '#596159'],
          ['100%', '#2f3630'],
        ]),
      )
    }
    if (stage === 2) {
      return widescreen(
        `<rect width="640" height="360" fill="#1b211f"/>` +
          `<rect x="82" y="56" width="476" height="168" fill="url(#g1)" stroke="#2b3330" stroke-width="10"/>` +
          `<rect x="82" y="170" width="476" height="54" fill="#30383a"/>` +
          `<line x1="82" y1="116" x2="558" y2="108" stroke="#181e1d" stroke-width="2"/>` +
          `<line x1="82" y1="128" x2="558" y2="120" stroke="#181e1d" stroke-width="2"/>` +
          `<line x1="240" y1="56" x2="240" y2="224" stroke="#2b3330" stroke-width="8"/><line x1="400" y1="56" x2="400" y2="224" stroke="#2b3330" stroke-width="8"/>` +
          `<g stroke="#b8d4de" stroke-opacity="0.45" stroke-width="2"><line x1="130" y1="62" x2="112" y2="168"/><line x1="292" y1="62" x2="274" y2="168"/><line x1="454" y1="62" x2="436" y2="168"/></g>` +
          `<rect x="82" y="232" width="476" height="12" fill="#464d4a"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#52666c'],
          ['100%', '#7c9094'],
        ]),
      )
    }
    return widescreen(
      `<rect width="640" height="360" fill="url(#g1)"/>` +
        `<rect x="74" y="44" width="386" height="114" fill="#2c3336"/>` +
        `<rect x="92" y="60" width="350" height="84" fill="url(#g2)"/>` +
        `<rect x="64" y="34" width="406" height="16" fill="#636b6e"/>` +
        `<polygon points="0,158 510,158 468,196 0,196" fill="#4a7d44"/>` +
        `<polygon points="468,158 640,158 640,360 286,360" fill="#182024"/>` +
        `<g fill="#2e3940"><rect x="444" y="196" width="160" height="14"/><rect x="412" y="220" width="180" height="16"/><rect x="376" y="246" width="204" height="18"/><rect x="336" y="276" width="234" height="20"/><rect x="292" y="310" width="268" height="24"/></g>` +
        `<g stroke="#a2c6d4" stroke-opacity="0.35" stroke-width="2"><line x1="512" y1="168" x2="492" y2="256"/><line x1="566" y1="210" x2="544" y2="306"/><line x1="422" y1="264" x2="402" y2="348"/></g>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#87a1ab'],
        ['50%', '#425259'],
        ['100%', '#11171a'],
      ]) +
        lg('g2', '0%', '0%', '100%', '0%', [
          ['0%', '#ffdf9e'],
          ['100%', '#f0b65b'],
        ]),
    )
  },

  // f08: fallen studio lamp -> sailboat toward flat cloud horizon -> camera above a coastal town
  f08(stage) {
    if (stage === 1) {
      return widescreen(
        `<rect width="640" height="360" fill="#8bc9eb"/>` +
          `<rect x="0" y="180" width="640" height="180" fill="#4b535c"/>` +
          `<rect x="0" y="172" width="640" height="22" fill="#d9d4c7"/>` +
          `<ellipse cx="330" cy="252" rx="116" ry="26" fill="#23282e" opacity="0.55"/>` +
          `<g transform="translate(318,214) rotate(16)"><rect x="-78" y="-56" width="118" height="112" rx="12" fill="#2a2f36" stroke="#6d7885" stroke-width="4"/><ellipse cx="42" cy="0" rx="28" ry="54" fill="url(#r1)" stroke="#9da8b5" stroke-width="5"/></g>` +
          `<polyline points="354,194 374,216 352,238" fill="none" stroke="#3a3326" stroke-width="3"/>`,
        rg('r1', '50%', '50%', '50%', [
          ['0%', '#fff8db'],
          ['65%', '#ffd573'],
          ['100%', '#a87d32'],
        ]),
      )
    }
    if (stage === 2) {
      return widescreen(
        `<rect width="640" height="220" fill="url(#g1)"/>` +
          `<g fill="#ffffff" opacity="0.92"><ellipse cx="136" cy="96" rx="68" ry="24"/><ellipse cx="174" cy="86" rx="46" ry="20"/><ellipse cx="476" cy="112" rx="76" ry="26"/><ellipse cx="518" cy="100" rx="44" ry="20"/></g>` +
          `<rect x="0" y="220" width="640" height="140" fill="url(#g2)"/>` +
          `<polygon points="244,244 372,244 348,274 264,274" fill="#f5f2eb"/>` +
          `<line x1="308" y1="112" x2="308" y2="244" stroke="#8a6c4e" stroke-width="5"/>` +
          `<polygon points="312,118 378,236 312,236" fill="#ffffff"/><polygon points="304,134 252,236 304,236" fill="#e6f0f7"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#4d9ee0'],
          ['100%', '#b5dff7'],
        ]) +
          lg('g2', '0%', '0%', '0%', '100%', [
            ['0%', '#2482ab'],
            ['100%', '#0e4a6b'],
          ]),
      )
    }
    return widescreen(
      `<rect width="640" height="252" fill="url(#g1)"/>` +
        `<g fill="#ffffff" opacity="0.88"><ellipse cx="148" cy="86" rx="70" ry="22"/><ellipse cx="496" cy="96" rx="74" ry="24"/><ellipse cx="322" cy="144" rx="58" ry="18"/></g>` +
        `<rect x="0" y="252" width="640" height="108" fill="url(#g2)"/>` +
        `<line x1="0" y1="252" x2="640" y2="252" stroke="#538bb5" stroke-width="3"/>` +
        `<polygon points="94,252 212,252 194,278 112,278" fill="#f5f2eb"/>` +
        `<polygon points="154,148 214,246 154,246" fill="#ffffff"/>` +
        `<g fill="#fee7ca" stroke="#367190" stroke-width="3"><path d="M355 240v-55l39-26 39 26v55z"/><path d="M440 240v-36l28-20 28 20v36z"/><path d="M500 240v-59l40-30 40 30v59z"/></g>` +
        `<path fill="#16466a" d="M382 197h22v43h-22zm78 15h14v28h-14zm71-12h20v40h-20z"/>` +
        `<g transform="translate(263 57) rotate(12)"><rect width="98" height="56" rx="8" fill="#112c42"/><path d="M98 15l38-14v54L98 41z" fill="#112c42"/><circle cx="18" cy="15" r="6" fill="#ff6458"/><path stroke="#72b3d0" stroke-width="5" d="M14 39h52"/></g>` +
        `<path stroke="#fff" fill="none" stroke-width="5" d="M23 65V23h42m510 0h42v42M23 295v42h42m510 0h42v-42"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#56a6e6'],
        ['100%', '#bce2f7'],
      ]) +
        lg('g2', '0%', '0%', '0%', '100%', [
          ['0%', '#217ea8'],
          ['100%', '#0c4463'],
        ]),
    )
  },

  // f09: painted wooden mailbox -> colorful house among cranes -> floating balloon house toward plateau waterfall
  f09(stage) {
    if (stage === 1) {
      return widescreen(
        `<rect width="640" height="360" fill="url(#g1)"/>` +
          `<rect x="0" y="250" width="640" height="110" fill="#4f8f46"/>` +
          `<rect x="298" y="196" width="44" height="164" fill="#8f6743"/>` +
          `<path d="M188,196 L188,118 A62,62 0 0,1 250,56 L422,56 A42,42 0 0,1 464,98 L464,196 Z" fill="#f2ead9" stroke="#7a5b3e" stroke-width="4"/>` +
          `<circle cx="294" cy="128" r="24" fill="#e85848" opacity="0.88"/><circle cx="358" cy="134" r="22" fill="#4aa3d8" opacity="0.88"/>` +
          `<rect x="418" y="88" width="12" height="58" rx="4" fill="#d93829"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#7ec4f2'],
          ['100%', '#d9f0fc'],
        ]),
      )
    }
    if (stage === 2) {
      return widescreen(
        `<rect width="640" height="360" fill="url(#g1)"/>` +
          `<rect x="26" y="42" width="144" height="318" fill="#5e6873"/><rect x="470" y="24" width="144" height="336" fill="#555e69"/>` +
          `<line x1="120" y1="42" x2="120" y2="14" stroke="#d9a12b" stroke-width="5"/><line x1="78" y1="14" x2="290" y2="14" stroke="#d9a12b" stroke-width="5"/>` +
          `<rect x="228" y="206" width="184" height="120" fill="#f5d969" stroke="#806526" stroke-width="3"/>` +
          `<polygon points="208,210 320,136 432,210" fill="#c74436"/>` +
          `<rect x="298" y="262" width="40" height="64" fill="#3aa6a6"/>` +
          `<rect x="248" y="242" width="32" height="36" fill="#fff4cf" stroke="#ffffff" stroke-width="3"/>` +
          `<rect x="360" y="242" width="32" height="36" fill="#fff4cf" stroke="#ffffff" stroke-width="3"/>` +
          `<rect x="0" y="326" width="640" height="34" fill="#4f8f46"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#8ca6bd'],
          ['100%', '#d8e3ed'],
        ]),
      )
    }
    return widescreen(
      `<rect width="640" height="360" fill="url(#g1)"/>` +
        `<polygon points="396,360 442,148 614,148 640,224 640,360" fill="#5e5752"/>` +
        `<rect x="524" y="148" width="18" height="212" fill="#d9f4ff" opacity="0.85"/>` +
        `<g fill="#fff0d9" opacity="0.88"><ellipse cx="110" cy="316" rx="136" ry="44"/><ellipse cx="320" cy="336" rx="164" ry="46"/><ellipse cx="536" cy="330" rx="124" ry="38"/></g>` +
        `<g stroke="#ffffff" stroke-opacity="0.55" stroke-width="1"><line x1="168" y1="126" x2="218" y2="210"/><line x1="218" y1="96" x2="218" y2="210"/><line x1="268" y1="126" x2="218" y2="210"/></g>` +
        `<g><circle cx="218" cy="78" r="24" fill="#f04a3e"/><circle cx="186" cy="96" r="22" fill="#ffd23f"/><circle cx="250" cy="96" r="22" fill="#3da5eb"/><circle cx="168" cy="126" r="20" fill="#59c96c"/><circle cx="218" cy="118" r="24" fill="#ff7f3f"/><circle cx="268" cy="126" r="20" fill="#b45ce6"/><circle cx="196" cy="142" r="18" fill="#ff5ca8"/><circle cx="240" cy="142" r="18" fill="#3fd6c7"/></g>` +
        `<rect x="184" y="218" width="68" height="48" fill="#f5d969"/><polygon points="174,220 218,188 262,220" fill="#c74436"/><rect x="210" y="242" width="16" height="24" fill="#3aa6a6"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#4d88cf'],
        ['55%', '#f2a87e'],
        ['100%', '#ffe0a8'],
      ]),
    )
  },

  // f10: red rose on dark lapel -> Venetian blind study desk -> sunlit garden party from dark room
  f10(stage) {
    if (stage === 1) {
      return widescreen(
        `<rect width="640" height="360" fill="url(#g1)"/>` +
          `<polygon points="0,0 326,0 246,360 0,360" fill="#121010"/>` +
          `<polygon points="326,0 442,0 320,360 246,360" fill="#ece6da"/>` +
          `<polygon points="384,0 640,0 640,360 320,360" fill="#191616"/>` +
          `<polygon points="154,0 326,0 264,360 112,360" fill="#1f1b1b" stroke="#2e2828" stroke-width="2"/>` +
          `<circle cx="222" cy="176" r="46" fill="#8f1218"/><circle cx="222" cy="176" r="32" fill="#ba1a22"/><circle cx="222" cy="176" r="16" fill="#d92932"/>` +
          `<rect width="640" height="360" fill="url(#r1)"/>`,
        lg('g1', '0%', '0%', '100%', '100%', [
          ['0%', '#241812'],
          ['100%', '#0d0908'],
        ]) +
          rg('r1', '36%', '48%', '64%', [
            ['0%', '#ffb85c', 0.14],
            ['100%', '#000000', 0.6],
          ]),
      )
    }
    if (stage === 2) {
      return widescreen(
        `<rect width="640" height="360" fill="#140e0a"/>` +
          `<rect x="64" y="42" width="184" height="196" fill="#2e2115"/>` +
          `<g fill="#f5c678" opacity="0.72"><rect x="70" y="54" width="172" height="10"/><rect x="70" y="76" width="172" height="10"/><rect x="70" y="98" width="172" height="10"/><rect x="70" y="120" width="172" height="10"/><rect x="70" y="142" width="172" height="10"/><rect x="70" y="164" width="172" height="10"/><rect x="70" y="186" width="172" height="10"/></g>` +
          `<polygon points="248,60 540,248 540,310 248,210" fill="url(#g1)"/>` +
          `<rect x="266" y="246" width="318" height="114" fill="#331d12" stroke="#4f2f1e" stroke-width="3"/>` +
          `<rect x="438" y="198" width="38" height="48" rx="4" fill="#c79554" opacity="0.82"/><rect x="448" y="180" width="18" height="18" fill="#e6c691"/>`,
        lg('g1', '0%', '0%', '100%', '100%', [
          ['0%', '#ffd285', 0.34],
          ['100%', '#ffd285', 0],
        ]),
      )
    }
    return widescreen(
      `<rect width="640" height="360" fill="#120c09"/>` +
        `<rect x="196" y="34" width="248" height="286" fill="url(#g1)"/>` +
        `<rect x="196" y="218" width="248" height="102" fill="#5e8745"/>` +
        `<path d="M224,224 Q236,120 248,224 M392,224 Q404,116 416,224" fill="#244225"/>` +
        `<ellipse cx="282" cy="272" rx="34" ry="12" fill="#f5efe4"/><ellipse cx="364" cy="264" rx="34" ry="12" fill="#f5efe4"/>` +
        `<path d="M196,86 Q320,126 444,86" fill="none" stroke="#3b2f26" stroke-width="2"/>` +
        `<g fill="#fff2b2"><circle cx="236" cy="98" r="4"/><circle cx="278" cy="108" r="4"/><circle cx="320" cy="112" r="4"/><circle cx="362" cy="108" r="4"/><circle cx="404" cy="98" r="4"/></g>` +
        `<rect x="0" y="0" width="196" height="360" fill="#17100c"/><rect x="444" y="0" width="196" height="360" fill="#17100c"/>` +
        `<rect x="196" y="320" width="248" height="40" fill="#1f1510"/>` +
        `<circle cx="112" cy="260" r="14" fill="#9e171e"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#89bde0'],
        ['100%', '#fce2a9'],
      ]),
    )
  },
}

export function frameSvg(key: FrameKey, stage: StepStage): string {
  return FRAMES[key](stage)
}

// ============================================================================
// 2. SCENES FOR CARTAZ (Widescreen 640x360)
// ============================================================================

const SCENES: Record<SceneKey, () => string> = {
  // c01: ocean liner bow under stars & ice crystals
  c01: () =>
    widescreen(
      `<rect width="640" height="236" fill="url(#g1)"/>` +
        starfield([
          [66, 46, 1.5],
          [144, 82, 1.2],
          [232, 34, 1.6],
          [420, 52, 1.4],
          [518, 38, 1.5],
          [580, 96, 1.2],
        ]) +
        `<rect x="0" y="236" width="640" height="124" fill="#071d36"/>` +
        `<polygon points="484,236 534,186 588,236" fill="#b8e2f5" opacity="0.72"/>` +
        `<polygon points="0,360 0,210 388,236 226,360" fill="#1a212b" stroke="#d8d0c0" stroke-width="3"/>` +
        `<line x1="0" y1="194" x2="388" y2="220" stroke="#e8e2d5" stroke-width="3"/>` +
        `<circle cx="388" cy="220" r="10" fill="#ffe194" opacity="0.8"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#050c1f'],
        ['100%', '#153459'],
      ]),
    ),

  // c02: emerald dark room with red & blue capsules on dark table
  c02: () =>
    widescreen(
      `<rect width="640" height="360" fill="url(#g1)"/>` +
        `<rect x="44" y="138" width="136" height="148" rx="18" fill="#1e2924" stroke="#2c4036" stroke-width="3"/>` +
        `<rect x="460" y="138" width="136" height="148" rx="18" fill="#1e2924" stroke="#2c4036" stroke-width="3"/>` +
        `<polygon points="154,284 486,284 544,360 96,360" fill="#0f1714" stroke="#2b5941" stroke-width="2"/>` +
        `<rect x="234" y="252" width="58" height="24" rx="12" fill="#e63229" stroke="#ff9691" stroke-width="1.5"/>` +
        `<rect x="348" y="252" width="58" height="24" rx="12" fill="#296ee6" stroke="#94bdff" stroke-width="1.5"/>` +
        `<ellipse cx="263" cy="286" rx="34" ry="6" fill="#e63229" opacity="0.35"/>` +
        `<ellipse cx="377" cy="286" rx="34" ry="6" fill="#296ee6" opacity="0.35"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#06140d'],
        ['55%', '#0f2b1d'],
        ['100%', '#06120c'],
      ]),
    ),

  // c03: yellow brick road through red poppies to green spired city
  c03: () =>
    widescreen(
      `<rect width="640" height="200" fill="url(#g1)"/>` +
        `<g fill="#269e60"><polygon points="290,200 304,108 318,200"/><polygon points="312,200 326,88 340,200"/><polygon points="334,200 348,118 362,200"/></g>` +
        `<rect x="0" y="200" width="640" height="160" fill="#4f8f3b"/>` +
        `<g fill="#d92b2b"><circle cx="84" cy="248" r="8"/><circle cx="132" cy="286" r="10"/><circle cx="178" cy="238" r="7"/><circle cx="478" cy="244" r="8"/><circle cx="536" cy="276" r="10"/><circle cx="580" cy="236" r="7"/></g>` +
        `<path d="M232,360 Q288,274 326,200 Q344,274 426,360 Z" fill="#f5c93b" stroke="#b88914" stroke-width="3"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#6bb8eb'],
        ['100%', '#e8f5d8'],
      ]),
    ),

  // c04: ochre desert road heading into terracotta lightning dust wall
  c04: () =>
    widescreen(
      `<rect width="640" height="224" fill="url(#g1)"/>` +
        `<path d="M350,224 C362,126 420,42 528,18 L640,18 L640,224 Z" fill="#c9541e"/>` +
        `<polyline points="478,44 456,102 478,118 446,184" fill="none" stroke="#ffe599" stroke-width="3.5"/>` +
        `<rect x="0" y="224" width="640" height="136" fill="#d47a35"/>` +
        `<polygon points="168,360 322,224 374,224 474,360" fill="#6e472d"/>` +
        `<circle cx="240" cy="316" r="24" fill="#211814"/><circle cx="240" cy="316" r="10" fill="#70594d"/>`,
      lg('g1', '0%', '0%', '100%', '0%', [
        ['0%', '#2c84a8'],
        ['60%', '#e89643'],
        ['100%', '#b54516'],
      ]),
    ),

  // c05: sunlit golden alley & vintage 35mm camera on brick wall
  c05: () =>
    widescreen(
      `<rect width="640" height="360" fill="url(#g1)"/>` +
        `<polygon points="0,126 248,184 248,360 0,360" fill="#a8562e"/>` +
        `<polygon points="640,104 396,184 396,360 640,360" fill="#8f4624"/>` +
        `<polygon points="248,184 396,184 486,360 154,360" fill="#d99a4e"/>` +
        `<line x1="0" y1="78" x2="640" y2="112" stroke="#362214" stroke-width="2"/><line x1="0" y1="106" x2="640" y2="92" stroke="#362214" stroke-width="1.5"/>` +
        `<rect x="74" y="218" width="128" height="82" rx="8" fill="#1e1c1a" stroke="#c9c2b8" stroke-width="3"/>` +
        `<rect x="116" y="204" width="44" height="16" rx="3" fill="#c9c2b8"/>` +
        `<circle cx="138" cy="259" r="28" fill="#323840" stroke="#e0d9ce" stroke-width="4"/><circle cx="138" cy="259" r="14" fill="#152430"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#f5a938'],
        ['100%', '#fce09b'],
      ]),
    ),

  // c06: misty red wooden bridge with lanterns to steaming bathhouse
  c06: () =>
    widescreen(
      `<rect width="640" height="360" fill="url(#g1)"/>` +
        `<rect x="392" y="72" width="188" height="178" fill="#6b2824"/>` +
        `<polygon points="374,78 486,38 598,78" fill="#2c3d38"/><polygon points="382,140 486,110 590,140" fill="#2c3d38"/>` +
        `<g fill="#ffd27d"><rect x="424" y="96" width="24" height="28"/><rect x="474" y="96" width="24" height="28"/><rect x="524" y="96" width="24" height="28"/><rect x="424" y="164" width="24" height="34"/><rect x="524" y="164" width="24" height="34"/></g>` +
        `<rect x="0" y="250" width="640" height="110" fill="#132638"/>` +
        `<path d="M0,256 Q200,214 404,244 L404,274 Q200,244 0,286 Z" fill="#b82925"/>` +
        `<g fill="#ffcf75"><circle cx="96" cy="226" r="10"/><circle cx="196" cy="214" r="10"/><circle cx="296" cy="216" r="10"/></g>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#15253b'],
        ['100%', '#35536e'],
      ]),
    ),

  // c07: sterile curved white space corridor with glowing red optical lens
  c07: () =>
    widescreen(
      `<rect width="640" height="360" fill="#e8edf2"/>` +
        `<ellipse cx="320" cy="180" rx="284" ry="158" fill="none" stroke="#c3cdd6" stroke-width="18"/>` +
        `<ellipse cx="320" cy="180" rx="212" ry="118" fill="none" stroke="#d5dde6" stroke-width="14"/>` +
        `<rect x="272" y="102" width="96" height="156" rx="8" fill="#15181c" stroke="#8f9aa6" stroke-width="4"/>` +
        `<circle cx="320" cy="180" r="34" fill="url(#r1)"/>` +
        `<circle cx="320" cy="180" r="10" fill="#fff2b8"/>`,
      rg('r1', '50%', '50%', '50%', [
        ['0%', '#ffea75'],
        ['38%', '#ff2a1f'],
        ['100%', '#360000'],
      ]),
    ),

  // c08: purple twilight hillside bench & vintage lamp above sparkling city lights
  c08: () =>
    widescreen(
      `<rect width="640" height="360" fill="url(#g1)"/>` +
        starfield([
          [92, 46, 1.5],
          [194, 72, 1.3],
          [388, 40, 1.6],
          [536, 62, 1.4],
        ]) +
        `<path d="M0,254 Q180,226 360,262 L640,262 L640,360 L0,360 Z" fill="#18122b"/>` +
        `<g fill="#ffd470" opacity="0.85"><circle cx="384" cy="276" r="2.5"/><circle cx="426" cy="284" r="2"/><circle cx="468" cy="272" r="2.5"/><circle cx="512" cy="280" r="2"/><circle cx="558" cy="274" r="3"/><circle cx="600" cy="286" r="2"/></g>` +
        `<line x1="176" y1="88" x2="176" y2="294" stroke="#241c38" stroke-width="6"/>` +
        `<circle cx="176" cy="88" r="28" fill="url(#r1)"/><circle cx="176" cy="88" r="9" fill="#fff4c4"/>` +
        `<rect x="208" y="236" width="112" height="16" fill="#5e3d32"/><rect x="218" y="252" width="8" height="34" fill="#241c38"/><rect x="302" y="252" width="8" height="34" fill="#241c38"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#1d1d4d'],
        ['55%', '#693b8c'],
        ['100%', '#e07a9a'],
      ]) +
        rg('r1', '50%', '50%', '50%', [
          ['0%', '#ffe28a', 0.9],
          ['100%', '#ffe28a', 0],
        ]),
    ),

  // c09: red & emerald Parisian cafe counter with keepsake tin box & glass marbles
  c09: () =>
    widescreen(
      `<rect width="640" height="360" fill="#174a38"/>` +
        `<rect x="0" y="0" width="640" height="130" fill="#8f1d24"/>` +
        `<rect x="0" y="220" width="640" height="140" fill="#4f291c"/>` +
        `<rect x="176" y="164" width="144" height="82" rx="6" fill="#c49d56" stroke="#6b4e1e" stroke-width="4"/>` +
        `<rect x="184" y="130" width="128" height="38" rx="4" fill="#d9b773" stroke="#6b4e1e" stroke-width="3"/>` +
        `<circle cx="222" cy="204" r="10" fill="#3da5eb"/><circle cx="250" cy="210" r="10" fill="#e64539"/><circle cx="276" cy="202" r="10" fill="#59c96c"/>` +
        `<ellipse cx="446" cy="238" rx="56" ry="20" fill="#f5efe6" stroke="#c9bfae" stroke-width="3"/>` +
        `<ellipse cx="446" cy="236" rx="44" ry="14" fill="#d98926"/>`,
    ),

  // c10: pastel pink alpine funicular climbing snow toward grand hotel & ribbon pastry box
  c10: () =>
    widescreen(
      `<rect width="640" height="360" fill="url(#g1)"/>` +
        `<polygon points="0,360 190,118 450,118 640,360" fill="#f0ecf5"/>` +
        `<rect x="206" y="74" width="228" height="96" fill="#f2a7b8" stroke="#c9798d" stroke-width="3"/>` +
        `<polygon points="196,74 320,34 444,74" fill="#7a5168"/>` +
        `<g fill="#fff5f7"><rect x="230" y="96" width="20" height="30"/><rect x="272" y="96" width="20" height="30"/><rect x="348" y="96" width="20" height="30"/><rect x="390" y="96" width="20" height="30"/></g>` +
        `<line x1="158" y1="360" x2="320" y2="170" stroke="#7a5168" stroke-width="4"/>` +
        `<rect x="218" y="236" width="44" height="34" rx="4" fill="#b82e45" stroke="#f5d5dc" stroke-width="2"/>` +
        `<rect x="484" y="264" width="76" height="58" rx="4" fill="#f7c8d6" stroke="#c9798d" stroke-width="2"/>` +
        `<line x1="522" y1="264" x2="522" y2="322" stroke="#4f8cc9" stroke-width="6"/><line x1="484" y1="293" x2="560" y2="293" stroke="#4f8cc9" stroke-width="6"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#98b4d9'],
        ['100%', '#f5d6e0'],
      ]),
    ),
}

export function sceneSvg(key: SceneKey): string {
  return SCENES[key]()
}

// ============================================================================
// 3. POSTERS FOR CARTAZ (Portrait 240x360, zero text)
// ============================================================================

const POSTERS: Record<PosterKey, () => string> = {
  // pt01: ship bow + blue diamond heart glow
  pt01: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        starfield([
          [42, 42, 1.3],
          [192, 58, 1.5],
          [74, 118, 1.1],
          [176, 134, 1.2],
        ]) +
        `<polygon points="120,76 156,112 120,162 84,112" fill="url(#g2)" stroke="#c7f0ff" stroke-width="2"/>` +
        `<rect x="0" y="246" width="240" height="114" fill="#06192e"/>` +
        `<polygon points="44,360 120,214 196,360" fill="#18212e" stroke="#d9d1c5" stroke-width="2"/>` +
        `<line x1="120" y1="214" x2="120" y2="360" stroke="#758496" stroke-width="2"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#08142b'],
        ['100%', '#1b4770'],
      ]) +
        lg('g2', '0%', '0%', '100%', '100%', [
          ['0%', '#7ee8ff'],
          ['50%', '#1a68c9'],
          ['100%', '#0a2566'],
        ]),
    ),

  // pt02: emerald vertical glyph rain + twin red/blue reflections
  pt02: () =>
    poster(
      `<rect width="240" height="360" fill="#040d08"/>` +
        `<g fill="#2ee86c" opacity="0.65"><rect x="28" y="24" width="6" height="54"/><rect x="28" y="92" width="6" height="32"/><rect x="58" y="42" width="6" height="86"/><rect x="88" y="18" width="6" height="64"/><rect x="148" y="32" width="6" height="92"/><rect x="178" y="20" width="6" height="72"/><rect x="206" y="48" width="6" height="84"/></g>` +
        `<path d="M52,360 L78,196 L120,226 L162,196 L188,360 Z" fill="#0c1410" stroke="#2ee86c" stroke-opacity="0.45" stroke-width="2"/>` +
        `<rect x="66" y="152" width="44" height="18" rx="9" fill="#e63229"/>` +
        `<rect x="130" y="152" width="44" height="18" rx="9" fill="#296ee6"/>`,
    ),

  // pt03: golden spiral path + emerald towers + ruby slippers
  pt03: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<path d="M24,180 A96,96 0 0,1 216,180" fill="none" stroke="#ff7a7a" stroke-width="8" opacity="0.5"/>` +
        `<path d="M36,180 A84,84 0 0,1 204,180" fill="none" stroke="#ffd859" stroke-width="8" opacity="0.5"/>` +
        `<g fill="#1c9c5c"><polygon points="88,188 102,94 116,188"/><polygon points="108,188 122,74 136,188"/><polygon points="128,188 142,102 156,188"/></g>` +
        `<path d="M38,360 Q98,274 120,188 Q144,274 202,360 Z" fill="#f5c93b"/>` +
        `<ellipse cx="96" cy="296" rx="18" ry="10" fill="#c91827"/><ellipse cx="144" cy="296" rx="18" ry="10" fill="#c91827"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#4ea2db'],
        ['55%', '#c7edb4'],
        ['100%', '#2d6e35'],
      ]),
    ),

  // pt04: fiery orange & teal sandstorm + flaming spiked wheel
  pt04: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<circle cx="120" cy="156" r="64" fill="none" stroke="#24140d" stroke-width="14"/>` +
        `<g stroke="#24140d" stroke-width="8"><line x1="120" y1="92" x2="120" y2="220"/><line x1="56" y1="156" x2="184" y2="156"/></g>` +
        `<circle cx="120" cy="156" r="18" fill="#ffb83b" stroke="#24140d" stroke-width="5"/>` +
        `<path d="M0,264 Q76,220 144,254 Q198,218 240,256 L240,360 L0,360 Z" fill="#b84414"/>` +
        `<path d="M0,312 Q90,280 180,312 L240,296 L240,360 L0,360 Z" fill="#421a0b"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#1b7a9c'],
        ['42%', '#f0862b'],
        ['100%', '#9e310c'],
      ]),
    ),

  // pt05: camera viewfinder framing sunlit rooftops & wires in amber
  pt05: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<polygon points="0,248 48,224 98,248 148,216 200,244 240,220 240,360 0,360" fill="#5e2d15"/>` +
        `<line x1="0" y1="168" x2="240" y2="142" stroke="#2e180c" stroke-width="2"/><line x1="0" y1="192" x2="240" y2="178" stroke="#2e180c" stroke-width="1.5"/>` +
        `<g stroke="#fff2d4" stroke-width="3" fill="none"><path d="M36,78 L36,48 L66,48"/><path d="M204,78 L204,48 L174,48"/><path d="M36,282 L36,312 L66,312"/><path d="M204,282 L204,312 L174,312"/><circle cx="120" cy="180" r="44"/></g>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#d97823'],
        ['55%', '#f5b856'],
        ['100%', '#3d1c0c'],
      ]),
    ),

  // pt06: crimson bridge + paper lanterns + multi-tiered bathhouse & water reflection
  pt06: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<rect x="64" y="64" width="112" height="128" fill="#7a2521"/>` +
        `<polygon points="48,70 120,38 192,70" fill="#253b35"/><polygon points="56,124 120,98 184,124" fill="#253b35"/>` +
        `<g fill="#ffd478"><rect x="82" y="84" width="18" height="22"/><rect x="111" y="84" width="18" height="22"/><rect x="140" y="84" width="18" height="22"/></g>` +
        `<rect x="0" y="218" width="240" height="142" fill="#10253b"/>` +
        `<path d="M0,224 Q120,196 240,224 L240,248 Q120,220 0,248 Z" fill="#c42b27"/>` +
        `<g fill="#ffcf75"><circle cx="48" cy="202" r="7"/><circle cx="120" cy="194" r="7"/><circle cx="192" cy="202" r="7"/></g>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#15253d'],
        ['60%', '#3b5e7a'],
        ['100%', '#0e1f33'],
      ]),
    ),

  // pt07: black monolith + crescent planet + glowing red optical eye
  pt07: () =>
    poster(
      `<rect width="240" height="360" fill="#06080f"/>` +
        starfield([
          [34, 42, 1.3],
          [198, 56, 1.4],
          [52, 148, 1.1],
          [188, 166, 1.2],
        ]) +
        `<circle cx="120" cy="348" r="118" fill="url(#g1)"/>` +
        `<rect x="86" y="74" width="68" height="178" fill="#0b0d12" stroke="#424b5c" stroke-width="2"/>` +
        `<circle cx="120" cy="138" r="20" fill="url(#r1)"/><circle cx="120" cy="138" r="6" fill="#fff0b3"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#9cc8f0'],
        ['100%', '#122947'],
      ]) +
        rg('r1', '50%', '50%', '50%', [
          ['0%', '#ffe880'],
          ['42%', '#ff2a1f'],
          ['100%', '#2b0000'],
        ]),
    ),

  // pt08: twilight purple sky, vintage streetlamp, piano keys & city glow
  pt08: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        starfield([
          [48, 52, 1.5],
          [178, 44, 1.4],
          [134, 92, 1.3],
          [78, 128, 1.2],
        ]) +
        `<line x1="120" y1="108" x2="120" y2="274" stroke="#1c1430" stroke-width="6"/>` +
        `<circle cx="120" cy="108" r="30" fill="url(#r1)"/><circle cx="120" cy="108" r="10" fill="#fff3c4"/>` +
        `<rect x="24" y="274" width="192" height="62" fill="#f7f2eb"/>` +
        `<g fill="#1c1430"><rect x="46" y="274" width="14" height="36"/><rect x="76" y="274" width="14" height="36"/><rect x="122" y="274" width="14" height="36"/><rect x="152" y="274" width="14" height="36"/><rect x="182" y="274" width="14" height="36"/></g>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#1b1d52'],
        ['55%', '#733b94'],
        ['100%', '#e882a0'],
      ]) +
        rg('r1', '50%', '50%', '50%', [
          ['0%', '#ffe082', 0.95],
          ['100%', '#ffe082', 0],
        ]),
    ),

  // pt09: crimson & emerald vintage carousel & keepsake tin box
  pt09: () =>
    poster(
      `<rect width="240" height="360" fill="#174d3a"/>` +
        `<rect x="0" y="0" width="240" height="190" fill="#991f27"/>` +
        `<polygon points="44,142 120,66 196,142" fill="#f0c869" stroke="#6b141a" stroke-width="3"/>` +
        `<g stroke="#f0c869" stroke-width="3"><line x1="72" y1="142" x2="72" y2="210"/><line x1="120" y1="142" x2="120" y2="210"/><line x1="168" y1="142" x2="168" y2="210"/></g>` +
        `<rect x="52" y="232" width="136" height="72" rx="8" fill="#c9a259" stroke="#594016" stroke-width="3"/>` +
        `<circle cx="92" cy="268" r="10" fill="#3da5eb"/><circle cx="120" cy="268" r="10" fill="#e64539"/><circle cx="148" cy="268" r="10" fill="#59c96c"/>`,
    ),

  // pt10: symmetrical pastel pink grand palace & ribbon pastry box
  pt10: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<rect x="36" y="102" width="168" height="122" fill="#f2a7b8" stroke="#bd6d80" stroke-width="2"/>` +
        `<polygon points="28,102 120,56 212,102" fill="#734b62"/>` +
        `<g fill="#fff4f7"><rect x="54" y="124" width="18" height="28"/><rect x="86" y="124" width="18" height="28"/><rect x="136" y="124" width="18" height="28"/><rect x="168" y="124" width="18" height="28"/></g>` +
        `<rect x="76" y="254" width="88" height="62" rx="4" fill="#f7c8d6" stroke="#bd6d80" stroke-width="2"/>` +
        `<line x1="120" y1="254" x2="120" y2="316" stroke="#4f8cc9" stroke-width="7"/><line x1="76" y1="285" x2="164" y2="285" stroke="#4f8cc9" stroke-width="7"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#98b4d9'],
        ['55%', '#f5d6e0'],
        ['100%', '#d9d2e6'],
      ]),
    ),

  // pd01: starry turquoise ocean mirror + wooden boat + orange horizon reflection
  pd01: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        starfield([
          [44, 48, 1.4],
          [112, 34, 1.5],
          [194, 62, 1.3],
          [68, 122, 1.2],
          [166, 118, 1.4],
        ]) +
        `<rect x="0" y="196" width="240" height="164" fill="url(#g2)"/>` +
        `<polygon points="68,214 172,214 156,238 84,238" fill="#f2ece4"/>` +
        `<ellipse cx="120" cy="276" rx="54" ry="18" fill="#ff9436" opacity="0.5"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#091b33'],
        ['100%', '#247d96'],
      ]) +
        lg('g2', '0%', '0%', '0%', '100%', [
          ['0%', '#288ca6'],
          ['100%', '#081b30'],
        ]),
    ),

  // pd02: lone tropical island + palm + pale ball on sand
  pd02: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<rect x="0" y="216" width="240" height="144" fill="#187a96"/>` +
        `<ellipse cx="120" cy="284" rx="92" ry="34" fill="#e8c88e"/>` +
        `<path d="M104,268 Q112,188 134,148" fill="none" stroke="#6e4b2b" stroke-width="8"/>` +
        `<path d="M134,148 Q92,138 72,162 M134,148 Q174,132 194,158 M134,148 Q128,112 104,108" fill="none" stroke="#367a3e" stroke-width="10" stroke-linecap="round"/>` +
        `<circle cx="152" cy="284" r="18" fill="#f2eee6" stroke="#b8342a" stroke-width="2"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#52a8db'],
        ['100%', '#fce2b6'],
      ]),
    ),

  // pd03: emerald underwater glow + two reaching silhouettes + rising bubbles
  pd03: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<path d="M0,196 L96,174 L108,194 L0,232 Z" fill="#092926"/>` +
        `<path d="M240,164 L144,186 L132,166 L240,128 Z" fill="#0d3b36"/>` +
        `<g fill="none" stroke="#a6f5e6" stroke-width="2" opacity="0.72"><circle cx="118" cy="142" r="10"/><circle cx="136" cy="108" r="6"/><circle cx="96" cy="86" r="14"/><circle cx="126" cy="54" r="8"/></g>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#288f84'],
        ['55%', '#0f4d47'],
        ['100%', '#051c1a'],
      ]),
    ),

  // pd04: amber hazy desert monolith skyline + cyan beam
  pd04: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<polygon points="24,360 72,132 168,132 216,360" fill="#6e3616"/>` +
        `<rect x="116" y="0" width="8" height="360" fill="#6beeff" opacity="0.65"/>` +
        `<rect x="0" y="294" width="240" height="66" fill="#381808"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#d96c1e'],
        ['60%', '#f09c42'],
        ['100%', '#59250c'],
      ]),
    ),

  // pd05: black neon perspective grid + cyan/orange arcs & ring
  pd05: () =>
    poster(
      `<rect width="240" height="360" fill="#050812"/>` +
        `<g stroke="#1b5978" stroke-width="1.5"><line x1="120" y1="168" x2="0" y2="360"/><line x1="120" y1="168" x2="80" y2="360"/><line x1="120" y1="168" x2="160" y2="360"/><line x1="120" y1="168" x2="240" y2="360"/><line x1="0" y1="224" x2="240" y2="224"/><line x1="0" y1="286" x2="240" y2="286"/></g>` +
        `<circle cx="120" cy="118" r="46" fill="none" stroke="#5ceeff" stroke-width="6"/>` +
        `<path d="M24,330 Q120,248 216,330" fill="none" stroke="#ff8524" stroke-width="5"/>`,
    ),

  // pd06: white glass corridor + geometric honeycomb prism
  pd06: () =>
    poster(
      `<rect width="240" height="360" fill="#eef2f5"/>` +
        `<rect x="34" y="42" width="172" height="276" fill="#ffffff" stroke="#c3ced6" stroke-width="3"/>` +
        `<polygon points="120,84 166,112 166,168 120,196 74,168 74,112" fill="none" stroke="#e05a47" stroke-width="4"/>` +
        `<polygon points="120,108 148,124 148,156 120,172 92,156 92,124" fill="#c7d3db"/>`,
    ),

  // pd07: mossy stone arch + spiral stairs + antique key
  pd07: () =>
    poster(
      `<rect width="240" height="360" fill="#13211e"/>` +
        `<path d="M44,360 L44,144 A76,76 0 0,1 196,144 L196,360 Z" fill="#2c3d37" stroke="#5e7869" stroke-width="6"/>` +
        `<path d="M74,360 L74,154 A46,46 0 0,1 166,154 L166,360 Z" fill="#0b1412"/>` +
        `<circle cx="120" cy="166" r="18" fill="none" stroke="#e6c36e" stroke-width="4"/><line x1="120" y1="184" x2="120" y2="246" stroke="#e6c36e" stroke-width="4"/><line x1="120" y1="226" x2="136" y2="226" stroke="#e6c36e" stroke-width="4"/>`,
    ),

  // pd08: violet checkerboard corridor + floating cards + pocket watch
  pd08: () =>
    poster(
      `<rect width="240" height="360" fill="#2b1745"/>` +
        `<g fill="#f0e8f7"><rect x="30" y="256" width="30" height="30"/><rect x="90" y="256" width="30" height="30"/><rect x="150" y="256" width="30" height="30"/><rect x="60" y="286" width="30" height="30"/><rect x="120" y="286" width="30" height="30"/><rect x="180" y="286" width="30" height="30"/></g>` +
        `<rect x="44" y="76" width="36" height="52" rx="4" fill="#ffffff" transform="rotate(-14 62 102)"/>` +
        `<circle cx="144" cy="144" r="34" fill="#f2cf66" stroke="#8c6818" stroke-width="4"/><circle cx="144" cy="144" r="24" fill="#fffdf5"/>` +
        `<line x1="144" y1="144" x2="144" y2="128" stroke="#2b1745" stroke-width="3"/><line x1="144" y1="144" x2="158" y2="144" stroke="#2b1745" stroke-width="3"/>`,
    ),

  // pd09: snowy pine woods + glowing vintage lamppost
  pd09: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<polygon points="0,300 44,174 88,300" fill="#182b3b"/><polygon points="152,300 196,166 240,300" fill="#182b3b"/>` +
        `<rect x="0" y="288" width="240" height="72" fill="#dcebf5"/>` +
        `<line x1="120" y1="124" x2="120" y2="300" stroke="#182026" stroke-width="6"/>` +
        `<circle cx="120" cy="124" r="38" fill="url(#r1)"/><rect x="110" y="112" width="20" height="24" fill="#fff3c2"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#0f2036'],
        ['100%', '#4d7396'],
      ]) +
        rg('r1', '50%', '50%', '50%', [
          ['0%', '#ffe48f', 0.95],
          ['100%', '#ffe48f', 0],
        ]),
    ),

  // pd10: minimalist golden dunes + pale eclipse sun + blue glint
  pd10: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<circle cx="120" cy="116" r="52" fill="#fce8c5"/><circle cx="120" cy="116" r="44" fill="#2b211a"/>` +
        `<path d="M0,256 Q72,216 144,248 Q196,232 240,248 L240,360 L0,360 Z" fill="#c98d42"/>` +
        `<path d="M0,304 Q96,266 240,306 L240,360 L0,360 Z" fill="#8f5b22"/>` +
        `<circle cx="120" cy="242" r="5" fill="#5ce8ff"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#5e4430'],
        ['100%', '#e0aa63'],
      ]),
    ),

  // pd11: white midday sun + tiny caravan casting long shadows
  pd11: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<circle cx="120" cy="96" r="38" fill="#fffdf5"/>` +
        `<rect x="0" y="206" width="240" height="154" fill="#e0a853"/>` +
        `<g fill="#422a12"><circle cx="88" cy="236" r="5"/><circle cx="116" cy="240" r="5"/><circle cx="144" cy="234" r="5"/></g>` +
        `<g fill="#8c5a1e" opacity="0.7"><polygon points="88,240 24,330 42,330"/><polygon points="116,244 64,334 82,334"/><polygon points="144,238 106,328 124,328"/></g>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#d98a36'],
        ['100%', '#fce2a6'],
      ]),
    ),

  // pd12: red rocky plateau + white illuminated geodesic dome
  pd12: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<polygon points="0,236 68,184 152,216 240,176 240,360 0,360" fill="#9c3c22"/>` +
        `<path d="M68,284 A52,44 0 0,1 172,284 Z" fill="#f5f0e8" stroke="#6b5c52" stroke-width="2"/>` +
        `<circle cx="120" cy="264" r="10" fill="#63cf6b"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#5c261c'],
        ['100%', '#e69173'],
      ]),
    ),

  // pd13: warm station clock + railway tracks + folded letter
  pd13: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<circle cx="120" cy="96" r="42" fill="#f5efe2" stroke="#593a22" stroke-width="5"/>` +
        `<line x1="120" y1="96" x2="120" y2="70" stroke="#362214" stroke-width="4"/><line x1="120" y1="96" x2="142" y2="108" stroke="#362214" stroke-width="3"/>` +
        `<polygon points="62,360 112,202 128,202 178,360" fill="#5e3e26"/>` +
        `<rect x="74" y="256" width="92" height="60" fill="#fff7e6" stroke="#b59467" stroke-width="2"/>` +
        `<polyline points="74,256 120,290 166,256" fill="none" stroke="#b59467" stroke-width="2"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#b56e35'],
        ['100%', '#f2c77c'],
      ]),
    ),

  // pd14: glowing projector beam + film strips over night square
  pd14: () =>
    poster(
      `<rect width="240" height="360" fill="#181214"/>` +
        `<polygon points="36,88 240,18 240,214 36,118" fill="url(#g1)"/>` +
        `<rect x="18" y="84" width="28" height="38" fill="#5e4b40"/>` +
        `<rect x="0" y="256" width="240" height="104" fill="#2e211b"/>` +
        `<g stroke="#f5d48c" stroke-width="2" fill="none" opacity="0.7"><rect x="76" y="138" width="98" height="28"/><line x1="108" y1="138" x2="108" y2="166"/><line x1="142" y1="138" x2="142" y2="166"/></g>`,
      lg('g1', '0%', '50%', '100%', '50%', [
        ['0%', '#ffe299', 0.9],
        ['100%', '#ffe299', 0.08],
      ]),
    ),

  // pd15: nocturnal searchlight beam cutting misty urban hillside
  pd15: () =>
    poster(
      `<rect width="240" height="360" fill="#0d131a"/>` +
        `<polygon points="168,54 28,360 176,360" fill="url(#g1)"/>` +
        `<polygon points="0,248 64,218 118,236 184,202 240,236 240,360 0,360" fill="#1b242e"/>` +
        `<circle cx="168" cy="54" r="8" fill="#ffffff"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#d9f0ff', 0.8],
        ['100%', '#d9f0ff', 0.05],
      ]),
    ),

  // pd16: floating patchwork spire puffing clouds over green alpine hills
  pd16: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<path d="M0,280 Q120,234 240,274 L240,360 L0,360 Z" fill="#4f9452"/>` +
        `<circle cx="158" cy="84" r="24" fill="#ffffff" opacity="0.85"/><circle cx="182" cy="70" r="18" fill="#ffffff" opacity="0.8"/>` +
        `<polygon points="84,206 102,118 158,128 168,206" fill="#6b5c52" stroke="#362c26" stroke-width="2"/>` +
        `<polygon points="94,120 120,82 146,120" fill="#3a668a"/>` +
        `<line x1="98" y1="206" x2="86" y2="254" stroke="#362c26" stroke-width="5"/><line x1="150" y1="206" x2="162" y2="254" stroke="#362c26" stroke-width="5"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#4d9ee0'],
        ['100%', '#d9f2fc'],
      ]),
    ),

  // pd17: golden bridge & clock tower reflected in midnight indigo river
  pd17: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<circle cx="174" cy="76" r="26" fill="#ffdf85"/>` +
        `<rect x="64" y="102" width="38" height="122" fill="#2e2a45"/>` +
        `<circle cx="83" cy="136" r="12" fill="#ffdf85"/>` +
        `<rect x="0" y="224" width="240" height="136" fill="#141936"/>` +
        `<path d="M0,224 Q60,194 120,224 Q180,194 240,224 L240,240 L0,240 Z" fill="#c99a4d"/>` +
        `<g fill="#ffdf85" opacity="0.5"><rect x="64" y="256" width="36" height="5"/><rect x="148" y="274" width="46" height="5"/><rect x="92" y="302" width="52" height="5"/></g>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#151a40'],
        ['100%', '#42396e'],
      ]),
    ),

  // pd18: neon magenta & cyan night highway with headlights
  pd18: () =>
    poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<g fill="#120c21"><rect x="18" y="114" width="36" height="120"/><rect x="64" y="84" width="44" height="150"/><rect x="128" y="98" width="40" height="136"/><rect x="180" y="122" width="42" height="112"/></g>` +
        `<polygon points="24,360 106,234 134,234 216,360" fill="#181229"/>` +
        `<circle cx="88" cy="296" r="14" fill="#ff4da6"/><circle cx="152" cy="296" r="14" fill="#ff4da6"/>` +
        `<line x1="120" y1="234" x2="120" y2="360" stroke="#5ceeff" stroke-width="3" stroke-dasharray="10 8"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#1a0c36'],
        ['60%', '#a82275'],
        ['100%', '#140b24'],
      ]),
    ),
}

export function posterSvg(key: PosterKey): string {
  return POSTERS[key]()
}

// ============================================================================
// 4. FOCUS POSTERS FOR FOCO_FILME (Portrait 240x360, 3 progressive stages)
// Stage 1: pure color blocks only (zero hidden detailed paths)
// Stage 2: color blocks + bold geometric contours/silhouettes
// Stage 3: full refined textless poster
// ============================================================================

const FOCUS: Record<FocusKey, (stage: StepStage) => string> = {
  // k01: retro yellow/crimson/cream pulp diner & glowing briefcase
  k01(stage) {
    if (stage === 1) {
      return poster(
        `<rect width="240" height="360" fill="#f0c832"/>` +
          `<rect x="16" y="16" width="208" height="328" fill="#1a1715"/>` +
          `<rect x="16" y="16" width="208" height="108" fill="#c92922"/>` +
          `<rect x="16" y="238" width="208" height="106" fill="#f0e4cc"/>`,
      )
    }
    if (stage === 2) {
      return poster(
        `<rect width="240" height="360" fill="#f0c832"/>` +
          `<rect x="16" y="16" width="208" height="328" fill="#1a1715"/>` +
          `<rect x="16" y="16" width="208" height="108" fill="#c92922"/>` +
          `<rect x="16" y="238" width="208" height="106" fill="#f0e4cc"/>` +
          `<polygon points="56,238 184,238 206,124 34,124" fill="#ffcf54" opacity="0.3"/>` +
          `<rect x="64" y="186" width="112" height="72" rx="6" fill="#2b211a" stroke="#f0c832" stroke-width="3"/>` +
          `<polygon points="154,104 186,104 178,176 162,176" fill="#f0e4cc"/>`,
      )
    }
    return poster(
      `<rect width="240" height="360" fill="#f0c832"/>` +
        `<rect x="16" y="16" width="208" height="328" fill="#1a1715"/>` +
        `<rect x="16" y="16" width="208" height="108" fill="#c92922"/>` +
        `<rect x="16" y="238" width="208" height="106" fill="#f0e4cc"/>` +
        `<g fill="#1a1715"><rect x="16" y="294" width="26" height="24"/><rect x="68" y="294" width="26" height="24"/><rect x="120" y="294" width="26" height="24"/><rect x="172" y="294" width="26" height="24"/></g>` +
        `<polygon points="68,186 172,186 212,68 28,68" fill="url(#g1)"/>` +
        `<rect x="64" y="186" width="112" height="74" rx="6" fill="#261c16" stroke="#c9a14a" stroke-width="3"/>` +
        `<rect x="102" y="170" width="36" height="16" rx="4" fill="none" stroke="#c9a14a" stroke-width="4"/>` +
        `<polygon points="156,102 188,102 180,178 164,178" fill="#fff5e6" stroke="#c92922" stroke-width="2"/>` +
        `<circle cx="172" cy="96" r="8" fill="#d92424"/><line x1="176" y1="68" x2="172" y2="102" stroke="#d92424" stroke-width="3"/>`,
      lg('g1', '0%', '100%', '0%', '0%', [
        ['0%', '#ffe066', 0.92],
        ['100%', '#ffe066', 0],
      ]),
    )
  },

  // k02: midnight indigo, giant full moon, flying bicycle silhouette over pines
  k02(stage) {
    if (stage === 1) {
      return poster(
        `<rect width="240" height="360" fill="url(#g1)"/>` +
          `<circle cx="120" cy="138" r="76" fill="#e6f0fc"/>` +
          `<rect x="0" y="276" width="240" height="84" fill="#080d1a"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#070f26'],
          ['100%', '#1c386e'],
        ]),
      )
    }
    if (stage === 2) {
      return poster(
        `<rect width="240" height="360" fill="url(#g1)"/>` +
          `<circle cx="120" cy="138" r="76" fill="#e6f0fc"/>` +
          `<g stroke="#080d1a" stroke-width="4" fill="none"><circle cx="90" cy="156" r="18"/><circle cx="148" cy="152" r="18"/><line x1="90" y1="156" x2="118" y2="128"/><line x1="118" y1="128" x2="148" y2="152"/><line x1="118" y1="128" x2="146" y2="122"/></g>` +
          `<polygon points="0,360 0,286 24,254 46,288 76,244 108,292 142,248 176,290 210,252 240,286 240,360" fill="#080d1a"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#070f26'],
          ['100%', '#1c386e'],
        ]),
      )
    }
    return poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        starfield([
          [28, 36, 1.4],
          [206, 46, 1.5],
          [42, 224, 1.2],
          [198, 214, 1.3],
        ]) +
        `<circle cx="120" cy="138" r="76" fill="url(#r1)"/>` +
        `<circle cx="94" cy="108" r="14" fill="#c2d4eb" opacity="0.5"/><circle cx="152" cy="166" r="18" fill="#c2d4eb" opacity="0.45"/>` +
        `<g stroke="#080d1a" stroke-width="4" fill="none"><circle cx="88" cy="156" r="18"/><circle cx="148" cy="150" r="18"/><polyline points="88,156 116,128 148,150"/><line x1="138" y1="118" x2="148" y2="150"/></g>` +
        `<rect x="140" y="110" width="22" height="18" rx="3" fill="#080d1a"/>` +
        `<path d="M24,184 Q78,176 118,158" fill="none" stroke="#fff3b8" stroke-width="2" stroke-dasharray="4 5"/>` +
        `<polygon points="0,360 0,284 22,250 46,286 76,240 108,290 142,244 176,288 210,248 240,284 240,360" fill="#070c17"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#050b1c'],
        ['100%', '#193569'],
      ]) +
        rg('r1', '45%', '40%', '60%', [
          ['0%', '#ffffff'],
          ['100%', '#cadcf2'],
        ]),
    )
  },

  // k03: cosmos indigo + rusted scrap horizon + glowing green sprout in worn boot
  k03(stage) {
    if (stage === 1) {
      return poster(
        `<rect width="240" height="236" fill="#091021"/>` +
          `<rect x="0" y="236" width="240" height="124" fill="#a86a38"/>` +
          `<circle cx="120" cy="196" r="24" fill="#4fd96c" opacity="0.8"/>`,
      )
    }
    if (stage === 2) {
      return poster(
        `<rect width="240" height="236" fill="#091021"/>` +
          `<circle cx="182" cy="76" r="34" fill="#2e78c9" opacity="0.65"/>` +
          `<rect x="0" y="236" width="240" height="124" fill="#a86a38"/>` +
          `<g fill="#6b4120"><rect x="16" y="162" width="38" height="90"/><rect x="184" y="150" width="40" height="102"/></g>` +
          `<path d="M88,284 L88,224 L132,224 L132,262 L156,262 L156,284 Z" fill="#422c1f"/>` +
          `<line x1="112" y1="224" x2="112" y2="178" stroke="#4fd96c" stroke-width="5"/>`,
      )
    }
    return poster(
      `<rect width="240" height="236" fill="url(#g1)"/>` +
        starfield([
          [32, 36, 1.3],
          [88, 58, 1.2],
          [134, 30, 1.4],
          [56, 118, 1.1],
        ]) +
        `<circle cx="182" cy="76" r="34" fill="url(#r1)"/>` +
        `<rect x="0" y="236" width="240" height="124" fill="url(#g2)"/>` +
        `<g fill="#663d1e" stroke="#3d220e" stroke-width="1.5"><rect x="16" y="162" width="38" height="90"/><rect x="58" y="196" width="26" height="56"/><rect x="184" y="148" width="40" height="104"/></g>` +
        `<circle cx="112" cy="186" r="40" fill="url(#r2)"/>` +
        `<path d="M86,288 L86,222 L134,222 L134,264 L162,264 L162,288 Z" fill="#4a3122" stroke="#24160e" stroke-width="2"/>` +
        `<path d="M112,222 L112,174 M112,190 Q88,168 82,188 Q100,200 112,190 M112,182 Q136,162 142,182 Q124,194 112,182" fill="#4fd96c" stroke="#2a8a40" stroke-width="2"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#050914'],
        ['100%', '#152545'],
      ]) +
        lg('g2', '0%', '0%', '0%', '100%', [
          ['0%', '#ba783f'],
          ['100%', '#61391c'],
        ]) +
        rg('r1', '35%', '35%', '65%', [
          ['0%', '#78c9ff'],
          ['100%', '#17488a'],
        ]) +
        rg('r2', '50%', '50%', '50%', [
          ['0%', '#82ff9c', 0.65],
          ['100%', '#82ff9c', 0],
        ]),
    )
  },

  // k04: stark bone-ivory & slate shadows with golden-ebony moth
  k04(stage) {
    if (stage === 1) {
      return poster(
        `<rect width="240" height="360" fill="#181c21"/>` +
          `<rect x="44" y="34" width="152" height="292" fill="#e6e1d8"/>` +
          `<polygon points="120,148 164,196 120,244 76,196" fill="#c98e2b"/>`,
      )
    }
    if (stage === 2) {
      return poster(
        `<rect width="240" height="360" fill="#181c21"/>` +
          `<rect x="44" y="34" width="152" height="292" fill="#e6e1d8"/>` +
          `<path d="M120,196 L38,144 L54,234 L120,214 L186,234 L202,144 Z" fill="#2e241b" stroke="#c98e2b" stroke-width="4"/>` +
          `<ellipse cx="120" cy="196" rx="12" ry="34" fill="#c98e2b"/>`,
      )
    }
    return poster(
      `<rect width="240" height="360" fill="#14181c"/>` +
        `<rect x="38" y="28" width="164" height="304" fill="url(#g1)"/>` +
        `<g stroke="#14181c" stroke-opacity="0.18" stroke-width="6"><line x1="74" y1="28" x2="74" y2="332"/><line x1="120" y1="28" x2="120" y2="332"/><line x1="166" y1="28" x2="166" y2="332"/></g>` +
        `<path d="M120,188 C86,142 36,132 32,164 C28,196 62,216 96,214 L120,204 L144,214 C178,216 212,196 208,164 C204,132 154,142 120,188 Z" fill="#2b2118" stroke="#d99e32" stroke-width="3"/>` +
        `<path d="M120,204 L62,248 L108,236 Z M120,204 L178,248 L132,236 Z" fill="#c98e2b"/>` +
        `<ellipse cx="120" cy="198" rx="12" ry="34" fill="#d99e32" stroke="#2b2118" stroke-width="2"/>` +
        `<circle cx="120" cy="182" r="8" fill="#f2eadc"/><circle cx="117" cy="181" r="2" fill="#14181c"/><circle cx="123" cy="181" r="2" fill="#14181c"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#ebe6dc'],
        ['100%', '#b5b8bd'],
      ]),
    )
  },

  // k05: pitch-black void + porcelain teacup & silver spoon hypnotic ripples
  k05(stage) {
    if (stage === 1) {
      return poster(
        `<rect width="240" height="140" fill="#707d8a"/>` +
          `<rect x="0" y="140" width="240" height="220" fill="#07090d"/>` +
          `<circle cx="120" cy="152" r="44" fill="#f5f3ee"/>`,
      )
    }
    if (stage === 2) {
      return poster(
        `<rect width="240" height="126" fill="#5e6b78"/>` +
          `<rect x="0" y="126" width="240" height="234" fill="#07090d"/>` +
          `<g fill="none" stroke="#8596a6" stroke-opacity="0.45" stroke-width="2"><ellipse cx="120" cy="252" rx="88" ry="28"/><ellipse cx="120" cy="264" rx="58" ry="18"/><ellipse cx="120" cy="274" rx="30" ry="10"/></g>` +
          `<path d="M74,132 L166,132 L152,188 L88,188 Z" fill="#f5f3ee"/>` +
          `<line x1="152" y1="88" x2="118" y2="148" stroke="#c9d4de" stroke-width="5"/>`,
      )
    }
    return poster(
      `<rect width="240" height="120" fill="url(#g1)"/>` +
        `<polygon points="0,120 26,64 52,120 84,72 116,120 156,66 196,120 222,76 240,120" fill="#141b24"/>` +
        `<rect x="0" y="120" width="240" height="240" fill="#06080c"/>` +
        `<g fill="none" stroke="#a6b9cc" stroke-opacity="0.52" stroke-width="2"><ellipse cx="120" cy="248" rx="94" ry="30"/><ellipse cx="120" cy="262" rx="68" ry="22"/><ellipse cx="120" cy="274" rx="44" ry="14"/><ellipse cx="120" cy="284" rx="22" ry="7"/></g>` +
        `<path d="M72,134 L168,134 C166,174 150,192 120,192 C90,192 74,174 72,134 Z" fill="#f7f5f0"/>` +
        `<path d="M164,144 C184,144 184,172 160,174" fill="none" stroke="#f7f5f0" stroke-width="6"/>` +
        `<ellipse cx="120" cy="134" rx="48" ry="11" fill="#2e1d16" stroke="#e6e1d6" stroke-width="3"/>` +
        `<line x1="156" y1="84" x2="122" y2="136" stroke="#d5dfe8" stroke-width="5" stroke-linecap="round"/>` +
        `<circle cx="120" cy="316" r="5" fill="#d92b2b"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#4d5d6e'],
        ['100%', '#8da0b3'],
      ]),
    )
  },

  // k06: volcanic ember black + molten golden ring above dark peak
  k06(stage) {
    if (stage === 1) {
      return poster(
        `<rect width="240" height="360" fill="#120c0a"/>` +
          `<polygon points="0,190 240,112 240,224 0,296" fill="#d9721e" opacity="0.82"/>` +
          `<circle cx="120" cy="176" r="58" fill="#f5b83d" opacity="0.45"/>`,
      )
    }
    if (stage === 2) {
      return poster(
        `<rect width="240" height="360" fill="#120c0a"/>` +
          `<polygon points="0,360 88,214 152,214 240,360" fill="#261812"/>` +
          `<ellipse cx="120" cy="166" rx="68" ry="44" fill="none" stroke="#f5b83d" stroke-width="18" transform="rotate(-20 120 166)"/>`,
      )
    }
    return poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<circle cx="120" cy="174" r="96" fill="url(#r1)"/>` +
        `<polygon points="0,360 84,226 112,240 128,240 156,226 240,360" fill="#1c110d"/>` +
        `<polygon points="108,236 120,256 132,236" fill="#ff5b1f"/>` +
        `<g transform="rotate(-20 120 156)"><ellipse cx="120" cy="156" rx="70" ry="44" fill="none" stroke="url(#g2)" stroke-width="20"/><ellipse cx="120" cy="156" rx="70" ry="44" fill="none" stroke="#fff2a6" stroke-width="3" stroke-dasharray="14 8"/></g>` +
        starfield([
          [48, 86, 1.6],
          [188, 92, 1.8],
          [66, 264, 1.5],
          [176, 248, 1.4],
        ], '#ff9e3d'),
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#0d0807'],
        ['65%', '#3b150b'],
        ['100%', '#140907'],
      ]) +
        rg('r1', '50%', '50%', '50%', [
          ['0%', '#ff7d26', 0.72],
          ['100%', '#ff7d26', 0],
        ]) +
        lg('g2', '0%', '0%', '100%', '100%', [
          ['0%', '#ffe480'],
          ['50%', '#d98a1c'],
          ['100%', '#ffe480'],
        ]),
    )
  },

  // k07: foggy slate grey + hovering obsidian shell + ink-blot circular ring
  k07(stage) {
    if (stage === 1) {
      return poster(
        `<rect width="240" height="278" fill="#b4bfc7"/>` +
          `<rect x="0" y="278" width="240" height="82" fill="#5e6b54"/>` +
          `<ellipse cx="120" cy="196" rx="34" ry="72" fill="#1b2024"/>`,
      )
    }
    if (stage === 2) {
      return poster(
        `<rect width="240" height="278" fill="url(#g1)"/>` +
          `<path d="M0,282 Q80,256 160,274 Q208,266 240,278 L240,360 L0,360 Z" fill="#4f5e46"/>` +
          `<circle cx="120" cy="84" r="36" fill="none" stroke="#181c20" stroke-width="8" stroke-dasharray="60 12 24 8"/>` +
          `<ellipse cx="120" cy="204" rx="30" ry="66" fill="#181d21"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#98a6b0'],
          ['100%', '#d9e0e6'],
        ]),
      )
    }
    return poster(
      `<rect width="240" height="278" fill="url(#g1)"/>` +
        `<path d="M0,282 Q76,254 156,274 Q206,262 240,276 L240,360 L0,360 Z" fill="#495740"/>` +
        `<circle cx="120" cy="82" r="38" fill="none" stroke="#14181c" stroke-width="10" stroke-dasharray="48 8 18 6 28 5"/>` +
        `<circle cx="148" cy="64" r="6" fill="#14181c"/><circle cx="94" cy="108" r="5" fill="#14181c"/>` +
        `<path d="M120,136 C142,148 150,188 144,234 C138,262 102,262 96,234 C90,188 98,148 120,136 Z" fill="url(#g2)"/>` +
        `<rect x="0" y="246" width="240" height="32" fill="#e6edf2" opacity="0.45"/>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#8f9ea8'],
        ['100%', '#e0e6eb'],
      ]) +
        lg('g2', '0%', '0%', '100%', '0%', [
          ['0%', '#0f1317'],
          ['40%', '#363f47'],
          ['100%', '#11161a'],
        ]),
    )
  },

  // k08: dark urban charcoal + bright pink soap bar over glowing skyline
  k08(stage) {
    if (stage === 1) {
      return poster(
        `<rect width="240" height="360" fill="#1d2126"/>` +
          `<rect x="38" y="128" width="164" height="104" rx="14" fill="#f56ca8"/>`,
      )
    }
    if (stage === 2) {
      return poster(
        `<rect width="240" height="360" fill="#16191f"/>` +
          `<g fill="#282e38"><rect x="20" y="210" width="34" height="150"/><rect x="66" y="176" width="40" height="184"/><rect x="134" y="184" width="38" height="176"/><rect x="184" y="218" width="36" height="142"/></g>` +
          `<g transform="rotate(-14 120 158)"><rect x="44" y="112" width="152" height="92" rx="18" fill="#f56ca8" stroke="#ffb3d4" stroke-width="4"/></g>`,
      )
    }
    return poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<g fill="#222833"><rect x="18" y="206" width="36" height="154"/><rect x="66" y="170" width="42" height="190"/><rect x="132" y="180" width="40" height="180"/><rect x="184" y="214" width="38" height="146"/></g>` +
        `<g fill="#ffdf8a" opacity="0.65"><rect x="76" y="190" width="8" height="8"/><rect x="92" y="206" width="8" height="8"/><rect x="142" y="202" width="8" height="8"/><rect x="158" y="220" width="8" height="8"/></g>` +
        `<g transform="rotate(-14 120 154)"><rect x="40" y="106" width="160" height="96" rx="22" fill="url(#g2)" stroke="#ffc4de" stroke-width="4"/><rect x="54" y="120" width="132" height="68" rx="14" fill="none" stroke="#c93e7c" stroke-width="3"/></g>` +
        `<g fill="#ffffff" opacity="0.7"><circle cx="176" cy="96" r="7"/><circle cx="194" cy="112" r="4"/><circle cx="52" cy="198" r="5"/></g>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#141821'],
        ['100%', '#28303d'],
      ]) +
        lg('g2', '0%', '0%', '100%', '100%', [
          ['0%', '#ff8fc0'],
          ['100%', '#e0488a'],
        ]),
    )
  },

  // k09: sunlit ocean turquoise + orange reef coral + yellow diving mask
  k09(stage) {
    if (stage === 1) {
      return poster(
        `<rect width="240" height="360" fill="url(#g1)"/>` +
          `<rect x="40" y="220" width="160" height="44" rx="22" fill="#ff7326"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#42d4eb'],
          ['55%', '#137db8'],
          ['100%', '#082c5c'],
        ]),
      )
    }
    if (stage === 2) {
      return poster(
        `<rect width="240" height="360" fill="url(#g1)"/>` +
          `<polygon points="54,0 112,0 164,264 96,264" fill="#ffffff" opacity="0.14"/>` +
          `<rect x="64" y="102" width="112" height="58" rx="18" fill="none" stroke="#ffd23f" stroke-width="10"/>` +
          `<path d="M0,296 Q76,250 156,286 Q204,268 240,290 L240,360 L0,360 Z" fill="#c94b22"/>`,
        lg('g1', '0%', '0%', '0%', '100%', [
          ['0%', '#42d4eb'],
          ['55%', '#137db8'],
          ['100%', '#082c5c'],
        ]),
      )
    }
    return poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<polygon points="48,0 104,0 158,280 94,280" fill="#ffffff" opacity="0.16"/>` +
        `<polygon points="134,0 176,0 218,240 168,240" fill="#ffffff" opacity="0.12"/>` +
        `<g transform="rotate(-12 120 132)"><rect x="64" y="104" width="112" height="56" rx="18" fill="#8ceeff" fill-opacity="0.35" stroke="#ffd23f" stroke-width="9"/><path d="M108,160 Q120,144 132,160" fill="none" stroke="#ffd23f" stroke-width="8"/></g>` +
        `<g fill="none" stroke="#d9f9ff" stroke-width="2" opacity="0.75"><circle cx="176" cy="84" r="6"/><circle cx="188" cy="58" r="9"/><circle cx="164" cy="42" r="4"/></g>` +
        `<path d="M0,302 Q72,256 152,290 Q200,270 240,296 L240,360 L0,360 Z" fill="#133d6e"/>` +
        `<g stroke="#ff6e26" stroke-width="10" stroke-linecap="round"><line x1="68" y1="334" x2="54" y2="274"/><line x1="94" y1="334" x2="92" y2="264"/><line x1="120" y1="334" x2="124" y2="268"/><line x1="146" y1="334" x2="162" y2="276"/></g>` +
        `<g stroke="#ffffff" stroke-width="3"><line x1="86" y1="288" x2="100" y2="288"/><line x1="116" y1="292" x2="130" y2="292"/></g>`,
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#42d4eb'],
        ['55%', '#137db8'],
        ['100%', '#072752'],
      ]),
    )
  },

  // k10: fiery radial blast behind dark hat brim & desert steel test tower
  k10(stage) {
    if (stage === 1) {
      return poster(
        `<rect width="240" height="360" fill="#170c08"/>` +
          `<circle cx="120" cy="148" r="98" fill="url(#r1)"/>` +
          `<rect x="0" y="256" width="240" height="104" fill="#0d0806"/>`,
        rg('r1', '50%', '50%', '50%', [
          ['0%', '#fff5c2'],
          ['45%', '#ff7b1c'],
          ['100%', '#591604', 0],
        ]),
      )
    }
    if (stage === 2) {
      return poster(
        `<rect width="240" height="360" fill="#140906"/>` +
          `<circle cx="120" cy="136" r="96" fill="url(#r1)"/>` +
          `<ellipse cx="120" cy="242" rx="88" ry="18" fill="#0a0706"/>` +
          `<path d="M74,242 L86,184 L154,184 L166,242 Z" fill="#0a0706"/>` +
          `<rect x="0" y="294" width="240" height="66" fill="#0a0706"/>`,
        rg('r1', '50%', '50%', '50%', [
          ['0%', '#fff5c2'],
          ['48%', '#ff7b1c'],
          ['100%', '#4d1103', 0],
        ]),
      )
    }
    return poster(
      `<rect width="240" height="360" fill="url(#g1)"/>` +
        `<circle cx="120" cy="130" r="102" fill="url(#r1)"/>` +
        `<ellipse cx="120" cy="112" rx="76" ry="44" fill="#ff9e3d" opacity="0.65"/>` +
        `<rect x="108" y="144" width="24" height="114" fill="#ff731c" opacity="0.5"/>` +
        `<g stroke="#36180d" stroke-width="2" opacity="0.7"><line x1="48" y1="296" x2="62" y2="210"/><line x1="76" y1="296" x2="62" y2="210"/><line x1="54" y1="254" x2="70" y2="254"/></g>` +
        `<ellipse cx="120" cy="244" rx="92" ry="18" fill="#0b0807"/>` +
        `<path d="M76,242 L88,184 Q120,174 152,184 L164,242 Z" fill="#0b0807"/>` +
        `<path d="M56,360 L78,274 L162,274 L184,360 Z" fill="#0b0807"/>` +
        starfield([
          [44, 72, 1.5],
          [194, 84, 1.6],
          [72, 162, 1.4],
          [180, 174, 1.5],
        ], '#ffdf85'),
      lg('g1', '0%', '0%', '0%', '100%', [
        ['0%', '#210b05'],
        ['55%', '#5e1f0a'],
        ['100%', '#0c0807'],
      ]) +
        rg('r1', '50%', '50%', '50%', [
          ['0%', '#fff8d4'],
          ['38%', '#ff9224'],
          ['76%', '#bd3409'],
          ['100%', '#210b05', 0],
        ]),
    )
  },
}

export function focusSvg(key: FocusKey, stage: StepStage): string {
  return FOCUS[key](stage)
}
