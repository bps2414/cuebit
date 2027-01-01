<script lang="ts">
  // Archivo stretches from 62% to 125%: short titles go wide, long ones narrow, so every title fills the line.
  let { text, tag = 'h1', max = 1, label }: { text: string; tag?: 'h1' | 'h2' | 'p'; max?: number; label?: string } = $props()
  const length = $derived(Math.max(text.length, ...text.split(/\s+/).map((w) => w.length * 1.7)))
  const width = $derived(Math.round(Math.max(62, Math.min(125, 134 - length * 2.6))))
  const size = $derived(Math.max(0.36, Math.min(1, 9.5 / Math.max(9.5, length * 0.62))) * max)
</script>

<svelte:element this={tag} class="fit" aria-label={label} style:font-stretch="{width}%" style:--k={size}>{text}</svelte:element>

<style>
  .fit {
    font-size: clamp(1.75rem, calc(var(--k) * min(19cqi, var(--type-hero))), var(--type-hero)); /* design: a title grows to fill its line */
    font-weight: var(--w-black);
    line-height: 0.96;
    letter-spacing: -0.03em;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }
</style>
