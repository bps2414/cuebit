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
  sound: 'all' | 'host'
}
export const ROUND_CHOICES = [5, 10, 20]
export const SECOND_CHOICES = [10, 15, 20]

export interface PublicPlayer {
  n: number
  name: string
  on: boolean
  score: number
  streak: number
  hits: number
  answered: boolean
  ready: boolean
  lives: number
  /** Round in which the player was knocked out, null while in, -1 when they arrived too late to play. */
  outAt: number | null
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
  owners: number[]
}
export interface Option {
  title: string
  artist: string
  /** Absent when the round's own cover is the clue. */
  cover?: string
}
export interface Pick {
  i: number
  ms: number
  pts: number
}
export interface PublicRound {
  i: number
  preview: string
  /** The song's cover: always there on the reveal, before it only in rounds where it is the clue. */
  cover: string | null
  twist: Twist
  options: Option[]
  /** Options this player's hint ruled out. */
  cut: number[]
  /** What the hint says when there are no options. */
  clue: string
  startAt: number
  endsAt: number
  /** Sabotage: who cursed this round and how. */
  curse: { by: number; id: CurseId } | null
  myPick: number | null
  /** Only from the reveal on. */
  answer?: { correct: number; song: Song; picks: Record<number, Pick>; until: number; saboteur: number | null; curse: CurseId | null }
}
export interface HistoryItem {
  song: Song
  correct: number
  options: Option[]
  picks: Record<number, Pick>
}
export interface Snapshot {
  code: string
  solo: boolean
  phase: Phase
  me: number
  host: number
  settings: Settings
  /** Hints this player still has. */
  hints: number
  players: PublicPlayer[]
  lists: PublicList[]
  total: number
  round: PublicRound | null
  next: { preview: string } | null
  history: HistoryItem[] | null
}

export type ClientMsg =
  | { t: 'ping'; c: number }
  | { t: 'ready'; i: number }
  | { t: 'answer'; i: number; pick: number; bet?: number }
  | { t: 'curse'; i: number; id: CurseId }
  | { t: 'guess'; i: number; text: string }
  | { t: 'hint'; i: number }
  | { t: 'lobby' }
  | { t: 'agree'; on: boolean }
  | { t: 'next'; i: number }
  | { t: 'again' }
  | { t: 'settings'; settings: Partial<Settings> }
  | { t: 'addList'; id: string }
  | { t: 'removeList'; id: string; owner: number }

export type ServerMsg = { t: 'state'; s: Snapshot } | { t: 'pong'; c: number; s: number } | { t: 'wrong'; i: number } | { t: 'error'; msg: string }

export const HINTS = 3

const SPOTIFY_ID = /^spotify-(playlist|album)-(\w+)$/
export function listLink(id: string) {
  const m = id.match(SPOTIFY_ID)
  return m ? `https://open.spotify.com/${m[1]}/${m[2]}` : `https://music.youtube.com/playlist?list=${id}`
}
/** Spotify track ids have 22 characters, YouTube ones 11. */
export const songLink = (vid: string) =>
  vid.length === 22 ? `https://open.spotify.com/track/${vid}` : `https://music.youtube.com/watch?v=${vid}`

export const songCount = (n: number) => (n === 1 ? '1 música' : `${n} músicas`)

export const coverUrl = (md5: string, size: number) =>
  `https://cdn-images.dzcdn.net/images/cover/${md5}/${size}x${size}-000000-80-0-0.jpg`
