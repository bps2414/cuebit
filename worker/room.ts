import { DurableObject } from 'cloudflare:workers'
import { beginQuiz, deal, endQuiz, nextQuizEvent, quizView, reviewQuiz, sceneKey, solve, type QuizRound } from './quiz/index.ts'
import { drawScenes } from './quiz/scenes.ts'
import { drawTrivia } from './quiz/trivia.ts'
import { HALF_PAIR, speedOf, stakeOf, valueAt } from '../shared/score.ts'
import { categoryOf, isQuiz, CURSE_IDS, CURSES, LIVES, MODE_IDS, MODES, stepOf, twistsFor, type Ask, type CurseId, type Mode, type QuizId, type Twist } from '../shared/modes.ts'
import { shuffle } from '../shared/random.ts'
import {
  AGREED_MS,
  DEFAULT_SETTINGS,
  END_MS,
  HINT_CHOICES,
  INTRO_MS,
  pairCode,
  pairOf,
  PAUSE_CHOICES,
  ROUND_CHOICES,
  SECOND_CHOICES,
  SKIP_MS,
  SPEED_CHOICES,
  type ChatMessage,
  type ClientMsg,
  type Option,
  type Phase,
  type Pick,
  type PublicList,
  type RoomInfo,
  type ServerMsg,
  type Settings,
  type Snapshot,
  type Song,
} from '../shared/types.ts'
import { censorChat, cleanChatText, isReaction, MAX_CHAT } from './chat.ts'
import { freshPreview, guessMatches, norm } from './deezer.ts'
import { findVerses } from './lyrics.ts'

const MAX_PLAYERS = 12
// Socket tags survive hibernation. This one can never be a valid player id.
const TV = 'tv'
export const MAX_LISTS = 24
/** An empty room waits a day for its people to come back. */
const IDLE_MS = 24 * 3600_000
/** Answers still on their way when the clock runs out. */
const GRACE_MS = 600
/** The most a slow connection can claim back on the time of an answer. */
const LAG_MS = 1200
/** How long a dropped player holds their seat, their `ready` and the start of the game. */
const AWAY_MS = 60_000
const HEARD = 1000
const LOAD_MS = 8000
const SURVIVAL_ROUNDS = 60
/** Deezer links die after about 15 minutes. */
const PREVIEW_MS = 9 * 60_000
/** Clients beat every 12 s; a socket silent for longer than this is a dead phone. */
const SILENT_MS = 75_000
const MAX_TRIES = 4

interface Player {
  n: number
  pid: string
  name: string
  score: number
  streak: number
  hits: number
  ready: boolean
  lives: number
  outAt: number | null
  hints?: number
  pot?: number
  /** When the connection dropped without a goodbye. */
  awayAt?: number | null
  /** They left through the door. */
  gone?: boolean
  /** Another app or tab is in front of the game. */
  hidden?: boolean
}
interface Track extends Song {
  dz: number
}
interface Round {
  track: Track
  /** The last verse is reserved for the individual hint. */
  verses?: string[]
  /** The other song when two play at once. */
  second?: Track | null
  twist: Twist
  options: Option[]
  /** Options ruled out per player who asked for a hint. */
  hints?: Record<number, number[]>
  correct: number
  preview: string | null
  preview2?: string | null
  offset?: number
  previewAt: number
  startAt: number
  endsAt: number
  curse: { by: number; id: CurseId } | null
  picks: Record<number, Pick>
  gains?: Record<number, number>
  /** Someone already took the round; only answers still on their way count. */
  closing?: boolean
}
interface State {
  v?: number
  code: string
  solo: boolean
  creator: string
  phase: Phase
  settings: Settings
  players: Player[]
  lists: PublicList[]
  rounds: Round[]
  quizzes?: QuizRound[]
  spares: Track[]
  avoid: string[]
  cur: number
  loaded: number[]
  /** When the current phase ends on its own; 0 when nothing is scheduled. */
  deadline: number
  /** When a countdown everybody sees began; 0 while the deadline is only a safety net. */
  since?: number
  /** Last activity, used to discard abandoned rooms. */
  seen: number
  /** Sabotage: who picks the next curse, and the choice so far. */
  saboteur: number | null
  curse: CurseId | null
  /** Failed attempts to load the current round because Deezer was down. */
  tries: number
}
export interface CreateRoom {
  code: string
  solo: boolean
  pid: string
  lists: string[]
  settings: Settings
  avoid: string[]
}

/** Deals a playlist so that no artist comes back before the others had a turn. */
function spread(tracks: Track[]): Track[] {
  const times = new Map<string, number>()
  const dealt = shuffle(tracks).map((t) => {
    const artist = norm(t.artist)
    const nth = times.get(artist) ?? 0
    times.set(artist, nth + 1)
    return { t, nth }
  })
  // Shuffled again because whoever has more songs tends to have the first one early.
  return shuffle(dealt)
    .sort((a, b) => a.nth - b.nth)
    .map(({ t }) => t)
}

/** Takes a second song that can be told apart from the first; null lets the deal pick any. */
function partner(track: Track, seconds: Track[]): Track | null {
  const at = seconds.findIndex((t) => norm(t.artist) !== norm(track.artist) && norm(t.title) !== norm(track.title))
  return at < 0 ? null : seconds.splice(at, 1)[0]!
}

interface Picker {
  pick(from: Track[]): Track | null
  /** Whether there is still something nobody here has heard. */
  fresh(from: Track[]): boolean
}

/** Short name for a song, the same whatever playlist or site it came from. */
function songKey(title: string, artist: string) {
  let a = 0x811c9dc5
  let b = 0x1b873593
  for (const c of `${norm(title)}|${norm(artist)}`) {
    a = Math.imul(a ^ c.codePointAt(0)!, 16777619)
    b = Math.imul(b ^ c.codePointAt(0)!, 597399067)
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36).slice(0, 4)
}
/** Rooms saved by an earlier version have songs without a key. */
const keyOf = (t: Track) => t.key ?? t.vid

/**
 * Draws songs nobody here has heard before anything else. When those are over, any song from the half heard
 * the longest ago may come, so a second lap through a playlist does not repeat the order of the first.
 * Artists only break ties inside one game: making them take turns is what brought the same songs back.
 */
function picker(pool: Track[], heard: string[]): Picker {
  const at = new Map(heard.map((id, i) => [id, i]))
  const last = new Map(pool.map((t) => [t, Math.max(at.get(keyOf(t)) ?? -1, at.get(t.vid) ?? -1)]))
  const thisGame = new Map<string, number>()
  const used = new Set<Track>()
  const unheard = (t: Track) => !used.has(t) && last.get(t)! < 0
  return {
    fresh: (from) => from.some(unheard),
    pick(from) {
      let choices = from.filter(unheard)
      if (!choices.length) {
        const old = from.filter((t) => !used.has(t)).sort((a, b) => last.get(a)! - last.get(b)!)
        choices = old.slice(0, Math.ceil(old.length / 2))
      }
      const times = (t: Track) => thisGame.get(norm(t.artist)) ?? 0
      const least = Math.min(...choices.map(times))
      const best = shuffle(choices.filter((t) => times(t) === least))[0]
      if (!best) return null
      used.add(best)
      thisGame.set(norm(best.artist), least + 1)
      return best
    },
  }
}

/**
 * Draws a duel in which everybody owns the same number of songs. Others' songs pay double, so an uneven
 * draw would decide the winner among people who got everything right. The total may go a little over `want`.
 */
function evenDraw(groups: Map<string, Track[]>, pick: Picker, want: number): Track[] {
  const count = new Map([...groups.keys()].map((owner) => [Number(owner), 0]))
  const drawn: Track[] = []
  let even = 0
  while (even < want) {
    const least = Math.min(...count.values())
    const behind = shuffle([...count.keys()].filter((o) => count.get(o) === least))
    // A song in two playlists counts for both, so it only fits while both are behind.
    const track = pick.pick(groups.get(String(behind[0]))!.filter((t) => t.owners.every((o) => behind.includes(o))))
    if (!track) break
    drawn.push(track)
    for (const o of track.owners) count.set(o, count.get(o)! + 1)
    if (new Set(count.values()).size === 1) even = drawn.length
  }
  return drawn.slice(0, even)
}

