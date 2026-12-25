import { DurableObject } from 'cloudflare:workers'
import { CURSE_IDS, CURSES, LIVES, MODE_IDS, MODES, twistFor, type CurseId, type Twist } from '../shared/modes.ts'
import {
  HINTS,
  ROUND_CHOICES,
  SECOND_CHOICES,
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
import { freshPreview, guessMatches, norm } from './deezer.ts'

const MAX_PLAYERS = 12
export const MAX_LISTS = 24
/** An empty room waits a day for its people to come back. */
const IDLE_MS = 24 * 3600_000
const GRACE_MS = 350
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
}
interface Track extends Song {
  dz: number
}
interface Round {
  track: Track
  twist: Twist
  options: Option[]
  /** Options ruled out per player who asked for a hint. */
  hints?: Record<number, number[]>
  correct: number
  preview: string | null
  previewAt: number
  startAt: number
  endsAt: number
  curse: { by: number; id: CurseId } | null
  picks: Record<number, Pick>
}
interface State {
  code: string
  solo: boolean
  creator: string
  phase: Phase
  settings: Settings
  players: Player[]
  lists: PublicList[]
  rounds: Round[]
  spares: Track[]
  avoid: string[]
  cur: number
  loaded: number[]
  /** When the current phase ends on its own; 0 when nothing is scheduled. */
  deadline: number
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

const shuffle = <T>(list: T[]): T[] => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

export function cleanSettings(base: Settings, input: Partial<Settings> | undefined, solo: boolean): Settings {
  const s = { ...base }
  if (input?.mode && MODE_IDS.includes(input.mode) && (!solo || MODES[input.mode].solo)) s.mode = input.mode
  if (ROUND_CHOICES.includes(input?.rounds as number)) s.rounds = input!.rounds!
  if (SECOND_CHOICES.includes(input?.seconds as number)) s.seconds = input!.seconds!
  if (input?.sound === 'all' || input?.sound === 'host') s.sound = input.sound
  // Each player hears something different here, so one shared speaker cannot work.
  if (s.mode === 'sabotagem') s.sound = 'all'
  return s
}

export class Room extends DurableObject<Env> {
  private s = this.ctx.storage.kv.get<State>('s')
  private preparing = new Map<number, Promise<boolean>>()
  private starting = false
  private budgets = new WeakMap<WebSocket, { left: number; at: number }>()

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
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
    for (const id of input.lists) await this.addList(1, id)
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

