<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { CURSE_IDS, CURSES, LIVES, MODES, twistLabel, type Mode } from '../../shared/modes.ts'
  import { speedOf, valueAt } from '../../shared/score.ts'
  import { CHAT_REACTIONS, coverUrl, pairCode, pairOf, type Snapshot } from '../../shared/types.ts'
  import { along, DRAIN, FADE } from '../lib/along.ts'
  import { isPlaying, level, onPlayState, unlock } from '../lib/audio.ts'
  import { paintBlurred } from '../lib/blur.ts'
  import type ChatType from '../lib/Chat.svelte'
  import { desktop, lite } from '../lib/device.svelte.ts'
  import FitTitle from '../lib/FitTitle.svelte'
  import { formatList, formatNum, formatSeconds } from '../lib/format.ts'
  import type { Game } from '../lib/game.svelte.ts'
  import { roundHue } from '../lib/hue.ts'
  import Icon from '../lib/Icon.svelte'
  import Volume from '../lib/Volume.svelte'
  import Who from '../lib/Who.svelte'

  let { game, snap }: { game: Game; snap: Snapshot } = $props()

  const r = $derived(snap.round!)
  const mode: Mode = $derived(MODES[snap.settings.mode])
  const playerById = $derived(new Map(snap.players.map((p) => [p.n, p])))
  const me = $derived(playerById.get(snap.me)!)
  const answer = $derived(r.answer)
  const span = $derived(r.endsAt - r.startAt)
  const started = $derived(snap.phase !== 'load' && game.now >= r.startAt)
  const countdown = $derived(snap.phase === 'play' && r.i === 0 ? Math.ceil((r.startAt - game.now) / 1000) : 0)
  const startAt = $derived(r.startAt)
  const endsAt = $derived(r.endsAt)
  const until = $derived(answer?.until ?? 0)
  const locked = $derived(r.myPick !== null)
  const speed = $derived(speedOf(mode, snap.settings.speed))
  /** When this player answered, by their own screen. The server pays by the same measure. */
  let took = $state<number | null>(null)
  const worth = $derived(mode.rule === 'steal' ? 500 : valueAt(locked && took !== null ? took : game.now - r.startAt, span, speed, r.twist.ask))
  const seconds = $derived(
    snap.phase === 'load'
      ? snap.settings.seconds + (r.twist.ask === 'type' ? 5 : 0)
      : Math.max(0, Math.min(Math.ceil(span / 1000), Math.ceil((r.endsAt - game.now) / 1000))),
  )
  const hears = $derived(game.hears(snap))
  const alive = $derived(snap.players.filter((p) => p.outAt === null).length)
  const last = $derived(r.i + 1 >= snap.total || (mode.rule === 'lives' && alive <= (snap.solo ? 0 : 1)) || (mode.rule === 'coop' && me.lives <= 0))
  const hearts = $derived(mode.rule === 'lives' || mode.rule === 'coop')
  const two = $derived(r.twist.ask === 'pair')
  const gain = $derived(answer?.gains[snap.me] ?? 0)
  const show = formatNum
  const out = $derived(me.outAt !== null && !(snap.phase === 'reveal' && me.outAt === r.i))
  const mine = $derived(answer?.picks[snap.me])
  const hit = $derived(!!answer && mine?.i === answer.correct)
  const nameOf = (n: number) => (n === snap.me ? 'você' : (playerById.get(n)?.name ?? 'alguém'))
  const names = formatList

  const missing = $derived(snap.players.filter((p) => p.on && p.outAt === null && !p.answered && p.n !== snap.me).map((p) => p.name))
  /** The sum behind the points, so that nobody has to guess where they came from. */
  const sum = $derived.by(() => {
    if (!mine?.value || mode.rule === 'bank' || out) return ''
    const parts = [`Respondeu em ${formatSeconds(mine.ms)}: ${show(mine.value)}`]
    if (mine.bonus) parts.push(`+${mine.bonus} por ${me.streak} seguidas`)
    if (mine.times === 0.5) parts.push('metade por causa da dica')
    else if (mine.times !== 1) parts.push(`× ${show(mine.times)}`)
    return parts.join(', ')
  })

  const source = $derived.by(() => {
    const owners = answer?.song.owners ?? []
    if (snap.solo || answer?.second || !owners.length || new Set(snap.lists.map((l) => l.owner)).size < 2) return ''
    if (owners.length > 1) return `${names(owners.map(nameOf)).replace(/^v/, 'V')} têm essa na playlist`
    return owners[0] === snap.me ? 'Essa é da sua playlist' : `Da playlist de ${nameOf(owners[0]!)}`
  })
  const verdict = $derived.by(() => {
    if (!answer) return ''
    if (out) return ''
    if (mode.rule === 'bank' && !hit && gain < 0) return `Perdeu ${show(-gain)} que estavam em risco`
    if (mode.rule === 'coop') return gain ? `+${show(gain)} pro time` : 'Ninguém acertou, uma vida a menos'
    if (hit) return mode.rule === 'bank' ? (me.pot ? `${show(me.pot)} em risco` : 'Guardado') : `+${show(gain)}`
    if (two && mine?.pts) return `Pegou uma das duas, +${show(gain)}`
    if (!mine) return mode.rule === 'first' ? 'Ninguém levou essa' : 'O tempo acabou'
    if (two) return `Você foi de ${pairOf(mine.i).map((i) => r.options[i]?.title).join(' e ')}`
    if (r.options.length) return `Você foi de ${r.options[mine.i]?.title}`
    return 'Não foi dessa vez'
  })
  const first = $derived(
    answer && mode.rule === 'first' ? Object.entries(answer.picks).find(([, p]) => p.i === answer.correct)?.[0] : undefined,
  )
  const ranked = $derived(snap.players.filter((p) => p.on || p.score || p.hits).sort((a, b) => b.score - a.score))

  let bet = $state(1)
  /** Cards marked so far when the round asks for two. */
  let marks = $state.raw<number[]>([])
  const marked = $derived(marks.filter((m) => !r.cut.includes(m)))
  const picked = $derived(r.myPick === null ? marked : two ? pairOf(r.myPick) : [r.myPick])
  let text = $state('')
  let shake = $state(false)
  let field = $state<HTMLInputElement>()
  let glowEl = $state<HTMLElement>()
  let sharpEl = $state<HTMLElement>()
  let ChatComp = $state.raw<typeof ChatType | null>(null)
  let chatJob: Promise<typeof ChatType> | null = null

  $effect(() => {
    if (desktop.current && !snap.solo && !ChatComp) {
      chatJob ??= import('../lib/Chat.svelte').then((m) => (ChatComp = m.default))
    }
  })

  const roundIndex = $derived(r.i)
  $effect(() => {
    void roundIndex
    bet = 1
    text = ''
    marks = []
    took = null
  })
  $effect(() => {
    if (started && r.twist.ask === 'type' && snap.phase === 'play') field?.focus()
  })
  let seen = untrack(() => game.misses)
  $effect(() => {
    if (game.misses === seen) return
    seen = game.misses
    shake = true
    const t = setTimeout(() => (shake = false), 450)
    return () => clearTimeout(t)
  })

  const blurThumb = (url: string) => (canvas: HTMLCanvasElement) =>
    paintBlurred(canvas, url, { size: 48, blur: 6, fallbackSize: 8 })
  const blurReveal = (url: string) => (canvas: HTMLCanvasElement) =>
    paintBlurred(canvas, url, { size: 64, blur: 4, fallbackSize: 12 })

  const canNext = $derived(!!answer && (snap.solo || (snap.host === snap.me && answer.saboteur === null && mode.rule !== 'bank')))
  const canHint = $derived(!game.busy('hint') && snap.phase === 'play' && !out && !locked && started && !r.cut.length && !r.clue && snap.hints > 0)

  function pick(i: number) {
    if (snap.phase !== 'play' || !started || locked || out || i >= r.options.length || r.cut.includes(i)) return
    if (two) {
      marks = marked.includes(i) ? marked.filter((m) => m !== i) : [...marked, i].slice(-2)
      if (marked.length === 2) send(pairCode(marked[0]!, marked[1]!))
      return
    }
    send(i)
  }
  function send(choice: number) {
    took = game.since(r.startAt)
    navigator.vibrate?.(12)
    game.act({ t: 'answer', i: r.i, pick: choice, bet, at: took })
  }
  const next = () => game.act({ t: 'next', i: r.i })
  const bank = () => game.act({ t: 'bank', i: r.i })
  const hint = () => game.act({ t: 'hint', i: r.i })
  const typing = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    (target.isContentEditable || target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement)

  function keys(e: KeyboardEvent) {
    if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey || e.repeat || game.exiting) return
    const key = e.key.toLowerCase()
    if (key === 't' && desktop.current && !snap.solo) {
      e.preventDefault()
      document.querySelector<HTMLInputElement>('[data-chat-input]')?.focus()
      return
    }
    const n = Number(e.key)
    if (n >= 1 && n <= r.options.length) return pick(n - 1)
    if (key === 'd' && canHint) return hint()
    const stake = ['q', 'w', 'e'].indexOf(key)
    if (stake >= 0 && mode.rule === 'bet' && !answer && !locked) return void (bet = stake + 1)
    if (key === 'g' && answer && me.pot > 0) return bank()
    // A focused button already answers to Enter on its own.
    if (canNext && (key === 'arrowright' || (key === 'enter' && !(e.target instanceof HTMLButtonElement)))) next()
  }

  // The light behind breathes with the low end of the song, driving transforms directly on GPU layers.
  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let swell = 0
    let applied = -1
    let lastSample = 0
    let target = 0
    const sampleInterval = lite.on ? 33 : 16
    const draw = (now: number) => {
      frame = 0
      if (document.hidden) return
      const active = isPlaying()
      if (active) {
        if (now - lastSample >= sampleInterval) {
          target = level()
          lastSample = now
        }
      } else {
        target = 0
      }
      swell += (target - swell) * 0.22
      if (!active && swell < 0.001) {
        swell = 0
        if (applied !== 0) {
          if (glowEl) glowEl.style.transform = ''
          if (sharpEl) sharpEl.style.transform = ''
          applied = 0
        }
        return
      }
      if (Math.abs(swell - applied) >= 0.0005) {
        if (glowEl) glowEl.style.transform = `scale(${(1 + swell * 0.35).toFixed(4)})`
        if (sharpEl) sharpEl.style.transform = `scale(${(1.08 + swell * 0.07).toFixed(4)})`
        applied = swell
      }
      frame = requestAnimationFrame(draw)
    }
    const kick = () => {
      if (!frame && !document.hidden && (isPlaying() || swell > 0.001)) {
        frame = requestAnimationFrame(draw)
      }
    }
    const offPlay = onPlayState(kick)
    document.addEventListener('visibilitychange', kick)
    kick()
    return () => {
      offPlay()
      document.removeEventListener('visibilitychange', kick)
      if (frame) cancelAnimationFrame(frame)
    }
  })
