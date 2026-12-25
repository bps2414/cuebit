<script lang="ts">
  import { MODE_IDS, MODES, type ModeId } from '../../shared/modes.ts'
  import Icon from './Icon.svelte'
  let { value, onpick }: { value: ModeId; onpick: (m: ModeId) => void } = $props()
</script>

<section>
  <h2>Modo de jogo</h2>
  <div class="names" role="group" aria-label="Modo de jogo">
    {#each MODE_IDS as id (id)}
      <button type="button" aria-pressed={id === value} onclick={() => onpick(id)}>
        <span class={id}>{MODES[id].name}</span>
      </button>
    {/each}
  </div>
  <p class="about" aria-live="polite">
    {MODES[value].text}
    {#if !MODES[value].solo}<span><Icon name="people" size={18} /> Só em sala</span>{/if}
  </p>
</section>

<style>
  .names {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 20px;
    margin: 12px 0 14px;
  }
  button {
    min-height: 44px;
    font-size: clamp(1.5rem, 6.4vw, 1.875rem);
    font-weight: 750;
    line-height: 1.2;
    letter-spacing: -0.02em;
    color: rgb(255 255 255 / 0.62);
    transition: color 0.2s;
  }
  button:hover {
    color: rgb(255 255 255 / 0.85);
  }
  button[aria-pressed='true'] {
    color: #fff;
    text-decoration: underline;
    text-decoration-thickness: 3px;
    text-underline-offset: 0.22em;
  }
  span {
    display: inline-block;
    transition: filter 0.5s var(--ease);
  }
  /* Each name is set the way its mode plays. */
  .foco {
    filter: blur(1.6px);
  }
  button:hover .foco,
  button[aria-pressed='true'] .foco {
    filter: none;
  }
  .duelo {
    font-weight: 900;
  }
  .sabotagem {
    transform: rotate(-2.5deg);
    font-weight: 850;
  }
  .aposta {
    font-stretch: 125%;
    font-weight: 900;
  }
  .primeiro {
    font-stretch: 62%;
    font-weight: 800;
  }
  .sobrevivencia {
    font-weight: 300;
  }
  .tiktok {
    font-stretch: 70%;
    transform: skewX(-12deg);
    font-weight: 800;
  }
  .relampago {
    font-stretch: 62%;
    font-weight: 900;
    letter-spacing: -0.04em;
  }
  .contrario {
    transform: scaleX(-1);
  }
  .artista {
    font-weight: 450;
    font-stretch: 115%;
  }
  .digitar::after {
    content: '';
    display: inline-block;
    width: 2px;
    height: 0.95em;
    margin-left: 3px;
    vertical-align: -0.12em;
    background: currentColor;
  }
  .caos::first-letter {
    font-weight: 300;
  }
  .caos {
    letter-spacing: 0.14em;
    font-stretch: 125%;
    transform: rotate(3deg);
  }
  .about {
    max-width: 46ch;
    min-height: 3em;
    color: var(--soft);
  }
  .about span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    margin-left: 6px;
    color: #fff;
    vertical-align: bottom;
  }
</style>
