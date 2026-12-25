<script lang="ts">
  import { coverUrl, songCount, type ListSummary } from '../../shared/types.ts'
  import { listName } from './api.ts'
  import Icon from './Icon.svelte'
  let { list, on, onpick, onremove }: { list: ListSummary; on: boolean; onpick: () => void; onremove?: () => void } = $props()
  const name = $derived(listName(list))
</script>

<li>
  <button class={['tile', { on }]} aria-pressed={on} onclick={onpick}>
    <span class="art">
      {#if list.covers[0]}<img src={coverUrl(list.covers[0], 264)} alt="" loading="lazy" decoding="async" width="264" height="264" />{/if}
      <span class="mark"><Icon name="check" size={18} /></span>
    </span>
    <strong>{name}</strong>
    <small class="num">{list.truncated ? 'primeiras ' : ''}{songCount(list.total)}</small>
  </button>
  {#if onremove}
    <button class="remove" onclick={onremove} aria-label="Tirar {name} daqui"><Icon name="x" size={16} /></button>
  {/if}
</li>

<style>
  li {
    position: relative;
    min-width: 0;
    contain: layout style;
  }
  .tile {
    display: block;
    width: 100%;
    border-radius: 12px;
  }
  .art {
    position: relative;
    display: block;
    aspect-ratio: 1;
    margin-bottom: 9px;
    border-radius: 12px;
    background: #000;
    box-shadow: 0 10px 24px -10px rgb(0 0 0 / 0.55);
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: inherit;
    /* Opacity over #000 is mathematically identical to brightness(0.8) without creating GPU filter passes. */
    opacity: 0.8;
    transition: opacity 0.45s var(--ease);
  }
  .tile:hover img,
  .on img {
    opacity: 1;
  }
  .on .art {
    outline: 3px solid #fff;
    outline-offset: 2px;
  }
  .mark {
    position: absolute;
    right: 8px;
    bottom: 8px;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: #fff;
    color: var(--ink);
    transform: scale(0);
    transition: transform 0.35s var(--ease);
  }
  .on .mark {
    transform: none;
  }
  strong {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    font-weight: 650;
    line-height: 1.22;
    overflow-wrap: anywhere;
  }
  small {
    color: var(--soft);
    font-size: 0.875rem;
  }
  .remove {
    position: absolute;
    top: 0;
    right: 0;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
  }
  .remove :global(svg) {
    padding: 5px;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: rgb(0 0 0 / 0.62);
  }
</style>
