<script lang="ts">
  import { roundHue } from './hue.ts'
  import Icon from './Icon.svelte'

  /** A player as a coloured initial, the same colour everywhere: lobby, rounds, chat and TV. Sized by its font. */
  let { n, name, done = false, off = false }: { n: number; name: string; done?: boolean; off?: boolean } = $props()
  const initial = $derived([...name.trim()][0]?.toUpperCase() ?? '?')
</script>

<span class={['who', { off }]} style:--hue={roundHue(n)} title={name}>
  <i aria-hidden="true">{initial}</i>
  {#if done}<b><Icon name="check" size={14} /></b>{/if}
</span>

<style>
  .who {
    position: relative;
    display: inline-grid;
    flex: none;
    width: 2.25em;
    height: 2.25em;
  }
  i {
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: oklch(0.8 0.13 var(--hue));
    color: var(--ink);
    font-style: normal;
    font-weight: var(--w-black);
    line-height: 1;
  }
  .off {
    opacity: 0.45;
  }
  b {
    position: absolute;
    right: -0.3em;
    bottom: -0.3em;
    display: grid;
    place-items: center;
    width: 1.2em;
    height: 1.2em;
    border-radius: 50%;
    background: var(--text);
    color: var(--ink);
  }
  b :global(svg) {
    width: 78%;
    height: 78%;
    stroke-width: 3.4;
  }
</style>
