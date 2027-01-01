<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Attachment } from 'svelte/attachments'
  import { coverUrl } from '../../shared/types.ts'
  import { paintBlurred } from './blur.ts'
  import Icon from './Icon.svelte'

  /** One possible answer. Without `onpick` it only shows itself, as on a TV. */
  let {
    title,
    sub = '',
    cover,
    art = false,
    fog,
    n,
    hint,
    state = '',
    disabled = false,
    onpick,
    children,
  }: {
    title: string
    sub?: string
    cover?: string
    /** The cover is the answer, so there is nothing else to show. */
    art?: boolean
    /** Clears a blurred cover along the round. */
    fog?: Attachment<HTMLElement>
    /** The key that answers with it. */
    n?: number
    hint?: string
    state?: '' | 'chosen' | 'cut' | 'right' | 'wrong'
    disabled?: boolean
    onpick?: () => void
    children?: Snippet
  } = $props()
  const veil = (url: string) => (canvas: HTMLCanvasElement) => paintBlurred(canvas, url, { size: 48, blur: 6, fallbackSize: 8 })
</script>

<svelte:element
  this={onpick ? 'button' : 'div'}
  class={['option', state, { art, thumbed: cover && !art }]}
  disabled={onpick ? disabled : undefined}
  aria-pressed={onpick ? state === 'chosen' : undefined}
  aria-label={art ? hint : undefined}
  role={onpick ? undefined : 'group'}
  onclick={onpick}
>
  {#if cover}
    <span class="cover">
      <img src={coverUrl(cover, art ? 264 : 120)} alt="" decoding="async" />
      {#if fog}<canvas width="48" height="48" aria-hidden="true" {@attach veil(coverUrl(cover, 120))} {@attach fog}></canvas>{/if}
    </span>
  {/if}
  {#if !art}
    {#if n}<kbd>{n}</kbd>{/if}
    <span class="name"><b>{title}</b>{#if sub}<small>{sub}</small>{/if}</span>
  {/if}
  {#if state === 'right'}<span class="mark"><Icon name="check" size={24} /></span>{/if}
  {@render children?.()}
</svelte:element>

<style>
  .option {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: var(--choice, 3.5rem);
    padding: 0.4375rem var(--space-4);
    border-radius: var(--r-m);
    background: var(--well);
    /* The tap answers at once; only what follows may take its time. */
    transition:
      opacity var(--quick),
      transform var(--quick) var(--ease);
  }
  @media (hover: hover) {
    button.option:hover:not(:disabled) {
      background: var(--well-on);
    }
  }
  .option:active:not(:disabled):is(button) {
    transform: scale(0.98);
  }
  button.option:disabled:not(.chosen),
  .wrong {
    opacity: 0.55;
  }
  .chosen,
  .right {
    background: var(--text);
    color: var(--ink);
  }
  button.option.cut {
    opacity: 0.22;
    text-decoration: line-through;
  }
  .thumbed {
    padding-left: 0.4375rem;
  }
  .cover {
    position: relative;
    flex: none;
    width: calc(var(--choice, 3.5rem) - 0.875rem);
    aspect-ratio: 1;
    border-radius: var(--r-s);
    overflow: hidden;
  }
  img,
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  canvas {
    will-change: opacity;
  }
  .name {
    flex: 1;
    min-width: 0;
  }
  b,
  small {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    overflow-wrap: anywhere;
  }
  b {
    font-size: var(--type-body);
    font-weight: var(--w-bold);
    line-height: 1.18;
  }
  small {
    -webkit-line-clamp: 1;
    line-clamp: 1;
    font-size: var(--type-support);
    line-height: 1.3;
    opacity: 0.8;
  }
  kbd {
    display: none;
    flex: none;
    font: inherit;
    font-weight: var(--w-bold);
    opacity: 0.6;
  }
  @media (hover: hover) {
    kbd {
      display: block;
    }
  }
  .mark {
    flex: none;
  }
  .art {
    position: relative;
    display: block;
    min-height: 0;
    padding: 0;
    background: none;
  }
  .art .cover {
    display: block;
    width: 100%;
    border-radius: var(--r-m);
  }
  .art:is(.chosen, .right) {
    outline: 0.25rem solid var(--text);
    outline-offset: 0.125rem;
  }
  .art .mark {
    position: absolute;
    top: var(--space-2);
    right: var(--space-2);
    padding: var(--space-1);
    border-radius: 50%;
    background: var(--text);
  }
</style>
