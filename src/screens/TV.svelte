<script lang="ts">
  import { renderSVG } from 'uqr'
  import { isQuiz, MODES, twistLabel, type Mode } from '../../shared/modes.ts'
  import { clueValueAt } from '../../shared/quiz.ts'
  import { speedOf, valueAt } from '../../shared/score.ts'
  import { coverUrl, INTRO_MS, pairOf, type ChatMessage, type Snapshot } from '../../shared/types.ts'
  import { along, FADE } from '../lib/along.ts'
  import { listName } from '../lib/api.ts'
  import { awards } from '../lib/awards.ts'
  import Board from '../lib/Board.svelte'
  import Choice from '../lib/Choice.svelte'
  import Choices from '../lib/Choices.svelte'
  import Clock from '../lib/Clock.svelte'
  import Countdown from '../lib/Countdown.svelte'
  import Crowd from '../lib/Crowd.svelte'
  import FitTitle from '../lib/FitTitle.svelte'
  import { formatList, formatNum, formatSeconds } from '../lib/format.ts'
  import type { Game } from '../lib/game.svelte.ts'
  import Hints from '../lib/Hints.svelte'
  import { stageHue } from '../lib/hue.ts'
  import Icon from '../lib/Icon.svelte'
  import Intro from '../lib/Intro.svelte'
  import { standings } from '../lib/ranking.ts'
  import { isLast, playing as stillIn, resultOf } from '../lib/results.ts'
  import Scene from '../lib/Scene.svelte'
  import { settingsLine } from '../lib/settings.ts'
  import Stage from '../lib/Stage.svelte'
  import Volume from '../lib/Volume.svelte'
  import Who from '../lib/Who.svelte'

  let { game, snap, go }: { game: Game; snap: Snapshot; go: (to: string) => void } = $props()
  const code = $derived(snap.code)
  const qr = $derived(renderSVG(`${location.origin}/s/${code}`, { border: 2, blackColor: '#100e14' }))
  const mode: Mode = $derived(MODES[snap.settings.mode])
  const r = $derived(snap.round)
  const q = $derived(snap.quiz)
  const clue = $derived(q?.clues.at(-1))
  const round = $derived(q ?? r)
  const lobby = $derived(snap.phase === 'lobby')
  const end = $derived(snap.phase === 'end')
  const reveal = $derived(snap.phase === 'reveal')
  const startAt = $derived(round?.startAt ?? 0)
  const endsAt = $derived(round?.endsAt ?? 0)
  const i = $derived(round?.i ?? snap.scene?.i ?? 0)
  const started = $derived(!!round && (reveal || (snap.phase === 'play' && game.now >= startAt)))
  const speed = $derived(speedOf(mode, snap.settings.speed))
  const worth = $derived(q ? clueValueAt(game.now - startAt, endsAt - startAt) : r && speed !== 'off' ? valueAt(game.now - startAt, endsAt - startAt, speed, r.twist.ask) : 0)

  const { ranking, tie, placeOf } = $derived(standings(snap))
  const gathered = $derived(snap.players.filter((p) => p.on || p.away))
  const first = $derived(ranking[0])
  const playing = $derived(stillIn(snap))
  const options = $derived(q ? q.options.map((title) => ({ title, artist: '', cover: undefined })) : (r?.options ?? []))
  const nameOf = (n: number) => snap.players.find((p) => p.n === n)?.name ?? 'Alguém'
  const honours = $derived(end ? awards(snap) : [])
  const lists = $derived(lobby && !isQuiz(snap.settings.mode) ? snap.lists : [])
  const podium = $derived([ranking[1], ranking[0], ranking[2]].filter((p) => p !== undefined))

  const right = $derived<number[]>(q?.answer ? [q.answer.correct] : r?.answer ? (r.answer.second ? pairOf(r.answer.correct) : [r.answer.correct]) : [])
  const voters = (i: number) => snap.players.filter((p) => resultOf(snap, p.n)?.choices.includes(i))
  const hits = $derived(reveal ? snap.players.map((p) => ({ n: p.n, ...resultOf(snap, p.n)! })).filter((x) => x.hit).sort((a, b) => a.ms - b.ms) : [])
  /** One line about how the round went, for the room to talk about. */
  const remark = $derived.by(() => {
    if (!reveal) return ''
    const quickest = hits[0]
    if (!quickest) return 'Ninguém acertou essa.'
    if (hits.length === 1 && playing.length > 1) return `Só ${nameOf(quickest.n)} acertou${quickest.ms ? `, em ${formatSeconds(quickest.ms)}` : ''}.`
    if (hits.length === playing.length && playing.length > 1) return `Todo mundo acertou. ${nameOf(quickest.n)} foi mais rápido: ${formatSeconds(quickest.ms)}.`
    return quickest.ms ? `${nameOf(quickest.n)} acertou primeiro, em ${formatSeconds(quickest.ms)}.` : ''
  })
  /** What is at stake, said before each round but the first. */
  const story = $derived.by(() => {
    const [a, b] = ranking
    if (!i || !a) return ''
    const last = i + 1 === snap.total && mode.rule !== 'lives'
    if (mode.rule === 'coop') return `O time tem ${formatNum(a.score)} pontos e ${a.lives} ${a.lives === 1 ? 'vida' : 'vidas'}.`
    const hot = [...ranking].sort((x, y) => y.streak - x.streak)[0]!
    if (last && b) return a.score === b.score ? `Última rodada, e ${a.name} e ${b.name} estão empatados.` : `Última rodada. ${a.name} defende ${formatNum(a.score - b.score)} pontos de vantagem.`
    if (hot.streak > 2) return `${hot.name} já acertou ${hot.streak} seguidas.`
    if (!b) return ''
    return a.score === b.score ? `${a.name} e ${b.name} dividem a ponta.` : `${a.name} lidera, ${formatNum(a.score - b.score)} pontos à frente de ${b.name}.`
  })

  // The buttons step back while a game is on, and come back for a mouse, a remote or a keyboard.
  let awake = $state(false)
  let sleep = 0
  function stir() {
    awake = true
    clearTimeout(sleep)
    sleep = window.setTimeout(() => (awake = false), 4000)
  }
  $effect(() => () => clearTimeout(sleep))

  // Reactions fly over whatever is on; messages stay just long enough to be read.
  let flying = $state.raw<{ id: number; text: string; name: string; x: number }[]>([])
  let said = $state.raw<ChatMessage[]>([])
  let seen = -1
  $effect(() => {
    const chat = game.chat
    const news = chat.filter((m) => m.id > seen)
    seen = chat.at(-1)?.id ?? seen
    for (const m of news) {
      if (m.kind === 'react') {
        flying = [...flying.slice(-14), { id: m.id, text: m.text, name: m.name, x: 6 + Math.random() * 84 }]
        setTimeout(() => (flying = flying.filter((f) => f.id !== m.id)), 4200)
      } else if (!m.kind) {
        said = [...said.slice(-2), m]
        setTimeout(() => (said = said.filter((f) => f.id !== m.id)), 8000)
      }
    }
  })

  // Older TV browsers only ship the webkit-prefixed fullscreen API.
  const doc = document as Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void }
  const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }
  const canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen)
  const isFull = () => !!(doc.fullscreenElement ?? doc.webkitFullscreenElement)
  let full = $state(isFull())

  async function setFull(on: boolean) {
    try {
      if (on) await (root.requestFullscreen ? root.requestFullscreen() : root.webkitRequestFullscreen?.())
      else await (doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.())
    } catch {
      if (on) game.say('Este navegador não deixou abrir em tela cheia.')
    }
  }

  $effect(() => {
    const sync = () => (full = isFull())
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
      if (isFull()) setFull(false)
    }
  })
