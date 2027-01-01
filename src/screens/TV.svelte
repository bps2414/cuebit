<script lang="ts">
  import { renderSVG } from 'uqr'
  import { MODES, twistLabel } from '../../shared/modes.ts'
  import { coverUrl, pairOf, type Snapshot } from '../../shared/types.ts'
  import Volume from '../lib/Volume.svelte'
  import FitTitle from '../lib/FitTitle.svelte'
  import { formatNum } from '../lib/format.ts'
  import type { Game } from '../lib/game.svelte.ts'
  import Icon from '../lib/Icon.svelte'
  import { standings } from '../lib/ranking.ts'
  import Scene from '../lib/Scene.svelte'

  let { game, snap, go }: { game: Game; snap: Snapshot; go: (to: string) => void } = $props()
  const code = $derived(snap.code)
  const qr = $derived(renderSVG(`${location.origin}/s/${code}`, { border: 2, blackColor: '#100e14' }))
  const mode = $derived(MODES[snap.settings.mode])
  const r = $derived(snap.round)
  const q = $derived(snap.quiz)
  const clue = $derived(q?.clues.at(-1))
  const round = $derived(q ?? r)
  const lobby = $derived(snap.phase === 'lobby')
  const end = $derived(snap.phase === 'end')
  const reveal = $derived(snap.phase === 'reveal')
  const countdown = $derived(round ? Math.ceil((round.startAt - game.now) / 1000) : 0)
  const left = $derived(round ? Math.max(0, Math.ceil((round.endsAt - game.now) / 1000)) : 0)
  const { ranking, tie } = $derived(standings(snap))
  const players = $derived(end ? ranking : snap.players.filter((p) => p.on || (reveal && p.answered)))
  const first = $derived(ranking[0])
  const options = $derived(q ? q.options.map((title) => ({ title, artist: '', cover: undefined })) : r?.options ?? [])

  function result(n: number) {
    const answer = r?.answer
    const pick = answer?.picks[n]
    const solved = q?.answer?.results[n]
    if (solved && q) return { hit: solved.hit, text: q.options[solved.choice], gain: solved.points }
    const gain = answer?.gains[n] ?? 0
    if (!pick || !r || !answer) return { hit: false, text: r?.twist.ask === 'type' ? 'Sem acerto' : 'Sem resposta', gain }
    const indices = answer.second ? pairOf(pick.i) : [pick.i]
    const text = r.twist.ask === 'type' ? 'Acertou' : indices.map((i) => r.options[i]?.title).join(' + ')
    return { hit: pick.i === answer.correct, text, gain }
  }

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

