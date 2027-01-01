<script lang="ts">
  import type { Snapshot } from '../../shared/types.ts'
  import Icon from './Icon.svelte'
  import { resultOf, tookPart } from './results.ts'
  import Who from './Who.svelte'

  /** Who got it and who did not, in two lines at most, for rooms too big to see the whole scoreboard at once. */
  let { snap }: { snap: Snapshot } = $props()
  const people = $derived(tookPart(snap).map((p) => ({ p, hit: !!resultOf(snap, p.n)?.hit })))
</script>

<div class="hits">
  {#each [true, false] as hit}
    {const group = $derived(people.filter((x) => x.hit === hit))}
    {#if group.length}
      <div class={{ hit }} role="group" aria-label={hit ? 'Acertaram' : 'Não acertaram'}>
        <Icon name={hit ? 'check' : 'x'} size={22} />
        <ul>{#each group as { p } (p.n)}<li><Who n={p.n} name={p.name} /><span class="sr">{p.name}</span></li>{/each}</ul>
      </div>
    {/if}
  {/each}
</div>

<style>
  .hits {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
  }
  .hits > div {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--wrong);
  }
  .hits > .hit {
    color: var(--right);
  }
  .hits :global(svg) {
    flex: none;
  }
  /* When they do not fit side by side, they overlap instead of wrapping. */
  ul {
    display: flex;
    flex: 1;
    min-width: 0;
    gap: var(--space-1);
    font-size: var(--type-note);
  }
  li {
    flex: 0 1 auto;
    min-width: 0;
  }
  li:last-child {
    flex-shrink: 0;
  }
</style>
