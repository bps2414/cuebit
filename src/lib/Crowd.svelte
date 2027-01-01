<script lang="ts">
  import type { Snapshot } from '../../shared/types.ts'
  import { formatList } from './format.ts'
  import { playing } from './results.ts'
  import Who from './Who.svelte'

  /** Who already answered. `names` writes them out, where there is room. */
  let { snap, names = false }: { snap: Snapshot; names?: boolean } = $props()
  const people = $derived(playing(snap))
  const missing = $derived(people.filter((p) => !p.answered))
  const mine = $derived(people.find((p) => p.n === snap.me))
  const text = $derived(
    !snap.me
      ? `${people.length - missing.length} de ${people.length}`
      : mine && !mine.answered
        ? ''
        : missing.length > 2 || (people.length > 6 && missing.length)
          ? `Faltam ${missing.length}`
          : missing.length
            ? `${missing.length > 1 ? 'Faltam' : 'Falta'} ${formatList(missing.map((p) => p.name))}`
            : '',
  )
</script>

<div class={['crowd', { names }]}>
  <ul aria-label="Quem já respondeu">
    {#each people as p (p.n)}
      <li>
        <Who n={p.n} name={p.name} done={p.answered} off={p.away} />
        {#if names}<span class="name" aria-hidden="true">{p.name}</span>{/if}
        <span class="sr">{p.name}{p.answered ? ', respondeu' : ''}</span>
      </li>
    {/each}
  </ul>
  {#if text}<p>{text}</p>{/if}
</div>

<style>
  .crowd {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    min-height: 2.25rem;
    color: var(--soft);
    font-size: var(--type-support);
  }
  ul {
    display: flex;
    flex: 1;
    min-width: 0;
    gap: var(--space-2);
  }
  /* When they do not fit side by side, they overlap instead of wrapping. */
  li {
    display: flex;
    flex: 0 1 auto;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }
  li:last-child {
    flex-shrink: 0;
  }
  li :global(.who) {
    font-size: var(--type-support);
  }
  p {
    flex: none;
    max-width: 50%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .names ul {
    gap: var(--space-5);
  }
  .name {
    min-width: 0;
    overflow: hidden;
    color: var(--text);
    font-weight: var(--w-strong);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
