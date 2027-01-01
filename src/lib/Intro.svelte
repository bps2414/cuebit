<script lang="ts">
  import { MODES } from '../../shared/modes.ts'
  import type { Snapshot } from '../../shared/types.ts'
  import FitTitle from './FitTitle.svelte'
  import type { Game } from './game.svelte.ts'

  /** Before a round: the first one says what the mode is about and counts down, the others only say which one comes. */
  let { game, snap, round, until, note = '' }: { game: Game; snap: Snapshot; round: number; /** 0 while still loading. */ until: number; note?: string } = $props()
  const mode = $derived(MODES[snap.settings.mode])
  const left = $derived(until ? game.left(until) : 0)
</script>

<div class="intro">
  {#if round === 0}
    <div>
      <FitTitle text={mode.name} />
      <p>{mode.text}</p>
    </div>
    <div class="count" aria-live="assertive">
      {#if left}{#key left}<strong class="num">{left}</strong>{/key}
      {:else}<span>{note || 'Carregando…'}</span>{/if}
    </div>
  {:else}
    <p class="num nth"><strong>{round + 1}</strong>{#if MODES[snap.settings.mode].rule !== 'lives'} de {snap.total}{/if}</p>
    {#if note}<p>{note}</p>{/if}
  {/if}
</div>

<style>
  .intro {
    container-type: inline-size;
    display: grid;
    align-content: center;
    gap: var(--space-5);
    width: 100%;
    max-width: 44rem;
    margin: auto;
  }
  p {
    max-width: 34ch;
    margin-top: var(--space-3);
    font-size: var(--type-lead);
    line-height: 1.3;
    text-wrap: pretty;
  }
  .count {
    min-height: var(--type-hero);
    color: var(--soft);
  }
  .count strong {
    display: block;
    width: max-content;
    color: var(--text);
    font-size: var(--type-hero);
    font-weight: var(--w-black);
    font-stretch: 125%;
    line-height: 1;
    animation: beat var(--show) var(--ease) both;
  }
  @keyframes beat {
    from {
      opacity: 0;
      transform: scale(1.3);
    }
  }
  .nth {
    margin: 0;
    color: var(--soft);
  }
  .nth strong {
    color: var(--text);
    font-size: var(--type-hero);
    font-weight: var(--w-black);
    font-stretch: 125%;
    line-height: 1;
  }
</style>
