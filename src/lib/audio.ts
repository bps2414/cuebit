import type { Twist } from '../../shared/modes.ts'
import type { Piece } from './score.ts'
import { loadVolume, saveVolume } from './store.ts'

interface ActivePlayback {
  srcs: AudioBufferSourceNode[]
  gain: GainNode
  filter: BiquadFilterNode | null
  startedAt: number
}

let ctx: AudioContext | null = null
let out: GainNode
let meter: AnalyserNode
let bins: Uint8Array<ArrayBuffer>
let volume = loadVolume()
/** Invalidates a play() that is still loading when something newer happens. */
let turn = 0
let current: ActivePlayback | null = null
/** Compressed bytes (~480 KB each) stay lightweight so prefetch never triggers heavy PCM decoding during playback. */
const rawBytes = new Map<string, Promise<ArrayBuffer | null>>()
/** Decoded PCM buffers (~11 MB each) are created on demand when the audio thread is idle. */
const buffers = new Map<string, Promise<AudioBuffer | null>>()
const stateListeners = new Set<() => void>()
const playListeners = new Set<() => void>()

function notifyPlay() {
  playListeners.forEach((fn) => fn())
}

function context(): AudioContext {
  if (!ctx) {
    // Keeps playing on iPhones with the silent switch on.
    const session = (navigator as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
    // A long buffer survives a busy processor; the delay it adds is discounted when a song starts.
    ctx = new AudioContext({ latencyHint: 'playback' })
    out = ctx.createGain()
    out.gain.value = volume ** 2
    meter = ctx.createAnalyser()
    meter.fftSize = 256
    meter.smoothingTimeConstant = 0.7
    bins = new Uint8Array(meter.frequencyBinCount)
    // Direct path to destination; analyser taps in parallel so it stays off the critical audio path.
    out.connect(ctx.destination)
    out.connect(meter)
    const mine = ctx
    ctx.onstatechange = () => ctx === mine && stateListeners.forEach((fn) => fn())
  }
  return ctx
}

/** Must run inside a tap or key press; browsers keep audio locked until then. */
export function unlock() {
  const c = context()
  if (c.state !== 'running') void c.resume().catch(() => {})
}
/** Calls and screen locks pause the audio; most browsers let it come back without a new tap. */
export function wake() {
  if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {})
}

let lastTime = -1
let lastCheck = 0
let frozenStrikes = 0
/**
 * Some phones lose the speaker and leave the context "running" with its clock frozen, silent for good.
 * Checked periodically while music is actively playing; tolerates brief CPU hiccups and tries soft resume
 * before replacing the context, so transient spikes never cut the audio.
 */
export function revive(): boolean {
  if (!ctx || ctx.state !== 'running' || !current) {
    lastTime = -1
    frozenStrikes = 0
    return false
  }
  // Never judge a context frozen while waiting for a future scheduled start (e.g. round 0 countdown).
  if (ctx.currentTime < current.startedAt + 0.35) {
    lastTime = -1
    frozenStrikes = 0
    return false
  }
  // Checks that pile up after a hiccup are too close together to tell anything.
  if (performance.now() - lastCheck < 1000) return false
  lastCheck = performance.now()
  const advanced = ctx.currentTime !== lastTime
  lastTime = ctx.currentTime
  if (advanced) {
    frozenStrikes = 0
    return false
  }
  frozenStrikes++
  if (frozenStrikes === 1) return false
  if (frozenStrikes === 2) {
    const c = ctx
    void c
      .suspend()
      .then(() => (ctx === c ? c.resume() : undefined))
      .catch(() => {})
    return false
  }
  const dead = ctx
  const prev = current
  ctx = null
  current = null
  lastTime = -1
  frozenStrikes = 0
  // Buffers belong to the dead context; keep rawBytes so re-decoding needs no network round-trip.
  buffers.clear()
  if (prev) disconnectGroup(prev)
  notifyPlay()
  void dead.close().catch(() => {})
  unlock()
  return true
}

export const isRunning = () => ctx?.state === 'running'
export const isPlaying = () => !!current && ctx?.state === 'running'
export function onAudioState(fn: () => void) {
  stateListeners.add(fn)
  return () => void stateListeners.delete(fn)
}
export function onPlayState(fn: () => void) {
  playListeners.add(fn)
  return () => void playListeners.delete(fn)
}

export const getVolume = () => volume
export function setVolume(v: number) {
  const wasMuted = volume === 0
  volume = v
  saveVolume(v)
  if (ctx) out.gain.setTargetAtTime(v ** 2, ctx.currentTime, 0.03)
  if (wasMuted !== (v === 0)) stateListeners.forEach((fn) => fn())
}

/** Downloads only the compressed MP3 (~480 KB) without waking the PCM decoder while music is playing. */
export function prefetch(url: string): Promise<ArrayBuffer | null> {
  let job = rawBytes.get(url)
  if (!job) {
    job = fetch(url, { signal: AbortSignal.timeout(25_000) })
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .catch(() => {
        rawBytes.delete(url)
        return null
      })
    rawBytes.set(url, job)
  }
  return job
}

