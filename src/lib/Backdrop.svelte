<script lang="ts">
  import { coverUrl } from '../../shared/types.ts'
  let { cover }: { cover: string | null } = $props()
</script>

<!-- The current cover, melted into light for the whole screen. -->
<div class="backdrop" aria-hidden="true">
  {#key cover}
    {#if cover}<div class="light" style:background-image="url({coverUrl(cover, 120)})"></div>{/if}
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
  @keyframes in {
    from {
      opacity: 0;
    }
  }
</style>
