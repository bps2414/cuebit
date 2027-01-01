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
    border-radius: var(--r-s);
  }
  .art {
    position: relative;
    display: block;
    aspect-ratio: 1;
    margin-bottom: var(--space-2);
    border-radius: var(--r-s);
    background: var(--ink);
    box-shadow: var(--shadow-float);
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: inherit;
    /* Opacity over a dark ground looks like a darker picture, without a GPU filter pass. */
    opacity: 0.8;
    transition: opacity var(--show) var(--ease);
  }
  .tile:hover img,
  .on img {
    opacity: 1;
  }
  .on .art {
    outline: 0.1875rem solid var(--text);
    outline-offset: 0.125rem;
  }
  .mark {
    position: absolute;
    right: var(--space-2);
    bottom: var(--space-2);
    display: grid;
    place-items: center;
    width: 1.875rem;
    height: 1.875rem;
    border-radius: 50%;
    background: var(--text);
    color: var(--ink);
    transform: scale(0);
    transition: transform var(--quick) var(--ease);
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
    font-weight: var(--w-strong);
    line-height: 1.22;
    overflow-wrap: anywhere;
  }
  small {
    color: var(--soft);
    font-size: var(--type-note);
  }
  .remove {
    position: absolute;
    top: 0;
    right: 0;
    display: grid;
    place-items: center;
    width: var(--touch);
    height: var(--touch);
  }
  .remove :global(svg) {
    padding: 0.3125rem;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 50%;
    background: var(--well-on);
  }
</style>
