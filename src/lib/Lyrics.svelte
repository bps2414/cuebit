<script lang="ts">
  import { readLyrics, type LyricEntry } from '../../shared/lyrics.ts'

  let { count, hard, onadd }: { count: number; hard: boolean; onadd?: (entries: LyricEntry[]) => void } = $props()
  let files = $state<HTMLInputElement>()
  let name = $state('')
  let text = $state('')
  let notice = $state('')
  let reading = $state(false)
  const min = $derived(hard ? 2 : 4)

  function add(items: (LyricEntry | null)[]) {
    const usable = items.filter((item): item is LyricEntry => !!item && item.blocks.some((lines) => lines.length >= min))
    notice = usable.length === items.length ? '' : `Não consegui usar ${items.length - usable.length} de ${items.length}. Confira o nome e os versos.`
    if (usable.length) onadd?.(usable)
    return usable.length
  }

  async function importFiles(input: HTMLInputElement) {
    const chosen = Array.from(input.files ?? [])
    input.value = ''
    if (!chosen.length) return
    if (chosen.length > 100) return void (notice = 'Escolha até 100 arquivos por vez.')
    reading = true
    try {
      add(await Promise.all(chosen.map(async (file) => {
        if (file.size > 100_000) return null
        return readLyrics(file.name, await file.text())
      })))
    } catch {
      notice = 'Não consegui ler os arquivos. Tente de novo.'
    } finally {
      reading = false
    }
  }
</script>

<section>
  <h2 aria-live="polite">Letras{count ? ` · ${count}` : ''}</h2>
  {#if onadd}
    <p>Use letras que você pode compartilhar. Importe arquivos <b>Artista - Música.txt</b> ou <b>.lrc</b> da playlist. Só trechos curtos vão para a sala.</p>
    <p>Inclua pelo menos {min} versos seguidos sem o título. O último fica para a dica. Cada música com letra rende uma rodada.</p>
    <div class="actions">
      <input hidden type="file" multiple accept=".lrc,.txt" bind:this={files} onchange={(e) => importFiles(e.currentTarget)} />
      <button class="btn" type="button" disabled={reading} onclick={() => files?.click()}>{reading ? 'Lendo…' : 'Importar letras'}</button>
      {#if count}<button class="clear" type="button" disabled={reading} onclick={() => { notice = ''; onadd?.([]) }}>Limpar letras</button>{/if}
    </div>
    <details>
      <summary>Colar uma letra</summary>
      <form onsubmit={(e) => {
        e.preventDefault()
        if (add([readLyrics(name, text)])) name = text = ''
      }}>
        <input aria-label="Artista e música" placeholder="Artista - Música" bind:value={name} maxlength="303" required />
        <textarea aria-label="Letra" placeholder="Um verso por linha" bind:value={text} rows="5" maxlength="30000" required></textarea>
        <button class="btn" disabled={reading}>Adicionar letra</button>
      </form>
    </details>
    {#if notice}<p role="alert">{notice}</p>{/if}
  {:else}
    <p>Quem está no comando da sala adiciona as letras. Todos recebem os mesmos versos.</p>
  {/if}
</section>

<style>
  section, form { display: grid; gap: 10px; }
  p { color: var(--soft); max-width: 60ch; }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
  .btn { justify-self: start; min-height: 44px; }
  summary, .clear { font-weight: 650; cursor: pointer; padding-block: 10px; }
  .clear { text-decoration: underline; text-underline-offset: 0.22em; }
  input:not([hidden]), textarea {
    font: inherit;
    color: inherit;
    border: 1px solid var(--line);
    border-radius: 16px;
    padding: 12px 16px;
    background: rgb(0 0 0 / 0.32);
    resize: vertical;
    min-width: 0;
    width: 100%;
  }
</style>
