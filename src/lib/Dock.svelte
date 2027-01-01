<script lang="ts">
  import type { Snippet } from 'svelte'
  /** Phones: what to do next stays under the thumb while the rest scrolls behind. Goes last, inside a centred element that clips what goes past the sides. */
  let { children }: { children: Snippet } = $props()
</script>

<div class="dock">{@render children()}</div>

<style>
  .dock {
    position: sticky;
    bottom: 0;
    z-index: var(--z-bar);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
    margin: auto calc(50% - 50vw) 0;
    padding: var(--space-3) calc(50vw - 50%) max(var(--space-4), env(safe-area-inset-bottom));
    background: var(--ink);
  }
</style>
