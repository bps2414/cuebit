<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion'
  import type { Media } from '../../shared/quiz.ts'
  import { loadScene } from './scenes.ts'

  let { media, alt }: { media: Media; alt: string } = $props()
  /** The previous stage stays up until the next one is here. */
  let shown = $state.raw<{ kind: Media['kind']; src: string } | null>(null)
  let failed = $state(false)

  $effect(() => {
    const { kind, url } = media
    let stale = false
    const show = (tries: number) => {
      loadScene(url).then(
        (src) => {
          if (stale) return
          failed = false
          shown = { kind, src }
        },
        () => {
          if (stale) return
          if (tries) setTimeout(() => !stale && show(tries - 1), 700)
          else failed = true
        },
      )
    }
    show(3)
    return () => (stale = true)
  })
</script>

<div class="scene">
  {#if shown?.kind === 'video'}
    {#key shown.src}
      <!-- Silent files: there is nothing to caption. -->
      <video src={shown.src} aria-label={alt} muted loop playsinline disablepictureinpicture autoplay={!prefersReducedMotion.current} controls={prefersReducedMotion.current}></video>
    {/key}
  {:else if shown}
    <img src={shown.src} {alt} />
  {:else}
    <p>{failed ? 'Essa cena não carregou no seu aparelho.' : 'Carregando a cena…'}</p>
  {/if}
</div>

<style>
  .scene {
    width: 100%;
    max-width: calc(min(44svh, 420px) * 16 / 9);
    aspect-ratio: 16 / 9;
    display: grid;
    place-items: center;
    overflow: hidden;
    border-radius: 15px;
    background: #000;
  }
  video, img { width: 100%; height: 100%; min-height: 0; object-fit: contain }
  p { color: var(--soft); padding: 16px }
  @media (max-width: 540px) {
    .scene { max-width: calc(34svh * 16 / 9) }
  }
</style>
