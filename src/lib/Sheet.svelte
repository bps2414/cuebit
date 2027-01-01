<script lang="ts">
  import type { Snippet } from 'svelte'
  import Icon from './Icon.svelte'

  /** Comes up from the bottom on phones, within reach of the thumb, and sits in the middle on wide screens. The system's back gesture closes it. */
  let { open = $bindable(false), title, extra, children }: { open?: boolean; title: string; extra?: Snippet; children: Snippet } = $props()
  let el = $state<HTMLDialogElement>()

  $effect(() => {
    if (!el) return
    if (open && !el.open) el.showModal()
    else if (!open && el.open) el.close()
  })
</script>

<dialog bind:this={el} aria-label={title} onclose={() => (open = false)} onclick={(e) => e.target === el && (open = false)}>
  {#if open}
    <div class="box">
      <div class="head">
        <h2>{title}</h2>
        {@render extra?.()}
        <button type="button" class="icon-btn" onclick={() => (open = false)} aria-label="Fechar"><Icon name="x" /></button>
      </div>
      <div class="body">{@render children()}</div>
    </div>
  {/if}
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 560px;
    max-height: 88dvh;
    margin: auto auto 0;
    padding: 0;
    border: 0;
    border-radius: 24px 24px 0 0;
    background: #1c1922;
    color: #fff;
    overflow: hidden;
    overscroll-behavior: contain;
    transition:
      transform 0.32s var(--ease),
      overlay 0.32s allow-discrete;
  }
  dialog::backdrop {
    background: rgb(16 14 20 / 0.68);
  }
  @starting-style {
    dialog[open] {
      transform: translateY(40%);
    }
  }
  .box {
    display: flex;
    flex-direction: column;
    max-height: 88dvh;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;
    padding: 14px 10px 10px var(--pad);
  }
  .head h2 {
    flex: 1;
  }
  .body {
    min-height: 0;
    padding: 6px var(--pad) max(24px, env(safe-area-inset-bottom));
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  @media (min-width: 1024px) {
    dialog {
      margin: auto;
      border-radius: 24px;
    }
  }
</style>