export function preload(url: string): Promise<AudioBuffer | null> {
  let job = buffers.get(url)
  if (!job) {
    job = prefetch(url)
      .then((data) => (data ? context().decodeAudioData(data.slice(0)) : null))
      .catch(() => {
        buffers.delete(url)
        return null
      })
    buffers.set(url, job)
  }
  return job
}

/** Decoded clips take about 11 MB each, so only the ones still needed stay in memory. */
export function keep(urls: string[]) {
  for (const url of buffers.keys()) if (!urls.includes(url)) buffers.delete(url)
  for (const url of rawBytes.keys()) if (!urls.includes(url)) rawBytes.delete(url)
}

const yieldMain = (): Promise<void> => {
  const sched = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler
  if (sched?.yield) return sched.yield()
  return new Promise((r) => setTimeout(r, 0))
}

const flipped = new WeakMap<AudioBuffer, Promise<AudioBuffer>>()
/** Reverses a buffer in small slices so the main thread and audio callback never stutter on weak phones. */
function reversedAsync(buffer: AudioBuffer): Promise<AudioBuffer> {
  let job = flipped.get(buffer)
  if (!job) {
    job = (async () => {
      const c = context()
      const copy = c.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate)
      const CHUNK = 65_536
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const src = buffer.getChannelData(ch)
        const dst = copy.getChannelData(ch)
        const last = src.length - 1
        for (let i = 0; i < src.length; i += CHUNK) {
          const end = Math.min(src.length, i + CHUNK)
          for (let j = i; j < end; j++) dst[j] = src[last - j]!
          if (end < src.length) await yieldMain()
        }
      }
      return copy
    })()
    flipped.set(buffer, job)
  }
  return job
}

/** Does the heavy work of a round before it starts, so the first note does not stutter. */
export async function ready(urls: string[], twist: Twist) {
  const clips = await Promise.all(urls.map((u) => preload(u).then((b) => b ?? preload(u))))
  if (twist.reverse) await Promise.all(clips.map((clip) => (clip ? reversedAsync(clip) : null)))
}

function disconnectGroup(group: ActivePlayback) {
  for (const src of group.srcs) {
    try {
      src.disconnect()
    } catch {
      // Already disconnected.
    }
  }
  try {
    group.filter?.disconnect()
  } catch {}
  try {
    group.gain.disconnect()
  } catch {}
}

export function stop(fade = 0.25) {
  turn++
  if (!ctx || !current) return
  const active = current
  current = null
  notifyPlay()
  const t = ctx.currentTime
  active.gain.gain.cancelScheduledValues(t)
  active.gain.gain.setTargetAtTime(0, t, fade / 3)
  let remaining = active.srcs.length
  const finish = () => {
    if (--remaining <= 0) disconnectGroup(active)
  }
  for (const src of active.srcs) {
    src.onended = finish
    try {
      src.stop(t + fade + 0.1)
    } catch {
      finish()
    }
  }
  // Safety net in case a suspended context never fires onended.
  window.setTimeout(() => disconnectGroup(active), Math.ceil((fade + 0.35) * 1000))
}

/**
 * Plays a clip as if it had started `elapsed` seconds ago (negative means it is still to come),
 * so every phone lands on the same spot of the song. Several urls play on top of each other.
 */
export async function play(urls: string[], twist: Twist | null, start: number, elapsed: () => number, span: number) {
  const mine = ++turn
  const clips = await Promise.all(urls.map(preload))
  if (clips.some((b) => !b)) return false
  if (mine !== turn) return true
  const resolved = twist?.reverse ? await Promise.all(clips.map((c) => reversedAsync(c!))) : (clips as AudioBuffer[])
  if (mine !== turn) return true
  const c = context()
  stop(0.15)
  const rate = twist?.rate ?? 1
  const gain = c.createGain()
  // Counting the speaker delay is what keeps two phones side by side in step.
  // Some phones report nonsense, hence the ceiling.
  const late = elapsed() + Math.min(0.5, c.outputLatency || c.baseLatency || 0)
  const at = c.currentTime + Math.max(0, -late)
  const loud = resolved.length > 1 ? 0.55 : 1
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(loud, at + 0.06)
  if (twist?.clip) {
    const cut = at + twist.clip - Math.max(0, late)
    if (cut <= c.currentTime) return true
    gain.gain.setValueAtTime(loud, Math.max(at + 0.06, cut - 0.08))
    gain.gain.linearRampToValueAtTime(0, Math.max(at + 0.07, cut))
  }
  let input: AudioNode = gain
  let filter: BiquadFilterNode | null = null
  if (twist && twist.muffle !== 'none') {
    filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = 0.6
    if (twist.muffle === 'open') {
      const progress = Math.min(1, Math.max(0, late) / span)
      filter.frequency.setValueAtTime(180 * (9000 / 180) ** progress, at)
      if (progress < 1) filter.frequency.exponentialRampToValueAtTime(9000, at + span * (1 - progress))
    } else filter.frequency.value = 320
    filter.connect(gain)
    input = filter
  }
  gain.connect(out)
  const srcs = resolved.map((clip) => {
    const src = c.createBufferSource()
    src.buffer = clip
    src.playbackRate.value = rate
    // Long rounds outlast the 30 second clip.
    src.loop = true
    src.connect(input)
    src.start(at, (start + Math.max(0, late) * rate) % clip.duration)
    return src
  })
  current = { srcs, gain, filter, startedAt: at }
  notifyPlay()
  return true
}

