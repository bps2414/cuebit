import { isQuiz, stepOf, type Twist } from '../../shared/modes.ts'
import { SKIP_MS, type ChatMessage, type ClientMsg, type ServerMsg, type Snapshot } from '../../shared/types.ts'
import { ApiError, getRoom } from './api.ts'
import * as audio from './audio.ts'
import { dropScenes, loadScene } from './scenes.ts'
import { addHeard, loadHeard, loadQuiet, playerId, rememberMode, saveQuiet } from './store.ts'

/** What a message is about to do to the screen, shown before the server answers. */
type Guess = (s: Snapshot) => Snapshot
interface Waiting {
  q: number
  msg: ClientMsg
  at: number
  guess?: Guess
}
/** An answer given while the signal was gone is still sent when it comes back within this. */
const KEEP_MS = 20_000

const mePlus = (s: Snapshot, more: Partial<Snapshot['players'][number]>) => s.players.map((p) => (p.n === s.me ? { ...p, ...more } : p))

function guessFor(msg: ClientMsg): Guess | undefined {
  switch (msg.t) {
    case 'answer':
      return (s) =>
        s.phase === 'play' && s.round?.i === msg.i && s.round.myPick === null
          ? { ...s, round: { ...s.round, myPick: msg.pick }, players: mePlus(s, { answered: true }) }
          : s
    case 'solve':
      return (s) =>
        s.phase === 'play' && s.quiz?.i === msg.i && s.quiz.mine === undefined
          ? { ...s, quiz: { ...s.quiz, mine: msg.choice }, players: mePlus(s, { answered: true }) }
          : s
    case 'agree':
      return (s) => (s.phase === 'lobby' ? { ...s, players: mePlus(s, { ready: msg.on }) } : s)
    case 'settings':
      return (s) =>
        s.phase === 'lobby' ? { ...s, settings: { ...s.settings, ...msg.settings }, players: s.players.map((p) => ({ ...p, ready: false })) } : s
    case 'removeList':
      return (s) => ({ ...s, lists: s.lists.filter((l) => l.id !== msg.id || l.owner !== msg.owner) })
    case 'curse':
      return (s) =>
        s.round?.answer && s.round.i === msg.i ? { ...s, round: { ...s.round, answer: { ...s.round.answer, curse: msg.id } } } : s
    case 'bank':
      return (s) =>
        s.phase === 'reveal' && s.round?.i === msg.i
          ? { ...s, players: s.players.map((p) => (p.n === s.me ? { ...p, score: p.score + p.pot, pot: 0 } : p)) }
          : s
  }
}

/** Mirrors a room: the server owns the rules, this keeps the snapshot, the clock and the music in step. */
export class Game {
  snap = $state.raw<Snapshot | null>(null)
  status = $state<'connecting' | 'open' | 'lost' | 'closed'>('connecting')
  notice = $state('')
  /** Bumped on every wrong typed guess, so the field can react. */
  misses = $state(0)
  /** Server time, refreshed on exact second boundaries during a round; smoother motion runs in CSS/WAAPI. */
  now = $state(Date.now())
  silent = $state(false)
  /** Why a solo game could not start; stays until one does. */
  failed = $state('')
  closeCode = $state(0)
  /** Scene rounds: what this device was told about its sound. Nothing means only the host's plays. */
  private sound = $state<boolean | null>(loadQuiet() ? false : null)
  /** This player called the room back from the final result; the others keep reading until they want to. */
  called = false
  /** Last finished game, still readable from the lobby after a rematch was called. */
  lastEnd = $state.raw<Snapshot | null>(null)
  chat = $state.raw<ChatMessage[]>([])
  /** The player asked to leave and has not confirmed yet. */
  exiting = $state(false)
  chatOpen = $state(false)
  chatVisible = $state(false)
  chatUnread = $state(0)
  chatDraft = $state('')
  chatPeek = $state.raw<ChatMessage | null>(null)

  private ws: WebSocket | null = null
  /** Server clock minus this device's. Reactive, so animations already running fall back in step. */
  private offset = $state(0)
  /** The last state from the server, before the guesses on top of it. */
  private real: Snapshot | null = null
  private waiting = $state.raw<Waiting[]>([])
  private q = 0
  private nth = 0
  private readonly tab = crypto.randomUUID()
  private nudgeTimer = 0
  private lock: WakeLockSentinel | null = null
  private bestTrip = Infinity
  private retries = 0
  private playing = ''
  private readied = ''
  private tickTimer = 0
  private noticeTimer = 0
  private peekTimer = 0
  private retryTimer = 0
  private lastSecond = 0
  private dead = false
  private heard = 0
  private beat = 0
  private pulse = 0
  private preloadTimer = 0
  private offAudio: () => void