<main>
  <header>
    <strong><Icon name="tv" size={30} /> Sala {code}</strong>
    <span>{mode.name}{#if round} · {round.i + 1} de {snap.total}{/if}</span>
    {#if snap.tvAudio === 'waiting'}
      <button class="btn main" onclick={() => game.enableTvSound()}><Icon name="sound" />Ativar som na TV</button>
    {:else if snap.tvAudio === 'here'}
      <Volume />
    {:else if snap.tvAudio === 'elsewhere'}
      <span>Som em outra TV</span>
    {/if}
    {#if canFull}
      <button onclick={() => setFull(!full)}><Icon name={full ? 'shrink' : 'expand'} />{full ? 'Sair da tela cheia' : 'Tela cheia'}</button>
    {/if}
    <button onclick={() => go('/')}>Sair da TV <Icon name="x" /></button>
  </header>
  <section aria-label="Partida">
    {#if lobby}
      <div class="qr" role="img" aria-label="QR code para jogar pelo celular">{@html qr}</div>
      <h1>{code}</h1>
      <p>Escaneie com o celular ou digite o código em <b>{location.host}</b></p>
    {:else if end}
      <p>Fim de jogo</p>
      {#if !first}<h1>Placar final</h1>
      {:else if mode.rule === 'coop'}<h1>{formatNum(first.score)} pts</h1><p>Pontuação do grupo</p>
      {:else if tie}<h1>Empate</h1><p>{formatNum(first.score)} pts</p>
      {:else}<FitTitle text={first.name} /><p>Venceu com {formatNum(first.score)} pts</p>{/if}
    {:else if !round || snap.phase === 'load'}
      <h2>Preparando a rodada…</h2>
      <p>{mode.text}</p>
    {:else if reveal}
      <b class="hit">Resposta certa</b>
      {#if q?.answer}
        {#if clue?.media}
          <Scene media={clue.media} rest={q.answer.rest} alt={clue.text} />
        {:else if q.answer.poster}
          <img class="art" src={q.answer.poster.url} alt="" />
        {/if}
        <FitTitle text={q.options[q.answer.correct]!} max={0.75} />
        {#if q.answer.explanation}<p>{q.answer.explanation}</p>{/if}
      {:else if r?.answer}
        {const { song, second } = $derived(r.answer)}
        <div class="covers">
          <img class="art" src={coverUrl(song.cover, 500)} alt="" />
          {#if second}<img class="art" src={coverUrl(second.cover, 500)} alt="" />{/if}
        </div>
        {#if r.twist.ask === 'artist'}
          <FitTitle text={song.artist} /><p>{song.title}</p>
        {:else}
          <FitTitle text={second ? song.title + ' + ' + second.title : song.title} />
          <p>{song.artist}{second ? ' + ' + second.artist : ''}</p>
        {/if}
      {/if}
    {:else if countdown > 0}
      <p>Preparem-se</p><h1 class="num">{countdown}</h1>
    {:else}
      <div class="question">
        <h2>{q?.prompt ?? (r && twistLabel(r.twist))}</h2>
        <strong class={['num', { late: left <= 3 }]}>{left}s</strong>
      </div>
      {#if clue?.media}
        <Scene media={clue.media} alt={clue.text} />
      {:else if q}
        <div class="emojis">{q.clues.map((c) => c.text).join(' ')}</div>
      {:else if r?.verses}
        <div>{#each r.verses as line}<p dir="auto">{line}</p>{/each}</div>
      {/if}
      {#if options.length}
        <ol class={['options', { artwork: r?.twist.ask === 'cover' }]}>
          {#each options as option, i}
            <li>
              <b>{q ? String.fromCharCode(65 + i) : i + 1}</b>
              {#if option.cover && r?.twist.ask === 'cover'}
                <img src={coverUrl(option.cover, 264)} alt={`Capa ${i + 1}`} />
              {:else}
                <span>{option.title}{#if option.artist}<small>{option.artist}</small>{/if}</span>
              {/if}
            </li>
          {/each}
        </ol>
      {:else}<p>Respondam pelo celular</p>{/if}
    {/if}
  </section>
  <aside class={{ compact: players.length >= 8 }}>
    <h2>{lobby ? 'Na sala' : end ? 'Placar final' : reveal ? 'Palpites' : 'Jogadores'}</h2>
    <ol>
      {#each players as p (p.n)}
        <li>
          {#if reveal}
            {const guess = $derived(result(p.n))}
            <span>{p.name}<small class={{ hit: guess.hit }}>{guess.hit ? '✓ ' : ''}{p.outAt !== null && p.outAt !== r?.i ? 'Fora da rodada' : guess.text}</small></span>
            <b class={['num', { hit: guess.hit }]}>{guess.gain > 0 ? '+' : ''}{formatNum(guess.gain)}</b>
          {:else}
            <span>{p.name}</span>
            {#if lobby}
              {#if p.ready}<b class="hit">Pronto</b>{/if}
            {:else}
              {#if p.answered}<strong class="hit" aria-label="Respondeu">✓</strong>{/if}
              <b class="num">{formatNum(p.score)}</b>
            {/if}
          {/if}
        </li>
      {:else}
        <li>Aguardando jogadores…</li>
      {/each}
    </ol>
  </aside>
</main>

<style>
  main {
    min-height: 100svh;
    padding: 3svh 4vw;
    display: grid;
    grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    gap: 2svh 4vw;
    font-size: clamp(1rem, min(2vw, 3.5svh), 3rem);
    line-height: 1.18;
  }
  header, header strong, button, li, .question, .covers {
    display: flex;
    align-items: center;
    gap: .6em;
  }
  header, .question { justify-content: space-between; width: 100% }
  header {
    flex-wrap: wrap;
    grid-column: 1 / -1;
    border-bottom: 1px solid var(--line);
    padding-bottom: 2svh;
    font-size: .85em;
  }
  header span, button, small { color: var(--soft) }
  button { min-height: 44px; white-space: nowrap }
  section {
    container-type: inline-size;
    display: grid;
    grid-template-columns: 100%;
    align-content: center;
    justify-items: center;
    gap: 2.4svh;
    text-align: center;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }
  h1 { font-size: min(11vw, 17svh); line-height: 1; font-weight: 880 }
  h2 { font-size: 1.18em }
  .qr { width: min(35svh, 70%); padding: 8px; background: white; border-radius: 5% }
  .qr :global(svg) { display: block; width: 100%; height: auto }
  .art { height: 33svh; max-width: 24vw; object-fit: contain; border-radius: 12px }
  .emojis { font-size: min(6vw, 10svh) }
  .question { text-align: left }
  .question strong { font-size: 1.55em }
  .options { width: 100%; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.2svh }
  .options li {
    padding: .55em;
    border-radius: .6em;
    background: var(--fill);
    font-weight: 700;
    text-align: left;
    font-size: .9em;
  }
  .options b { color: var(--soft) }
  .options span { min-width: 0 }
  .options img { width: min(20svh, 16vw); border-radius: .35em }
  .artwork li { justify-content: center }
  aside { align-self: center }
  aside h2 { margin-bottom: 1svh }
  aside li { border-top: 1px solid var(--line); padding: .32em 0 }
  aside span { flex: 1; min-width: 0 }
  aside span, small { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
  small { font-size: .85em; font-weight: 500 }
  .compact { font-size: max(14px, 2.35svh) }
  .compact li { padding: .18em 0 }
  .hit { color: var(--right) }
  .late { color: var(--wrong) }
  @media (max-aspect-ratio: 1/1) {
    main { grid-template-columns: 100%; grid-template-rows: auto 1fr auto; gap: 4svh }
    header strong { white-space: nowrap }
    .art { max-width: 42vw; height: 26svh }
    .compact { font-size: 1rem }
  }
</style>
