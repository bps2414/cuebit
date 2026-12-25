<script lang="ts">
  import { getVolume, setVolume } from './audio.ts'
  import Icon from './Icon.svelte'
  let v = $state(getVolume())
  let before = getVolume() || 0.7
  function set(next: number) {
    if (next > 0) before = next
    v = next
    setVolume(next)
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
    if (e.key.toLowerCase() === 'm' && !typing && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) set(v ? 0 : before)
  }}
/>

<div class="volume">
  <button class="icon-btn" onclick={() => set(v ? 0 : before)} aria-label={v ? 'Silenciar' : 'Ligar o som'}>
    <Icon name={v ? 'sound' : 'mute'} />
  </button>
  <input type="range" min="0" max="1" step="0.02" value={v} oninput={(e) => set(+e.currentTarget.value)} aria-label="Volume" />
</div>

<style>
  .volume {
    display: flex;
    align-items: center;
  }
  input {
    width: 92px;
    height: 24px;
    appearance: none;
    background: none;
    cursor: pointer;
  }
  input::-webkit-slider-runnable-track {
    height: 4px;
    border-radius: 2px;
    background: rgb(255 255 255 / 0.4);
  }
  input::-moz-range-track {
    height: 4px;
    border-radius: 2px;
    background: rgb(255 255 255 / 0.4);
  }
  input::-webkit-slider-thumb {
    appearance: none;
    width: 16px;
    height: 16px;
    margin-top: -6px;
    border-radius: 50%;
    background: #fff;
  }
  input::-moz-range-thumb {
    width: 16px;
    height: 16px;
    border: 0;
    border-radius: 50%;
    background: #fff;
  }
  /* Phones have volume keys. */
  @media (max-width: 700px) {
    input {
      display: none;
    }
  }
</style>
