<script lang="ts">
  import { coverUrl } from '../../shared/types.ts'
  import { lite } from './device.svelte.ts'
  let { cover, hue = 280 }: { cover: string | null; hue?: number } = $props()
</script>

<!-- The current cover, melted into light for the whole screen. -->
<div class="backdrop" aria-hidden="true">
  {#key cover}
    {#if cover && !lite.on}<div class="light" style:background-image="url({coverUrl(cover, 120)})"></div>
    {:else}<div class="plain" style:--hue={hue}></div>{/if}
  {/key}
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: -1;
    overflow: hidden;
    background: var(--ink);
  }
  .light {
    position: absolute;
    inset: -22%;
    background-size: cover;
    background-position: center;
    filter: blur(64px) saturate(1.5) brightness(0.29);
    animation: in 1.2s var(--ease);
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
