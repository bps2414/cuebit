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
    margin-bottom: 8px;
    color: var(--soft);
    font-size: 0.9375rem;
  }
  div {
    display: inline-flex;
    padding: 4px;
    border-radius: 24px;
    background: rgb(0 0 0 / 0.3);
  }
  button {
    min-width: 46px;
    height: 42px;
    padding: 0 12px;
    border-radius: 20px;
    text-align: center;
    font-weight: 650;
    white-space: nowrap;
    transition: background-color 0.2s;
  }
  @media (hover: hover) {
    button:hover {
      background: var(--fill);
    }
  }
  button[aria-pressed='true'] {
    background: #fff;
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
      height: 48px;
      padding: 0 4px;
    }
  }
</style>