/** Plenty for these instruments, and a third less to render and to keep than what most devices play at. */
const SCORE_RATE = 32_000
const pieces = new Map<Piece, Promise<AudioBuffer | null>>()
let writing: Promise<unknown> = Promise.resolve()

/** Renders what comes next in the soundtrack, one piece at a time, and forgets the rest (about 4 MB each). */
export function compose(names: Piece[]) {
  for (const name of pieces.keys()) if (!names.includes(name)) pieces.delete(name)
  for (const name of names) {
    if (pieces.has(name)) continue
    const job = writing.then(async () => {
      // No longer wanted by the time its turn came.
      if (pieces.get(name) !== job) return null
      return (await import('./score.ts')).render(name, SCORE_RATE)
    }).catch(() => {
      pieces.delete(name)
      return null
    })
    pieces.set(name, job)
    writing = job
  }
}

/** Plays a piece of the soundtrack from where it should be by now. Silence if it could not be made: the game goes on. */
export async function score(name: Piece, elapsed: () => number, loop: boolean) {
  const mine = ++turn
  const clip = await pieces.get(name)
  if (!clip || mine !== turn) return
  const c = context()
  stop(0.15)
  const late = Math.max(0, elapsed())
  if (!loop && late >= clip.duration) return
  const gain = c.createGain()
  const at = c.currentTime
  gain.gain.setValueAtTime(0, at)
  // On time, the first note keeps its attack; halfway through, it slips in.
  gain.gain.linearRampToValueAtTime(1, at + (late > 0.3 ? 0.5 : 0.01))
  gain.connect(out)
  const src = c.createBufferSource()
  src.buffer = clip
  src.loop = loop
  src.connect(gain)
  src.start(at, late % clip.duration)
  const group: ActivePlayback = { srcs: [src], gain, filter: null, startedAt: at }
  src.onended = () => {
    disconnectGroup(group)
    if (current === group) current = null
  }
  current = group
}

let cued: { src: AudioBufferSourceNode; gain: GainNode } | null = null
let cueTurn = 0
/** A short piece on top of everything, such as the one for a right answer. */
export async function cue(name: Piece) {
  hush()
  const mine = cueTurn
  const asked = performance.now()
  const clip = await pieces.get(name)
  // Late, it would no longer belong to what is on screen.
  if (!clip || mine !== cueTurn || !isRunning() || performance.now() - asked > 700) return
  const c = context()
  const gain = c.createGain()
  const src = c.createBufferSource()
  src.buffer = clip
  src.connect(gain).connect(out)
  src.onended = () => gain.disconnect()
  src.start()
  cued = { src, gain }
}
export function hush() {
  cueTurn++
  if (!ctx || !cued) return
  const t = ctx.currentTime
  cued.gain.gain.setTargetAtTime(0, t, 0.04)
  try {
    cued.src.stop(t + 0.2)
  } catch {
    // Already over, or left behind in a context that died.
  }
  cued = null
}

/** Loudness of the low end, 0 to 1, for the cover's pulse. */
export function level(): number {
  if (!ctx || !current || ctx.state !== 'running' || ctx.currentTime < current.startedAt) return 0
  meter.getByteFrequencyData(bins)
  let sum = 0
  for (let i = 1; i < 9; i++) sum += bins[i]!
  return sum / (8 * 255)
}

function tone(freq: number, at: number, length: number, peak: number, type: OscillatorType = 'sine') {
  const c = context()
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(peak, at + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(gain).connect(out)
  osc.onended = () => {
    osc.disconnect()
    gain.disconnect()
  }
  osc.start(at)
  osc.stop(at + length + 0.02)
}

export const sounds = {
  tick: () => isRunning() && tone(620, ctx!.currentTime, 0.09, 0.25),
  go: () => isRunning() && tone(930, ctx!.currentTime, 0.22, 0.28),
  right() {
    if (!isRunning()) return
    const t = ctx!.currentTime
    tone(659, t, 0.35, 0.22, 'triangle')
    tone(988, t + 0.08, 0.5, 0.22, 'triangle')
  },
  wrong() {
    if (!isRunning()) return
    const t = ctx!.currentTime
    tone(196, t, 0.25, 0.3, 'triangle')
    tone(147, t + 0.1, 0.4, 0.3, 'triangle')
  },
}
