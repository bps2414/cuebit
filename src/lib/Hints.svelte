<script lang="ts">
  /** The hints of a question. Those still to come already have their place, so nothing moves when they arrive. */
  let { hints, total = 2 }: { hints: string[]; total?: number } = $props()
</script>

<ol aria-live="polite">
  {#each { length: total } as _, i (i)}
    <li class={{ out: hints[i] }}><b>Dica {i + 1}</b><span>{hints[i] ?? 'a caminho'}</span></li>
  {/each}
</ol>

<style>
  ol {
    display: grid;
    gap: var(--space-2);
    width: 100%;
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    /* Room for two lines. */
    min-height: 3.5rem;
    padding: var(--space-2) var(--space-4);
    border: 1px dashed var(--line);
    border-radius: var(--r-m);
    color: var(--soft);
    line-height: 1.3;
  }
  .out {
    border-color: transparent;
    background: var(--lift);
    color: var(--text);
  }
  .out span {
    animation: arrive var(--show) var(--ease) both;
  }
  @keyframes arrive {
    from {
      opacity: 0;
    }
  }
  b {
    flex: none;
    font-size: var(--type-support);
    font-weight: var(--w-bold);
  }
</style>