</script>

<svelte:window onkeydown={keys} />

{#snippet board()}
  <ol class="board">
    {#each ranked as p (p.n)}
      {const got = $derived(answer?.picks[p.n])}
      {const delta = $derived(answer?.gains[p.n] ?? 0)}
      <li class={{ me: p.n === snap.me, off: !p.on || p.outAt !== null }}>
        {#if answer}
          <span class={['tick', { ok: got?.i === answer.correct }]}><Icon name={got?.i === answer.correct ? 'check' : 'x'} size={18} /></span>
        {:else}
          <span class="tick done">{#if p.answered}<Icon name="check" size={18} /><span class="sr">já respondeu</span>{/if}</span>
        {/if}
        <Who n={p.n} name={p.name} off={!p.on || p.away} />
        <span class="name">{p.name}</span>
        {#if mode.rule === 'lives'}
          <span class="num">{p.outAt === -1 ? 'só olhando' : p.outAt !== null ? 'fora' : `${p.lives} ${p.lives === 1 ? 'vida' : 'vidas'}`}</span>
        {:else if mode.rule === 'bank' && p.pot}<span class="num delta">{show(p.pot)} em risco</span>
        {:else if delta && mode.rule !== 'bank'}<span class={['num delta', { minus: delta < 0 }]}>{delta > 0 ? '+' : ''}{show(delta)}</span>{/if}
        <strong class="num">{show(p.score)}</strong>
      </li>
    {/each}
  </ol>
{/snippet}

{#snippet actions()}
  {#if mode.rule === 'bank' && me.pot > 0}
    <button class="btn main" onclick={bank}>Guardar {show(me.pot)}</button>
  {/if}
  {#if canNext}
    <button class={['btn next', { main: !me.pot }]} disabled={game.busy('next')} onclick={next}>
      <i {@attach along(game, DRAIN, game.clock(), until)}></i>{last ? 'Ver resultado' : me.pot ? 'Arriscar' : 'Próxima'}<Icon name="next" size={20} />
    </button>
  {/if}
{/snippet}

<div class={['round', { reveal: !!answer, room: !snap.solo, reading: !!r.verses && !answer }]}>
  <div class="stage" aria-hidden="true">
    {#key r.i}
      <div class="art">
        <!-- Light only, unrelated to the song: any album art here would hint at the answer. -->
        <div class="glow" bind:this={glowEl} style:--hue={roundHue(r.i)}></div>
        {#if answer && r.cover}
          <div class="sharp">
            <div class="sharp-inner" bind:this={sharpEl}>
              <img
                src={coverUrl(r.cover, 500)}
                srcset={`${coverUrl(r.cover, 500)} 500w, ${coverUrl(r.cover, 1000)} 1000w`}
                sizes="(min-width: 1024px) 50vw, 100vw"
                decoding="async"
                alt=""
              />
              <canvas class="sharp-blur" width="64" height="64" {@attach blurReveal(coverUrl(r.cover, 120))}></canvas>
            </div>
          </div>
        {/if}
      </div>
    {/key}
  </div>

  <header>
    <button class="icon-btn" onclick={() => (game.exiting = true)} aria-label="Sair da partida"><Icon name="x" /></button>
    <p class="num">
      {#if mode.rule === 'lives'}Música {r.i + 1}{:else}{r.i + 1} de {snap.total}{/if}
    </p>
    {#if hearts && me.outAt !== -1}
      <span class="lives" role="img" aria-label="{me.lives} de {LIVES} vidas">
        {#each { length: LIVES } as _, i}<span class={{ gone: i >= me.lives }}><Icon name="heart" size={20} fill={i < me.lives} /></span>{/each}
      </span>
    {/if}
    <strong class="num">{show(me.score)}</strong>
    {#if !snap.solo && !desktop.current}
      <button class="icon-btn chat-btn" onclick={() => game.setChatOpen(true)} aria-label="Abrir chat da sala">
        <Icon name="chat" />
        {#if game.chatUnread > 0}<span class="dot num">{game.chatUnread > 9 ? '9+' : game.chatUnread}</span>{/if}
      </button>
    {/if}
    {#if hears}<Volume />{/if}
  </header>

  <div class="mid">
    {#if countdown > 0 && countdown <= 3}
      {#key countdown}<p class="count num" aria-live="assertive">{countdown}</p>{/key}
    {/if}
  </div>

  <main>
    {#if answer}
      <div class="song" aria-live="polite">
        {#if r.twist.ask === 'artist'}
          <FitTitle text={answer.song.artist} />
          <p class="artist">{answer.song.title}</p>
        {:else if answer.second}
          <FitTitle text={`${answer.song.title} + ${answer.second.title}`} />
          <p class="artist">{answer.song.artist} e {answer.second.artist}</p>
        {:else}
          <FitTitle text={answer.song.title} />
          <p class="artist">{answer.song.artist}</p>
        {/if}
        {#if source}<p class="source">{source}</p>{/if}
      </div>
      <div class="verdict">
        <p class={['num', { hit: hit || gain > 0 }]}>
          {#if first && Number(first) !== snap.me}{nameOf(Number(first))} levou essa{:else}{verdict}{/if}
          {#if !hit && gain < 0 && mode.rule !== 'bank'}<span class="loss">{gain}</span>{/if}
          {#if sum}<small>{sum}</small>{/if}
        </p>
        {#if desktop.current}{@render actions()}{/if}
      </div>

      {#if mode.rule === 'bank' && me.pot > 0}
        <p class="source num">{last ? 'Acabou: o que está em risco vai pro seu placar.' : `Se acertar a próxima vira ${show(Math.min(6400, me.pot * 2))}. Se errar, some.`}</p>
      {/if}
      {#if answer.saboteur === snap.me}
        <div class="curses">
          <p>A sabotagem é sua. Como os outros vão ouvir a próxima?</p>
          <div>
            {#each CURSE_IDS as id (id)}
              <button class={['btn', { main: answer.curse === id }]} aria-pressed={answer.curse === id} onclick={() => game.act({ t: 'curse', i: r.i, id })}>{CURSES[id].name}</button>
            {/each}
          </div>
        </div>
      {:else if answer.saboteur !== null}
        <p class="source">{nameOf(answer.saboteur)} está preparando a sua sabotagem</p>
      {/if}

      {#if !snap.solo && !desktop.current}
        {@render board()}
      {/if}
      {#if !desktop.current}
        <div class="thumb-bar">
          {#if !snap.solo}
            <div class="reactions" role="group" aria-label="Reagir">
              {#each CHAT_REACTIONS as emoji (emoji)}<button onclick={() => game.sendChat(emoji, true)} aria-label="Reagir com {emoji}">{emoji}</button>{/each}
            </div>
          {/if}
          {#if canNext || me.pot > 0}<div class="actions">{@render actions()}</div>
          {:else}<p class="soon"><span><i {@attach along(game, DRAIN, game.clock(), until)}></i></span>{last ? 'O resultado já vem' : 'A próxima já vem'}</p>{/if}
        </div>
      {/if}
    {:else}
      <div class="ask">
        <h1>
          {#if me.outAt === -1}A partida já começou. Você entra na próxima
          {:else if out}Você está fora, mas pode torcer
          {:else if r.curse && r.curse.by !== snap.me}{nameOf(r.curse.by)} te sabotou: {CURSES[r.curse.id].name.toLowerCase()}
          {:else if r.curse}Limpa pra você, sabotada pros outros
          {:else}{twistLabel(r.twist)}{/if}
        </h1>
        <span class="clock">
          <span class={['time num', { hurry: seconds <= 5 && started }]}>{seconds}</span>
          {#if started && !out && speed !== 'off' && (!locked || took !== null)}<small class="num">{locked ? 'valendo' : 'vale'} {show(worth)}</small>{/if}
        </span>
      </div>
      <div class="bar" role="presentation"><i {@attach along(game, DRAIN, startAt, endsAt)}></i></div>

      {#if r.verses}
        <blockquote class="verses" aria-live="polite">
          {#if started}
            {#each r.verses as line}<p dir="auto">{line}</p>{/each}
            {#if r.clue}<p class="extra" dir="auto">{r.clue}</p>{/if}
          {/if}
        </blockquote>
      {/if}

      {#if r.twist.ask === 'type'}
        {#if locked}
          <p class="wait">Acertou!</p>
        {:else}
          <form
            class={['field', { shake }]}
            onsubmit={(e) => {
              e.preventDefault()
              if (!text.trim() || out || !started) return
              took = game.since(r.startAt)
              game.act({ t: 'guess', i: r.i, text, at: took })
              text = ''
            }}
          >
            <input bind:this={field} bind:value={text} disabled={out} maxlength="120" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="Nome da música" aria-label="Nome da música" />
            <!-- Keeps the phone keyboard open between guesses. -->
            <button class="btn main" onmousedown={(e) => e.preventDefault()}>Chutar</button>
          </form>
          <p class="tip">Pode errar quantas vezes quiser. Acento e errinho de digitação não contam.</p>
        {/if}
      {:else}
        {#if mode.rule === 'bet'}
          <div class="bets" role="group" aria-label="Aposta">
            {#each [1, 2, 3] as b}
              <button aria-pressed={bet === b} disabled={locked} onclick={() => (bet = b)}>
                <b>{b === 1 ? 'Sem aposta' : b === 2 ? 'Dobro' : 'Triplo'}</b>
                <small class="num">{b === 1 ? 'erro não tira' : `erro tira ${300 * b}`}</small>
              </button>
            {/each}
          </div>
        {/if}
        <div class={['options', { waiting: !started, covers: r.twist.ask === 'cover', many: r.options.length > 4 }]}>
          {#each r.options as o, i (i)}
            <button class={['option', { chosen: picked.includes(i), cut: r.cut.includes(i) }]} disabled={!started || locked || out || r.cut.includes(i)} aria-pressed={picked.includes(i)} aria-label={r.twist.ask === 'cover' ? `Capa ${i + 1}` : undefined} onclick={() => pick(i)}>
              {#if r.twist.ask === 'cover'}
                <img src={coverUrl(o.cover!, 264)} alt="" width="264" height="264" decoding="async" />
              {:else}
                {#if o.cover}
                  {#if r.twist.muffle === 'open'}
                    <span class="thumb">
                      <img src={coverUrl(o.cover, 120)} alt="" width="52" height="52" decoding="async" />
                      <canvas class="thumb-blur" width="48" height="48" aria-hidden="true" {@attach blurThumb(coverUrl(o.cover, 120))} {@attach along(game, FADE, startAt, endsAt)}></canvas>
                    </span>
                  {:else}
                    <img src={coverUrl(o.cover, 120)} alt="" width="52" height="52" decoding="async" />
                  {/if}
                {/if}
                <kbd>{i + 1}</kbd>
                <span><b>{o.title}</b>{#if o.artist}<small>{o.artist}</small>{/if}</span>
              {/if}
              {#if r.mates}
                {const mates = $derived(snap.players.filter((p) => p.n !== snap.me && r.mates![p.n] === i))}
                {#if mates.length}<em>{mates.map((p) => p.name).join(', ')}</em>{/if}
              {/if}
            </button>
          {/each}
        </div>
      {/if}
      {#if r.clue && !r.verses}<p class="clue">{r.clue}</p>
      {:else if canHint}
        <button class="help" onclick={hint}>
          <b>{r.verses ? 'Mais um verso' : r.twist.ask === 'type' ? 'Dica: artista e iniciais' : r.options.length > 4 ? 'Dica: tirar três erradas' : two ? 'Dica: tirar uma errada' : 'Dica: tirar duas erradas'}</b>
          <span class="num">{mode.rule === 'bank' ? 'o risco não dobra' : 'vale metade'}, {snap.hints === 1 ? 'resta 1' : `restam ${snap.hints}`}</span>
        </button>
      {/if}
      {#if !snap.solo && !desktop.current}
        <div class="crowd">
          <ul aria-label="Quem já respondeu">
            {#each snap.players.filter((p) => p.on && p.outAt === null) as p (p.n)}
              <li><Who n={p.n} name={p.name} done={p.answered} off={p.away} /><span class="sr">{p.name}{p.answered ? ', respondeu' : ''}</span></li>
            {/each}
          </ul>
          {#if locked && missing.length}<p>{missing.length > 1 ? 'Faltam' : 'Falta'} {names(missing.length > 3 ? [...missing.slice(0, 2), `mais ${missing.length - 2}`] : missing)}</p>{/if}
        </div>
      {/if}
    {/if}
    {#if desktop.current}
      <p class="keys">
        {#if answer}
          {#if canNext}<span><kbd>Enter</kbd> {last ? 'ver resultado' : 'próxima'}</span>{/if}
          {#if me.pot > 0}<span><kbd>G</kbd> guardar</span>{/if}
        {:else}
          {#if r.options.length && !out}<span><kbd>1</kbd> a <kbd>{r.options.length}</kbd> responder</span>{/if}
          {#if mode.rule === 'bet' && !out}<span><kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> apostar</span>{/if}
          {#if canHint && r.options.length}<span><kbd>D</kbd> dica</span>{/if}
        {/if}
        {#if hears && (answer || r.twist.ask !== 'type')}<span><kbd>M</kbd> som</span>{/if}
        {#if !snap.solo && (answer || r.twist.ask !== 'type')}<span><kbd>T</kbd> chat</span>{/if}
      </p>
    {/if}
  </main>

  {#if desktop.current && !snap.solo}
    <aside aria-label="Placar e chat">
      <div class="standings">
        <h2>Sala {snap.code}</h2>
        {@render board()}
      </div>
      <div class="side-chat">
        {#if ChatComp}<ChatComp {game} {snap} inline compact />{/if}
      </div>
    </aside>
  {/if}

  {#if !hears && !r.verses}
    <p class="speaker"><Icon name="sound" size={18} />
      {#if snap.tvAudio === 'waiting'}Reconecte a TV ou ative o som nela
      {:else if snap.tvAudio}O som sai na TV
      {:else}O som sai no aparelho de {nameOf(snap.host)}{/if}
    </p>
  {:else if hears && game.silent && r.preview}
    <button class="btn main unmute" onclick={unlock}><Icon name="sound" />Toque para ouvir</button>
  {/if}
</div>

<style>
  .round {
    position: relative;
    display: grid;
    grid-template-rows: auto minmax(6svh, 1fr) auto;
    min-height: 100svh;
  }
  .reveal {
    grid-template-rows: auto minmax(20svh, 1fr) auto;
  }
  .stage {
    position: absolute;
    inset: 0 0 auto;
    height: min(100vw, 66svh);
    overflow: hidden;
    mask-image: linear-gradient(#000 50%, transparent);
    z-index: -1;
  }
  .art {
    position: absolute;
    inset: 0;
    animation: arrive 0.9s var(--ease);
  }
  @keyframes arrive {
    from {
      opacity: 0;
    }
  }
  .glow {
    position: absolute;
    inset: -12%;
    background:
      radial-gradient(45% 50% at 30% 35%, oklch(0.62 0.19 var(--hue)), transparent),
      radial-gradient(50% 45% at 75% 55%, oklch(0.55 0.17 calc(var(--hue) + 70)), transparent),
      radial-gradient(60% 50% at 50% 85%, oklch(0.5 0.16 calc(var(--hue) - 60)), transparent);
    will-change: transform;
  }
  .sharp {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }
  .sharp-inner {
    position: absolute;
    inset: 0;
    transform: scale(1.08);
    will-change: transform;
  }
  .sharp-inner img,
  .sharp-blur {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .sharp-inner img {
    animation: sharpen-in 0.85s var(--ease) both;
  }
  .sharp-blur {
    animation: sharpen-veil 0.9s var(--ease) both;
    pointer-events: none;
  }
  @keyframes sharpen-in {
    from {
      opacity: 0;
    }
  }
  @keyframes sharpen-veil {
    from {
      opacity: 0.92;
    }
    to {
      opacity: 0;
    }
  }
  .stage::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(rgb(16 14 20 / 0.72), rgb(16 14 20 / 0.6) 56px, transparent 140px, transparent 45%, rgb(16 14 20 / 0.55));
  }
  header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: max(8px, env(safe-area-inset-top)) calc(var(--pad) - 10px) 0;
    font-weight: 650;
  }
  header strong {
    margin-left: auto;
    font-size: 1.25rem;
    font-weight: 800;
  }
  .chat-btn {
    position: relative;
  }
  .chat-btn .dot {
    position: absolute;
    top: 3px;
    right: 2px;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 99px;
    background: #fff;
    color: var(--ink);
    font-size: 0.7rem;
    font-weight: 800;
    line-height: 18px;
    text-align: center;
  }
  .lives {
    display: flex;
    gap: 2px;
  }
  .lives .gone {
    opacity: 0.4;
  }
  .mid {
    display: grid;
    place-items: center;
  }
  .verses {
    margin: 0 auto clamp(16px, 3svh, 32px);
    min-height: 3lh;
    max-width: 52ch;
    font-size: clamp(1.125rem, 4.9cqi, 2rem);
    line-height: 1.35;
    font-weight: 650;
    text-align: center;
    text-wrap: balance;
    overflow-wrap: anywhere;
    text-shadow: 0 2px 14px rgb(16 14 20 / 0.55);
  }
  .extra {
    color: var(--right);
  }
  @media (max-width: 1023px) {
    .reading {
      grid-template-rows: auto 1fr;
    }
    .reading .mid, .reading main {
      grid-area: 2 / 1;
      align-self: center;
    }
    .reading .mid {
      pointer-events: none;
      z-index: 1;
    }
    .reading main {
      padding-top: 16px;
    }
    .reading .option {
      min-height: 48px;
      padding-block: 7px;
    }
  }
  .count {
    font-size: 9rem;
    font-weight: 900;
    font-stretch: 125%;
    line-height: 1;
    text-shadow: 0 6px 28px rgb(16 14 20 / 0.55);
    will-change: transform, opacity;
    animation: beat 0.9s var(--ease) both;
  }
  @keyframes beat {
    from {
      transform: scale(1.42);
      opacity: 0;
    }
  }
  main {
    container-type: inline-size;
    width: 100%;
    max-width: 680px;
    margin: 0 auto;
    padding: 0 var(--pad) max(24px, env(safe-area-inset-bottom));
  }
  /* Long scoreboards push the title up over the bare cover, so it brings its own shade along. */
  .reveal main {
    max-width: none;
    padding-top: 72px;
    background: linear-gradient(transparent, rgb(16 14 20 / 0.66) 96px, rgb(16 14 20 / 0.5));
  }
  .reveal main > :global(*) {
    max-width: 632px;
    margin-inline: auto;
  }
  .ask {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
  }
  .ask h1 {
    font-size: 1.5rem;
    font-weight: 780;
    line-height: 1.12;
    letter-spacing: -0.02em;
    text-wrap: balance;
    text-shadow: 0 1px 14px rgb(16 14 20 / 0.6);
  }
  .time {
    font-size: 2.75rem;
    font-weight: 850;
    line-height: 0.85;
    letter-spacing: -0.03em;
    text-shadow: 0 1px 14px rgb(16 14 20 / 0.6);
  }
  .hurry {
    color: var(--wrong);
  }
  .bar {
    height: 5px;
    margin: 14px 0 16px;
    border-radius: 3px;
    background: rgb(255 255 255 / 0.25);
    overflow: hidden;
  }
  .bar i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: #fff;
    transform-origin: left;
    will-change: transform;
  }
  .clock {
    flex: none;
    text-align: right;
  }
  .clock small {
    display: block;
    margin-top: 7px;
    color: var(--soft);
    font-size: 0.9375rem;
    font-weight: 650;
    line-height: 1;
    white-space: nowrap;
  }
  .options {
    display: grid;
    gap: 9px;
    transition: opacity 0.12s;
  }
  .waiting {
    opacity: 0;
  }
  .option {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 64px;
    padding: 9px 18px;
    border-radius: 18px;
    background: rgb(16 14 20 / 0.5);
    /* The tap answers at once; only what follows may take its time. */
    transition:
      opacity 0.25s,
      transform 0.25s var(--ease);
  }
  @media (hover: hover) {
    .option:hover:not(:disabled) {
      background: rgb(16 14 20 / 0.75);
    }
  }
  .option:active:not(:disabled) {
    transform: scale(0.98);
  }
  .option:disabled:not(.chosen) {
    opacity: 0.55;
  }
  .option.chosen {
    background: #fff;
    color: var(--ink);
  }
  .option img {
    flex: none;
    margin-left: -8px;
    border-radius: 10px;
  }
  .option .thumb {
    position: relative;
    flex: none;
    width: 52px;
    height: 52px;
    margin-left: -8px;
    border-radius: 10px;
    overflow: hidden;
  }
  .option .thumb img,
  .option .thumb-blur {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    border-radius: 0;
    object-fit: cover;
  }
  .option .thumb-blur {
    will-change: opacity;
  }
  .option em {
    flex: none;
    max-width: 40%;
    padding: 4px 11px;
    border-radius: 14px;
    background: #fff;
    color: var(--ink);
    font-size: 0.875rem;
    font-style: normal;
    font-weight: 700;
    overflow-wrap: anywhere;
  }
  .option.chosen em {
    background: var(--ink);
    color: #fff;
  }
  .many {
    gap: 7px;
  }
  .many .option {
    min-height: 50px;
    padding-block: 6px;
  }
  .covers {
    grid-template-columns: 1fr 1fr;
    max-width: min(100%, 52svh);
    margin-inline: auto;
  }
  .covers.many {
    grid-template-columns: repeat(3, 1fr);
    max-width: 100%;
  }
  .covers .option {
    position: relative;
    display: block;
    padding: 0;
    background: none;
  }
  .covers .option img {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    margin: 0;
    border-radius: 16px;
    object-fit: cover;
  }
  .covers .chosen {
    outline: 4px solid #fff;
    outline-offset: 2px;
  }
  .covers em {
    position: absolute;
    right: 8px;
    bottom: 8px;
    max-width: 80%;
  }
  .option.cut {
    opacity: 0.22;
    text-decoration: line-through;
  }
  .help {
    display: flex;
    flex-wrap: wrap;
    gap: 0 10px;
    align-items: center;
    min-height: 48px;
    margin-top: 12px;
    padding: 8px 18px;
    border: 1px solid var(--line);
    border-radius: 24px;
    line-height: 1.25;
  }
  .help:active {
    background: var(--fill-up);
  }
  .help b {
    font-weight: 700;
  }
  .help span {
    color: var(--soft);
  }
  .clue {
    margin: 14px 4px 0;
    font-size: 1.25rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    overflow-wrap: anywhere;
  }
  .option > span:not(.thumb) {
    flex: 1;
    min-width: 0;
  }
  .option b,
  .option small {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    overflow-wrap: anywhere;
  }
  .option b {
    font-size: 1.125rem;
    font-weight: 720;
    line-height: 1.18;
  }
  .option small {
    -webkit-line-clamp: 1;
    line-clamp: 1;
    font-size: 0.9375rem;
    opacity: 0.8;
  }
  .option kbd {
    display: none;
    font: inherit;
    font-weight: 700;
    opacity: 0.6;
  }
  .bets {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 4px;
    margin-bottom: 12px;
    padding: 4px;
    border-radius: 20px;
    background: rgb(16 14 20 / 0.5);
  }
  .bets button {
    min-height: 52px;
    border-radius: 16px;
    text-align: center;
    line-height: 1.2;
  }
  .bets b,
  .bets small {
    display: block;
  }
  .bets small {
    font-size: 0.8125rem;
    opacity: 0.85;
  }
  .bets button[aria-pressed='true'] {
    background: #fff;
    color: var(--ink);
  }
  .crowd {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    min-height: 36px;
    margin-top: 16px;
    color: var(--soft);
  }
  .crowd ul {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 0.875rem;
  }
  /* Phones: what comes next stays under the thumb while the rest scrolls behind. */
  .thumb-bar {
    position: sticky;
    bottom: 0;
    z-index: 2;
    display: grid;
    gap: 10px;
    margin-top: 20px;
    padding: 12px 0 max(16px, env(safe-area-inset-bottom));
  }
  .thumb-bar::before {
    content: '';
    position: absolute;
    inset: 0 calc(50% - 50vw);
    z-index: -1;
    background: rgb(16 14 20 / 0.92);
  }
  .actions {
    display: flex;
    gap: 10px;
  }
  .actions .btn {
    flex: 1;
    min-height: 58px;
    border-radius: 29px;
  }
  .next {
    position: relative;
    overflow: hidden;
  }
  /* How long until it goes on by itself. */
  .next i {
    position: absolute;
    inset: auto 0 0;
    height: 4px;
    background: currentColor;
    opacity: 0.4;
    transform-origin: left;
  }
  .soon {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 32px;
    color: var(--soft);
  }
  .soon span {
    flex: 1;
    height: 5px;
    border-radius: 3px;
    background: rgb(255 255 255 / 0.2);
    overflow: hidden;
  }
  .soon i {
    display: block;
    height: 100%;
    background: #fff;
    transform-origin: left;
  }
  .reactions {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 6px;
  }
  .reactions button {
    min-height: 48px;
    border-radius: 16px;
    background: var(--fill);
    font-size: 1.375rem;
    text-align: center;
    transition: transform 0.2s var(--ease);
  }
  .reactions button:active {
    background: rgb(255 255 255 / 0.28);
    transform: scale(0.9);
  }
  .tip,
  .wait {
    margin: 12px 4px 0;
    color: var(--soft);
  }
  .wait {
    color: #fff;
    font-size: 1.25rem;
    font-weight: 700;
  }
  .shake {
    animation: shake 0.42s;
    border-color: var(--wrong);
  }
  @keyframes shake {
    20%,
    60% {
      transform: translateX(-7px);
    }
    40%,
    80% {
      transform: translateX(7px);
    }
  }
  .song {
    text-shadow: 0 2px 24px rgb(16 14 20 / 0.55);
    animation: rise 0.7s var(--ease);
  }
  @keyframes rise {
    from {
      transform: translateY(26px);
      opacity: 0;
    }
  }
  .artist {
    margin-top: 10px;
    font-size: 1.375rem;
    font-weight: 600;
    line-height: 1.2;
  }
  .source {
    margin-top: 8px;
    color: var(--soft);
    font-size: 1.0625rem;
  }
  .verdict {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    min-height: 54px;
    margin-top: 18px;
  }
  .verdict p {
    font-size: 1.125rem;
    font-weight: 650;
    color: var(--wrong);
  }
  .verdict p.hit {
    font-size: 2rem;
    font-weight: 850;
    letter-spacing: -0.02em;
    color: var(--right);
  }
  .verdict small {
    display: block;
    margin-top: 6px;
    color: var(--soft);
    font-size: 0.9375rem;
    font-weight: 500;
    letter-spacing: 0;
    line-height: 1.35;
  }
  .loss {
    margin-left: 6px;
    font-weight: 850;
  }
  .curses {
    margin-top: 18px;
  }
  .curses p {
    margin-bottom: 12px;
    font-weight: 650;
  }
  .curses div {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .curses .btn {
    min-height: 46px;
    padding: 0 1.1em;
    font-size: 1rem;
  }
  .board {
    margin-top: 20px;
  }
  .board li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 9px 0;
    border-top: 1px solid var(--line);
  }
  .board .me .name {
    font-weight: 750;
  }
  .board .off {
    opacity: 0.6;
  }
  .board .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .board strong {
    min-width: 4.5ch;
    text-align: right;
  }
  .tick {
    color: var(--wrong);
  }
  .tick.done {
    width: 18px;
    color: #fff;
  }
  .tick.ok,
  .delta {
    color: var(--right);
  }
  .speaker {
    position: absolute;
    top: calc(56px + env(safe-area-inset-top));
    left: 0;
    right: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-weight: 600;
    text-shadow: 0 1px 10px rgb(16 14 20 / 0.8);
  }
  .minus {
    color: var(--wrong);
  }
  .unmute {
    position: fixed;
    left: 50%;
    top: 24svh;
    transform: translateX(-50%);
    z-index: 5;
  }
  @media (hover: hover) {
    .option kbd {
      display: block;
    }
  }

  /* A phone on its side has no height to spare: the answers sit two by two. */
  @media (max-width: 1023px) and (orientation: landscape) and (max-height: 520px) {
    .options:not(.covers) {
      grid-template-columns: 1fr 1fr;
    }
    .option {
      min-height: 52px;
    }
    main {
      max-width: 860px;
    }
  }
  @media (max-width: 1023px) {
    main {
      padding-bottom: max(18px, env(safe-area-inset-bottom));
    }
    .reveal main {
      padding-bottom: 0;
    }
  }

  /* Desktop: the question takes the whole table, the score sits beside it, and the reveal opens the cover. */
  @media (min-width: 1024px) {
    .round {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      grid-template-rows: auto 1fr;
    }
    .next {
      min-width: 160px;
    }
    .room {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 320px;
    }
    .stage {
      height: 100%;
      mask-image: none;
    }
    .stage::after {
      background: rgb(16 14 20 / 0.42);
    }
    .sharp {
      width: 50vw !important;
      mask-image: linear-gradient(90deg, #000 62%, transparent);
    }
    .room .sharp {
      width: calc(50vw - 100px) !important;
    }
    .reveal .stage::after {
      background: linear-gradient(rgb(16 14 20 / 0.6), transparent 16%), linear-gradient(90deg, transparent 34%, rgb(16 14 20 / 0.6) 56%);
    }
    header {
      grid-column: 1 / -1;
      gap: 16px;
      padding: 18px 28px 0;
    }
    header strong {
      font-size: 1.75rem;
    }
    .mid {
      grid-area: 2 / 1 / 3 / 3;
      z-index: 1;
      pointer-events: none;
    }
    .count {
      font-size: 14rem;
    }
    main {
      grid-area: 2 / 1 / 3 / 3;
      align-self: center;
      max-width: 1040px;
      padding: 32px 48px 56px;
    }
    .reveal main {
      grid-area: 2 / 2 / 3 / 3;
      max-width: 680px;
      margin: 0;
      padding: 32px 48px 56px 24px;
      background: none;
    }
    .ask h1 {
      font-size: 2.75rem;
    }
    .time {
      font-size: 5.5rem;
    }
    .clock small {
      margin-top: 12px;
      font-size: 1.125rem;
    }
    .bar {
      height: 6px;
      margin: 22px 0 28px;
    }
    .options {
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    .option {
      min-height: 96px;
      padding: 14px 24px;
      border-radius: 22px;
    }
    .option img {
      width: 68px;
      height: 68px;
      margin-left: -10px;
    }
    .option .thumb {
      width: 68px;
      height: 68px;
      margin-left: -10px;
    }
    .option .thumb img {
      width: 100%;
      height: 100%;
      margin-left: 0;
    }
    .option b {
      font-size: 1.3125rem;
    }
    .option small {
      font-size: 1rem;
    }
    .many .option {
      min-height: 76px;
    }
    .covers {
      grid-template-columns: repeat(4, 1fr);
      max-width: 100%;
    }
    .covers.many {
      grid-template-columns: repeat(3, 1fr);
      max-width: min(100%, 78svh);
    }
    .covers .option {
      min-height: 0;
      padding: 0;
    }
    .covers .option img {
      width: 100%;
      height: auto;
      margin: 0;
    }
    .covers .option:hover:not(:disabled) img {
      filter: brightness(1.12);
    }
    .bets {
      max-width: 560px;
      margin-bottom: 18px;
    }
    main .field {
      max-width: 640px;
    }
    .help {
      margin-top: 18px;
    }
    aside {
      grid-area: 2 / 3 / 3 / 4;
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
      max-height: calc(100svh - 104px);
      margin: 16px 28px 24px 0;
      padding: 20px;
      border-radius: 24px;
      background: rgb(16 14 20 / 0.54);
      align-self: stretch;
    }
    .standings {
      flex: none;
      max-height: 44%;
      overflow-y: auto;
      scrollbar-width: thin;
    }
    .side-chat {
      flex: 1;
      min-height: 220px;
      display: flex;
      flex-direction: column;
      padding-top: 14px;
      border-top: 1px solid var(--line);
    }
    aside .board {
      margin-top: 12px;
    }
    aside .board li {
      flex-wrap: wrap;
      gap: 2px 10px;
      padding: 9px 0;
    }
    .speaker {
      top: 26px;
      pointer-events: none;
    }
    .keys {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 22px;
      min-height: 28px;
      margin-top: 28px;
      color: var(--soft);
      font-size: 0.9375rem;
    }
    .keys kbd {
      display: inline-block;
      min-width: 26px;
      padding: 1px 7px;
      border: 1px solid var(--line);
      border-radius: 7px;
      color: #fff;
      text-align: center;
      opacity: 1;
    }
  }
</style>
