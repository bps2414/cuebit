<script lang="ts">
  import { categoryOf, MODES } from '../../shared/modes.ts'
  import type { Snapshot } from '../../shared/types.ts'
  import { formatNum } from '../lib/format.ts'
  import type { Game } from '../lib/game.svelte.ts'
  import Icon from '../lib/Icon.svelte'
  import Scene from '../lib/Scene.svelte'
  import { topicOf } from '../lib/topics.ts'
  import Volume from '../lib/Volume.svelte'

  let { game, snap, go }: { game: Game; snap: Snapshot; go: (to: string) => void } = $props()
  const r = $derived(snap.quiz!)
  const mode = $derived(snap.settings.mode)
  const me = $derived(snap.players.find((p) => p.n === snap.me)!)
  const remaining = $derived(Math.max(0, Math.ceil((r.endsAt - game.now) / 1000)))
  const result = $derived(r.answer?.results[snap.me])
  const answered = $derived(r.mine !== undefined)
  const canPlay = $derived(!r.answer && !answered && remaining > 0 && game.status === 'open')
  const scene = $derived(r.clues.at(-1)!)
  const HINTS = ['Mais emojis a caminho.', 'Ainda faltam emojis.', 'É só isso. Qual é?']
  const online = $derived(snap.players.filter((p) => p.on))

  function choose(choice: number) {
    if (canPlay && r.options[choice]) game.send({ t: 'solve', i: r.i, choice })
  }
  function keys(e: KeyboardEvent) {
    if (game.chatOpen || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement) return
    choose(Number(e.key) - 1)
  }
  $effect(() => {
    if (r.answer) scrollTo(0, 0)
  })
</script>

<svelte:window onkeydown={keys} />

