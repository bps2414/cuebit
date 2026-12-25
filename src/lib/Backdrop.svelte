<script lang="ts">
  import { coverUrl } from '../../shared/types.ts'
  import { paintBlurred } from './blur.ts'

  let { cover, hue = 280 }: { cover: string | null; hue?: number } = $props()

  // Pre-blurs the 120px cover onto a 64x64 canvas once; the GPU scales it smoothly for free,
  // preserving the exact ambient light look even on low-end phones with zero per-frame blur cost.
  const paint = (url: string) => (canvas: HTMLCanvasElement) =>
    paintBlurred(
      canvas,
      url,
      { size: 64, blur: 4, extra: 'saturate(1.5) brightness(0.29)', fallbackSize: 10, fallbackDarken: 0.72 },
      () => canvas.classList.add('ready'),
    )
</script>

<!-- The current cover, melted into light for the whole screen. -->
<div class="backdrop" aria-hidden="true">
  {#key cover}
    {#if cover}
      <canvas class="light" width="64" height="64" {@attach paint(coverUrl(cover, 120))}></canvas>
    {:else}
      <div class="plain" style:--hue={hue}></div>
    {/if}
  {/key}
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: -1;
    overflow: hidden;
    background: var(--ink);
    contain: strict;
  }
  .light {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0;
    transition: opacity 1.2s var(--ease);
  }
  .light:global(.ready) {
    opacity: 1;
  }
  .plain {
    position: absolute;
    inset: 0;
    background: linear-gradient(160deg, oklch(0.32 0.09 var(--hue)), oklch(0.2 0.05 calc(var(--hue) + 50)));
    animation: in 1.2s var(--ease);
  }
  @keyframes in {
    from {
      opacity: 0;
    }
  }
</style>
