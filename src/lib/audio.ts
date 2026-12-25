import type { Twist } from '../../shared/modes.ts'
import { loadVolume, saveVolume } from './store.ts'

let ctx: AudioContext | null = null
let out: GainNode
let meter: AnalyserNode
let bins: Uint8Array<ArrayBuffer>
let volume = loadVolume()
/** Invalidates a play() that is still loading when something newer happens. */
let turn = 0
let current: { srcs: AudioBufferSourceNode[]; gain: GainNode } | null = null
const buffers = new Map<string, Promise<AudioBuffer | null>>()
const listeners = new Set<() => void>()

function context(): AudioContext {
  if (!ctx) {
    // Keeps playing on iPhones with the silent switch on.
    const session = (navigator as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
    ctx = new AudioContext({ latencyHint: 'balanced' })
    out = ctx.createGain()
    out.gain.value = volume ** 2
    meter = ctx.createAnalyser()
    meter.fftSize = 256
    meter.smoothingTimeConstant = 0.7
    bins = new Uint8Array(meter.frequencyBinCount)
    out.connect(meter).connect(ctx.destination)
    ctx.onstatechange = () => listeners.forEach((fn) => fn())
  }
  return ctx
}

/** Must run inside a tap or key press; browsers keep audio locked until then. */
export function unlock() {
  const c = context()
  if (c.state !== 'running') void c.resume()
}
export const isRunning = () => ctx?.state === 'running'
export function onAudioState(fn: () => void) {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

export const getVolume = () => volume
export function setVolume(v: number) {
  volume = v
  saveVolume(v)
  if (ctx) out.gain.setTargetAtTime(v ** 2, ctx.currentTime, 0.03)
}

export function preload(url: string): Promise<AudioBuffer | null> {
  let job = buffers.get(url)
  if (!job) {
    job = fetch(url, { signal: AbortSignal.timeout(7000) })
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => context().decodeAudioData(data))
      .catch(() => {
        buffers.delete(url)
        return null
      })
    buffers.set(url, job)
    // Decoded clips take about 10 MB each; two rounds, of up to two songs, are enough.
    for (const key of buffers.keys()) if (buffers.size > 4) buffers.delete(key)
  }
  return job
}

function reversed(buffer: AudioBuffer): AudioBuffer {
  const copy = context().createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate)
  for (let c = 0; c < buffer.numberOfChannels; c++) copy.copyToChannel(buffer.getChannelData(c).slice().reverse(), c)
  return copy
}

export function stop(fade = 0.25) {
  turn++
  if (!ctx || !current) return
  const { srcs, gain } = current
  current = null
  const t = ctx.currentTime
  gain.gain.cancelScheduledValues(t)
  gain.gain.setTargetAtTime(0, t, fade / 3)
  for (const src of srcs) src.stop(t + fade + 0.1)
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
  const c = context()
  stop(0.15)
  const rate = twist?.rate ?? 1
  const gain = c.createGain()
  // Counting the speaker delay is what keeps two phones side by side in step.
  const late = elapsed() + (c.outputLatency || c.baseLatency || 0)
  const at = c.currentTime + Math.max(0, -late)
  const loud = clips.length > 1 ? 0.75 : 1
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(loud, at + 0.06)
  if (twist?.clip) {
    const cut = at + twist.clip - Math.max(0, late)
    if (cut <= c.currentTime) return true
    gain.gain.setValueAtTime(loud, Math.max(at + 0.06, cut - 0.08))
    gain.gain.linearRampToValueAtTime(0, Math.max(at + 0.07, cut))
  }
  let input: AudioNode = gain
  if (twist && twist.muffle !== 'none') {
    const filter = c.createBiquadFilter()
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
  const srcs = clips.map((clip) => {
    const src = c.createBufferSource()
    src.buffer = twist?.reverse ? reversed(clip!) : clip!
    src.playbackRate.value = rate
    // Long rounds outlast the 30 second clip.
    src.loop = true
    src.connect(input)
    src.start(at, (start + Math.max(0, late) * rate) % clip!.duration)
    return src
  })
  current = { srcs, gain }
  return true
}

/** Loudness of the low end, 0 to 1, for the cover's pulse. */
export function level(): number {
  if (!ctx || !current) return 0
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