{#snippet emojis()}
  <p class="emojis" aria-live="polite">
    {#each r.clues as clue, i (i)}<span>{clue.text}</span>{/each}
  </p>
{/snippet}

<main style:--accent={'hsl(' + topicOf(mode).hue + ' 86% 80%)'}>
  <header>
    <button class="icon-btn" aria-label="Voltar ao início" onclick={() => go('/')}><Icon name="back" /></button>
    <div><small>{categoryOf(mode)} · {r.i + 1} de {snap.total}</small><b>{MODES[mode].name}</b></div>
    <strong class="num">{formatNum(me.score)} pts</strong>
    <Volume on={game.hears(snap)} onswitch={(on) => game.setSound(on)} />
    {#if !snap.solo && snap.me === snap.host}
      <button class="lobby" onclick={() => game.send({ t: 'lobby' })}>Lobby</button>
    {/if}
  </header>

  {#if r.answer}
    <section class="answer" aria-live="polite">
      <p class={result?.hit ? 'hit' : 'miss'}>
        {result?.hit ? 'Acertou!' : result ? 'Não foi dessa vez' : 'Tempo esgotado'}
        · +{formatNum(result?.points ?? 0)} pts
      </p>
      {#if mode === 'geral'}<p class="asked">{r.prompt}</p>{/if}
      <h1>{r.options[r.answer.correct]}</h1>
      {#if mode === 'geral'}
        <!-- The explanation below says it all. -->
      {:else if scene.media}
        <Scene media={scene.media} rest={r.answer.rest} alt={r.answer.rest ? 'A cena continua.' : scene.text} />
      {:else}
        {#if r.answer.poster}
          <div class="poster"><img src={r.answer.poster.url} alt={`Cartaz de ${r.options[r.answer.correct]}`} onload={(e) => e.currentTarget.classList.add('in')} /></div>
        {/if}
        {@render emojis()}
      {/if}
      {#if r.answer.explanation}<p>{r.answer.explanation}</p>{/if}
      {#if result && !result.hit}<small>Seu palpite foi {r.options[result.choice]}.</small>{/if}
      {#if snap.solo || snap.host === snap.me}
        <button class="btn main" onclick={() => game.send({ t: 'next', i: r.i })}>
          {r.i + 1 === snap.total ? 'Ver resultado' : 'Próxima rodada'} <Icon name="next" />
        </button>
      {/if}
    </section>
  {:else}
    <div class="time">
      <strong class={['num', { miss: remaining <= 3 }]}>{remaining}s</strong>
      <div><i style:width={Math.min(100, remaining * 100000 / (r.endsAt - r.startAt)) + '%'}></i></div>
      <b>{answered ? 'Palpite enviado' : 'Vale ' + formatNum(r.value) + ' pts'}</b>
    </div>
    <section>
      <h1>{r.prompt}</h1>
      {#if scene.media}
        <Scene media={scene.media} alt={scene.text} />
        <p class="clue" aria-live="polite">{scene.text}</p>
      {:else if mode === 'geral'}
        <ol class="hints" aria-live="polite">
          {#each [1, 2] as n (n)}
            <li class={{ out: r.clues[n] }}><b>Dica {n}</b> {r.clues[n]?.text ?? 'a caminho'}</li>
          {/each}
        </ol>
      {:else}
        {@render emojis()}
        <p class="clue">{HINTS[r.clues.length - 1]}</p>
      {/if}
    </section>

    {#if answered}
      <p class="waiting">Você escolheu <b>{r.options[r.mine!]}</b>. Aguardando a revelação…</p>
    {:else}
      <div class="options">
        {#each r.options as option, i}
          <button class="option" disabled={!canPlay} onclick={() => choose(i)}>
            <b>{String.fromCharCode(65 + i)}</b>
            {option}
          </button>
        {/each}
      </div>
    {/if}
  {/if}

  {#if !snap.solo}
    <ul>
      {#each [...online].sort((a, b) => b.score - a.score) as p (p.n)}
        <li class={{ hit: p.answered && !r.answer }}>
          {p.name}{p.n === snap.me ? ' (você)' : ''}
          {#if r.answer}<b>+{r.answer.results[p.n]?.points ?? 0}</b>{:else if p.answered}<Icon name="check" size={16} />{/if}
        </li>
      {/each}
    </ul>
  {/if}
</main>

<style>
  main {
    max-width: 850px;
    padding: max(10px, env(safe-area-inset-top)) var(--pad) 96px;
    margin: auto;
    display: grid;
    gap: clamp(14px, 2.6vh, 24px);
    overflow-wrap: anywhere;
  }
  header, .time, ul, ul li, .option {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  header { margin-left: -12px; gap: 8px }
  header div { flex: 1 }
  header b { display: block; line-height: 1.16 }
  header strong { font-size: clamp(1rem, 3vw, 1.35rem) }
  small, ul { color: var(--soft) }
  .lobby { padding: 12px 4px; text-decoration: underline }
  .time {
    position: sticky;
    top: 0;
    z-index: 1;
    padding: 8px 12px;
    background: rgb(16 14 20 / .88);
    border-radius: 12px;
    font-size: .9375rem;
    color: var(--accent);
  }
  .time div { flex: 1; height: 5px; border-radius: 8px; background: var(--fill-up) }
  .time i { display: block; height: 100%; border-radius: inherit; background: currentColor; transition: width 1s linear }
  section { display: grid; gap: 12px; justify-items: center; text-align: center }
  h1 { font-size: clamp(1.45rem, 4vw, 2.375rem); line-height: 1.12; text-wrap: balance; letter-spacing: -.025em }
  .clue { font-size: .97rem }
  .emojis {
    display: flex;
    flex-wrap: wrap;
    place-content: center;
    align-items: center;
    gap: .12em .3em;
    /* Room for two lines, so that nothing moves when more arrive. */
    min-height: 2.6em;
    font-size: clamp(3.25rem, 9vw, 5.25rem);
    line-height: 1.2;
  }
  .emojis span { letter-spacing: .12em; margin-right: -.12em; animation: pop .45s var(--ease) both }
  @keyframes pop { from { opacity: 0; transform: scale(.4) } }
  .hints { display: grid; gap: 8px; width: min(100%, 560px); padding: 0; list-style: none; text-align: left }
  /* Room for two lines, so that the options stay put when a hint arrives. */
  .hints li { display: flex; align-items: center; gap: 12px; min-height: 62px; padding: 8px 14px; line-height: 1.3; color: var(--soft); border: 1px dashed var(--line); border-radius: 14px }
  .hints b { flex: none; font-size: .875rem }
  .hints .out { color: inherit; border-style: solid; background: var(--fill); animation: arrive .35s var(--ease) both }
  .hints .out b { color: var(--accent) }
  @keyframes arrive { from { opacity: 0; transform: translateY(6px) } }
  .asked { color: var(--soft) }
  .answer .emojis { min-height: 0; font-size: clamp(1.75rem, 5vw, 2.5rem) }
  .answer .emojis span { animation: none }
  .poster { height: min(46svh, 440px); display: grid; place-items: center }
  .poster img { max-width: 100%; height: 100%; min-height: 0; object-fit: contain; border-radius: 12px; opacity: 0; transition: opacity .3s }
  .poster img:global(.in) { opacity: 1 }
  ul { flex-wrap: wrap; justify-content: center; gap: 8px }
  button:disabled { opacity: .55 }
  .options { display: grid; grid-template-columns: 1fr 1fr; gap: 10px }
  .option {
    width: 100%;
    padding: 14px;
    min-height: 64px;
    font-weight: 650;
    font-size: clamp(1rem, 2.4vw, 1.18rem);
    line-height: 1.23;
    border: 1px solid var(--line);
    background: var(--fill);
    border-radius: 16px;
    transition: background .16s;
  }
  .option b { display: grid; place-content: center; width: 30px; height: 30px; flex: none; font-size: .875rem; border-radius: 50%; background: var(--fill) }
  .option:hover:enabled { background: var(--fill-up) }
  .answer { align-content: center; min-height: 48svh; font-size: 1.15rem }
  .waiting { text-align: center }
  ul { margin-top: 14px; gap: 10px 20px }
  ul li { gap: 4px }
  .hit { color: var(--right) }
  .miss { color: var(--wrong) }
  @media (max-width: 540px) {
    /* Small enough for five in a line. */
    .emojis { font-size: min(11vw, 3.25rem) }
    .options { grid-template-columns: 1fr; gap: 7px }
    .option { padding: 9px 12px; min-height: 50px }
    .time { font-size: .85rem }
  }
</style>
