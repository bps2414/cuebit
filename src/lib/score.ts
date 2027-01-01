/**
 * The soundtrack of the scene rounds. It is written here as notes and played by oscillators,
 * so there is nothing to download and nothing to license. Each piece is rendered once into a buffer:
 * after that, a weak phone only has to play it back.
 */
export type Piece = 'lobby' | 'right' | 'wrong' | 'end' | `round${number}` | `long${number}`

/** 96 beats a minute: each clue lasts exactly two bars, or three in the long rounds. */
const BEAT = 0.625
const STEP = BEAT / 4
const BAR = BEAT * 4
const SWING = 0.018

const DORIAN = [0, 2, 3, 5, 7, 9, 10]
const MINOR = [0, 2, 3, 5, 7, 8, 10]
const HARMONIC = [0, 2, 3, 5, 7, 8, 11]

interface Theme {
  root: number
  scale: number[]
  /** Two per clue: how far each bar moves along the scale. The last one is always the tense fifth. */
  path: number[]
  /** Two bars each, one character per sixteenth: a degree of the scale, `z` `y` `x` going below it. */
  bass: [string, string]
  chords: [string, string]
  tune: [string, string]
}

const THEMES: Theme[] = [
  {
    root: 38, scale: DORIAN, path: [0, 0, 3, 3, -2, 4],
    bass: ['0..0..4...6.4.3.', '0..0..2...3.2.1.'],
    chords: ['..x..x....x..x..', '..x..x......x.x.'],
    tune: ['4...6...7..6.4..', '8...6...4...6.8.'],
  },
  {
    root: 43, scale: MINOR, path: [0, 0, -2, 3, 0, 4],
    bass: ['0...4.0...3...2.', '0...4.0...2.3.4.'],
    chords: ['....x..x....x...', '..x....x....x..x'],
    tune: ['7..6..4...3.4...', '4.6.8...6.8.b...'],
  },
  {
    root: 40, scale: HARMONIC, path: [0, 0, 3, 0, -2, 4],
    bass: ['0.0...2.4...3...', '0.0...2.1...z...'],
    chords: ['...x..x....x..x.', '...x..x...x.x...'],
    tune: ['7...8.7...4.....', '4...6...8...b...'],
  },
  {
    root: 45, scale: DORIAN, path: [0, 0, -1, -2, 3, 4],
    bass: ['0..2..4..6..4.2.', '0..2..4..3..2.z.'],
    chords: ['x..x..x...x...x.', '..x..x..x...x...'],
    tune: ['..4.6.7...6.4.2.', '4..6..8..6..8.b.'],
  },
]

const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)

/** Every beat of a pattern, with the step it falls on. */
function each(pattern: string, play: (step: number, degree: number) => void) {
  for (let step = 0; step < pattern.length; step++) {
    const c = pattern[step]!
    if (c !== '.') play(step, c > 'w' ? c.charCodeAt(0) - 123 : parseInt(c, 36))
  }
}

/** Noise that comes out the same every time. */
function noise(c: BaseAudioContext, seconds: number, shape: (t: number) => number = () => 1, channels = 1) {
  const buffer = c.createBuffer(channels, Math.ceil(seconds * c.sampleRate), c.sampleRate)
  let seed = 7
  for (let ch = 0; ch < channels; ch++) {
    const data = buffer.getChannelData(ch)
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 48271) % 2147483647
      data[i] = ((seed / 2147483647) * 2 - 1) * shape(i / data.length)
    }
  }
  return buffer
}

