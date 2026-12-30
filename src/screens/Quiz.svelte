<script lang="ts">
  import { categoryOf, MODES } from '../../shared/modes.ts'
  import { cluePoints, solution } from '../../shared/quiz.ts'
  import type { Snapshot } from '../../shared/types.ts'
  import { formatNum } from '../lib/format.ts'
  import type { Game } from '../lib/game.svelte.ts'
  import Icon from '../lib/Icon.svelte'
  import Scene from '../lib/Scene.svelte'
  import { topicOf } from '../lib/topics.ts'

  let { game, snap, go }: { game: Game; snap: Snapshot; go: (to: string) => void } = $props()
  const r = $derived(snap.quiz!)
  const mode = $derived(snap.settings.mode)
  const me = $derived(snap.players.find((p) => p.n === snap.me)!)
  const remaining = $derived(Math.max(0, Math.ceil((r.endsAt - game.now) / 1000)))
  const result = $derived(r.answer?.results[snap.me])
  const ordered = $derived(r.kind === 'order' || r.kind === 'match')
  const needed = $derived(ordered ? 3 : r.kind === 'pair' || r.extra ? 2 : 1)
  const canPlay = $derived(!r.answer && !r.mine && remaining > 0 && game.status === 'open')
  const exploring = $derived(r.kind === 'explore')
  const image = $derived(r.clues.findLast((c) => c.svg))
  const scene = $derived(r.clues.findLast((c) => c.media))
  const online = $derived(snap.players.filter((p) => p.on))
  let picked = $state.raw<number[]>([])
  let zoom = $state<HTMLDialogElement>()
  let enlarged = $state<number | null>(null)
  const artwork = $derived(enlarged === null ? image?.svg : r.images?.[enlarged])
  const src = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)

  function enlarge(option: number | null) {
    enlarged = option
    zoom?.showModal()
  }
  function choose(i: number) {
    if (!canPlay || !r.options[i] || (exploring && !r.opened.length)) return
    if (needed === 1) return game.send({ t: 'solve', i: r.i, choices: [i] })
    if (r.extra) picked = [i]
    else if (picked.includes(i)) picked = picked.filter((n) => n !== i)
    else if (picked.length < needed) picked = [...picked, i]
  }
  function confirm() {
    if (canPlay && picked.length === needed) game.send({ t: 'solve', i: r.i, choices: picked })
  }
  function keys(e: KeyboardEvent) {
    if (game.chatOpen || zoom?.open || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement) return
    const i = Number(e.key) - 1
    if (i >= 0 && i < (r.extra && picked.length ? r.extra.length : r.options.length) && canPlay) {
      if (r.extra && picked.length && r.extra[i]) picked = [picked[0]!, i]
      else choose(i)
    } else if (canPlay && e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) confirm()
  }
  $effect(() => {
    if (r.answer) {
      zoom?.close()
      scrollTo(0, 0)
    }
  })
</script>

<svelte:window onkeydown={keys} />

