<script lang="ts">
  import type { Snippet } from 'svelte'
  /** Desktop, outside a game: what to choose on the left, and what is being put together always in sight on the right. */
  let { label, top, side, foot, fixed = false, children }: { label: string; top?: Snippet; side: Snippet; foot: Snippet; /** The side takes care of its own scrolling. */ fixed?: boolean; children: Snippet } = $props()
</script>

<div class="desk">
  <main>{@render children()}</main>
  <aside aria-label={label}>
    {@render top?.()}
    <div class={['side', { fixed }]}>{@render side()}</div>
    <div class="foot">{@render foot()}</div>
  </aside>
</div>

<style>
  .desk {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 25rem;
    max-width: 110rem;
    margin: 0 auto;
  }
  main {
    display: grid;
    align-content: start;
    gap: var(--space-6);
    min-width: 0;
    padding: var(--space-5) var(--pad) 4rem;
  }
  main > :global(*) {
    min-width: 0;
  }
  aside {
    --inset: 1.75rem;
    position: sticky;
    top: 0;
    display: flex;
    flex-direction: column;
    height: 100svh;
    background: var(--well);
  }
  .side {
    flex: 1;
    min-height: 0;
    padding: 0 var(--inset) var(--inset);
    overflow-y: auto;
    scrollbar-width: thin;
  }
  .fixed {
    padding-bottom: var(--space-4);
    overflow: hidden;
  }
  .foot {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-4) var(--inset) var(--space-5);
    border-top: 1px solid var(--line);
  }
</style>