/** The players. Times are in seconds, notes in MIDI numbers. Only what starts between `from` and `to` is played. */
function band(c: OfflineAudioContext, from: number, to: number) {
  const hiss = noise(c, 1)
  const room = c.createConvolver()
  room.buffer = noise(c, 0.9, (t) => (1 - t) ** 4, 2)
  const damp = c.createBiquadFilter()
  damp.frequency.value = 3600
  room.connect(damp).connect(c.destination)

  /** Where an instrument stands, and how much of the room it gets. */
  function seat(pan: number, echo: number) {
    const place = c.createStereoPanner()
    place.pan.value = pan
    place.connect(c.destination)
    const send = c.createGain()
    send.gain.value = echo
    place.connect(send).connect(room)
    return place
  }
  const seats = {
    bass: seat(0, 0.05), kick: seat(0, 0.02), snap: seat(0.15, 0.5), shaker: seat(-0.3, 0.08), mallet: seat(0.25, 0.25),
    vibes: seat(-0.2, 0.4), keys: seat(-0.1, 0.3), brass: seat(0, 0.35), wood: seat(0, 0.3), crash: seat(0, 0.3),
  }
  const shimmer = c.createGain()
  shimmer.gain.value = 0.82
  shimmer.connect(seats.vibes)
  const tremolo = c.createOscillator()
  tremolo.frequency.value = 5.4
  const depth = c.createGain()
  depth.gain.value = 0.18
  tremolo.connect(depth).connect(shimmer.gain)
  tremolo.start()

  /** A note's own volume: up in `attack`, then dying away over `length`. */
  function envelope(to: AudioNode, at: number, length: number, peak: number, attack = 0.004) {
    const env = c.createGain()
    // Closed from the very beginning: a source may start a fraction of a sample early, and that is a click.
    env.gain.value = 0
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(peak, at + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, at + attack + length)
    env.connect(to)
    return env
  }
  function wave(type: OscillatorType, freq: number, at: number, length: number, to: AudioNode) {
    const osc = c.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(freq, at)
    osc.connect(to)
    osc.start(at)
    osc.stop(at + length + 0.05)
    return osc
  }
  function hit(type: BiquadFilterType, freq: number, q: number, at: number, length: number, to: AudioNode) {
    const src = c.createBufferSource()
    src.buffer = hiss
    src.loop = true
    const filter = c.createBiquadFilter()
    filter.type = type
    filter.frequency.setValueAtTime(freq, at)
    filter.Q.value = q
    src.connect(filter).connect(to)
    // Another stretch of noise each time, or every hit would sound machine-made.
    src.start(at, ((from + at) * 0.37) % 0.9)
    src.stop(at + length + 0.05)
    return filter
  }

  const players = {
    /** Plucked. The buzz on top is what small phone speakers can still play. */
    bass(at: number, note: number, length: number, v: number, fall = 0) {
      const env = envelope(seats.bass, at, length, v, 0.006)
      const dark = c.createBiquadFilter()
      dark.frequency.setValueAtTime(2600, at)
      dark.frequency.exponentialRampToValueAtTime(650, at + Math.min(length, 0.22))
      dark.connect(env)
      for (const osc of [wave('triangle', hz(note), at, length, env), wave('sawtooth', hz(note), at, length, dark)])
        if (fall) osc.frequency.exponentialRampToValueAtTime(hz(note - fall), at + length)
    },
    kick(at: number, v: number) {
      wave('sine', 135, at, 0.2, envelope(seats.kick, at, 0.2, v, 0.002)).frequency.exponentialRampToValueAtTime(46, at + 0.1)
    },
    /** Two fingers never land exactly together. */
    snap(at: number, v: number) {
      hit('bandpass', 2300, 1.4, at, 0.03, envelope(seats.snap, at, 0.02, v * 0.5, 0.001))
      hit('bandpass', 1900, 1.6, at + 0.013, 0.09, envelope(seats.snap, at + 0.013, 0.08, v, 0.001))
    },
    shaker(at: number, v: number) {
      hit('highpass', 6800, 0.7, at, 0.05, envelope(seats.shaker, at, 0.045, v, 0.006))
    },
    mallet(at: number, note: number, v: number) {
      wave('sine', hz(note), at, 0.32, envelope(seats.mallet, at, 0.32, v, 0.003))
      wave('sine', hz(note) * 3.93, at, 0.09, envelope(seats.mallet, at, 0.06, v * 0.3, 0.001))
    },
    vibes(at: number, note: number, length: number, v: number) {
      wave('sine', hz(note), at, length, envelope(shimmer, at, length, v, 0.006))
      wave('sine', hz(note) * 4, at, length / 2, envelope(shimmer, at, length / 2, v * 0.12, 0.003))
    },
    keys(at: number, note: number, length: number, v: number) {
      wave('triangle', hz(note), at, length, envelope(seats.keys, at, length, v, 0.012))
    },
    brass(at: number, note: number, length: number, v: number) {
      const bright = c.createBiquadFilter()
      bright.frequency.setValueAtTime(600, at)
      bright.frequency.linearRampToValueAtTime(2800, at + 0.06)
      bright.frequency.exponentialRampToValueAtTime(700, at + length)
      bright.connect(envelope(seats.brass, at, length, v * 0.5, 0.02))
      wave('sawtooth', hz(note) * 1.003, at, length, bright)
      wave('sawtooth', hz(note) * 0.997, at, length, bright)
    },
    wood(at: number, high: boolean, v: number) {
      wave('sine', high ? 1320 : 990, at, 0.06, envelope(seats.wood, at, 0.055, v, 0.001))
    },
    crash(at: number, length: number, v: number) {
      hit('highpass', 4200, 0.5, at, length, envelope(seats.crash, at, length, v, 0.004))
    },
    /** Wind that climbs and stops dead. */
    rise(at: number, length: number, v: number) {
      const env = c.createGain()
      env.gain.value = 0
      env.gain.setValueAtTime(0.0001, at)
      env.gain.exponentialRampToValueAtTime(v, at + length)
      env.gain.linearRampToValueAtTime(0, at + length + 0.03)
      env.connect(c.destination)
      hit('bandpass', 500, 1.6, at, length, env).frequency.exponentialRampToValueAtTime(3400, at + length)
    },
  }
  for (const name of Object.keys(players) as (keyof typeof players)[]) {
    const play = players[name] as (at: number, ...rest: unknown[]) => void
    players[name] = ((at: number, ...rest: unknown[]) => {
      if (at >= from && at < to) play(at - from, ...rest)
    }) as never
  }
  return players
}
type Band = ReturnType<typeof band>