  constructor(
    readonly code: string,
    private readonly name: string | null,
  ) {
    this.offAudio = audio.onAudioState(() => {
      const running = audio.isRunning()
      const wasSilent = this.silent
      this.silent = !running
      this.syncSpeaker()
      if (running && wasSilent && this.playing) this.replay()
    })
    this.silent = !audio.isRunning()
    this.pulse = window.setInterval(() => audio.revive() && this.replay(), 1500)
    // Touch screens only count as a gesture when the finger leaves.
    for (const e of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(e, this.touch)
    this.connect()
    // Hidden pages get one timer a minute, which must not look like a dead connection.
    this.beat = window.setInterval(() => this.checkPulse(document.hidden ? 150_000 : 20_000), 12_000)
    document.addEventListener('visibilitychange', this.wake)
    window.addEventListener('online', this.wake)
  }

  private touch = () => {
    if (this.silent && this.name !== null) audio.unlock()
  }
  enableTvSound() {
    if (typeof AudioContext === 'undefined') return this.say('Esta TV não suporta áudio. Escolha outra saída pelo celular.')
    if (!audio.getVolume()) audio.setVolume(0.7)
    audio.unlock()
    this.syncSpeaker()
  }
  private syncSpeaker() {
    if (this.name !== null || !this.snap?.tvAudio) return
    const on = !document.hidden && audio.isRunning() && audio.getVolume() > 0
    if ((on && this.snap.tvAudio === 'waiting') || (!on && this.snap.tvAudio === 'here')) {
      this.send({ t: 'tvAudio', on })
    }
  }
  /** Starts the current song again at the point where it should be by now. */
  private replay() {
    this.playing = ''
    this.syncMusic()
  }

  /** Phones drop sockets silently when the screen locks, so silence means reconnect. */
  private checkPulse(limit: number) {
    if (this.status === 'closed' || this.ws?.readyState !== WebSocket.OPEN) return
    if (performance.now() - this.heard > limit) this.reconnect()
    else this.ws.send('hb')
  }
  private wake = () => {
    if (this.dead || this.status === 'closed') return
    this.syncSpeaker()
    this.tellAway()
    if (document.hidden) return this.syncMusic()
    void this.stayAwake()
    this.bestTrip = Infinity
    audio.wake()
    this.syncMusic()
    this.scheduleTick()
    this.retries = 0
    if (this.ws?.readyState !== WebSocket.OPEN) return this.reconnect()
    this.ask()
    this.measure(3)
  }
  /** Asks for the state as it is now. No answer means the line is dead, whatever the browser says. */
  private ask() {
    const asked = performance.now()
    this.send({ t: 'sync' })
    setTimeout(() => {
      if (this.heard < asked && !this.dead && !document.hidden) this.reconnect()
    }, 2500)
  }
  private tellAway() {
    if (this.name !== null) this.send({ t: 'away', on: document.hidden })
  }
  /** A screen that turns itself off in the middle of a game takes the player out of it. */
  private async stayAwake() {
    const want = !!this.snap && (this.snap.phase !== 'end' || this.name === null) && !document.hidden && !this.dead
    if (!want) {
      void this.lock?.release().catch(() => {})
      this.lock = null
    } else if (!this.lock || this.lock.released) {
      this.lock = (await navigator.wakeLock?.request('screen').catch(() => null)) ?? null
      if (this.dead) void this.lock?.release().catch(() => {})
    }
  }
  /** Learns how far the server's clock is, from the quickest of a few round trips. */
  private measure(times: number) {
    // Clocks drift, so an old record slowly stops being the one to beat.
    this.bestTrip += 15
    for (let i = 0; i < times; i++) setTimeout(() => this.send({ t: 'ping', c: performance.now() }), i * 180)
  }
  private reconnect() {
    clearTimeout(this.retryTimer)
    if (this.dead || this.status === 'closed') return
    const old = this.ws
    this.status = this.snap ? 'lost' : 'connecting'
    this.connect()
    old?.close()
  }

  private connect() {
    const url = new URL(`/api/rooms/${this.code}/ws`, location.href)
    url.protocol = url.protocol.replace('http', 'ws')
    if (this.name === null) url.searchParams.set('tv', '1')
    else {
      url.searchParams.set('pid', playerId)
      url.searchParams.set('name', this.name)
      url.searchParams.set('tab', this.tab)
      url.searchParams.set('nth', String(++this.nth))
    }
    const ws = new WebSocket(url)
    this.ws = ws
    ws.onopen = () => {
      if (ws !== this.ws) return
      this.status = 'open'
      this.heard = performance.now()
      this.retries = 0
      this.bestTrip = Infinity
      this.readied = ''
      // The draw skips what anyone in the room heard lately, not only whoever created it.
      if (this.name !== null) this.send({ t: 'heard', vids: loadHeard() })
      if (document.hidden) this.tellAway()
      this.waiting = this.waiting.filter((w) => performance.now() - w.at < KEEP_MS)
      for (const { q, msg } of this.waiting) ws.send(JSON.stringify({ ...msg, q }))
      this.measure(5)
    }
    ws.onmessage = (e) => {
      // A replaced connection may still have old news in the pipe.
      if (ws !== this.ws) return
      this.heard = performance.now()
      if (e.data !== 'hb') this.receive(JSON.parse(e.data))
    }
    ws.onclose = (e) => {
      if (this.dead || ws !== this.ws) return
      if (this.snap?.tvAudio === 'here') {
        this.playing = ''
        audio.stop()
        audio.hush()
      }
      this.closeCode = e.code
      if (e.code === 4001 || e.code === 4003) {
        this.status = 'closed'
        this.notice = e.reason
        audio.stop()
        return
      }
      // The seat is kept, so there is no giving up: a phone may take long to find its signal again.
      this.status = this.snap ? 'lost' : 'connecting'
      if (++this.retries % 4 === 1) void this.checkRoom()
      const pause = document.hidden ? 15_000 : Math.min(4000, 150 * 2 ** this.retries)
      this.retryTimer = window.setTimeout(() => this.connect(), pause)
    }
  }

  /** The only thing worth giving up for is a room that no longer exists. */
  private async checkRoom() {
    try {
      await getRoom(this.code)
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 404 || this.dead) return
      clearTimeout(this.retryTimer)
      this.status = 'closed'
      this.closeCode = 404
      this.notice = e.message
      audio.stop()
    }
  }