  async fetch(req: Request): Promise<Response> {
    const s = this.s
    if (!s) return new Response('Sala não existe', { status: 404 })
    const url = new URL(req.url)
    const pid = url.searchParams.get('pid') ?? ''
    const name = (url.searchParams.get('name') ?? '').trim().slice(0, 16) || 'Alguém'
    if (!/^[\w-]{16,64}$/.test(pid)) return new Response('pid inválido', { status: 400 })

    const [client, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket]
    let player = s.players.find((p) => p.pid === pid)
    const refusal = player
      ? null
      : s.solo && pid !== s.creator
        ? 'Essa partida é solo.'
        : pid !== s.creator && this.here().length >= MAX_PLAYERS
          ? 'A sala está cheia.'
          : null
    if (refusal) {
      server.accept()
      server.close(4003, refusal)
      return new Response(null, { status: 101, webSocket: client })
    }
    for (const old of this.ctx.getWebSockets(pid)) old.close(4001, 'Aberto em outra aba')
    this.ctx.acceptWebSocket(server, [pid])
    if (player) player.name = name
    else {
      // People who left without a playlist free their seat.
      if (s.phase === 'lobby') {
        const on = this.here()
        s.players = s.players.filter((p) => on.includes(p) || p.pid === s.creator || s.lists.some((l) => l.owner === p.n))
      }
      // The creator's playlists are stored under owner 1 before anyone connects.
      const taken = new Set([1, ...s.players.map((p) => p.n)])
      let n = 1
      if (pid !== s.creator) while (taken.has(n)) n++
      player = { n, pid, name, score: 0, streak: 0, hits: 0, ready: false, lives: LIVES, outAt: null }
      // Whoever arrives mid-game plays along, except in survival.
      if (s.phase !== 'lobby' && MODES[s.settings.mode].rule === 'lives') Object.assign(player, { lives: 0, outAt: -1 })
      s.players.push(player)
      if (s.phase === 'lobby') this.unready()
    }
    this.commit()
    if (s.solo && s.phase === 'lobby') this.ctx.waitUntil(this.start())
    else if (s.deadline && Date.now() > s.deadline) this.ctx.waitUntil(this.tick())
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const s = this.s
    if (!s || typeof raw !== 'string' || raw.length > 2000) return
    if (!this.allow(ws)) return ws.close(4003, 'Mensagens demais. Entre de novo.')
    let m: ClientMsg
    try {
      m = JSON.parse(raw)
    } catch {
      return
    }
    if (m?.t === 'ping') return this.send(ws, { t: 'pong', c: m.c, s: Date.now() })
    const pid = this.ctx.getTags(ws)[0]
    const me = s.players.find((p) => p.pid === pid)
    if (!me) return
    switch (m?.t) {
      case 'ready':
        if (s.phase !== 'load' || m.i !== s.cur || s.loaded.includes(me.n)) return
        s.loaded.push(me.n)
        this.save()
        return this.maybeGo()
      case 'answer':
        return this.answer(me, m.i, m.pick, m.bet)
      case 'curse':
        if (s.phase !== 'reveal' || m.i !== s.cur || s.saboteur !== me.n || s.curse === m.id || !CURSE_IDS.includes(m.id)) return
        s.curse = m.id
        return this.commit()
      case 'guess':
        return this.guess(ws, me, m.i, String(m.text ?? '').slice(0, 120))
      case 'hint':
        return this.hint(me, m.i)
      case 'lobby':
        if (s.solo || me.n !== this.host() || s.phase === 'lobby' || s.phase === 'end') return
        s.phase = 'lobby'
        s.rounds = []
        s.deadline = 0
        this.unready()
        await this.ctx.storage.setAlarm(Date.now() + IDLE_MS)
        return this.commit()
      case 'next':
        if (s.phase === 'reveal' && m.i === s.cur && (s.solo || me.n === this.host())) return this.advance()
        return
      case 'agree':
        if (!this.editable() || s.solo || me.ready === !!m.on) return
        me.ready = !!m.on
        this.commit()
        return this.maybeStart()
      case 'settings': {
        const settings = cleanSettings(s.settings, m.settings, s.solo)
        if (!this.editable() || JSON.stringify(settings) === JSON.stringify(s.settings)) return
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
        if (s.solo && (s.phase === 'end' || s.phase === 'lobby')) return void (await this.start())
        if (s.phase !== 'end') return
        s.phase = 'lobby'
        s.rounds = []
        this.unready()
        return this.commit()
    }
  }

  async webSocketClose(ws: WebSocket) {
    await this.left(ws)
  }
  async webSocketError(ws: WebSocket) {
    await this.left(ws)
  }

  private async left(ws: WebSocket) {
    const s = this.s
    if (!s) return
    const pid = this.ctx.getTags(ws)[0]!
    if (this.ctx.getWebSockets(pid).some((o) => o !== ws && o.readyState === WebSocket.OPEN)) return
    if (s.phase === 'lobby' && !s.solo) {
      const p = s.players.find((p) => p.pid === pid)
      if (p) p.ready = false
      this.save()
    }
    this.broadcast(ws)
    // Do not keep the others waiting for someone who left.
    if (s.phase === 'lobby') await this.maybeStart(ws)
    else if (s.phase === 'load') await this.maybeGo(ws)
    else if (s.phase === 'play') await this.maybeReveal(ws)
  }

  async alarm() {
    const s = this.s
    if (!s) return
    if (!this.ctx.getWebSockets().length) {
      if (Date.now() - s.seen >= IDLE_MS - 5000) {
        this.s = undefined
        await this.ctx.storage.deleteAll()
      } else await this.ctx.storage.setAlarm(s.seen + IDLE_MS)
      return
    }
    if (s.deadline) await this.tick()
    else await this.ctx.storage.setAlarm(Date.now() + IDLE_MS)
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

  private unready() {
    for (const p of this.s!.players) p.ready = false
  }

  private async maybeStart(gone?: WebSocket) {
    if (!this.editable() || this.s!.solo) return
    const here = this.here(gone)
    if (here.length < 2 || !here.every((p) => p.ready)) return
    const error = await this.start()
    if (!error) return
    this.unready()
    this.commit()
    this.tell(error, gone)
  }

  private async start(): Promise<string | null> {
    if (this.starting) return null
    this.starting = true
    try {
      const error = await this.build().catch((e) => {
        console.error('build', e)
        return 'Algo falhou ao sortear as músicas. Tente de novo.'
      })
      if (error && this.s!.solo) this.tell(error)
      if (!error) await this.enter(0)
      return error
    } finally {
      this.starting = false
    }
  }

  /** Draws the whole game up front: tracks, twists and options. */
  private async build(): Promise<string | null> {
    const s = this.s!
    const modeId = s.settings.mode
    const mode = MODES[modeId]
    if (!s.lists.length) return 'Coloque pelo menos uma playlist.'
    if (mode.rule === 'duel' && !this.here().every((p) => s.lists.some((l) => l.owner === p.n)))
      return 'No Duelo de gostos cada um coloca a própria playlist. Falta a de alguém.'

    const want = mode.rule === 'lives' ? SURVIVAL_ROUNDS : s.settings.rounds
    const ids = [...new Set(s.lists.map((l) => l.id))]
    const pools = new Map(await Promise.all(ids.map(async (id) => [id, await this.env.PLAYLISTS.getByName(id).pool(want + 8)] as const)))

    // The same song can sit in several playlists; keep one entry that remembers every owner.
    const all = new Map<string, Track>()
    const groups = new Map<string, Track[]>()
    for (const l of s.lists) {
      const group = s.solo ? l.id : String(l.owner)
      if (!groups.has(group)) groups.set(group, [])
      for (const t of pools.get(l.id) ?? []) {
        const key = `${norm(t.title)}|${norm(t.artist)}`
        let track = all.get(key)
        if (!track) all.set(key, (track = { ...t, owners: [] }))
        if (!track.owners.includes(l.owner)) track.owners.push(l.owner)
        if (!groups.get(group)!.includes(track)) groups.get(group)!.push(track)
      }
    }
    const pool = [...all.values()]
    const manyArtists = new Set(pool.map((t) => norm(t.artist))).size >= 4
    if (modeId === 'artista' && !manyArtists) return 'O modo Quem canta? precisa de pelo menos 4 artistas diferentes nas playlists.'
    if (new Set(pool.map((t) => norm(t.title))).size < 4)
      return 'Achei poucas músicas com trecho nessas playlists. Coloque outra ou tente de novo em alguns segundos.'

    // Take turns between playlists so a huge one does not drown the others.
    const avoid = new Set(s.avoid)
    const queues = shuffle([...groups.values()]).map((g) => {
      const mixed = shuffle(g)
      return [...mixed.filter((t) => !avoid.has(t.vid)), ...mixed.filter((t) => avoid.has(t.vid))]
    })
    const drawn: Track[] = []
    const used = new Set<Track>()
    while (drawn.length < want + 8 && queues.some((q) => q.length)) {
      for (const q of queues) {
        let t = q.shift()
        while (t && used.has(t)) t = q.shift()
        if (t) {
          used.add(t)
          drawn.push(t)
        }
      }
    }
    const count = Math.min(want, drawn.length)
    s.spares = drawn.slice(count)
    s.rounds = shuffle(drawn.slice(0, count)).map((track) => this.deal(track, twistFor(modeId, manyArtists), pool))
    s.avoid = [...s.avoid, ...s.rounds.map((r) => r.track.vid)].slice(-400)
    s.saboteur = null
    s.curse = null
    s.tries = 0
    this.preparing.clear()
    for (const p of s.players) Object.assign(p, { score: 0, streak: 0, hits: 0, lives: LIVES, outAt: null, ready: false, hints: HINTS })
    return null
  }

  private deal(track: Track, twist: Twist, pool: Track[]): Round {
    const round: Round = { track, twist, options: [], correct: 0, preview: null, previewAt: 0, startAt: 0, endsAt: 0, curse: null, picks: {} }
    if (twist.ask === 'type') return round
    const key = (t: Track) => norm(twist.ask === 'artist' ? t.artist : t.title)
    const taken = new Set([key(track)])
    const wrong: Track[] = []
    const artists = new Set([norm(track.artist)])
    const mixed = shuffle(pool)
    // Four different artists; one only repeats when the playlists have no one else.
    for (const repeat of [false, true]) {
      for (const t of mixed) {
        if (wrong.length >= 3) break
        if (taken.has(key(t)) || (!repeat && artists.has(norm(t.artist)))) continue
        taken.add(key(t))
        artists.add(norm(t.artist))
        wrong.push(t)
      }
    }
    const cards = shuffle([track, ...wrong])
    round.correct = cards.indexOf(track)
    round.options = cards.map((t) => ({
      ...(twist.ask === 'artist' ? { title: t.artist, artist: '' } : { title: t.title, artist: t.artist }),
      // Where the big cover slowly comes into focus, small ones next to the names would answer it.
      ...(twist.muffle !== 'open' && { cover: t.cover }),
    }))
    return round
  }

  // ---------- rounds

  /** Resolves to false when Deezer could not be reached, so the round deserves another try. */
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
    round.preview = await freshPreview(round.track.dz)
    while (!round.preview && s.spares.length) {
      const spare = s.spares[0]!
      const preview = await freshPreview(spare.dz)
      s.spares = s.spares.filter((t) => t !== spare)
      if (!preview) continue
      const pool = [...s.rounds.map((r) => r.track), ...s.spares]
      Object.assign(round, this.deal(spare, round.twist, pool), { preview })
      if (round.twist.ask !== 'type' && round.options.length < 4) round.preview = null
    }
    round.previewAt = Date.now()
    this.save()
  }

  private async enter(i: number): Promise<void> {
    const s = this.s!
    s.phase = 'load'
    s.cur = i
    s.loaded = []
    await this.schedule(LOAD_MS + 4000)
    const round = s.rounds[i]!
    const reached = await this.prepare(i)
    if (s.phase !== 'load' || s.cur !== i || s.rounds[i] !== round) return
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
    if (s.phase !== 'load' || !s.rounds[s.cur]?.preview) return
    const here = this.here(gone)
    if (here.length && here.every((p) => s.loaded.includes(p.n))) await this.go()
  }

  private async go() {
    const s = this.s!
    const round = s.rounds[s.cur]!
    s.phase = 'play'
    round.startAt = Date.now() + (s.cur === 0 ? 3400 : 900)
    round.endsAt = round.startAt + (round.twist.ask === 'type' ? s.settings.seconds + 5 : s.settings.seconds) * 1000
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

  private pick(me: Player, round: Round, choice: number, bet = 1) {
    const s = this.s!
    const span = round.endsAt - round.startAt
    const ms = Math.min(span, Math.max(0, Date.now() - round.startAt))
    let pts = 0
    if (choice === round.correct) {
      pts = 500 + Math.round((500 * (1 - ms / span)) / 10) * 10 + Math.min(me.streak, 5) * 50
      if (MODES[s.settings.mode].rule === 'duel' && s.lists.some((l) => l.owner === me.n) && !round.track.owners.includes(me.n)) pts *= 2
      if (round.hints?.[me.n]) pts = Math.round(pts / 20) * 10
    }
    if (MODES[s.settings.mode].rule === 'bet') pts = choice === round.correct ? pts * bet : bet > 1 ? -300 * bet : 0
    round.picks[me.n] = { i: choice, ms, pts }
    this.commit()
    return this.maybeReveal()
  }

  private async answer(me: Player, i: number, choice: number, bet?: number) {
    const round = this.open(me, i)
    if (!round || round.twist.ask === 'type' || !Number.isInteger(choice) || choice < 0 || choice >= round.options.length) return
    if (round.hints?.[me.n]?.includes(choice)) return
    await this.pick(me, round, choice, bet === 2 || bet === 3 ? bet : 1)
  }

  private hint(me: Player, i: number) {
    const round = this.open(me, i)
    const left = me.hints ?? HINTS
    if (!round || left <= 0 || round.hints?.[me.n]) return
    const wrong = round.options.map((_, o) => o).filter((o) => o !== round.correct)
    round.hints = { ...round.hints, [me.n]: shuffle(wrong).slice(0, 2) }
    me.hints = left - 1
    this.commit()
  }

  private async guess(ws: WebSocket, me: Player, i: number, text: string) {
    const round = this.open(me, i)
    if (!round || round.twist.ask !== 'type') return
    if (!text.trim()) return
    if (guessMatches(text, round.track.title)) await this.pick(me, round, round.correct)
    else this.send(ws, { t: 'wrong', i })
  }

  private async maybeReveal(gone?: WebSocket) {
    const s = this.s!
    const round = s.rounds[s.cur]
    if (s.phase !== 'play' || !round) return
    const playing = this.here(gone).filter((p) => p.outAt === null)
    const won = MODES[s.settings.mode].rule === 'first' && Object.values(round.picks).some((p) => p.i === round.correct)
    if (won || (playing.length > 0 && playing.every((p) => round.picks[p.n]))) await this.reveal()
  }

  private async reveal() {
    const s = this.s!
    const round = s.rounds[s.cur]!
    const lives = MODES[s.settings.mode].rule === 'lives'
    s.phase = 'reveal'
    for (const p of s.players) {
      if (p.outAt !== null) continue
      const pick = round.picks[p.n]
      if (pick && pick.i === round.correct) {
        p.score += pick.pts
        p.hits++
        p.streak++
      } else {
        p.streak = 0
        p.score = Math.max(0, p.score + (pick?.pts ?? 0))
        if (lives && --p.lives <= 0) p.outAt = s.cur
      }
    }
    const i = s.cur
    if (MODES[s.settings.mode].rule === 'sabotage' && i + 1 < s.rounds.length) {
      const right = Object.entries(round.picks).filter(([, p]) => p.i === round.correct)
      right.sort(([, a], [, b]) => a.ms - b.ms)
      s.saboteur = right[0] ? Number(right[0][0]) : null
    }
    await this.schedule(s.solo ? 5000 : 7500)
    this.commit()
    if (i + 1 < s.rounds.length && !this.over()) {
      await this.prepare(i + 1)
      if (s.phase === 'reveal' && s.cur === i) this.broadcast()
    }
  }

  private over() {
    const s = this.s!
    if (MODES[s.settings.mode].rule !== 'lives') return false
    return s.players.filter((p) => p.outAt === null).length <= (s.solo ? 0 : 1)
  }

  private async advance() {
    const s = this.s!
    if (s.phase !== 'reveal') return
    if (this.over() || s.cur + 1 >= s.rounds.length) await this.finish()
    else await this.enter(s.cur + 1)
  }

  private async finish() {
    const s = this.s!
    s.rounds = s.rounds.slice(0, s.cur + 1).filter((r) => r.endsAt)
    s.phase = 'end'
    s.deadline = 0
    await this.ctx.storage.setAlarm(Date.now() + IDLE_MS)
    this.commit()
  }

  private async tick() {
    const s = this.s!
    if (Date.now() < s.deadline - 50) return void (await this.ctx.storage.setAlarm(s.deadline))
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
    return (here.find((p) => p.pid === this.s!.creator) ?? here[0])?.n ?? 0
  }

  private save() {
    this.s!.seen = Date.now()
    this.ctx.storage.kv.put('s', this.s!)
  }
  private commit() {
    this.save()
    this.broadcast()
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
  private broadcast(gone?: WebSocket) {
    const on = new Set(this.here(gone).map((p) => p.n))
    const host = this.host(gone)
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === gone) continue
      const me = this.s!.players.find((p) => p.pid === this.ctx.getTags(ws)[0])
      if (me) this.send(ws, { t: 'state', s: this.snapshot(me, on, host) })
    }
  }

  private snapshot(me: Player, on: Set<number>, host: number): Snapshot {
    const s = this.s!
    const inRound = s.phase === 'load' || s.phase === 'play' || s.phase === 'reveal'
    const r = inRound ? s.rounds[s.cur] : undefined
    const next = s.phase === 'reveal' ? s.rounds[s.cur + 1] : undefined
    return {
      code: s.code,
      solo: s.solo,
      phase: s.phase,
      me: me.n,
      host,
      settings: s.settings,
      hints: me.hints ?? HINTS,
      players: s.players.map((p) => ({
        n: p.n,
        name: p.name,
        on: on.has(p.n),
        score: p.score,
        streak: p.streak,
        hits: p.hits,
        answered: !!r?.picks[p.n],
        ready: p.ready,
        lives: p.lives,
        outAt: p.outAt,
      })),
      lists: s.lists,
      total: s.rounds.length,
      round: r?.preview
        ? {
            i: s.cur,
            preview: r.preview,
            cover: s.phase === 'reveal' || !r.options[0]?.cover ? r.track.cover : null,
            cut: r.hints?.[me.n] ?? [],
            clue: r.twist.ask === 'type' && r.hints?.[me.n] ? clue(r.track) : '',
            twist: r.curse && r.curse.by !== me.n ? { ...r.twist, ...CURSES[r.curse.id].twist } : r.twist,
            curse: r.curse,
            options: r.options,
            startAt: r.startAt,
            endsAt: r.endsAt,
            myPick: r.picks[me.n]?.i ?? null,
            ...(s.phase === 'reveal' && {
              answer: { correct: r.correct, song: song(r.track), picks: r.picks, until: s.deadline, saboteur: s.saboteur, curse: s.curse },
            }),
          }
        : null,
      next: next?.preview ? { preview: next.preview } : null,
      history:
        s.phase === 'end'
          ? s.rounds.map((r) => ({ song: song(r.track), correct: r.correct, options: r.options, picks: r.picks }))
          : null,
    }
  }
}

/** "The Weeknd: B_______ L_____" */
const clue = (t: Track) => `${t.artist}: ${t.title.replace(/\p{L}+/gu, (w) => [...w][0] + '_'.repeat([...w].length - 1))}`

const song = ({ title, artist, cover, vid, owners }: Track): Song => ({ title, artist, cover, vid, owners })