/** Brings a note to the middle of the keyboard, so chords stay close to each other. */
function near(note: number) {
  while (note > 75) note -= 12
  while (note < 61) note += 12
  return note
}

/** Three clues of `per` bars that grow along the way: bass and snaps, then drums and chords, then a tune and a clock. */
function round(b: Band, theme: Theme, per: number) {
  const bars = per * 3
  const when = (bar: number, step: number) => bar * BAR + step * STEP + (step % 2 ? SWING : 0)
  for (let bar = 0; bar < bars; bar++) {
    const stage = Math.floor(bar / per)
    const last = bar === bars - 1
    // A third bar stays where the clue began before moving on.
    const shift = theme.path[stage * 2 + (bar % per === per - 1 ? 1 : 0)]!
    const note = (degree: number, octave = 0) => {
      const at = ((degree % 7) + 7) % 7
      // The raised seventh is what makes the last bar ask for an answer.
      const lead = last && at === 6 && theme.scale[6] === 10 ? 1 : 0
      return theme.root + 12 * (Math.floor(degree / 7) + octave) + theme.scale[at]! + lead
    }
    each(last ? '0...0...0.0.0000' : theme.bass[bar % 2]!, (step, degree) => {
      const accent = step % 4 ? 0.8 : 1
      b.bass(when(bar, step), note(degree + shift), last ? 0.24 : 0.42, (0.3 + stage * 0.02) * accent)
    })
    for (const step of [4, 12]) b.snap(when(bar, step), 0.95 + stage * 0.1)
    if (stage === 0) b.vibes(when(bar, 0), note(bar ? 2 : 4, 2), 2.2, 0.13)

    if (stage > 0) {
      for (const step of stage === 1 ? [0, 7, 8] : [0, 4, 8, 12]) b.kick(when(bar, step), 0.42)
      for (let step = 0; step < 16; step += stage === 1 ? 2 : 1) b.shaker(when(bar, step), step % 4 === 2 ? 0.2 : 0.11)
      each(theme.chords[bar % 2]!, (step) => {
        for (const d of [2, 4, 6]) b.mallet(when(bar, step), near(note(d + shift, 2)), 0.13)
      })
    }
    if (stage === 2) each(theme.tune[bar % 2]!, (step, degree) => b.vibes(when(bar, step), note(degree, 2), 0.75, 0.19))
    // A small step up into the next picture.
    if (bar % per === per - 1 && !last) {
      b.mallet(when(bar, 14), note(4, 2), 0.17)
      b.mallet(when(bar, 15), note(6, 2), 0.2)
      b.crash((bar + 1) * BAR, 0.9, 0.07)
    }
  }
  // The clock comes in with the last three seconds.
  for (let i = 0; i < 10; i++) b.wood(BEAT * (bars * 4 - 5) + (i * BEAT) / 2, i % 2 === 0, 0.17 + i * 0.014)
  b.rise(BAR * (bars - 1), BAR, 0.11)
}

const LOBBY_STEP = 0.15
const LOBBY = LOBBY_STEP * 16 * 8
function lobby(b: Band) {
  const bars: [root: number, chord: number[]][] = [
    [41, [57, 60, 64]], [38, [57, 60, 65]], [43, [58, 62, 65]], [36, [58, 62, 64]],
    [41, [57, 60, 64]], [45, [55, 60, 64]], [46, [57, 62, 65]], [48, [58, 62, 64]],
  ]
  const tune: Record<number, [step: number, note: number][]> = {
    2: [[2, 69], [4, 72], [7, 74], [10, 72]],
    3: [[0, 69], [6, 67]],
    6: [[2, 74], [4, 77], [7, 81], [10, 79]],
    7: [[0, 76], [4, 74], [8, 72]],
  }
  bars.forEach(([root, chord], bar) => {
    const when = (step: number) => (bar * 16 + step) * LOBBY_STEP + (step % 2 ? 0.026 : 0)
    const next = bars[(bar + 1) % bars.length]![0]
    for (const [step, note, v] of [[0, root, 0.32], [3, root, 0.2], [8, root + 7, 0.27], [11, root + 12, 0.18], [14, next - 1, 0.22]] as const) b.bass(when(step), note, 0.36, v)
    for (const step of [0, 7, 8]) b.kick(when(step), step === 7 ? 0.24 : 0.36)
    for (const step of [4, 12]) b.snap(when(step), 0.8)
    for (let step = 0; step < 16; step += 2) b.shaker(when(step), step % 4 === 2 ? 0.13 : 0.07)
    for (const [step, length, v] of [[0, 0.9, 0.12], [7, 0.3, 0.095], [10, 0.5, 0.105]] as const) for (const n of chord) b.keys(when(step), n, length, v)
    for (const [step, note] of tune[bar] ?? []) b.vibes(when(step), note, 0.9, 0.16)
  })
}

