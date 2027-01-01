<script lang="ts">
  import type { ListSummary } from '../../shared/types.ts'
  import { importList } from './api.ts'
  let { onadd }: { onadd: (l: ListSummary) => void } = $props()
  let url = $state('')
  let busy = $state(false)
  let error = $state('')

  async function add(e?: Event) {
    e?.preventDefault()
    if (!url.trim() || busy) return
    busy = true
    error = ''
    try {
      onadd(await importList(url))
      url = ''
    } catch (err) {
      error = (err as Error).message
    } finally {
      busy = false
    }
  }
</script>

<form onsubmit={add}>
  <div class="field">
    <input
      bind:value={url}
      type="text"
      inputmode="url"
      autocomplete="off"
      placeholder="Link do YouTube ou Spotify"
      aria-label="Link da playlist do YouTube ou do Spotify"
      onpaste={() => setTimeout(add)}
    />
    <button class="btn" disabled={busy || !url.trim()}>
      {#if busy}Lendo…{:else}Colocar{/if}
    </button>
  </div>
  {#if error}<p role="alert">{error}</p>{/if}
</form>

<style>
  input::placeholder {
    text-overflow: ellipsis;
  }
  p {
    margin: var(--space-2) var(--space-4) 0;
    color: var(--wrong);
  }
</style>