  /** Sends something that changes the room: shown right away, and sent again if the connection was down. */
  act(msg: ClientMsg, guess = guessFor(msg)) {
    if (msg.t === 'again') this.called = true
    const w: Waiting = { q: ++this.q, msg, at: performance.now(), guess }
    this.waiting = [...this.waiting.filter((o) => performance.now() - o.at < KEEP_MS), w]
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ ...msg, q: w.q }))
    else if (this.status !== 'closed' && this.ws?.readyState !== WebSocket.CONNECTING) this.wake()
    if (this.snap && guess) this.snap = guess(this.snap)
  }
  /** Whether a tap of this kind has not been dealt with yet. */
  busy(t: ClientMsg['t']) {
    return this.waiting.some((w) => w.msg.t === t)
  }
  /** Milliseconds since the round started, as this screen shows it. */
  since(startAt: number) {
    return Math.round(this.clock() - startAt)
  }

  send(msg: ClientMsg) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg))
  }

  say(text: string) {
    this.notice = text
    clearTimeout(this.noticeTimer)
    this.noticeTimer = window.setTimeout(() => (this.notice = ''), 5000)
  }

  sendChat(text: string, react = false) {
    const clean = text.replace(/\s+/g, ' ').trim()
    if (!clean) return
    this.send({ t: 'chat', text: clean, ...(react ? { react: true } : {}) })
  }

  setChatOpen(open: boolean) {
    this.chatOpen = open
    if (open) {
      this.chatUnread = 0
      this.chatPeek = null
      clearTimeout(this.peekTimer)
    }
  }

  setChatVisible(visible: boolean) {
    this.chatVisible = visible
    if (visible) {
      this.chatUnread = 0
      this.chatPeek = null
      clearTimeout(this.peekTimer)
    }
  }

  private receive(msg: ServerMsg) {
    if (msg.t === 'pong') {
      const trip = performance.now() - msg.c
      if (trip < this.bestTrip) {
        this.bestTrip = trip
        this.offset = msg.s + trip / 2 - Date.now()
        this.scheduleTick()
      }
      return
    }
    if (msg.t === 'chatHistory') {
      const byId = new Map<number, ChatMessage>()
      for (const m of msg.msgs) byId.set(m.id, m)
      for (const m of this.chat) byId.set(m.id, m)
      this.chat = [...byId.values()].sort((a, b) => a.id - b.id).slice(-80)
      return
    }
    if (msg.t === 'chat') {
      const m = msg.msg
      if (this.chat.some((x) => x.id === m.id)) return
      this.chat = [...this.chat, m].slice(-80)
      const mine = m.n === this.snap?.me
      if (m.censored && mine) this.say('Possível resposta ocultada durante a rodada.')
      if (!this.chatVisible && (!mine || m.kind === 'react') && m.kind !== 'sys') {
        if (!mine) this.chatUnread++
        this.chatPeek = m
        clearTimeout(this.peekTimer)
        this.peekTimer = window.setTimeout(() => {
          if (this.chatPeek?.id === m.id) this.chatPeek = null
        }, 3800)
      }
      return
    }
    if (msg.t === 'error') {
      if (this.snap?.solo && this.snap.phase === 'lobby') this.failed = msg.msg
      else this.say(msg.msg)
      return
    }
    if (msg.t === 'wrong') {
      this.misses++
      if (this.snap && this.hears(this.snap)) audio.sounds.wrong()
      return
    }
    const before = this.snap
    if (this.real && msg.s.v < this.real.v) return
    this.real = msg.s
    // Good enough until the first round trip is measured, and no clock of a phone can be trusted before that.
    if (this.bestTrip === Infinity) this.offset = msg.s.now - Date.now()
    const ack = msg.s.ack ?? 0
    if (this.waiting.some((w) => w.q <= ack)) this.waiting = this.waiting.filter((w) => w.q > ack)
    const s = this.waiting.reduce((to, w) => (w.guess ? w.guess(to) : to), msg.s)
    this.now = Date.now() + this.offset
    this.snap = s
    if (before?.phase !== s.phase) {
      void this.stayAwake()
      if (s.phase === 'load') this.measure(2)
    }
    this.nudge()
    this.syncSpeaker()
    if (before && this.hears(before) && !this.hears(s)) audio.hush()
    if (s.round || s.quiz) this.failed = ''
    if (this.name !== null && s.phase === 'play' && before?.phase !== 'play' && (s.quiz ?? s.round)?.i === 0) rememberMode(s.settings.mode)
    if (s.phase === 'end') {
      this.lastEnd = s
      if (before?.phase !== 'end') {
        this.chatOpen = false
        this.called = false
      }
    }
    const outAt = s.players.find((p) => p.n === s.me)?.outAt ?? null
    if (s.phase === 'reveal' && before?.phase === 'play' && this.hears(s) && (outAt === null || outAt === s.round?.i)) {
      const a = s.round?.answer
      // The shared speaker celebrates if anyone got the answer right.
      if (s.quiz) {
        const results = s.quiz.answer?.results ?? {}
        const hit = this.name === null ? Object.values(results).some((v) => v.hit) : results[s.me]?.hit
        void audio.cue(hit ? 'right' : 'wrong')
      } else if (a) {
        const hit = this.name === null
          ? Object.values(a.picks).some((pick) => pick.i === a.correct)
          : a.picks[s.me]?.i === a.correct || (a.gains[s.me] ?? 0) > 0
        if (hit) audio.sounds.right()
        else audio.sounds.wrong()
      }
    }
    if (s.phase === 'end' && before && before.phase !== 'end' && isQuiz(s.settings.mode) && this.hears(s)) void audio.cue('end')
    if (this.name !== null && s.phase === 'reveal' && before?.phase !== 'reveal' && s.round?.answer) {
      const { song, second } = s.round.answer
      addHeard([song.key, ...(second ? [second.key] : [])])
    }
    if (this.name !== null && s.quiz?.answer?.id && !before?.quiz?.answer) addHeard([s.quiz.answer.id])
    if (s.next && this.hears(s) && before?.next?.preview !== s.next.preview) {
      const urls = [s.next.preview, s.next.preview2].filter((u) => u !== null)
      // Prefetch compressed MP3 bytes only (~480 KB); PCM decoding waits for load so playback never stutters.
      clearTimeout(this.preloadTimer)
      this.preloadTimer = window.setTimeout(() => urls.forEach((u) => void audio.prefetch(u)), 800)
    }
    this.scheduleTick()
    this.syncMusic()
    this.syncScene()
  }

  /** The server moves on by itself. When its news does not come in time, ask, instead of sitting on an old screen. */
  private nudge() {
    clearTimeout(this.nudgeTimer)
    const until = this.real?.until
    if (!until) return
    this.nudgeTimer = window.setTimeout(() => {
      if (this.dead || document.hidden || this.status !== 'open') return
      this.ask()
      this.nudgeTimer = window.setTimeout(() => this.nudge(), 2500)
    }, Math.max(0, until - this.clock()) + 450)
  }

  /** Server time right now, for animations that run on their own. */
  clock() {
    return Date.now() + this.offset
  }

  /** Whole seconds until a moment of the server's clock, as of the last tick. */
  left(until: number) {
    return Math.max(0, Math.ceil((until - this.now) / 1000))
  }

  /** Whether the room has had its moment with what is on screen. The server checks the same, hence the margin. */
  skippable(s: Snapshot) {
    return s.solo || this.now >= s.since + SKIP_MS + 150
  }

  hears(s: Snapshot) {
    if (s.settings.sound === 'tv') return s.tvAudio === 'here'
    if (this.name === null) return false
    const mine = s.solo || s.host === s.me
    // Background music from every phone in the living room would be a mess, so there it is one device unless asked.
    return isQuiz(s.settings.mode) ? (this.sound ?? mine) : s.settings.sound === 'all' || mine
  }

  /** Scene rounds: turns the sound of this device on or off, whoever created the room. */
  setSound(on: boolean) {
    this.sound = on
    saveQuiet(!on)
    if (on) audio.unlock()
    else audio.hush()
    this.syncMusic()
  }

  private syncMusic() {
    const s = this.snap
    if (s && isQuiz(s.settings.mode)) return this.syncScore(s)
    const r = s?.round
    if (!s || !r?.preview) {
      if (this.name === null) this.readied = ''
      if (this.playing) audio.stop(0.8)
      this.playing = ''
      audio.keep([])
      audio.compose([])
      return
    }
    const key = `${r.i}:${r.preview}`
    const urls = [r.preview, ...(r.preview2 ? [r.preview2] : [])]
    if (s.phase === 'load') {
      if (this.playing) audio.stop(0.5)
      this.playing = ''
      if (this.readied === key) return
      this.readied = key
      audio.keep(urls)
      const ready = () => this.send({ t: 'ready', i: r.i })
      if (this.hears(s)) void audio.ready(urls, r.twist).then(ready)
      else ready()
      return
    }
    // Alone, the game waits for whoever is in another app, and so does the song.
    if (!this.hears(s) || (s.solo && document.hidden)) {
      this.readied = ''
      if (this.playing) audio.stop(0.3)
      this.playing = ''
      return
    }
    const twisted = r.twist.ask === 'lyrics' || r.twist.reverse || r.twist.rate !== 1 || r.twist.clip > 0 || r.twist.muffle !== 'none'
    this.readied = ''
    // On the reveal a distorted round plays again, now as it really sounds.
    const want = s.phase === 'reveal' && twisted ? `${key}:clean` : key
    if (this.playing === want) return
    this.playing = want
    const span = (r.endsAt - r.startAt) / 1000
    if (want === key) void this.listen(want, urls, r.twist, r.offset, () => (Date.now() + this.offset - r.startAt) / 1000, span)
    else {
      const from = Date.now()
      // What was heard backwards sits at the other end of the clip.
      const heard = (r.twist.clip || span) * r.twist.rate
      const start = r.twist.reverse ? Math.max(0, 29.5 - r.offset - heard) : r.offset
      void this.listen(want, urls, null, start, () => (Date.now() - from) / 1000, span)
    }
  }

  /** The soundtrack of the scene rounds: one piece while people gather, another that grows with each round. */
  private syncScore(s: Snapshot) {
    const hears = this.hears(s)
    const q = s.phase === 'play' ? s.quiz : undefined
    const gathering = s.phase === 'lobby' && !s.solo
    const kind = stepOf(s.settings.mode) > 5 ? 'long' : 'round'
    if (hears) {
      const i = (s.quiz ?? s.scene)?.i ?? 0
      if (gathering) audio.compose(['lobby', `${kind}0`, 'right', 'wrong'])
      else if (s.phase === 'end') audio.compose(['end'])
      else audio.compose([`${kind}${i}`, 'right', 'wrong', ...(i + 1 < s.total ? [`${kind}${i + 1}` as const] : []), 'end'])
    }
    // Nobody wants it to go on behind another app.
    const piece = !hears || document.hidden ? null : q ? (`${kind}${q.i}` as const) : gathering ? 'lobby' : null
    const want = !piece ? '' : q ? `${piece}:${q.startAt}` : piece
    if (this.playing === want) return
    this.playing = want
    if (piece) void audio.score(piece, () => (q ? (this.clock() - q.startAt) / 1000 : 0), !q)
    else audio.stop(s.phase === 'reveal' ? 0.12 : 0.5)
  }

  private syncScene() {
    if (!this.snap || !isQuiz(this.snap.settings.mode)) return
    const next = this.snap.scene
    // Rounds without a file have no address of their own to tell one game from the next.
    if (!next) return void (this.readied = '')
    const { i, media } = next
    const key = media?.url ?? `round ${i}`
    if (this.readied === key) return
    this.readied = key
    dropScenes()
    const ready = () => {
      if (this.name !== null) this.send({ t: 'ready', i })
    }
    if (!media) return ready()
    // Whoever cannot load it stays quiet: the room moves on by itself after a few seconds.
    loadScene(media.url).then(ready, () => {})
  }

  private async listen(key: string, urls: string[], twist: Twist | null, start: number, elapsed: () => number, span: number, tries = 0) {
    if ((await audio.play(urls, twist, start, elapsed, span)) || this.playing !== key || this.dead) return
    this.say(tries < 4 ? 'O trecho não carregou. Tentando de novo…' : 'Esse trecho não carregou no seu aparelho.')
    if (tries < 4) setTimeout(() => this.playing === key && !this.dead && void this.listen(key, urls, twist, start, elapsed, span, tries + 1), 900)
  }

  /** Schedules a single wake-up per second boundary while something on screen is counting; stays completely idle otherwise. */
  private scheduleTick() {
    clearTimeout(this.tickTimer)
    this.tickTimer = 0
    if (this.dead) return
    const s = this.snap
    if (!s) return
    const now = Date.now() + this.offset
    this.now = now
    const r = s.round ?? s.quiz
    if (!r || s.phase !== 'play') {
      const left = s.since ? Math.ceil((s.until - now) / 1000) : 0
      if (left !== this.lastSecond) {
        this.lastSecond = left
        if (left > 0 && left <= 3 && (s.phase === 'load' || s.phase === 'lobby') && this.hears(s)) audio.sounds.tick()
      }
      if (left <= 0) return
      const skip = s.since + SKIP_MS + 150
      const next = s.until - (left - 1) * 1000
      const at = skip > now && skip < next ? skip : next
      this.tickTimer = window.setTimeout(() => this.scheduleTick(), Math.max(16, at - now + 4))
      return
    }
    const left = Math.ceil((r.startAt - now) / 1000)
    if (left !== this.lastSecond) {
      this.lastSecond = left
      if (left > 0 && left <= 3 && r.i === 0 && this.hears(s)) audio.sounds.tick()
    }
    let nextAt = 0
    if (now < r.startAt) {
      nextAt = r.startAt - Math.max(0, left - 1) * 1000
    } else if (now < r.endsAt) {
      const sec = Math.ceil((r.endsAt - now) / 1000)
      nextAt = r.endsAt - Math.max(0, sec - 1) * 1000
    }
    if (nextAt > now) {
      this.tickTimer = window.setTimeout(() => this.scheduleTick(), Math.max(16, nextAt - now + 4))
    }
  }

  leave() {
    this.dead = true
    clearTimeout(this.tickTimer)
    clearTimeout(this.retryTimer)
    clearTimeout(this.noticeTimer)
    clearTimeout(this.peekTimer)
    clearInterval(this.beat)
    clearInterval(this.pulse)
    clearTimeout(this.preloadTimer)
    clearTimeout(this.nudgeTimer)
    void this.lock?.release().catch(() => {})
    for (const e of ['pointerdown', 'pointerup', 'keydown']) window.removeEventListener(e, this.touch)
    document.removeEventListener('visibilitychange', this.wake)
    window.removeEventListener('online', this.wake)
    this.offAudio()
    dropScenes()
    this.ws?.close(1000)
    audio.stop()
    audio.hush()
    audio.keep([])
    audio.compose([])
  }
}