function right(b: Band) {
  ;[72, 76, 79, 84].forEach((n, i) => {
    b.mallet(i * 0.075, n, 0.24)
    b.vibes(i * 0.075, n, 0.5, 0.1)
  })
  for (const n of [76, 79, 88]) b.vibes(0.31, n, 1.1, 0.13)
  b.bass(0.31, 48, 0.5, 0.26)
  b.snap(0.31, 0.5)
  b.crash(0.31, 0.7, 0.05)
}

function wrong(b: Band) {
  b.brass(0, 57, 0.2, 0.17)
  b.bass(0, 45, 0.22, 0.26)
  b.brass(0.24, 51, 0.6, 0.17)
  b.bass(0.24, 39, 0.75, 0.32, 3)
  b.wood(0, false, 0.12)
  b.kick(0.24, 0.35)
}

function end(b: Band) {
  const stab = (at: number, bass: number, chord: number[], length: number) => {
    for (const n of chord) b.brass(at, n, length, 0.12)
    b.bass(at, bass, length, 0.3)
    b.kick(at, 0.4)
  }
  stab(0, 46, [58, 62, 65, 70], 0.2)
  stab(0.25, 48, [60, 64, 67, 72], 0.2)
  stab(0.5, 41, [57, 60, 65, 69, 72], 1.3)
  b.crash(0.5, 1.5, 0.12)
  ;[65, 67, 69, 72, 74, 77, 81, 84].forEach((n, i) => b.vibes(0.62 + i * 0.1, n, 0.7, 0.13))
  b.snap(1, 0.5)
  b.snap(1.5, 0.5)
  stab(2, 48, [58, 64, 67, 72], 0.16)
  stab(2.25, 41, [57, 60, 65, 69, 77], 0.9)
  b.crash(2.25, 1.1, 0.1)
}

const PIECES = {
  lobby: { length: LOBBY, play: lobby },
  right: { length: 1.6, play: right },
  wrong: { length: 1.2, play: wrong },
  end: { length: 3.4, play: end },
}
/** Room for what still rings after the last note. */
const TAIL = 1.5

/**
 * Rendered a few seconds at a time and then added up: every note costs work for as long as its stretch lasts,
 * so short stretches take a fraction of the time of one long pass.
 */
export async function render(piece: Piece, rate: number): Promise<AudioBuffer> {
  // Neighbouring rounds sound different.
  const [, kind, nth] = piece.match(/^(round|long)(\d+)$/) ?? []
  const theme = kind ? THEMES[Number(nth) % THEMES.length]! : null
  const per = kind === 'long' ? 3 : 2
  const { length, play } = theme ? { length: BAR * per * 3, play: (b: Band) => round(b, theme, per) } : PIECES[piece as keyof typeof PIECES]
  const loops = piece === 'lobby'
  const total = Math.round((length + (loops ? 0 : TAIL)) * rate)
  const mix = new AudioBuffer({ numberOfChannels: 2, length: total, sampleRate: rate })
  const stretch = loops ? length / 8 : BAR
  for (let n = 0; n < Math.ceil(length / stretch); n++) {
    const c = new OfflineAudioContext(2, Math.ceil((stretch + TAIL) * rate), rate)
    play(band(c, n * stretch, (n + 1) * stretch))
    const part = await c.startRendering()
    const start = Math.round(n * stretch * rate)
    for (let ch = 0; ch < 2; ch++) {
      const from = part.getChannelData(ch)
      const to = mix.getChannelData(ch)
      // What rings past the end of a loop goes back to its start, so there is no seam.
      for (let i = 0; i < from.length; i++) {
        const at = start + i
        if (at < total) to[at]! += from[i]!
        else if (loops) to[at - total]! += from[i]!
      }
    }
  }
  return mix
}
