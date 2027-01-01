<script lang="ts">
  import type { Snippet } from 'svelte'
  import FitTitle from './FitTitle.svelte'
  /** A screen with one thing to say or to ask: joining, a closed room, no connection. */
  let { title, children }: { title?: string; children: Snippet } = $props()
</script>

<main>
  {#if title}<FitTitle text={title} />{/if}
  {@render children()}
</main>

<style>
  main {
    container-type: inline-size;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
    gap: var(--space-4);
    min-height: 100svh;
    max-width: 35rem;
    margin: 0 auto;
    padding: var(--space-6) var(--pad);
  }
  main > :global(.btn) {
    justify-self: start;
  }
  main > :global(p) {
    font-size: var(--type-body);
  }
  main > :global(small) {
    color: var(--soft);
    font-size: var(--type-support);
  }
  /* Near the thumb. */
  @media (max-width: 1023px) {
    main {
      align-content: end;
      padding-bottom: max(var(--space-6), env(safe-area-inset-bottom));
    }
    main > :global(.btn) {
      justify-self: stretch;
    }
  }
</style>
