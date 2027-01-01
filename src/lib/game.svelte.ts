import { isQuiz, type Twist } from '../../shared/modes.ts'
import type { ChatMessage, ClientMsg, ServerMsg, Snapshot } from '../../shared/types.ts'
import * as audio from './audio.ts'
import { dropScenes, loadScene } from './scenes.ts'
import { addHeard, loadHeard, loadQuiet, playerId, rememberMode, saveQuiet } from './store.ts'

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
  /** Last finished game, still readable from the lobby after a rematch was called. */
  lastEnd = $state.raw<Snapshot | null>(null)
  chat = $state.raw<ChatMessage[]>([])
  chatOpen = $state(false)
  chatVisible = $state(false)
  chatUnread = $state(0)
  chatDraft = $state('')
  chatPeek = $state.raw<ChatMessage | null>(null)

  private ws: WebSocket | null = null
  private offset = 0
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
    window.addEventListener('pointerdown', this.touch)
    this.connect()
    this.beat = window.setInterval(() => this.checkPulse(20_000), 12_000)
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
    if (document.hidden) return this.syncMusic()
    audio.wake()
    this.syncMusic()
    this.scheduleTick()
    this.retries = 0
    if (this.ws?.readyState !== WebSocket.OPEN) return this.reconnect()
    const asked = performance.now()
    this.ws.send('hb')
    setTimeout(() => {
      if (this.heard < asked && !this.dead) this.reconnect()
    }, 3000)
  }
  private reconnect() {
    clearTimeout(this.retryTimer)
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
    }
    const ws = new WebSocket(url)
    this.ws = ws
    ws.onopen = () => {
      this.status = 'open'
      this.heard = performance.now()
      this.retries = 0
      this.bestTrip = Infinity
      this.readied = ''
      // The draw skips what anyone in the room heard lately, not only whoever created it.
      if (this.name !== null) this.send({ t: 'heard', vids: loadHeard() })
      for (let i = 0; i < 5; i++) setTimeout(() => this.send({ t: 'ping', c: performance.now() }), i * 180)
    }
    ws.onmessage = (e) => {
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
      if (++this.retries > 8) {
        this.status = 'closed'
        this.notice = 'A conexão com a sala caiu.'
        audio.stop()
        return
      }
      this.status = this.snap ? 'lost' : 'connecting'
      this.retryTimer = window.setTimeout(() => this.connect(), Math.min(4000, 300 * 2 ** this.retries))
    }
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
      if (!this.chatVisible && !mine && m.kind !== 'sys') {
        this.chatUnread++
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
    const s = msg.s
    this.now = Date.now() + this.offset
    this.snap = s
    this.syncSpeaker()
    if (before && this.hears(before) && !this.hears(s)) audio.hush()
    if (s.round || s.quiz) this.failed = ''
    if (this.name !== null && s.phase === 'play' && before?.phase !== 'play' && (s.quiz ?? s.round)?.i === 0) rememberMode(s.settings.mode)
    if (s.phase === 'end') {
      this.lastEnd = s
      if (before?.phase !== 'end') this.chatOpen = false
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
      addHeard([song.vid, ...(second ? [second.vid] : [])])
    }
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

  /** Server time right now, for animations that run on their own. */
  clock() {
    return Date.now() + this.offset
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
    if (!this.hears(s)) {
      if (this.playing) audio.stop(0.3)
      this.playing = ''
      return
    }
    const twisted = r.twist.ask === 'lyrics' || r.twist.reverse || r.twist.rate !== 1 || r.twist.clip > 0 || r.twist.muffle !== 'none'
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
    if (hears) {
      const i = (s.quiz ?? s.scene)?.i ?? 0
      if (gathering) audio.compose(['lobby', 'round0', 'right', 'wrong'])
      else if (s.phase === 'end') audio.compose(['end'])
      else audio.compose([`round${i}`, 'right', 'wrong', ...(i + 1 < s.total ? [`round${i + 1}` as const] : []), 'end'])
    }
    // Nobody wants it to go on behind another app.
    const piece = !hears || document.hidden ? null : q ? (`round${q.i}` as const) : gathering ? 'lobby' : null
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

  /** Schedules a single wake-up per second boundary during play; stays completely idle in all other phases. */
  private scheduleTick() {
    clearTimeout(this.tickTimer)
    this.tickTimer = 0
    if (this.dead) return
    const s = this.snap
    const r = s?.round ?? s?.quiz
    if (!s || !r || s.phase !== 'play') {
      this.lastSecond = 0
      return
    }
    const now = Date.now() + this.offset
    this.now = now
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
    window.removeEventListener('pointerdown', this.touch)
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
