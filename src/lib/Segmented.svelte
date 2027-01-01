<script lang="ts" generics="T extends string | number">
  let { label, options, value, onpick }: { label: string; options: { value: T; text: string }[]; value: T; onpick: (v: T) => void } = $props()
</script>

<fieldset>
  <legend>{label}</legend>
  <div>
    {#each options as o (o.value)}
      <button type="button" class="num" aria-pressed={o.value === value} onclick={() => onpick(o.value)}>{o.text}</button>
    {/each}
  </div>
</fieldset>

<style>
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    min-width: 0;
  }
  legend {
    padding: 0;
    margin-bottom: var(--space-2);
    color: var(--soft);
    font-size: var(--type-support);
  }
  div {
    display: inline-flex;
    padding: var(--space-1);
    border-radius: var(--r-l);
    background: var(--well);
  }
  button {
    min-width: 2.875rem;
    min-height: 2.625rem;
    padding: 0 var(--space-3);
    border-radius: var(--r-m);
    text-align: center;
    font-weight: var(--w-strong);
    white-space: nowrap;
    transition: background-color var(--quick);
  }
  @media (hover: hover) {
    button:hover {
      background: var(--lift);
    }
  }
  button[aria-pressed='true'] {
    background: var(--text);
    color: var(--ink);
  }
  /* Phones: the whole width, in equal parts big enough for a thumb. */
  @media (max-width: 1023px) {
    fieldset {
      width: 100%;
    }
    div {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
    }
    button {
      min-width: 0;
      min-height: 3rem;
      padding: 0 var(--space-1);
    }
  }
</style>
