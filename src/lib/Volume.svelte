<script lang="ts">
  import { getVolume, setVolume } from './audio.ts'
  import Icon from './Icon.svelte'
  /** With `onswitch`, turning it off is about this place only, and leaves the volume of the songs alone. */
  let { on = true, onswitch }: { on?: boolean; onswitch?: (on: boolean) => void } = $props()
  let v = $state(getVolume())
  let before = getVolume() || 0.7
  function set(next: number) {
    if (next > 0) before = next
    v = next
    setVolume(next)
    if (next > 0 && !on) onswitch?.(true)
  }
  const shown = $derived(on ? v : 0)
  function flip() {
    if (!onswitch) return set(v ? 0 : before)
    if (shown) return onswitch(false)
    if (!v) set(before)
    if (!on) onswitch(true)
  }
</script>

<svelte:window
  onkeydown={(e) => {
    const t = e.target
    const typing =
      t instanceof HTMLElement &&
      (t.isContentEditable ||
        t instanceof HTMLTextAreaElement ||
        t instanceof HTMLSelectElement ||
        (t instanceof HTMLInputElement && t.type !== 'range'))
    if (e.key.toLowerCase() === 'm' && !typing && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) flip()
  }}
/>

<div class="volume">
  <button class="icon-btn" onclick={flip} aria-label={shown ? 'Silenciar' : 'Ligar o som'} title={onswitch && (shown ? 'Silenciar neste aparelho' : 'Ligar o som neste aparelho')}>
    <Icon name={shown ? 'sound' : 'mute'} />
  </button>
  <input type="range" min="0" max="1" step="0.02" value={shown} oninput={(e) => set(+e.currentTarget.value)} aria-label="Volume" />
</div>

<style>
  .volume {
    display: flex;
    align-items: center;
  }
  input {
    width: 5.75rem;
    height: var(--touch);
    appearance: none;
    background: none;
    cursor: pointer;
  }
  input::-webkit-slider-runnable-track {
    height: 0.25rem;
    border-radius: var(--r-full);
    background: var(--lift-on);
  }
  input::-moz-range-track {
    height: 0.25rem;
    border-radius: var(--r-full);
    background: var(--lift-on);
  }
  input::-webkit-slider-thumb {
    appearance: none;
    width: 1rem;
    height: 1rem;
    margin-top: -0.375rem;
    border-radius: 50%;
    background: var(--text);
  }
  input::-moz-range-thumb {
    width: 1rem;
    height: 1rem;
    border: 0;
    border-radius: 50%;
    background: var(--text);
  }
  /* Phones have volume keys. */
  @media (max-width: 700px) {
    input {
      display: none;
    }
  }
</style>
