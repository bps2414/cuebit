<script lang="ts">
  import type { Snippet } from 'svelte'
  /** The playlists. On phones, two lines that slide sideways: the whole shelf costs one glance and not five screens. */
  let { children }: { children: Snippet } = $props()
</script>

<ul>{@render children()}</ul>

<style>
  ul {
    display: grid;
    grid-template-rows: auto auto;
    grid-auto-flow: column;
    grid-auto-columns: min(31vw, 9.375rem);
    gap: var(--space-4) var(--space-3);
    margin: var(--space-4) calc(var(--pad) * -1) 0;
    /* Room for the outline of the chosen ones. */
    padding: 0.3125rem var(--pad);
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-padding-inline: var(--pad);
    scroll-snap-type: x proximity;
    scrollbar-width: none;
  }
  ul > :global(li) {
    scroll-snap-align: start;
  }
  @media (min-width: 1024px) {
    ul {
      grid-template-columns: repeat(auto-fill, minmax(9.25rem, 1fr));
      grid-template-rows: none;
      grid-auto-flow: row;
      gap: var(--space-5) var(--space-4);
      margin-inline: 0;
      padding-inline: 0;
      overflow: visible;
    }
  }
</style>