const rightOnes = (r: Round) => (r.twist.ask === 'pair' ? pairOf(r.correct) : [r.correct])

export function cleanSettings(base: Settings, input: Partial<Settings> | undefined, solo: boolean): Settings {
  const s = { ...base }
  if (input?.mode && MODE_IDS.includes(input.mode) && (!solo || MODES[input.mode].solo)) s.mode = input.mode
  if (ROUND_CHOICES.includes(input?.rounds as number)) s.rounds = input!.rounds!
  if (SECOND_CHOICES.includes(input?.seconds as number)) s.seconds = input!.seconds!
  if (input?.sound === 'all' || input?.sound === 'host' || (!solo && input?.sound === 'tv')) s.sound = input.sound
  if (SPEED_CHOICES.includes(input?.speed as 'off')) s.speed = input!.speed!
  if (HINT_CHOICES.includes(input?.hints as number)) s.hints = input!.hints!
  if (PAUSE_CHOICES.includes(input?.pause as number)) s.pause = input!.pause!
  if (input?.level === 'normal' || input?.level === 'hard') s.level = input.level
  if (typeof input?.covers === 'boolean') s.covers = input.covers
  // Each player hears something different here, so one shared speaker cannot work.
  if (s.mode === 'sabotagem') s.sound = 'all'
  if (isQuiz(s.mode) && s.rounds !== 5) s.rounds = 10
  return s
}

