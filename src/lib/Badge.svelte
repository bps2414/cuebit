<script lang="ts">
  /** How many messages nobody read yet. Nothing at all when there are none. */
  let { count }: { count: number } = $props()
</script>

{#if count > 0}<span class="num">{count > 9 ? '9+' : count}</span>{/if}

<style>
  span {
    display: inline-grid;
    place-items: center;
    min-width: 1.25rem;
    height: 1.25rem;
    padding: 0 var(--space-1);
    border-radius: var(--r-full);
    background: var(--text);
    color: var(--ink);
    font-size: var(--type-note);
    font-weight: var(--w-bold);
    line-height: 1;
  }
</style>
