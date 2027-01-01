import type { Media, QuizReview, QuizView } from './quiz.ts'
import type { CurseId, ModeId, Twist } from './modes.ts'

export interface ListSummary {
  id: string
  title: string
  total: number
  ready: number
  pending: number
  covers: string[]
  truncated: boolean
}
export interface ListDetail extends ListSummary {
  missed: { title: string; artist: string }[]
}

export interface RoomInfo {
  solo: boolean
  /** Whether the caller already belongs to this room. */
  known: boolean
  /** Names of the other people connected now. */
  players: string[]
}

export type Phase = 'lobby' | 'load' | 'play' | 'reveal' | 'end'
export interface Settings {
  mode: ModeId
  rounds: number
  seconds: number
  sound: 'all' | 'host' | 'tv'
  /** How much answering early is worth. */
  speed: 'off' | 'light' | 'full'
  /** Hints per player and game. */
  hints: number
  /** Seconds on the answer before the next round. */
  pause: number
  /** Hard hides covers and artists, offers six options and plays only a few seconds. */
  level: 'normal' | 'hard'
  /** Small covers next to the options. */
  covers: boolean
}
export const ROUND_CHOICES = [5, 10, 15, 20, 30, 50]
export const SECOND_CHOICES = [5, 10, 15, 20, 30, 45]
export const SPEED_CHOICES = ['off', 'light', 'full'] as const
export const HINT_CHOICES = [0, 3, 5, 10]
export const PAUSE_CHOICES = [7, 10, 15]
/** Everybody gets this long with an answer or a final result before one person may move the room on. */
export const SKIP_MS = 5000
/** From the last "ready" to the draw, so that anyone can still change their mind. */
export const AGREED_MS = 3000
/** To read what the mode is about, before the first round only. */
export const INTRO_MS = 4000
/** How long a room stays on the final result. */
export const END_MS = 60_000
export const DEFAULT_SETTINGS: Settings = { mode: 'classico', rounds: 10, seconds: 15, sound: 'all', speed: 'light', hints: 3, pause: 10, level: 'normal', covers: true }

export interface PublicPlayer {
  n: number
  name: string
  on: boolean
  /** Out of the app for a moment: another screen is open or the connection dropped. The seat is kept. */
  away: boolean
  score: number
  streak: number
  hits: number
  answered: boolean
  ready: boolean
  lives: number
  /** Round in which the player was knocked out, null while in, -1 when they arrived too late to play. */
  outAt: number | null
  /** Points at risk in the bank mode. */
  pot: number
}
export interface PublicList {
  id: string
  title: string
  total: number
  covers: string[]
  owner: number
}
export interface Song {
  title: string
  artist: string
  cover: string
  vid: string
  /** The same for one song in any playlist or site, so what was heard is remembered everywhere. */
  key: string
  owners: number[]
}
export interface Option {
  title: string
  artist: string
  /** Absent on the hard level or when covers are turned off. */
  cover?: string
}
export interface Pick {
  /** Chosen option; for a pair, both of them as low * 8 + high. */
  i: number
  ms: number
  pts: number
  /** Where the points came from: (value + bonus) x times. */
  value: number
  bonus: number
  times: number
}
export interface PublicRound {
  i: number
  preview: string | null
  verses?: string[]
  /** The other song when two play at once. */
  preview2: string | null
  /** Where in the clip the music starts, in seconds. */
  offset: number
  /** The song's cover, only from the reveal on: even blurred, it tells the answer to whoever knows the album. */
  cover: string | null
  twist: Twist
  options: Option[]
  /** Options this player's hint ruled out. */
  cut: number[]
  /** Initials for typed answers or one more line of lyrics. */
  clue: string
  startAt: number
  endsAt: number
  /** Sabotage: who cursed this round and how. */
  curse: { by: number; id: CurseId } | null
  myPick: number | null
  /** Everybody's picks so far, only when playing as a team. */
  mates: Record<number, number> | null
  /** Only from the reveal on. */
  answer?: { correct: number; song: Song; second: Song | null; /** What the round did to each score. */ gains: Record<number, number>; picks: Record<number, Pick>; until: number; saboteur: number | null; curse: CurseId | null }
}
export interface HistoryItem {
  song: Song
  second: Song | null
  correct: number
  options: Option[]
  picks: Record<number, Pick>
}
export interface Snapshot {
  /** Grows with every change, so a late message never undoes a newer one. */
  v: number
  /** Server time when this was sent. */
  now: number
  /** When the server moves on by itself; 0 when nothing is scheduled. */
  until: number
  /** When the countdown to `until` began, for every screen to draw the same one. 0 while there is none to show. */
  since: number
  /** Last message of this device the server dealt with. */
  ack?: number
  code: string
  solo: boolean
  phase: Phase
  /** Player numbers start at 1. Zero is a read-only TV. */
  me: number
  host: number
  /** Only set for TV-only sound. One connected screen owns the speaker. */
  tvAudio?: 'waiting' | 'here' | 'elsewhere'
  settings: Settings
  /** Hints this player still has. */
  hints: number
  players: PublicPlayer[]
  lists: PublicList[]
  total: number
  quiz?: QuizView
  /** While a quiz round loads: what to have ready before the clock starts, if anything. */
  scene?: { i: number; media?: Media }
  review?: QuizReview[]
  round: PublicRound | null
  next: { preview: string; preview2: string | null } | null
  history: HistoryItem[] | null
}

