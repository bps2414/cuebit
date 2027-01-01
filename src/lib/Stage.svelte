<script lang="ts">
  import { onMount } from 'svelte'
  import { coverUrl } from '../../shared/types.ts'
  import { isPlaying, level, onPlayState } from './audio.ts'
  import { paintBlurred } from './blur.ts'
  import { lite } from './device.svelte.ts'

  /** The light behind a round. On the reveal the picture of the answer takes its place. */
  let { round, hue, cover = null, still = false }: { round: number; hue: number; cover?: string | null; still?: boolean } = $props()

  let glowEl = $state<HTMLElement>()
  let sharpEl = $state<HTMLElement>()
  const blurReveal = (url: string) => (canvas: HTMLCanvasElement) => paintBlurred(canvas, url, { size: 64, blur: 4, fallbackSize: 12 })

  // The light breathes with the low end of the song, driving transforms directly on GPU layers.
  onMount(() => {
    if (still || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let swell = 0
    let applied = -1
    let lastSample = 0
    let target = 0
    const sampleInterval = lite.on ? 33 : 16
    const draw = (now: number) => {
      frame = 0
      if (document.hidden) return
      const active = isPlaying()
      if (active) {
        if (now - lastSample >= sampleInterval) {
          target = level()
          lastSample = now
        }
      } else {
        target = 0
      }
      swell += (target - swell) * 0.22
      if (!active && swell < 0.001) {
        swell = 0
        if (applied !== 0) {
          if (glowEl) glowEl.style.transform = ''
          if (sharpEl) sharpEl.style.transform = ''
          applied = 0
        }
        return
      }
      if (Math.abs(swell - applied) >= 0.0005) {
        if (glowEl) glowEl.style.transform = `scale(${(1 + swell * 0.35).toFixed(4)})`
        if (sharpEl) sharpEl.style.transform = `scale(${(1.08 + swell * 0.07).toFixed(4)})`
        applied = swell
      }
      frame = requestAnimationFrame(draw)
    }
    const kick = () => {
      if (!frame && !document.hidden && (isPlaying() || swell > 0.001)) frame = requestAnimationFrame(draw)
    }
    const offPlay = onPlayState(kick)
    document.addEventListener('visibilitychange', kick)
    kick()
    return () => {
      offPlay()
      document.removeEventListener('visibilitychange', kick)
      if (frame) cancelAnimationFrame(frame)
    }
  })
</script>

<div class={['stage', { lit: cover }]} aria-hidden="true">
  {#key round}
    <div class="art">
      <!-- Light only, unrelated to the song: any album art here would hint at the answer. -->
      <div class="glow" bind:this={glowEl} style:--hue={hue}></div>
      {#if cover}
        <div class="sharp">
          <div class="inner" bind:this={sharpEl}>
            {#if cover.includes('/')}
              <img src={cover} alt="" onload={(e) => e.currentTarget.classList.add('in')} class="late" />
            {:else}
              <img
                src={coverUrl(cover, 500)}
                srcset={`${coverUrl(cover, 500)} 500w, ${coverUrl(cover, 1000)} 1000w`}
                sizes="(min-width: 1024px) 50vw, 100vw"
                decoding="async"
                alt=""
              />
              <canvas width="64" height="64" {@attach blurReveal(coverUrl(cover, 120))}></canvas>
            {/if}
          </div>
        </div>
      {/if}
    </div>
  {/key}
</div>

<style>
  .stage {
    position: absolute;
    inset: 0 0 auto;
    height: min(100vw, 66svh);
    overflow: hidden;
    mask-image: linear-gradient(#000 50%, transparent);
    z-index: var(--z-under);
  }
  .art,
  .sharp,
  .inner {
    position: absolute;
    inset: 0;
  }
  .sharp {
    overflow: hidden;
  }
  .art {
    animation: arrive 0.9s var(--ease);
  }
  .glow {
    position: absolute;
    inset: -12%;
    background:
      radial-gradient(45% 50% at 30% 35%, oklch(0.56 0.17 var(--hue)), transparent),
      radial-gradient(50% 45% at 75% 55%, oklch(0.48 0.15 calc(var(--hue) + 40)), transparent),
      radial-gradient(60% 50% at 50% 85%, oklch(0.44 0.13 calc(var(--hue) - 40)), transparent);
    will-change: transform;
  }
  .inner {
    transform: scale(1.08);
    will-change: transform;
  }
  img,
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 25%;
  }
  img {
    animation: arrive 0.85s var(--ease) both;
  }
  .late {
    animation: none;
    opacity: 0;
    transition: opacity var(--show) var(--ease);
  }
  .late:global(.in) {
    opacity: 1;
  }
  canvas {
    animation: clear 0.9s var(--ease) both;
  }
  @keyframes arrive {
    from {
      opacity: 0;
    }
  }
  @keyframes clear {
    from {
      opacity: 0.92;
    }
    to {
      opacity: 0;
    }
  }
  /* The top bar stays readable over any cover. */
  .lit::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(var(--veil), var(--well-on) 3rem, transparent 8rem, transparent 45%, var(--well));
  }
  :global([data-screen='tv']) .stage {
    height: 100%;
    mask-image: none;
  }
  @media (min-width: 1024px) {
    .stage {
      height: 100%;
      mask-image: none;
    }
    .sharp {
      right: auto;
      width: var(--half, 50vw);
      mask-image: linear-gradient(90deg, #000 62%, transparent);
    }
    .lit::after {
      background: linear-gradient(var(--veil), var(--well-on) 4rem, transparent 9rem), linear-gradient(90deg, transparent 34%, var(--well-on) 56%);
    }
  }
</style>
