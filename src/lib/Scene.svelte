<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion'
  import type { Media, Rest } from '../../shared/quiz.ts'
  import { loadScene } from './scenes.ts'

  let { media, alt, rest }: { media: Media; alt: string; rest?: Rest } = $props()
  /** The previous stage stays up until the next one is here. */
  let shown = $state.raw<{ kind: Media['kind']; src: string; from: number } | null>(null)
  let failed = $state(false)

  // Every snapshot brings new objects. Only a new address may touch what is playing.
  const kind = $derived(media.kind)
  const url = $derived(media.url)
  const restUrl = $derived(rest?.media.url)
  const from = $derived(rest?.from ?? 0)

  $effect(() => {
    let stale = false
    const steps = [{ kind, src: url, from: 0 }]
    // What was on screen first, then on from there.
    if (restUrl) steps.push({ kind: 'video', src: restUrl, from })
    const show = (step: number, tries: number) => {
      const next = steps[step]
      if (!next) return
      loadScene(next.src).then(
        (src) => {
          if (stale) return
          failed = false
          shown = { ...next, src }
          show(step + 1, 3)
        },
        () => {
          if (stale) return
          if (tries) setTimeout(() => !stale && show(step, tries - 1), 700)
          else failed = true
        },
      )
    }
    show(0, 3)
    return () => (stale = true)
  })
</script>

<div class="scene">
  {#if shown?.kind === 'video'}
    {#key shown.src}
      <!-- Silent files: there is nothing to caption. -->
      <video src={shown.src} onloadedmetadata={(e) => shown?.from && (e.currentTarget.currentTime = shown.from)} aria-label={alt} muted loop playsinline disablepictureinpicture autoplay={!prefersReducedMotion.current} controls={prefersReducedMotion.current}></video>
    {/key}
  {:else if shown}
    <img src={shown.src} {alt} />
  {:else}
    <p>{failed ? 'Essa cena não carregou no seu aparelho.' : 'Carregando a cena…'}</p>
  {/if}
</div>

<style>
  /* As wide as the place it is given, always whole: a cropped picture could hide the one thing that tells. */
  .scene {
    display: grid;
    place-items: center;
    width: 100%;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    background: var(--ink);
  }
  video,
  img {
    width: 100%;
    height: 100%;
    min-height: 0;
    object-fit: contain;
  }
  p {
    padding: var(--space-4);
    color: var(--soft);
  }
</style>
