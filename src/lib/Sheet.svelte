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
    max-width: 35rem;
    max-height: 88dvh;
    margin: auto auto 0;
    padding: 0;
    border: 0;
    border-radius: var(--r-l) var(--r-l) 0 0;
    background: var(--panel);
    color: var(--text);
    overflow: hidden;
    overscroll-behavior: contain;
    transition:
      transform var(--show) var(--ease),
      overlay var(--show) allow-discrete;
  }
  dialog::backdrop {
    background: var(--scrim);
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
    gap: var(--space-2);
    flex: none;
    padding: var(--space-3) var(--space-3) var(--space-2) var(--pad);
  }
  .head h2 {
    flex: 1;
  }
  .body {
    min-height: 0;
    padding: var(--space-2) var(--pad) max(var(--space-5), env(safe-area-inset-bottom));
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  @media (min-width: 1024px) {
    dialog {
      margin: auto;
      border-radius: var(--r-l);
    }
  }
</style>