export class Room extends DurableObject<Env> {
  private s = this.ctx.storage.kv.get<State>('s')
  private chat = this.ctx.storage.kv.get<ChatMessage[]>('c') ?? []
  private preparing = new Map<number, Promise<boolean>>()
  private starting = false
  private budgets = new WeakMap<WebSocket, { left: number; at: number }>()
  private chatBudgets = new WeakMap<WebSocket, { left: number; at: number }>()
  /** Last numbered message of each screen, and the last one it was told about. */
  private acks = new WeakMap<WebSocket, number>()
  private shown = new WeakMap<WebSocket, number>()

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    // Rooms saved by an earlier version lack the newer settings.
    if (this.s) this.s.settings = { ...DEFAULT_SETTINGS, ...this.s.settings }
    if (this.s && !PAUSE_CHOICES.includes(this.s.settings.pause)) this.s.settings.pause = DEFAULT_SETTINGS.pause
    // Its mode may be gone too: back to the lobby, to pick another.
    if (this.s && !MODE_IDS.includes(this.s.settings.mode)) {
      this.s.settings.mode = DEFAULT_SETTINGS.mode
      this.s.phase = 'lobby'
      this.s.rounds = []
      this.s.quizzes = undefined
    }
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('hb', 'hb'))
  }

  // ---------- entry points

  async create(input: CreateRoom): Promise<boolean> {
    if (this.s) return false
    this.s = {
      code: input.code,
      solo: input.solo,
      creator: input.pid,
      phase: 'lobby',
      settings: input.settings,
      players: [],
      lists: [],
      rounds: [],
      spares: [],
      avoid: input.avoid,
      cur: 0,
      loaded: [],
      deadline: 0,
      seen: Date.now(),
      saboteur: null,
      curse: null,
      tries: 0,
    }
    if (!isQuiz(input.settings.mode)) for (const id of input.lists) await this.addList(1, id)
    this.save()
    await this.ctx.storage.setAlarm(Date.now() + IDLE_MS)
    return true
  }

  info(pid: string): RoomInfo | null {
    const s = this.s
    if (!s) return null
    return {
      solo: s.solo,
      known: pid === s.creator || s.players.some((p) => p.pid === pid),
      players: this.here().filter((p) => p.pid !== pid).map((p) => p.name),
    }
  }

  scene(token: string): string | null {
    const s = this.s
    const quiz = s?.quizzes?.[s.cur]
    if (!s || !quiz || (s.phase !== 'load' && s.phase !== 'play' && s.phase !== 'reveal')) return null
    return sceneKey(quiz, token, s.phase)
  }

  async fetch(req: Request): Promise<Response> {
    const s = this.s
    if (!s) return new Response('Sala não existe', { status: 404 })
    const url = new URL(req.url)
    const pid = url.searchParams.get('pid') ?? ''
    const name = (url.searchParams.get('name') ?? '').trim().slice(0, 16) || 'Alguém'
    const tv = url.searchParams.get('tv') === '1'
    // Which page is calling, and its how manieth attempt: a phone waking up may open two at once.
    const tab = (url.searchParams.get('tab') ?? '').slice(0, 40)
    const nth = Number(url.searchParams.get('nth')) || 0
    if (!tv && !/^[\w-]{16,64}$/.test(pid)) return new Response('pid inválido', { status: 400 })

    const [client, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket]
    let player = s.players.find((p) => p.pid === pid)
    const refusal = s.solo && (tv || pid !== s.creator)
      ? 'Essa partida é solo.'
      : !tv && !player && pid !== s.creator && this.here().length >= MAX_PLAYERS
        ? 'A sala está cheia.'
        : null
    if (refusal) {
      server.accept()
      server.close(4003, refusal)
      return new Response(null, { status: 101, webSocket: client })
    }
    if (tv) {
      this.ctx.acceptWebSocket(server, [TV])
      const on = new Set(this.here().map((p) => p.n))
      this.send(server, { t: 'state', s: this.snapshot(null, on, this.host(), this.speaker()) })
      return new Response(null, { status: 101, webSocket: client })
    }
    const oldSockets = this.ctx.getWebSockets(pid)
    const links = oldSockets.map((old) => ({ old, link: old.deserializeAttachment() as { tab: string; nth: number } | null }))
    if (tab && links.some(({ old, link }) => old.readyState === WebSocket.OPEN && link?.tab === tab && link.nth > nth)) {
      server.accept()
      server.close(4002, 'Já reconectado')
      return new Response(null, { status: 101, webSocket: client })
    }
    for (const { old, link } of links) old.close(tab && link?.tab === tab ? 4002 : 4001, 'Aberto em outra aba')
    this.ctx.acceptWebSocket(server, [pid])
    server.serializeAttachment({ tab, nth })
    const news = !player || !!player.gone
    if (player) Object.assign(player, { name, gone: false, hidden: false, awayAt: null })
    else {
      // People who left without a playlist free their seat.
      if (s.phase === 'lobby') {
        const on = this.here()
        s.players = s.players.filter((p) => on.includes(p) || this.awaited(p) || p.pid === s.creator || s.lists.some((l) => l.owner === p.n))
      }
      // The creator's playlists are stored under owner 1 before anyone connects.
      const taken = new Set([1, ...s.players.map((p) => p.n)])
      let n = 1
      if (pid !== s.creator) while (taken.has(n)) n++
      player = { n, pid, name, score: 0, streak: 0, hits: 0, ready: false, lives: LIVES, outAt: null }
      // Whoever arrives mid-game plays along, except in survival.
      if (s.phase !== 'lobby' && MODES[s.settings.mode].rule === 'lives') Object.assign(player, { lives: 0, outAt: -1 })
      if (s.phase !== 'lobby' && MODES[s.settings.mode].rule === 'coop' && s.players[0]) {
        player.score = s.players[0].score
        player.lives = s.players[0].lives
      }
      s.players.push(player)
      if (s.phase === 'lobby') this.unready()
    }
    this.commit()
    if (!s.solo) {
      this.send(server, { t: 'chatHistory', msgs: this.chat })
      if (news && this.here().length > 1) this.postSys(player.n, player.name, `${player.name} entrou`)
    }
    if (s.solo && s.phase === 'lobby') this.ctx.waitUntil(this.start())
    else if (s.phase === 'lobby') this.ctx.waitUntil(this.maybeStart())
    else if (s.deadline && Date.now() > s.deadline) this.ctx.waitUntil(this.resume())
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const s = this.s
    if (!s || typeof raw !== 'string' || raw.length > 32_000) return
    if (!this.allow(ws)) return ws.close(4003, 'Mensagens demais. Entre de novo.')
    let m: ClientMsg & { q?: number }
    try {
      m = JSON.parse(raw)
    } catch {
      return
    }
    if (m?.t === 'ping') return this.send(ws, { t: 'pong', c: m.c, s: Date.now() })
    if (m?.t === 'sync') {
      // A screen whose clock ran out before the alarm came: either one moves the game on.
      if (s.deadline && Date.now() > s.deadline && !this.paused()) await this.resume()
      return this.show(ws)
    }
    if (typeof m?.q === 'number') this.acks.set(ws, m.q)
    await this.handle(ws, m)
    // Refused or without effect: the screen that guessed the outcome still needs to know how things are.
    if (typeof m?.q === 'number' && (this.shown.get(ws) ?? 0) < m.q) this.show(ws)
  }

  private async handle(ws: WebSocket, m: ClientMsg) {
    const s = this.s!
    const pid = this.ctx.getTags(ws)[0]
    if (pid === TV) {
      if (s.settings.sound !== 'tv') return
      const speaker = this.speaker()
      if (m?.t === 'tvAudio' && ((m.on === true && !speaker) || (m.on === false && speaker === ws))) {
        ws.serializeAttachment(m.on)
        this.broadcast()
      }
      // Only the selected screen needs to buffer a TV-only clip. It never joins the players.
      if (m?.t === 'ready' && speaker === ws && s.phase === 'load' && m.i === s.cur && s.rounds[s.cur]?.preview && this.here().length) {
        return this.go()
      }
      return
    }
    const me = s.players.find((p) => p.pid === pid)
    if (!me) return
    switch (m?.t) {
      case 'ready':
        if (s.phase !== 'load' || m.i !== s.cur || s.loaded.includes(me.n)) return
        s.loaded.push(me.n)
        this.save()
        return this.maybeGo()
      case 'solve': {
        const r = s.quizzes?.[s.cur]
        if (!r || s.phase !== 'play' || s.cur !== m.i || r.results[me.n]) return
        const at = r.startAt + took(r, m.at)
        if (at < r.startAt || at >= r.endsAt) return
        if (!solve(r, me.n, m.choice, at)) return
        this.commit()
        return this.maybeReveal()
      }
      case 'answer':
        return this.answer(me, m.i, m.pick, m.bet, m.at)
      case 'curse':
        if (s.phase !== 'reveal' || m.i !== s.cur || s.saboteur !== me.n || s.curse === m.id || !CURSE_IDS.includes(m.id)) return
        s.curse = m.id
        return this.commit()
      case 'guess':
        return this.guess(ws, me, m.i, String(m.text ?? '').slice(0, 120), m.at)
      case 'away': {
        if (!!me.hidden === !!m.on) return
        me.hidden = !!m.on
        this.commit()
        if (!m.on && s.deadline && Date.now() > s.deadline) return this.resume()
        return
      }
      case 'heard': {
        if (!Array.isArray(m.vids)) return
        const known = new Set(s.avoid)
        const extra = m.vids.filter((v) => typeof v === 'string' && v.length <= 64 && !known.has(v)).slice(-HEARD)
        if (!extra.length) return
        // Woven together, so that nobody's memory counts as older than everyone else's.
        s.avoid = weave(s.avoid, extra).slice(-HEARD * MAX_PLAYERS)
        return this.save()
      }
      case 'bank':
        if (s.phase !== 'reveal' || m.i !== s.cur || !me.pot) return
        me.score += me.pot
        me.pot = 0
        return this.commit()
      case 'hint':
        return this.hint(me, m.i)
      case 'lobby':
        if (s.solo || me.n !== this.host() || s.phase === 'lobby' || s.phase === 'end') return
        return this.toLobby()
      case 'next':
        if (s.phase === 'reveal' && m.i === s.cur && this.skippable() && (s.solo || (me.n === this.host() && MODES[s.settings.mode].rule !== 'bank'))) return this.advance()
        return
      case 'agree':
        if (!this.editable() || s.solo || me.ready === !!m.on) return
        me.ready = !!m.on
        if (!m.on) await this.halt()
        this.commit()
        return this.maybeStart()
      case 'settings': {
        const settings = cleanSettings(s.settings, m.settings, s.solo)
        if (!this.editable() || JSON.stringify(settings) === JSON.stringify(s.settings)) return
        if (settings.sound !== 'tv') this.speaker()?.serializeAttachment(false)
        s.settings = settings
        this.unready()
        return this.commit()
      }
      case 'addList': {
        if (!this.editable()) return
        const error = await this.addList(me.n, String(m.id))
        if (error) return this.send(ws, { t: 'error', msg: error })
        this.unready()
        return this.commit()
      }
      case 'removeList':
        if (!this.editable()) return
        // Anyone may clear out the playlists of someone who left.
        if (m.owner !== me.n && this.here().some((p) => p.n === m.owner)) return
        s.lists = s.lists.filter((l) => !(l.id === m.id && l.owner === m.owner))
        this.unready()
        return this.commit()
      case 'again':
        if (s.phase === 'end' && !this.skippable()) return
        if (s.phase === 'end' && m.mode && MODE_IDS.includes(m.mode) && categoryOf(m.mode) === categoryOf(s.settings.mode)) {
          s.settings = cleanSettings(s.settings, { mode: m.mode }, s.solo)
        }
        if (s.solo && (s.phase === 'end' || s.phase === 'lobby')) return void (await this.start())
        if (s.phase !== 'end') return
        return this.toLobby()
      case 'chat':
        return this.onChat(ws, me, m.text, !!m.react)
    }
  }

  async webSocketClose(ws: WebSocket, code: number) {
    // The page says 1000 when someone really leaves. Anything else is a phone that went to sleep or lost its signal.
    await this.left(ws, code === 1000)
  }
  async webSocketError(ws: WebSocket) {
    await this.left(ws)
  }

  private async left(ws: WebSocket, goodbye = false) {
    const s = this.s
    if (!s) return
    const pid = this.ctx.getTags(ws)[0]!
    if (pid === TV) {
      if (ws.deserializeAttachment()) this.broadcast(ws)
      return
    }
    if (this.ctx.getWebSockets(pid).some((o) => o !== ws && o.readyState === WebSocket.OPEN)) return
    const p = s.players.find((p) => p.pid === pid)
    if (p) {
      p.hidden = false
      p.gone = goodbye
      p.awayAt = goodbye ? null : Date.now()
      if (goodbye) p.ready = false
      s.v = (s.v ?? 0) + 1
      this.save()
      if (s.phase === 'lobby' && !goodbye) await this.ctx.storage.setAlarm(Date.now() + AWAY_MS + 500)
    }
    this.broadcast(ws)
    if (goodbye && !s.solo && p && this.here(ws).length > 0) this.postSys(p.n, p.name, `${p.name} saiu`, ws)
    // Do not keep the others waiting for someone who left.
    if (s.phase === 'lobby') await this.maybeStart(ws, true)
    else if (s.phase === 'load') await this.maybeGo(ws)
    else if (s.phase === 'play') await this.maybeReveal(ws)
  }

  async alarm() {
    const s = this.s
    if (!s) return
    if (!this.here().length) {
      if (Date.now() - s.seen >= IDLE_MS - 5000) {
        for (const ws of this.ctx.getWebSockets(TV)) ws.close(4003, 'A sala fechou por inatividade.')
        this.s = undefined
        this.chat = []
        await this.ctx.storage.deleteAll()
      } else await this.ctx.storage.setAlarm(s.seen + IDLE_MS)
      return
    }
    if (s.deadline) return this.tick()
    await this.ctx.storage.setAlarm(Date.now() + IDLE_MS)
    if (s.phase !== 'lobby') return
    // Whoever dropped and did not come back stops holding up the others.
    const on = this.here()
    for (const p of s.players) if (!on.includes(p) && !this.awaited(p)) p.ready = false
    this.commit()
    await this.maybeStart()
  }

  private awaited(p: Player) {
    return !p.gone && !!p.awayAt && Date.now() - p.awayAt < AWAY_MS
  }

  /** Alone, the game waits while the player is in another app. */
  private paused() {
    const s = this.s!
    return s.solo && !!s.players[0]?.hidden
  }

  /** Someone is back after the clock ran out with nobody watching: a round without answers starts over. */
  private async resume() {
    const s = this.s!
    const answers = s.quizzes ? s.quizzes[s.cur]?.results : s.rounds[s.cur]?.picks
    if (s.phase === 'play' && Date.now() > s.deadline + 3000 && !Object.keys(answers ?? {}).length) return this.enter(s.cur)
    return this.tick()
  }

  // ---------- lobby

  /** Once the draw begins, what everybody agreed to is frozen. */
  private editable() {
    return this.s!.phase === 'lobby' && !this.starting
  }

  private allow(ws: WebSocket) {
    const now = Date.now()
    const b = this.budgets.get(ws) ?? { left: 30, at: now }
    b.left = Math.min(30, b.left + ((now - b.at) / 1000) * 10) - 1
    b.at = now
    this.budgets.set(ws, b)
    return b.left >= 0
  }

  private allowChat(ws: WebSocket) {
    const now = Date.now()
    const b = this.chatBudgets.get(ws) ?? { left: 5, at: now }
    b.left = Math.min(5, b.left + ((now - b.at) / 1000) * 1.25) - 1
    b.at = now
    this.chatBudgets.set(ws, b)
    return b.left >= 0
  }

  private pushChat(msg: Omit<ChatMessage, 'id' | 'at'>, gone?: WebSocket) {
    const id = (this.chat[this.chat.length - 1]?.id ?? 0) + 1
    const full: ChatMessage = { id, ...msg, at: Date.now() }
    this.chat = [...this.chat, full].slice(-MAX_CHAT)
    this.s!.seen = full.at
    this.ctx.storage.kv.put('c', this.chat)
    for (const ws of this.ctx.getWebSockets()) if (ws !== gone) this.send(ws, { t: 'chat', msg: full })
    return full
  }

  private postSys(n: number, name: string, text: string, gone?: WebSocket) {
    const last = this.chat[this.chat.length - 1]
    if (last && last.kind === 'sys' && last.n === n && last.text === text && Date.now() - last.at < 12_000) return
    this.pushChat({ n, name, text, kind: 'sys' }, gone)
  }

  private onChat(ws: WebSocket, me: Player, raw: unknown, react: boolean) {
    const s = this.s!
    if (s.solo) return
    const text = cleanChatText(raw)
    if (!text) return
    if (!this.allowChat(ws)) return this.send(ws, { t: 'error', msg: 'Calma aí, espere um segundo pra mandar outra mensagem.' })
    if (react && isReaction(text)) {
      this.pushChat({ n: me.n, name: me.name, text, kind: 'react' })
      return
    }
    const round = s.rounds[s.cur]
    const q = s.phase === 'play' ? s.quizzes?.[s.cur]?.question : undefined
    const candidates = q
      ? [...q.options, ...(q.aliases ?? [])].map((title) => ({ title, artist: '' }))
      : (s.phase === 'load' || s.phase === 'play') && round
        ? [
            { title: round.track.title, artist: round.track.artist },
            ...(round.second ? [{ title: round.second.title, artist: round.second.artist }] : []),
            ...round.options.map((o) => ({ title: o.title, artist: o.artist })),
          ]
        : []
    const { text: safe, censored } = candidates.length ? censorChat(text, candidates) : { text, censored: false }
    this.pushChat({ n: me.n, name: me.name, text: safe, ...(censored ? { censored: true } : {}) })
  }

  private async addList(owner: number, id: string): Promise<string | null> {
    const s = this.s!
    if (!/^[\w-]{12,60}$/.test(id)) return 'Playlist inválida.'
    if (s.lists.length >= MAX_LISTS) return 'A sala já tem playlists demais.'
    const has = () => s.lists.some((l) => l.id === id && l.owner === owner)
    if (has()) return null
    const sum = await this.env.PLAYLISTS.getByName(id).summary()
    if (!sum) return 'Essa playlist ainda não foi carregada.'
    if (!has()) s.lists.push({ id, title: sum.title, total: sum.total, covers: sum.covers, owner })
    return null
  }

  /** Whatever was agreed changed, so a start already being counted down is off too. */
  private unready() {
    const s = this.s!
    for (const p of s.players) p.ready = false
    if (s.phase === 'lobby' && !this.starting) void this.halt()
  }

  private async halt() {
    const s = this.s!
    if (s.phase !== 'lobby' || !s.deadline) return
    s.deadline = s.since = 0
    // Whoever dropped may still be holding up the others.
    await this.ctx.storage.setAlarm(Date.now() + (s.players.some((p) => this.awaited(p)) ? AWAY_MS + 500 : IDLE_MS))
  }

  private async toLobby() {
    const s = this.s!
    s.phase = 'lobby'
    s.rounds = []
    s.quizzes = undefined
    s.deadline = s.since = 0
    this.unready()
    await this.ctx.storage.setAlarm(Date.now() + IDLE_MS)
    return this.commit()
  }

  /** The answer and the final result belong to the whole room for a moment, whoever created it. */
  private skippable() {
    const s = this.s!
    return s.solo || Date.now() >= (s.since ?? 0) + SKIP_MS
  }

  private agreed(gone?: WebSocket) {
    const here = this.here(gone)
    return here.length > 1 && here.every((p) => p.ready) && !this.s!.players.some((p) => !here.includes(p) && this.awaited(p))
  }

  /** Counts down once everybody agreed. `again`: someone left, so those who stayed get the whole count. */
  private async maybeStart(gone?: WebSocket, again = false) {
    const s = this.s!
    if (!this.editable() || s.solo) return
    if (s.settings.sound === 'tv' && !this.speaker()) {
      this.unready()
      this.commit()
      return
    }
    if (!this.agreed(gone)) {
      if (!s.deadline) return
      await this.halt()
      return this.commit(gone)
    }
    if (s.deadline && !again) return
    await this.count(AGREED_MS)
    this.commit(gone)
  }

  private async begin() {
    const s = this.s!
    s.deadline = s.since = 0
    if (!this.agreed() || (s.settings.sound === 'tv' && !this.speaker())) {
      await this.ctx.storage.setAlarm(Date.now() + IDLE_MS)
      this.commit()
      return this.maybeStart()
    }
    const error = await this.start()
    if (!error) return
    await this.ctx.storage.setAlarm(Date.now() + IDLE_MS)
    this.unready()
    this.commit()
    this.tell(error)
  }

  private async start(): Promise<string | null> {
    if (this.starting) return null
    this.starting = true
    try {
      const error = await this.build().catch((e) => {
        console.error('build', e)
        return 'Algo falhou ao preparar a partida. Tente de novo.'
      })
      if (error && this.s!.solo) this.tell(error)
      if (!error) await this.enter(0)
      return error
    } finally {
      this.starting = false
    }
  }

  private async drawQuiz(mode: QuizId): Promise<QuizRound[]> {
    const s = this.s!
    const drawn = mode === 'geral'
      ? drawTrivia(s.settings.rounds, s.avoid)
      : await drawScenes(this.env.SCENES, mode, s.code, s.settings.rounds, s.avoid)
    if (drawn.length < s.settings.rounds) return []
    const ids = drawn.map((d) => d.id)
    s.avoid = [...s.avoid.filter((id) => !ids.includes(id)), ...ids].slice(-HEARD * MAX_PLAYERS)
    return drawn.map((d) => deal(d, stepOf(mode)))
  }

  /** Draws the whole game up front: tracks, twists and options. */
  private async build(): Promise<string | null> {
    const s = this.s!
    const modeId = s.settings.mode
    const mode: Mode = MODES[modeId]
    if (isQuiz(modeId)) {
      const quizzes = await this.drawQuiz(modeId)
      if (!quizzes.length) return 'Ainda não há conteúdo suficiente para este modo. Tente menos rodadas.'
      s.quizzes = quizzes
      s.rounds = []
      s.spares = []
      this.resetPlayers()
      return null
    }
    s.quizzes = undefined
    if (!s.lists.length) return 'Coloque pelo menos uma playlist.'
    if (mode.rule === 'duel' && !this.here().every((p) => s.lists.some((l) => l.owner === p.n)))
      return 'No Duelo de gostos cada um coloca a própria playlist. Falta a de alguém.'

    let want = mode.rule === 'lives' ? SURVIVAL_ROUNDS : s.settings.rounds
    const ids = [...new Set(s.lists.map((l) => l.id))]
    const pools = new Map(await Promise.all(ids.map(async (id) => [id, await this.env.PLAYLISTS.getByName(id).pool(want + 8)] as const)))

    // The same song can sit in several playlists; keep one entry that remembers every owner.
    const all = new Map<string, Track>()
    const groups = new Map<string, Track[]>()
    for (const l of s.lists) {
      const group = s.solo ? l.id : String(l.owner)
      if (!groups.has(group)) groups.set(group, [])
      for (const t of pools.get(l.id) ?? []) {
        const key = songKey(t.title, t.artist)
        let track = all.get(key)
        if (!track) all.set(key, (track = { ...t, key, owners: [] }))
        if (!track.owners.includes(l.owner)) track.owners.push(l.owner)
        if (!groups.get(group)!.includes(track)) groups.get(group)!.push(track)
      }
    }
    const pool = [...all.values()]
    const manyArtists = new Set(pool.map((t) => norm(t.artist))).size >= 4
    const manyCovers = new Set(pool.map((t) => t.cover)).size >= 4
    const fits = (ask: Ask) => (ask === 'artist' ? manyArtists : ask === 'cover' ? manyCovers : true)
    if (modeId === 'artista' && !manyArtists) return 'O modo Quem canta? precisa de pelo menos 4 artistas diferentes nas playlists.'
    if (modeId === 'capas' && !manyCovers) return 'O modo Qual é a capa? precisa de músicas de pelo menos 4 álbuns diferentes.'
    const titles = new Set(pool.map((t) => norm(t.title))).size
    if (modeId === 'letras' && s.settings.level === 'hard' && titles < 6)
      return 'No difícil, escolha playlists com pelo menos 6 títulos diferentes disponíveis.'
    if (titles < 4)
      return 'Achei poucas músicas com trecho nessas playlists. Coloque outra ou tente de novo em alguns segundos.'

    // Playlists take turns too, so a huge one does not drown the others.
    const turns = shuffle([...groups.values()])
    const drawn: Track[] = []
    // Two songs a round need twice as many, and the second ones go through the same draw.
    const pairs = modeId === 'mashup'
    const enough = (pairs ? want * 2 : want) + 8
    const pick = picker(pool, s.avoid)
    for (let dry = 0, turn = 0; mode.rule !== 'duel' && drawn.length < enough && dry < turns.length; turn++) {
      const group = turns[turn % turns.length]!
      // A short playlist already heard in full plays less often while another still has something new.
      if (Math.floor(turn / turns.length) % 3 && !pick.fresh(group) && turns.some(pick.fresh)) continue
      const track = pick.pick(group)
      if (track) drawn.push(track)
      dry = track ? 0 : dry + 1
    }
    if (mode.rule === 'duel') {
      const even = evenDraw(groups, pick, want)
      if (!even.length) return 'As playlists são parecidas demais pra um duelo justo. Alguém precisa colocar outra.'
      // Everything else stays at hand, to replace a song without a clip by another of the same person.
      drawn.splice(0, drawn.length, ...even, ...shuffle(pool.filter((t) => !even.includes(t))).slice(0, 60))
      want = even.length
    }
    // Deal reserve lyric rounds too. Missing lyrics can then be skipped without losing distractors.
    const count = modeId === 'letras' ? drawn.length : Math.min(want, pairs ? Math.floor(drawn.length / 2) : drawn.length)
    const seconds = pairs ? drawn.splice(count, count) : []
    s.spares = drawn.slice(count)
    const twists = twistsFor(modeId, count, mode.hard || s.settings.level === 'hard', fits)
    // Shuffled in short blocks: whose turn it is stays a surprise, and new songs still come before heard ones.
    const order: Track[] = []
    for (let at = 0; at < count; at += 6) order.push(...shuffle(drawn.slice(at, Math.min(count, at + 6))))
    s.rounds = order.map((track, i) => this.deal(track, twists[i]!, pool, partner(track, seconds), new Set(order.slice(0, i))))
    this.resetPlayers()
    return null
  }

  private resetPlayers() {
    const s = this.s!
    s.saboteur = null
    s.curse = null
    s.tries = 0
    this.preparing.clear()
    for (const p of s.players) Object.assign(p, { score: 0, streak: 0, hits: 0, lives: LIVES, outAt: null, ready: false, hints: s.settings.hints, pot: 0 })
  }

  private deal(track: Track, twist: Twist, pool: Track[], second: Track | null = null, played = new Set<Track>()): Round {
    const round: Round = {
      track, second: null, twist, options: [], correct: 0, preview: null, preview2: null, previewAt: 0,
      offset: 0, startAt: 0, endsAt: 0, curse: null, picks: {}, gains: {},
    }
    if (twist.ask === 'type') return round
    const key = (t: Track) => (twist.ask === 'cover' ? t.cover : norm(twist.ask === 'artist' ? t.artist : t.title))
    const wrong: Track[] = second ? [second] : []
    const taken = new Set([track, ...wrong].map(key))
    const artists = new Set([track, ...wrong].map((t) => norm(t.artist)))
    // Plain chance on purpose: any rotation of the wrong options would tell them from the right one.
    // Artists have equal odds, however many songs each one has in the playlist. The ones that already were
    // an answer go last, since everyone would rule them out.
    const done = new Set([...played].map((t) => norm(t.artist)))
    const over = (t: Track) => (played.has(t) ? 2 : done.has(norm(t.artist)) ? 1 : 0)
    const mixed = spread(pool).sort((a, b) => over(a) - over(b))
    const want = twist.bare ? 5 : 3
    // With the names hidden, songs by the same voice are the hardest to tell apart.
    if (twist.bare && twist.ask === 'song') {
      for (const t of mixed) {
        if (wrong.length >= 3) break
        if (norm(t.artist) !== norm(track.artist) || taken.has(key(t))) continue
        taken.add(key(t))
        wrong.push(t)
      }
    }
    // Four different artists; one only repeats when the playlists have no one else.
    for (const repeat of [false, true]) {
      for (const t of mixed) {
        if (wrong.length >= want) break
        if (taken.has(key(t)) || (!repeat && artists.has(norm(t.artist)))) continue
        taken.add(key(t))
        artists.add(norm(t.artist))
        wrong.push(t)
      }
    }
    const cards = shuffle([track, ...wrong])
    round.correct = cards.indexOf(track)
    if (twist.ask === 'pair') {
      round.second = wrong[0] ?? null
      round.correct = pairCode(round.correct, cards.indexOf(wrong[0]!))
    }
    round.options = cards.map((t) => ({
      ...(twist.ask === 'artist' ? { title: t.artist, artist: '' } : { title: t.title, artist: twist.bare ? '' : t.artist }),
      ...(((!twist.bare && twist.ask !== 'lyrics' && this.s!.settings.covers) || twist.ask === 'cover') && { cover: t.cover }),
    }))
    return round
  }

  // ---------- rounds

  /** False means a provider failed, distinct from a track without a usable clue. */
  private prepare(i: number): Promise<boolean> {
    const round = this.s!.rounds[i]
    if (round?.preview && Date.now() - round.previewAt > PREVIEW_MS) {
      round.preview = null
      this.preparing.delete(i)
    }
    if (!this.preparing.has(i)) {
      const job = this.doPrepare(i).then(
        () => true,
        (e) => {
          console.error('prepare', String(e))
          this.preparing.delete(i)
          return false
        },
      )
      this.preparing.set(i, job)
    }
    return this.preparing.get(i)!
  }

  private async doPrepare(i: number) {
    const s = this.s!
    const round = s.rounds[i]
    if (!round || round.preview) return
    if (round.twist.ask === 'lyrics') {
      round.verses ??= await findVerses(round.track, round.twist.bare)
      this.save()
      return
    }
    const load = async (r: Round) => {
      const [one, two] = await Promise.all([freshPreview(r.track.dz), r.second ? freshPreview(r.second.dz) : null])
      return one && (two || !r.second) ? { preview: one, preview2: two } : null
    }
    let clips = await load(round)
    const duel = MODES[s.settings.mode].rule === 'duel'
    const owners = String(round.track.owners)
    while (!clips) {
      const spare = s.spares.find((t) => !duel || String(t.owners) === owners)
      if (!spare) break
      const pool = [...s.rounds.map((r) => r.track), ...s.spares]
      const redone = this.deal(spare, round.twist, pool)
      const usable = round.twist.ask === 'type' || redone.options.length >= 4
      const found = usable ? await load(redone) : null
      s.spares = s.spares.filter((t) => t !== spare)
      if (!found) continue
      Object.assign(round, redone)
      clips = found
    }
    // Both links land together, so nobody starts loading half a round.
    if (clips) Object.assign(round, clips)
    round.previewAt = Date.now()
    this.save()
  }

  private async enter(i: number): Promise<void> {
    const s = this.s!
    s.phase = 'load'
    s.cur = i
    s.loaded = []
    s.since = 0
    if (s.quizzes) {
      // Scenes wait for everybody's download, as clips do.
      await this.schedule(LOAD_MS)
      return this.commit()
    }
    await this.schedule(LOAD_MS + 4000)
    const round = s.rounds[i]!
    const lyrics = round.twist.ask === 'lyrics'
    if (lyrics && !round.verses) this.commit()
    const reached = await this.prepare(i)
    if (s.phase !== 'load' || s.cur !== i || s.rounds[i] !== round) return
    if (lyrics) {
      if (!round.verses) {
        s.rounds.splice(i, 1)
        this.preparing.clear()
        if (reached && i < s.rounds.length && ++s.tries < 12) return this.enter(i)
        if (i > 0) {
          this.tell(reached ? 'Acabaram as músicas com letra disponível.' : 'O serviço de letras não respondeu.')
          return this.finish()
        }
        s.phase = 'lobby'
        s.rounds = []
        s.deadline = 0
        this.unready()
        this.commit()
        return this.tell(reached ? 'Não encontrei versos suficientes nessas músicas. Tente outra playlist.' : 'O serviço de letras não respondeu. Tente de novo daqui a pouco.')
      }
      s.tries = 0
      // The preview is optional. Resolve its URL while everyone reads, never send it before reveal.
      this.ctx.waitUntil(freshPreview(round.track.dz).then((url) => {
        if (!url || s.rounds[i] !== round || s.cur !== i) return
        round.preview = url
        round.previewAt = Date.now()
        this.save()
        if (s.phase === 'reveal') this.broadcast()
      }).catch(() => {}))
      return this.go()
    }
    if (!reached) {
      if (++s.tries < MAX_TRIES) return this.schedule(2500)
      if (i > 0) return this.finish()
      s.phase = 'lobby'
      s.rounds = []
      s.deadline = 0
      this.commit()
      return this.tell('O Deezer, de onde vêm os trechos, não respondeu. Tente de novo daqui a pouco.')
    }
    s.tries = 0
    if (!round.preview) {
      // Nothing playable left for this slot: drop it.
      s.rounds.splice(i, 1)
      this.preparing.clear()
      if (i >= s.rounds.length) return this.finish()
      return this.enter(i)
    }
    if (s.saboteur !== null && !round.curse) {
      round.curse = { by: s.saboteur, id: s.curse ?? shuffle(CURSE_IDS)[0]! }
    }
    s.saboteur = null
    s.curse = null
    await this.schedule(LOAD_MS)
    this.commit()
  }

  private async maybeGo(gone?: WebSocket) {
    const s = this.s!
    if (s.phase !== 'load' || !(s.quizzes || s.rounds[s.cur]?.preview)) return
    if (!s.quizzes && s.settings.sound === 'tv') return
    const here = this.here(gone)
    if (!here.length || !here.every((p) => s.loaded.includes(p.n))) return
    if (!s.quizzes) return this.go()
    if (s.since) return
    if (s.cur > 0) return this.schedule(300)
    await this.count(INTRO_MS)
    this.commit()
  }

  private async go() {
    const s = this.s!
    const round = s.rounds[s.cur]!
    s.phase = 'play'
    // Only what is really played counts as heard.
    const keys = [round.track, ...(round.second ? [round.second] : [])].map(keyOf)
    s.avoid = [...s.avoid.filter((v) => !keys.includes(v)), ...keys].slice(-HEARD * MAX_PLAYERS)
    round.startAt = Date.now() + (s.cur === 0 ? INTRO_MS : 900)
    round.endsAt = round.startAt + (round.twist.ask === 'type' ? s.settings.seconds + 5 : s.settings.seconds) * 1000
    // Start anywhere that still leaves enough of the 30 second clip, so a song does not always sound the same.
    const span = (round.endsAt - round.startAt) / 1000
    const after = s.settings.pause + 2
    const needs = [round.twist, ...(round.curse ? [{ ...round.twist, ...CURSES[round.curse.id].twist }] : [])].map(({ clip, rate }) =>
      // A cut round replays from the same spot on the reveal, at normal speed.
      clip ? Math.max(clip * rate, after) : (span + after) * rate,
    )
    const need = Math.max(...needs)
    round.offset = Math.round(Math.max(0, 29 - need) * Math.random() * 10) / 10
    await this.schedule(round.endsAt - Date.now() + GRACE_MS)
    this.commit()
  }

  private open(me: Player, i: number): Round | null {
    const s = this.s!
    const round = s.rounds[s.cur]
    if (s.phase !== 'play' || i !== s.cur || !round || round.picks[me.n] || me.outAt !== null) return null
    const now = Date.now()
    return now < round.startAt - 100 || now > round.endsAt + GRACE_MS ? null : round
  }

  private pick(me: Player, round: Round, choice: number, bet = 1, at?: number) {
    const s = this.s!
    const span = round.endsAt - round.startAt
    const ms = Math.min(span, Math.max(0, took(round, at)))
    const hint = round.hints?.[me.n] ? 0.5 : 1
    let value = 0
    let times = 1
    if (choice === round.correct) {
      const mode: Mode = MODES[s.settings.mode]
      value = mode.rule === 'steal' ? 500 : valueAt(ms, span, speedOf(mode, s.settings.speed), round.twist.ask)
      times = hint
      if (mode.rule === 'duel' && s.lists.some((l) => l.owner === me.n) && !round.track.owners.includes(me.n)) times *= 2
      if (mode.rule === 'bet') times *= bet
    }
    // One of the two songs is worth something too.
    else if (round.twist.ask === 'pair' && pairOf(choice).some((c) => rightOnes(round).includes(c))) {
      value = HALF_PAIR
      times = hint
    }
    let pts = Math.round((value * times) / 10) * 10
    if (MODES[s.settings.mode].rule === 'bet' && choice !== round.correct && bet > 1) pts = -stakeOf(bet, hint < 1)
    round.picks[me.n] = { i: choice, ms, pts, value, times }
    this.commit()
    return this.maybeReveal()
  }

  private async answer(me: Player, i: number, choice: number, bet?: number, at?: number) {
    const round = this.open(me, i)
    if (!round || round.twist.ask === 'type' || !Number.isInteger(choice)) return
    const chosen = round.twist.ask === 'pair' ? pairOf(choice) : [choice]
    if (chosen.some((c) => c < 0 || c >= round.options.length || round.hints?.[me.n]?.includes(c))) return
    if (chosen.length === 2 && chosen[0]! >= chosen[1]!) return
    await this.pick(me, round, choice, bet === 2 || bet === 3 ? bet : 1, at)
  }

  private hint(me: Player, i: number) {
    const s = this.s!
    const round = this.open(me, i)
    const left = me.hints ?? s.settings.hints
    if (!round || left <= 0 || round.hints?.[me.n]) return
    const wrong = round.options.map((_, o) => o).filter((o) => !rightOnes(round).includes(o))
    round.hints = { ...round.hints, [me.n]: round.verses ? [] : shuffle(wrong).slice(0, wrong.length > 3 ? 3 : round.twist.ask === 'pair' ? 1 : 2) }
    me.hints = left - 1
    this.commit()
  }

  private async guess(ws: WebSocket, me: Player, i: number, text: string, at?: number) {
    const round = this.open(me, i)
    if (!round || round.twist.ask !== 'type') return
    if (!text.trim()) return
    if (guessMatches(text, round.track.title)) await this.pick(me, round, round.correct, 1, at)
    else this.send(ws, { t: 'wrong', i })
  }

  private async maybeReveal(gone?: WebSocket) {
    const s = this.s!
    const round = s.rounds[s.cur]
    const quiz = s.quizzes?.[s.cur]
    if (s.phase !== 'play') return
    const playing = this.here(gone).filter((p) => p.outAt === null)
    if (quiz) {
      if (playing.length && playing.every((p) => quiz.results[p.n])) await this.reveal()
      return
    }
    if (!round) return
    const won = MODES[s.settings.mode].rule === 'first' && Object.values(round.picks).some((p) => p.i === round.correct)
    if (playing.length > 0 && playing.every((p) => round.picks[p.n])) return this.reveal()
    if (!won || round.closing) return
    // Someone with a slower connection may have answered before, and their answer is still on its way.
    round.closing = true
    await this.schedule(Math.min(GRACE_MS, Math.max(0, s.deadline - Date.now())))
    this.save()
  }

  private async reveal() {
    const s = this.s!
    s.phase = 'reveal'
    const quiz = s.quizzes?.[s.cur]
    if (quiz) {
      for (const p of s.players) {
        const result = quiz.results[p.n]
        p.score += result?.points ?? 0
        p.streak = result?.hit ? p.streak + 1 : 0
        if (result?.hit) p.hits++
      }
      // One more second for the rest of the scene to download.
      const rest = endQuiz(quiz)
      await this.count(Math.max(s.settings.pause, rest && rest + 1) * 1000)
      return this.commit()
    }
    const round = s.rounds[s.cur]!
    const { rule } = MODES[s.settings.mode]
    if (rule === 'first') {
      const quickest = Math.min(...Object.values(round.picks).filter((p) => p.i === round.correct).map((p) => p.ms))
      for (const [n, p] of Object.entries(round.picks)) if (p.i === round.correct && p.ms > quickest) delete round.picks[Number(n)]
    }
    const before = new Map(s.players.map((p) => [p.n, p.score]))
    const playing = s.players.filter((p) => p.outAt === null)
    const right = playing.filter((p) => round.picks[p.n]?.i === round.correct)
    for (const p of playing) {
      const won = right.includes(p)
      const pts = round.picks[p.n]?.pts ?? 0
      p.streak = won ? p.streak + 1 : 0
      if (won) p.hits++
      if (rule === 'lives' && !won && --p.lives <= 0) p.outAt = s.cur
      if (rule !== 'coop' && rule !== 'bank') p.score += pts
    }
    if (rule === 'steal' && right.length) {
      let loot = 0
      const here = this.here()
      for (const p of playing.filter((p) => !right.includes(p) && here.includes(p))) {
        const lost = Math.min(300, p.score)
        p.score -= lost
        loot += lost
      }
      // A hint halves this part too.
      const share = (p: Player) => (round.hints?.[p.n] ? 1 : 2)
      const shares = right.reduce((sum, p) => sum + share(p), 0)
      for (const p of right) p.score += Math.floor((loot * share(p)) / shares / 10) * 10
    }
    if (rule === 'coop') {
      const team = playing.filter((p) => round.picks[p.n] || this.here().includes(p))
      const sum = team.reduce((n, p) => n + (round.picks[p.n]?.pts ?? 0), 0)
      for (const p of s.players) {
        p.score += Math.round(sum / Math.max(1, team.length))
        if (!right.length) p.lives--
      }
    }
    round.gains = Object.fromEntries(s.players.map((p) => [p.n, p.score - before.get(p.n)!]))
    if (rule === 'bank') {
      for (const p of playing) {
        const pot = p.pot ?? 0
        // A hint halves the step: the pot stays instead of doubling.
        const next = !right.includes(p) ? 0 : !pot ? (round.hints?.[p.n] ? 100 : 200) : round.hints?.[p.n] ? pot : Math.min(6400, pot * 2)
        round.gains[p.n] = next - pot
        p.pot = next
      }
    }
    const i = s.cur
    if (rule === 'sabotage' && i + 1 < s.rounds.length) {
      // The one behind gets the weapon, so being quick does not snowball.
      s.saboteur = shuffle(right).sort((a, b) => a.score - b.score)[0]?.n ?? null
    }
    await this.count(s.settings.pause * 1000 + (s.saboteur !== null || (rule === 'bank' && !s.solo) ? 2000 : 0))
    this.commit()
    if (i + 1 < s.rounds.length && !this.over()) {
      await this.prepare(i + 1)
      if (s.phase === 'reveal' && s.cur === i) this.broadcast()
    }
  }

  private over() {
    const s = this.s!
    if (s.settings.mode === 'letras') return s.cur + 1 >= s.settings.rounds
    const { rule } = MODES[s.settings.mode]
    if (rule === 'coop') return (s.players[0]?.lives ?? 0) <= 0
    if (rule !== 'lives') return false
    return s.players.filter((p) => p.outAt === null).length <= (s.solo ? 0 : 1)
  }

  private async advance() {
    const s = this.s!
    if (s.phase !== 'reveal') return
    if (this.over() || s.cur + 1 >= (s.quizzes ?? s.rounds).length) await this.finish()
    else await this.enter(s.cur + 1)
  }

  private async finish() {
    const s = this.s!
    s.rounds = s.rounds.slice(0, s.cur + 1).filter((r) => r.endsAt)
    s.phase = 'end'
    s.deadline = s.since = 0
    // Whatever was still at risk when the songs ran out is safe.
    for (const p of s.players) {
      p.score += p.pot ?? 0
      p.pot = 0
    }
    if (s.solo) await this.ctx.storage.setAlarm(Date.now() + IDLE_MS)
    else await this.count(END_MS)
    this.commit()
  }

  private async tick() {
    const s = this.s!
    if (this.paused()) return void (await this.ctx.storage.setAlarm(Date.now() + IDLE_MS))
    if (Date.now() < s.deadline - 50) return void (await this.ctx.storage.setAlarm(s.deadline))
    if (s.phase === 'lobby') return this.begin()
    if (s.phase === 'end') return this.toLobby()
    const quiz = s.quizzes?.[s.cur]
    if (quiz && (s.phase === 'load' || s.phase === 'play')) {
      if (s.phase === 'load') {
        // Someone never finished loading. The others still get their time to read.
        if (s.cur === 0 && !s.since) {
          await this.count(INTRO_MS)
          return this.commit()
        }
        beginQuiz(quiz)
        s.since = 0
        s.phase = 'play'
      }
      const now = Date.now()
      if (now >= quiz.endsAt) return this.reveal()
      s.deadline = nextQuizEvent(quiz, now)
      if (s.deadline >= quiz.endsAt) s.deadline += GRACE_MS
      await this.ctx.storage.setAlarm(s.deadline)
      return this.commit()
    }
    if (s.phase === 'load') {
      const round = s.rounds[s.cur]
      if (round?.preview && Date.now() - round.previewAt < PREVIEW_MS) await this.go()
      else await this.enter(s.cur)
    } else if (s.phase === 'play') await this.reveal()
    else if (s.phase === 'reveal') await this.advance()
  }

  // ---------- plumbing

  private async schedule(ms: number) {
    this.s!.deadline = Date.now() + ms
    await this.ctx.storage.setAlarm(this.s!.deadline)
  }

  /** A deadline that every screen shows. */
  private async count(ms: number) {
    this.s!.since = Date.now()
    await this.schedule(ms)
  }

  private speaker(gone?: WebSocket) {
    if (this.s!.settings.sound !== 'tv') return
    return this.ctx.getWebSockets(TV).find((ws) => ws !== gone && ws.readyState === WebSocket.OPEN && ws.deserializeAttachment())
  }

  private here(gone?: WebSocket): Player[] {
    const on = new Set(
      this.ctx
        .getWebSockets()
        .filter((ws) => {
          const beat = this.ctx.getWebSocketAutoResponseTimestamp(ws)
          return ws !== gone && ws.readyState === WebSocket.OPEN && !(beat && Date.now() - beat.getTime() > SILENT_MS)
        })
        .map((ws) => this.ctx.getTags(ws)[0]),
    )
    return this.s!.players.filter((p) => on.has(p.pid))
  }

  private host(gone?: WebSocket) {
    const here = this.here(gone)
    const creator = this.s!.players.find((p) => p.pid === this.s!.creator)
    // A quick look at another app does not hand the room, nor its sound, to someone else.
    if (creator && (here.includes(creator) || (here.length && this.awaited(creator)))) return creator.n
    return here[0]?.n ?? 0
  }

  private save() {
    this.s!.seen = Date.now()
    this.ctx.storage.kv.put('s', this.s!)
  }
  private commit(gone?: WebSocket) {
    this.s!.v = (this.s!.v ?? 0) + 1
    this.save()
    this.broadcast(gone)
  }
  private send(ws: WebSocket, msg: ServerMsg) {
    try {
      ws.send(JSON.stringify(msg))
    } catch {
      // Socket already closing; its close event handles the rest.
    }
  }
  private tell(msg: string, gone?: WebSocket) {
    for (const ws of this.ctx.getWebSockets()) if (ws !== gone) this.send(ws, { t: 'error', msg })
  }
  /** The state as it is now, for one screen. */
  private show(ws: WebSocket) {
    const pid = this.ctx.getTags(ws)[0]
    const me = pid === TV ? null : this.s!.players.find((p) => p.pid === pid)
    if (me === undefined) return
    this.sendState(ws, this.snapshot(me, new Set(this.here().map((p) => p.n)), this.host(), this.speaker(), ws))
  }
  private sendState(ws: WebSocket, s: Snapshot) {
    this.send(ws, { t: 'state', s })
    this.shown.set(ws, s.ack ?? 0)
  }
  private broadcast(gone?: WebSocket) {
    const on = new Set(this.here(gone).map((p) => p.n))
    const host = this.host(gone)
    const speaker = this.speaker(gone)
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === gone) continue
      const pid = this.ctx.getTags(ws)[0]
      const me = pid === TV ? null : this.s!.players.find((p) => p.pid === pid)
      if (me !== undefined) this.sendState(ws, this.snapshot(me, on, host, speaker, ws))
    }
  }

  private snapshot(me: Player | null, on: Set<number>, host: number, speaker?: WebSocket, ws?: WebSocket): Snapshot {
    const s = this.s!
    const n = me?.n ?? 0
    const tvAudio = s.settings.sound !== 'tv' ? undefined : !speaker ? 'waiting' : speaker === ws ? 'here' : 'elsewhere'
    const clips = tvAudio ? tvAudio === 'here' : !!me
    const inRound = s.phase === 'load' || s.phase === 'play' || s.phase === 'reveal'
    const r = inRound ? s.rounds[s.cur] : undefined
    const quiz = s.phase === 'play' || s.phase === 'reveal' ? s.quizzes?.[s.cur] : undefined
    const next = s.phase === 'reveal' ? s.rounds[s.cur + 1] : undefined
    const now = Date.now()
    return {
      v: s.v ?? 0,
      now,
      until: s.deadline,
      since: s.since ?? 0,
      ack: ws && this.acks.get(ws),
      code: s.code,
      solo: s.solo,
      phase: s.phase,
      me: n,
      host,
      tvAudio,
      settings: s.settings,
      hints: me ? me.hints ?? s.settings.hints : 0,
      players: s.players.map((p) => ({
        n: p.n,
        name: p.name,
        on: on.has(p.n),
        away: on.has(p.n) ? !!p.hidden : this.awaited(p),
        score: p.score,
        streak: p.streak,
        hits: p.hits,
        answered: !!(r?.picks[p.n] || quiz?.results[p.n]),
        ready: p.ready,
        lives: p.lives,
        outAt: p.outAt,
        pot: p.pot ?? 0,
      })),
      lists: s.lists,
      total: s.settings.mode === 'letras' ? Math.min(s.rounds.length, s.settings.rounds) : (s.quizzes ?? s.rounds).length,
      quiz: quiz && quizView(quiz, s.cur, n, s.phase === 'reveal', s.deadline),
      scene: s.phase === 'load' && s.quizzes?.[s.cur] ? { i: s.cur, media: s.quizzes[s.cur]!.question.clues[0]!.media } : undefined,
      review: s.phase === 'end' ? s.quizzes?.map(reviewQuiz) : undefined,
      round: r && (r.preview || r.verses)
        ? {
            i: s.cur,
            preview: !clips || (r.verses && s.phase !== 'reveal') ? null : r.preview,
            verses: r.verses?.slice(0, -1),
            preview2: clips ? r.preview2 ?? null : null,
            offset: r.offset ?? 0,
            cover: s.phase === 'reveal' ? r.track.cover : null,
            cut: r.hints?.[n] ?? [],
            clue: r.hints?.[n] ? r.verses?.at(-1) ?? (r.twist.ask === 'type' ? clue(r.track) : '') : '',
            twist: r.curse && r.curse.by !== n ? { ...r.twist, ...CURSES[r.curse.id].twist } : r.twist,
            curse: r.curse,
            // Covers only: the names would be sitting in the page for anyone to read.
            options: r.twist.ask === 'cover' && s.phase !== 'reveal' ? r.options.map((o) => ({ ...o, title: '', artist: '' })) : r.options,
            startAt: r.startAt,
            endsAt: r.endsAt,
            myPick: r.picks[n]?.i ?? null,
            mates:
              me && MODES[s.settings.mode].rule === 'coop' ? Object.fromEntries(Object.entries(r.picks).map(([n, p]) => [n, p.i])) : null,
            ...(s.phase === 'reveal' && {
              answer: { correct: r.correct, song: song(r.track), second: r.second ? song(r.second) : null, gains: r.gains ?? {}, picks: r.picks, until: s.deadline, saboteur: s.saboteur, curse: s.curse },
            }),
          }
        : null,
      next: clips && next?.preview && !next.verses ? { preview: next.preview, preview2: next.preview2 ?? null } : null,
      history:
        s.phase === 'end'
          ? s.rounds.map((r) => ({ song: song(r.track), second: r.second ? song(r.second) : null, correct: r.correct, options: r.options, picks: r.picks }))
          : null,
    }
  }
}

/** "The Weeknd: B_______ L_____" */
const clue = (t: Track) => `${t.artist}: ${t.title.replace(/\p{L}+/gu, (w) => [...w][0] + '_'.repeat([...w].length - 1))}`

const song = (t: Track): Song => ({ title: t.title, artist: t.artist, cover: t.cover, vid: t.vid, key: keyOf(t), owners: t.owners })

/** How long an answer took. The player's own clock is trusted as far as a slow connection could explain. */
function took(round: { startAt: number }, at?: number) {
  const real = Date.now() - round.startAt
  return typeof at === 'number' && Number.isFinite(at) ? Math.min(real, Math.max(at, real - LAG_MS)) : real
}

/** Mixes two lists keeping the order of each, so both end at the same time. */
function weave(a: string[], b: string[]) {
  const at = (list: string[]) => list.map((id, i) => ({ id, at: (i + 1) / list.length }))
  return [...at(a), ...at(b)].sort((x, y) => x.at - y.at).map(({ id }) => id)
}
