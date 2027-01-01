<script lang="ts">
  import type { Snippet } from 'svelte'
  import { backdrop } from './backdrop.svelte.ts'
  import Light from './Light.svelte'
  /**
   * Phones: what to do next stays under the thumb while the rest scrolls behind.
   * It lines up with the content box of its parent; where the parent has no side padding, --dock-pad says how far in the content is.
   * Goes last in a centred element that clips what goes past its sides and has no container-type: that would hold the light in place.
   */
  let { children }: { children: Snippet } = $props()
</script>

<div class="dock">
  <!-- The same light as the background, in the same place. A colour of its own would cut the screen in two. -->
  <div class="behind"><Light cover={backdrop.cover} hue={backdrop.hue} still /></div>
  {@render children()}
</div>

<style>
  .dock {
    position: sticky;
    bottom: 0;
    z-index: var(--z-bar);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
    margin: auto calc(50% - 50vw) 0;
    padding: var(--space-3) calc(50vw - 50% + var(--dock-pad, 0px)) max(var(--space-4), env(safe-area-inset-bottom));
  }
  .behind {
    position: absolute;
    inset: -1.25rem 0 0;
    z-index: var(--z-under);
    clip-path: inset(0);
    mask-image: linear-gradient(transparent, #000 1.5rem);
    pointer-events: none;
  }
  /* Where the screen itself is darker than its light, as under a cover. */
  .behind::after {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--dock-shade, none);
  }
</style>
