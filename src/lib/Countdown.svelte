<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Snapshot } from '../../shared/types.ts'
  import { along, DRAIN } from './along.ts'
  import type { Game } from './game.svelte.ts'

  /** How long until a screen goes on by itself. Thinner and quieter than the time to answer, so nobody takes one for the other. */
  let { game, snap, text, children }: { game: Game; snap: Snapshot; /** What comes next, such as "Próxima". */ text: string; children?: Snippet } = $props()
  const since = $derived(snap.since)
  const until = $derived(snap.until)
  const left = $derived(game.left(until))
</script>

<div class="countdown">
  <p role="timer">
    <span class="num">{left ? `${text} em ${left}` : `${text} já vem`}</span>
    <span class="track" aria-hidden="true"><i {@attach along(game, DRAIN, since, until)}></i></span>
  </p>
  {@render children?.()}
</div>

<style>
  .countdown {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3) var(--space-4);
    width: 100%;
  }
  p {
    flex: 1 1 9rem;
    display: grid;
    gap: var(--space-2);
    font-weight: var(--w-strong);
    line-height: 1.2;
  }
  .track {
    height: 0.1875rem;
    border-radius: var(--r-full);
    background: var(--lift-on);
    overflow: hidden;
  }
  i {
    display: block;
    height: 100%;
    background: var(--text);
    transform-origin: left;
  }
</style>