</script>

<svelte:window onpointermove={stir} onkeydown={stir} />

{#snippet choices()}
  <Choices many={options.length > 4} art={r?.twist.ask === 'cover'}>
    {#each options as o, n (n)}
      <Choice
        title={o.title}
        sub={o.artist}
        cover={o.cover}
        art={r?.twist.ask === 'cover'}
        hint="Capa {n + 1}"
        fog={!reveal && r?.twist.muffle === 'open' ? along(game, FADE, startAt, endsAt) : undefined}
        state={!reveal ? '' : right.includes(n) ? 'right' : 'wrong'}
      >
        {#if reveal}<span class="voters">{#each voters(n) as p (p.n)}<Who n={p.n} name={p.name} />{/each}</span>{/if}
      </Choice>
    {/each}
  </Choices>
{/snippet}

{#snippet join(small = false)}
  <div class={['join', { small }]}>
    <div class="qr" role="img" aria-label="QR code para jogar pelo celular">{@html qr}</div>
    {#if small}<p>Chegou agora? <b>{code}</b> em {location.host}</p>
    {:else}
      <div>
        <h1>{code}</h1>
        <p>Aponte a câmera do celular ou digite o código em <b>{location.host}</b></p>
      </div>
    {/if}
  </div>
{/snippet}

{#if !end}<Stage round={i} hue={stageHue(snap.settings.mode, i)} still />{/if}

<main class={{ split: lobby || reveal || end }}>
  <header>
    <b>Sala {code}</b>
    {#if !lobby}<span class="num">{mode.name}{#if !end && snap.total}, {mode.rule === 'lives' ? `música ${i + 1}` : `${i + 1} de ${snap.total}`}{/if}</span>{/if}
    <div class="tools">
      {#if snap.tvAudio === 'waiting'}
        <button class="btn main" onclick={() => game.enableTvSound()}><Icon name="sound" />Ativar som na TV</button>
      {:else if snap.tvAudio === 'elsewhere'}
        <span>Som em outra TV</span>
      {/if}
      <div class={['quiet', { shown: awake || lobby || end }]}>
        {#if snap.tvAudio === 'here'}<Volume />{/if}
        {#if canFull}<button class="btn" onclick={() => setFull(!full)}><Icon name={full ? 'shrink' : 'expand'} size={18} />{full ? 'Sair da tela cheia' : 'Tela cheia'}</button>{/if}
        <button class="btn" onclick={() => go('/')}>Sair da TV</button>
      </div>
    </div>
  </header>

  {#if lobby}
    <section aria-label="Como entrar">
      {@render join()}
      <div class="plan">
        <h2>{mode.name}</h2>
        <p>{mode.text}</p>
        <p class="soft">{settingsLine(snap.settings, true)}</p>
        {#if lists.length}
          <ul class="lists">
            {#each lists.slice(0, 4) as l (l.id + l.owner)}
              <li>{#if l.covers[0]}<img src={coverUrl(l.covers[0], 264)} alt="" />{/if}<span>{listName(l)}<small>de {nameOf(l.owner)}</small></span></li>
            {/each}
          </ul>
        {/if}
      </div>
    </section>
    <aside>
      <h2>{gathered.length ? `${gathered.filter((p) => p.ready).length} de ${gathered.length} prontos` : 'Quem vai jogar?'}</h2>
      <ol class={['people', { tight: gathered.length > 6 }]}>
        {#each gathered as p (p.n)}
          <li class={{ off: !p.on }}><Who n={p.n} name={p.name} done={p.ready} off={p.away} /><b>{p.name}</b><small>{p.away ? 'volta já' : p.ready ? 'pronto' : 'escolhendo'}</small></li>
        {:else}
          <li>Ninguém entrou ainda.</li>
        {/each}
      </ol>
    </aside>
    <footer>{#if snap.until}<Countdown {game} {snap} text="Começa" />{/if}</footer>
  {:else if end}
    <section aria-label="Resultado">
      {#if !first}<h1>Placar final</h1>
      {:else if mode.rule === 'coop'}<FitTitle text="{formatNum(first.score)} pontos" /><p class="lead">O que vocês fizeram juntos</p>
      {:else}
        <FitTitle text={tie ? 'Empate' : `${first.name} venceu`} />
        {#if ranking.length > 1}
          <ol class="podium">
            {#each podium as p (p.n)}
              {const place = $derived(placeOf(p))}
              <li class={`p${place}`}>
                <Who n={p.n} name={p.name} />
                <strong>{p.name}</strong>
                <span class="num">{formatNum(p.score)}</span>
                <div><b>{place + 1}º</b></div>
              </li>
            {/each}
          </ol>
        {/if}
      {/if}
    </section>
    <aside>
      {#if honours.length}
        <h2>Destaques</h2>
        <ul class="honours">
          {#each honours as h, n (h.title)}
            <li class="enter" style:--after="{1.6 + n * 0.25}s"><Who n={h.n} name={nameOf(h.n)} /><span><b>{h.title}</b><small>{nameOf(h.n)} {h.text}</small></span></li>
          {/each}
        </ul>
      {/if}
      {#if ranking.length > 3 || !honours.length}<h2>Placar</h2><Board {snap} />{/if}
    </aside>
    <footer><Countdown {game} {snap} text="Volta pra sala" /></footer>
  {:else if !started}
    <section class="whole" aria-label="Próxima rodada">
      <Intro {game} {snap} round={i} until={i ? 0 : snap.quiz ? 0 : round && snap.phase === 'play' && startAt - game.now <= INTRO_MS + 500 ? startAt : snap.since ? snap.until : 0} note={i ? story : 'Preparem-se'} />
    </section>
  {:else if reveal}
    <section class="told" aria-label="Resposta">
      {#if q?.answer}
        <div class={['answer', { wide: clue?.media, bare: snap.settings.mode === 'geral' }]}>
          {#if clue?.media}<div class="frame"><div><Scene media={clue.media} rest={q.answer.rest} alt={clue.text} /></div></div>
          {:else if q.answer.poster}<img class="art tall" src={q.answer.poster.url} alt="" />{/if}
          <div class="title">
            <FitTitle text={q.options[q.answer.correct]!} />
            {#if snap.settings.mode === 'geral'}<p class="soft">{q.prompt}</p>{:else if !clue?.media}<p class="lead">{q.clues.map((c) => c.text).join('')}</p>{/if}
            {#if q.answer.explanation}<p>{q.answer.explanation}</p>{/if}
          </div>
        </div>
      {:else if r?.answer}
        {const { song, second } = $derived(r.answer)}
        <div class="answer">
          <img class="art" src={coverUrl(song.cover, 500)} alt="" />
          {#if second}<img class="art second" src={coverUrl(second.cover, 500)} alt="" />{/if}
          <div class="title">
            <FitTitle text={r.twist.ask === 'artist' ? song.artist : second ? `${song.title} + ${second.title}` : song.title} />
            <p class="lead">{r.twist.ask === 'artist' ? song.title : song.artist}{second ? ` e ${second.artist}` : ''}</p>
            {#if snap.lists.length > 1 && !second && song.owners.length}<p class="soft">Da playlist de {formatList(song.owners.map(nameOf))}</p>{/if}
          </div>
        </div>
      {/if}
      {#if remark}<p class="lead enter" style:--after="0.4s">{remark}</p>{/if}
      {#if options.length}<div class="enter" style:--after="0.4s">{@render choices()}</div>{/if}
    </section>
    <aside class="enter" style:--after="0.9s">
      <h2>Placar</h2>
      <Board {snap} detail={ranking.length <= 6} />
      {#if ranking.length < 5}{@render join(true)}{/if}
    </aside>
    <footer><Countdown {game} {snap} text={isLast(snap) ? 'Resultado' : 'Próxima'} /></footer>
  {:else}
    <section class={['whole question', { picture: clue?.media, plain: !q && !r?.verses }]} aria-label="Pergunta">
      <div>
        <Clock {game} ask={q?.prompt ?? (r ? (r.curse ? `${nameOf(r.curse.by)} sabotou essa` : twistLabel(r.twist)) : '')} {startAt} {endsAt} worth={worth ? `vale ${formatNum(worth)}` : ''} steps={q ? 3 : 1} />
      </div>
      <div class="table">
        {#if clue?.media}<div class="frame"><div><Scene media={clue.media} alt={clue.text} /></div></div>
        {:else if q && snap.settings.mode === 'geral'}<Hints hints={q.clues.slice(1).map((c) => c.text)} />
        {:else if q}<p class="emojis">{#each q.clues as c, n (n)}<span class="enter">{c.text}</span>{/each}</p>
        {:else if r?.verses}<blockquote>{#each r.verses as line}<p dir="auto">{line}</p>{/each}</blockquote>{/if}
        {#if options.length}{@render choices()}
        {:else}<p class="lead">Escrevam a resposta no celular</p>{/if}
      </div>
    </section>
    <footer><Crowd {snap} names={playing.length <= 6} /></footer>
  {/if}

  <div class="said" aria-live="polite">
    {#each said as m (m.id)}<p class="enter"><Who n={m.n} name={m.name} /><span><b>{m.name}</b> {m.text}</span></p>{/each}
  </div>
  <div class="flying" aria-hidden="true">
    {#each flying as f (f.id)}<span style:left="{f.x}%">{f.text}<small>{f.name}</small></span>{/each}
  </div>
</main>

<style>
  /* Every size here is in rem, and on this screen a rem follows the size of the TV. See docs/design.md. */
  main {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr) auto;
    gap: var(--space-3) var(--space-6);
    height: 100svh;
    padding: 1.25rem var(--pad);
    overflow: hidden;
    font-size: var(--type-body);
    line-height: 1.25;
  }
  .split {
    grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
  }
  header,
  footer,
  .whole {
    grid-column: 1 / -1;
  }
  header {
    display: flex;
    align-items: center;
    gap: var(--space-4);
    min-height: 2.25rem;
    font-size: var(--type-support);
  }
  header > span,
  small,
  .soft {
    color: var(--soft);
  }
  .tools,
  .quiet {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .tools {
    margin-left: auto;
  }
  .tools .btn {
    min-height: 2.25rem;
    padding: 0 var(--space-4);
    font-size: var(--type-support);
  }
  .quiet {
    opacity: 0;
    transition: opacity var(--quick);
  }
  .quiet:is(.shown, :focus-within) {
    opacity: 1;
  }
  /* One place for what happens next, whatever the phase. It keeps its height when there is nothing to say. */
  footer {
    display: flex;
    align-items: center;
    min-height: 2.25rem;
  }
  footer > :global(*) {
    flex: 1;
  }
  section,
  aside {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: var(--space-4);
    min-width: 0;
    min-height: 0;
    overflow-wrap: anywhere;
  }
  aside {
    /* Twelve people fit, which is as many as a room takes. */
    --row: 1.8125rem;
    gap: var(--space-2);
  }
  small {
    display: block;
    font-size: var(--type-note);
    font-weight: var(--w-text);
  }
  .lead {
    font-size: var(--type-lead);
    font-weight: var(--w-strong);
    line-height: 1.2;
  }

  .join {
    display: flex;
    align-items: center;
    gap: var(--space-5);
  }
  .join h1 {
    font-size: 5.25rem; /* design: four wide letters have to fit beside the QR code */
    white-space: nowrap;
    font-weight: var(--w-black);
    line-height: 0.95;
  }
  .qr {
    flex: none;
    width: 10.5rem;
    padding: var(--space-1);
    border-radius: var(--r-s);
    background: var(--text);
  }
  .qr :global(svg) {
    display: block;
    width: 100%;
    height: auto;
  }
  .small {
    gap: var(--space-3);
    margin-top: var(--space-3);
    color: var(--soft);
    font-size: var(--type-support);
  }
  .small .qr {
    width: 4rem;
  }
  .plan {
    display: grid;
    gap: var(--space-2);
  }
  .lists {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2) var(--space-4);
    margin-top: var(--space-2);
  }
  .lists li,
  .honours li,
  .people li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
  }
  .lists img {
    width: 2.75rem;
    height: 2.75rem;
    border-radius: var(--r-s);
  }
  .lists span {
    min-width: 0;
    font-size: var(--type-support);
    font-weight: var(--w-strong);
  }
  .people li {
    min-height: 3.25rem;
  }
  .people b {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tight.people li {
    min-height: var(--row);
  }
  .tight :global(.who) {
    font-size: 0.75rem; /* design: the size of an avatar, so that twelve rows fit */
  }
  .off {
    opacity: 0.55;
  }

  .question {
    justify-content: center;
    gap: var(--space-2);
    --choice: 3.75rem;
  }
  .plain {
    --choice: 6rem;
  }
  .plain :global(.option b) {
    font-size: var(--type-lead);
  }
  .table {
    display: grid;
    gap: var(--space-4);
    min-height: 0;
  }
  /* The picture and the answers side by side: both get to be big. */
  .picture .table {
    flex: 1;
    grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    align-items: center;
    gap: var(--space-5);
  }
  /* The picture grows until it meets either side of the place it has, and never past it. */
  .frame {
    container-type: size;
    display: grid;
    align-items: center;
    width: 100%;
    height: 100%;
    min-height: 0;
  }
  .frame > div {
    width: min(100cqw, 100cqh * 16 / 9);
    border-radius: var(--r-m);
    overflow: hidden;
  }
  .emojis {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0 0.3em;
    min-height: 1.2em;
    font-size: 5rem; /* design: emojis are the picture here, seven in a line */
    line-height: 1.2;
  }
  blockquote {
    margin: 0;
    font-size: var(--type-lead);
    font-weight: var(--w-strong);
    line-height: 1.35;
    text-align: center;
    text-wrap: balance;
  }

  .told {
    --choice: 2.75rem;
  }
  .told :global(.options) {
    gap: var(--space-2);
  }
  /* By now they have all been read: one line each. */
  .told :global(.option b) {
    -webkit-line-clamp: 1;
    line-clamp: 1;
  }
  .told :global(.option.art) {
    max-width: 7rem;
  }
  .voters {
    display: flex;
    flex: none;
    justify-content: flex-end;
    max-width: 55%;
    font-size: 0.6875rem; /* design: the size of an avatar */
  }
  .voters > :global(* + *) {
    margin-left: -0.375rem;
  }
  :global(.option.art) .voters {
    position: absolute;
    right: var(--space-1);
    bottom: var(--space-1);
    max-width: none;
  }
  .answer {
    display: flex;
    align-items: center;
    gap: var(--space-5);
  }
  /* The picture takes what the title and the answers leave. */
  .wide {
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
    min-height: 0;
  }
  .wide .frame {
    flex: 1;
    height: auto;
  }
  .wide .title {
    --type-hero: 2.5rem;
    flex: none;
  }
  .bare .title {
    --type-hero: 4rem;
  }
  .title {
    container-type: inline-size;
    display: grid;
    flex: 1;
    gap: var(--space-2);
    width: 100%;
    min-width: 0;
  }
  .art {
    flex: none;
    width: 13rem;
    height: 13rem;
    border-radius: var(--r-m);
    object-fit: cover;
    box-shadow: var(--shadow-float);
    animation: land var(--show) var(--ease) both;
  }
  .tall {
    width: 9.5rem;
    height: 14rem;
  }
  /* Six answers leave less for the cover. */
  .told:has(:global(.many)) .art {
    width: 9rem;
    height: 9rem;
  }
  .second {
    margin-left: -9rem;
  }
  @keyframes land {
    from {
      opacity: 0;
      transform: scale(0.85);
    }
  }

  section[aria-label='Resultado'] {
    --type-hero: 4.5rem;
    container-type: inline-size;
  }
  .podium {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 11rem);
    align-items: end;
    gap: var(--space-2);
  }
  .podium li {
    display: grid;
    justify-items: center;
    gap: var(--space-1);
    min-width: 0;
  }
  .podium strong {
    max-width: 100%;
    overflow: hidden;
    font-weight: var(--w-bold);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .podium span {
    color: var(--soft);
  }
  .podium div {
    display: grid;
    place-items: start center;
    width: 100%;
    padding-top: var(--space-2);
    border-radius: var(--r-m) var(--r-m) 0 0;
    background: var(--lift);
    font-size: var(--type-gain);
    transform-origin: bottom;
    animation: grow 0.9s var(--ease) both;
  }
  .podium .p0 div {
    height: 9rem;
    background: var(--text);
    color: var(--ink);
    animation-delay: 1s;
  }
  .podium .p1 div {
    height: 6rem;
    animation-delay: 0.5s;
  }
  .podium .p2 div {
    height: 4rem;
  }
  @keyframes grow {
    from {
      transform: scaleY(0);
    }
  }
  .honours {
    display: grid;
    gap: var(--space-3);
    margin-bottom: var(--space-3);
  }

  .said {
    position: absolute;
    right: var(--pad);
    bottom: 4rem;
    z-index: var(--z-float);
    display: grid;
    justify-items: end;
    gap: var(--space-2);
    max-width: 26rem;
    font-size: var(--type-support);
    pointer-events: none;
  }
  .said p {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-4) var(--space-1) var(--space-1);
    border-radius: var(--r-l);
    background: var(--veil);
  }
  .flying {
    position: absolute;
    inset: 0;
    z-index: var(--z-float);
    overflow: hidden;
    pointer-events: none;
  }
  .flying span {
    position: absolute;
    bottom: 0;
    font-size: var(--type-clock);
    line-height: 1;
    text-align: center;
    animation: fly 4.1s linear both;
  }
  .flying small {
    margin-top: 0.3em;
    color: var(--text);
    font-weight: var(--w-bold);
  }
  @keyframes fly {
    from {
      opacity: 0;
      transform: translateY(100%) scale(0.6);
    }
    12% {
      opacity: 1;
      transform: translateY(-12svh) scale(1);
    }
    75% {
      opacity: 1;
    }
    to {
      opacity: 0;
      transform: translateY(-88svh) scale(1);
    }
  }

  /* A screen on its side, or standing: one thing under the other. */
  @media (max-aspect-ratio: 1/1) {
    main {
      height: auto;
      min-height: 100svh;
    }
    .split {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto 1fr auto auto;
    }
    .picture .table {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
