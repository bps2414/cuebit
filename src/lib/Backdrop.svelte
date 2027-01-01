<script lang="ts">
  import { backdrop } from './backdrop.svelte.ts'
  import Light from './Light.svelte'

  /** The light behind the whole screen. */
  let { cover, hue = 280 }: { cover: string | null; hue?: number } = $props()
  $effect.pre(() => {
    backdrop.cover = cover
    backdrop.hue = hue
  })
</script>

<div><Light {cover} {hue} /></div>

<style>
  div {
    position: fixed;
    inset: 0;
    z-index: var(--z-under);
  }
</style>
