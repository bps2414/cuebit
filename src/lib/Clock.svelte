<script lang="ts">
  import { along, DRAIN } from './along.ts'
  import type { Game } from './game.svelte.ts'

  /** The question and the time to answer it. `steps` marks on the bar where the value drops and the next clue comes. */
  let { game, ask, startAt, endsAt, worth = '', steps = 1 }: { game: Game; ask: string; startAt: number; endsAt: number; worth?: string; steps?: number } = $props()
  const left = $derived(Math.min(Math.ceil((endsAt - startAt) / 1000), game.left(endsAt)))
</script>

<div class="ask">
  <h1 class={{ long: ask.length > 46 }}>{ask}</h1>
  <p>
    <strong class={['num', { hurry: left <= 5 }]}>{left}<span class="sr"> segundos</span></strong>
    <span class="num">{worth}</span>
  </p>
</div>
<div class="bar" aria-hidden="true">
  <i {@attach along(game, DRAIN, startAt, endsAt)}></i>
  {#each { length: steps - 1 } as _, i}<b style:left="{((i + 1) / steps) * 100}%"></b>{/each}
</div>

<style>
  .ask {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-4);
  }
  h1 {
    min-width: 0;
    font-size: var(--type-ask);
    font-weight: var(--w-bold);
    line-height: 1.1;
    letter-spacing: -0.02em;
    text-wrap: balance;
    overflow-wrap: anywhere;
    text-shadow: var(--shadow-text);
  }
  .long {
    font-size: calc((var(--type-ask) + var(--type-lead)) / 2); /* design: halfway, so a long question keeps to two lines */
  }
  p {
    flex: none;
    text-align: right;
  }
  strong {
    display: block;
    font-size: var(--type-clock);
    font-weight: var(--w-black);
    line-height: 0.85;
    letter-spacing: -0.03em;
    text-shadow: var(--shadow-text);
  }
  .hurry {
    color: var(--wrong);
  }
  /* Keeps its line when there is nothing to say, so the clock stays put. */
  p > span {
    display: block;
    min-height: 1em;
    margin-top: 0.45em;
    color: var(--soft);
    font-size: var(--type-support);
    font-weight: var(--w-strong);
    line-height: 1;
    white-space: nowrap;
  }
  .bar {
    position: relative;
    height: 0.375rem;
    margin: var(--space-3) 0;
    border-radius: var(--r-full);
    background: var(--lift-on);
    overflow: hidden;
  }
  i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--text);
    transform-origin: left;
    will-change: transform;
  }
  b {
    position: absolute;
    inset: 0 auto 0 0;
    width: 0.25rem;
    margin-left: -0.125rem;
    background: var(--ink);
  }
</style>