<main style:--accent={'hsl(' + topicOf(mode).hue + ' 86% 80%)'}>
  <header>
    <button class="icon-btn" aria-label="Voltar ao início" onclick={() => go('/')}><Icon name="back" /></button>
    <div><small>{categoryOf(mode)} · {r.i + 1} de {snap.total}</small><b>{MODES[mode].name}</b></div>
    <strong class="num">{formatNum(me.score)} pts</strong>
    {#if !snap.solo && snap.me === snap.host}
      <button class="lobby" onclick={() => game.send({ t: 'lobby' })}>Lobby</button>
    {/if}
  </header>

  {#if r.answer}
    <section class="answer" aria-live="polite">
      <p class={{ hit: result?.hit, miss: !result?.points }}>
        {result?.hit ? 'Acertou!' : result?.points ? 'Quase lá!' : result ? 'Não foi dessa vez' : 'Tempo esgotado'}
        · +{formatNum(result?.points ?? 0)} pts
      </p>
      <h1>{solution(r, r.answer.correct)}</h1>
      {#if r.images}
        <img class="art" src={src(r.images[r.answer.correct[0]!]!)} alt={r.options[r.answer.correct[0]!]!} />
      {:else if image?.svg}
        <img class="art" src={src(image.svg)} alt={image.text} />
      {:else if scene?.media}
        <Scene media={scene.media} alt={scene.text} />
      {/if}
      {#if r.answer.explanation}<p>{r.answer.explanation}</p>{/if}
      {#if result && !result.hit}<small>Seu palpite foi {solution(r, result.choices)}.</small>{/if}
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
      <b>{r.mine ? 'Palpite enviado' : 'Vale ' + formatNum(r.value) + ' pts'}</b>
    </div>
    <section class="stage">
      <h1>{r.prompt}</h1>
      {#if scene?.media}<Scene media={scene.media} alt={scene.text} />{/if}
      {#if image?.svg}
        <button class="picture" aria-label="Ampliar ilustração" onclick={() => enlarge(null)}>
          <img class="art" src={src(image.svg)} alt={image.text} />
        </button>
      {/if}
      <div class="clues" aria-live="polite">
        {#if mode === 'emojis'}
          <p class="symbols" role="img" aria-label={r.clues[1]?.text}>{r.clues[0]?.text}</p>
        {:else}
        {#each scene ? [scene] : r.clues as clue, i}
          {#if clue.text}
            <p class={{ compact: !!image || !!scene, previous: r.kind === 'steps' && !scene && i < r.clues.length - 1 }}>
              {#if exploring}<b>{r.actions![r.opened[i]!]}</b> · {/if}{clue.text}
            </p>
          {/if}
        {/each}
        {/if}
      </div>
      {#if exploring && !r.mine}
        <div class="actions">
          {#each r.actions ?? [] as label, i}
            <button disabled={!canPlay || r.opened.includes(i) || r.opened.length === 3}
              onclick={() => game.send({ t: 'explore', i: r.i, action: i })}>
              {#if r.opened.includes(i)}<Icon name="check" size={16} />{/if}{label}
            </button>
          {/each}
        </div>
        {#if r.opened.length < 3}<small>{r.opened.length ? 'Mais uma pista reduz o acerto para ' + cluePoints[r.opened.length] + ' pts.' : 'Escolha uma pista para começar.'}</small>{/if}
      {/if}
    </section>

    {#if r.mine}
      <p class="waiting">Você escolheu <b>{solution(r, r.mine)}</b>. Aguardando a revelação…</p>
    {:else}
      {#if r.kind === 'match'}
        <ol class="matches">
          {#each r.actions ?? [] as name, i}
            <li class={{ current: i === picked.length }}>{i + 1}. {name} → {r.options[picked[i]!] ?? '?'}</li>
          {/each}
        </ol>
      {:else if ordered}<small>Toque em ordem, do mais antigo ao mais recente.</small>
      {:else if r.kind === 'pair'}<small>Escolha dois nomes e confirme.</small>{/if}
      <div class={['options', { visual: !!r.images, stack: r.kind === 'manual' }]}>
        {#each r.options as option, i}
          {const selected = $derived(r.extra ? picked[0] === i : picked.includes(i))}
          <div class="item">
            <button class="option" aria-pressed={selected} disabled={!canPlay || (exploring && !r.opened.length)} onclick={() => choose(i)}>
              {#if r.images}
                <img src={src(r.images[i]!)} alt={option} />
              {:else}
                <b>{selected ? ordered ? picked.indexOf(i) + 1 : '✓' : String.fromCharCode(65 + i)}</b>
                {option}
              {/if}
            </button>
            {#if r.images}
              <button class="zoom" aria-label={'Ampliar opção ' + (i + 1)} onclick={() => enlarge(i)}>Ampliar</button>
            {/if}
          </div>
        {/each}
      </div>
      {#if r.extra && picked.length}
        <h2>{r.kind === 'manual' ? 'Qual é o jogo?' : 'De qual anime veio?'}</h2>
        <div class="options">
          {#each r.extra as option, i}
            <button class="option" aria-pressed={picked[1] === i} disabled={!canPlay} onclick={() => (picked = [picked[0]!, i])}>{option}</button>
          {/each}
        </div>
      {/if}
      {#if needed > 1}
        <div class="actions">
          <button disabled={!picked.length} onclick={() => (picked = [])}>Limpar</button>
          <button class="btn main" disabled={!canPlay || picked.length !== needed} onclick={confirm}>Confirmar ({picked.length}/{needed})</button>
        </div>
      {/if}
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

<dialog bind:this={zoom}>
  {#if artwork}<img src={src(artwork)} alt={enlarged === null ? image?.text ?? 'Cena' : r.options[enlarged]!} />{/if}
  <button class="btn" onclick={() => zoom?.close()}>Fechar</button>
</dialog>

<style>
  main {
    max-width: 850px;
    padding: max(10px, env(safe-area-inset-top)) var(--pad) 96px;
    margin: auto;
    display: grid;
    gap: clamp(14px, 2.6vh, 24px);
    overflow-wrap: anywhere;
  }
  header, .time, .actions, ul, ul li, .option {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  header { margin-left: -12px; gap: 8px }
  header div { flex: 1 }
  header b { display: block; line-height: 1.16 }
  header strong { font-size: clamp(1rem, 3vw, 1.35rem) }
  small, .previous, ul { color: var(--soft) }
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
  .symbols { font-size: clamp(2.3rem, 10vw, 4.5rem); padding: 16px 0; line-height: 1.4 }
  .time div { flex: 1; height: 5px; border-radius: 8px; background: var(--fill-up) }
  .time i { display: block; height: 100%; border-radius: inherit; background: currentColor; transition: width 1s linear }
  section { display: grid; gap: 12px; justify-items: center; text-align: center }
  h1 { font-size: clamp(1.45rem, 4vw, 2.375rem); line-height: 1.12; text-wrap: balance; letter-spacing: -.025em }
  .art { max-height: min(32svh, 290px); max-width: 100%; border-radius: 15px; margin: auto }
  .picture { width: 100%; cursor: zoom-in }
  .picture img, .answer img { width: 100%; object-fit: contain }
  .clues { display: grid; gap: 5px; font-size: clamp(1.08rem, 3vw, 1.45rem); text-wrap: pretty }
  .clues:empty { display: none }
  .compact, .previous { font-size: .97rem }
  .actions, ul { flex-wrap: wrap; justify-content: center; gap: 8px }
  .actions button:not(.btn) { display: inline-flex; align-items: center; gap: 6px; padding: 10px 16px; min-height: 44px; background: var(--fill); border-radius: 24px }
  button:disabled { opacity: .55 }
  .matches { display: grid; gap: 5px }
  .current { color: var(--accent); font-weight: 750 }
  .options { display: grid; grid-template-columns: 1fr 1fr; gap: 10px }
  .stack { grid-template-columns: 1fr }
  .item { position: relative; min-width: 0 }
  .option {
    width: 100%;
    height: 100%;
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
  .option[aria-pressed='true'] { color: var(--accent); border-color: var(--accent); background: var(--fill-up) }
  .visual .option { padding: 6px; justify-content: center }
  .visual img { width: 100%; height: min(18svh, 170px); object-fit: contain; border-radius: 12px }
  .zoom { position: absolute; bottom: 5px; right: 6px; color: white; background: #100e14db; font-size: .8rem; padding: 8px; border-radius: 10px }
  dialog { width: min(90vw, 800px); background: var(--ink); border: 1px solid var(--line); border-radius: 22px; text-align: center }
  dialog::backdrop { background: #08060cd9 }
  dialog img { width: 100%; max-height: 70svh; object-fit: contain; margin-bottom: 15px }
  .answer { align-content: center; min-height: 48svh; font-size: 1.15rem }
  .waiting { text-align: center }
  ul { margin-top: 14px; gap: 10px 20px }
  ul li { gap: 4px }
  .hit { color: var(--right) }
  .miss { color: var(--wrong) }
  @media (max-width: 540px) {
    .options:not(.visual) { grid-template-columns: 1fr; gap: 7px }
    .option { padding: 9px 12px; min-height: 50px }
    .art { max-height: min(25svh, 180px) }
    .visual img { height: min(16svh, 130px) }
    .time { font-size: .85rem }
  }
</style>