export const CHAT_REACTIONS = ['🔥', '😂', '😱', '👏', '💀'] as const
export type ChatReaction = (typeof CHAT_REACTIONS)[number]

export interface ChatMessage {
  id: number
  /** Player number in the room, or 0 for room notices. */
  n: number
  name: string
  text: string
  at: number
  /** Omitted for regular player messages. */
  kind?: 'sys' | 'react'
  /** True when song or artist names were masked during a round. */
  censored?: boolean
}

export type ClientMsg =
  | { t: 'ping'; c: number }
  | { t: 'tvAudio'; on: boolean }
  | { t: 'ready'; i: number }
  /** `at` is how long after the start the player answered, by their own screen: the trip to the server does not cost points. */
  | { t: 'answer'; i: number; pick: number; bet?: number; at?: number }
  | { t: 'sync' }
  | { t: 'away'; on: boolean }
  | { t: 'curse'; i: number; id: CurseId }
  | { t: 'guess'; i: number; text: string; at?: number }
  | { t: 'hint'; i: number }
  | { t: 'bank'; i: number }
  | { t: 'heard'; vids: string[] }
  | { t: 'lobby' }
  | { t: 'agree'; on: boolean }
  | { t: 'next'; i: number }
  | { t: 'again'; mode?: ModeId }
  | { t: 'solve'; i: number; choice: number; at?: number }
  | { t: 'settings'; settings: Partial<Settings> }
  | { t: 'addList'; id: string }
  | { t: 'removeList'; id: string; owner: number }
  | { t: 'chat'; text: string; react?: boolean }

export type ServerMsg =
  | { t: 'state'; s: Snapshot }
  | { t: 'chatHistory'; msgs: ChatMessage[] }
  | { t: 'chat'; msg: ChatMessage }
  | { t: 'pong'; c: number; s: number }
  | { t: 'wrong'; i: number }
  | { t: 'error'; msg: string }

export const pairCode = (a: number, b: number) => Math.min(a, b) * 8 + Math.max(a, b)
export const pairOf = (code: number) => [Math.floor(code / 8), code % 8]

const SPOTIFY_ID = /^spotify-(playlist|album)-(\w+)$/
export function listLink(id: string) {
  const m = id.match(SPOTIFY_ID)
  return m ? `https://open.spotify.com/${m[1]}/${m[2]}` : `https://music.youtube.com/playlist?list=${id}`
}
/** Spotify track ids have 22 characters, YouTube ones 11. */
export const songLink = (vid: string) =>
  vid.length === 22 ? `https://open.spotify.com/track/${vid}` : `https://music.youtube.com/watch?v=${vid}`

export const songCount = (n: number) => (n === 1 ? '1 música' : `${n} músicas`)

/** Deezer covers are stored as a hash and come in any size; other catalogues can store a full address. */
export const coverUrl = (cover: string, size: number) =>
  cover.startsWith('https:') ? cover : `https://cdn-images.dzcdn.net/images/cover/${cover}/${size}x${size}-000000-80-0-0.jpg`
