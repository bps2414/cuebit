<script lang="ts">
  import { GROUPS, MODE_IDS, MODES, type ModeId } from '../../shared/modes.ts'
  import Icon from './Icon.svelte'
  let { value, onpick }: { value: ModeId; onpick: (m: ModeId) => void } = $props()

  /** The mode under the mouse, described before it is chosen. */
  let peek = $state<ModeId | null>(null)
  const shown = $derived(MODES[peek ?? value])

  function surprise() {
    // Lyrics need a collection supplied by the player.
    const others = MODE_IDS.filter((id) => id !== value && id !== 'letras')
    onpick(others[Math.floor(Math.random() * others.length)]!)
  }
</script>

<section>
  <div class="top">
    <h2>Modo de jogo</h2>
    <button type="button" class="draw" onclick={surprise}>Sortear</button>
  </div>
  <p class="about" aria-live="polite">
    <b>{shown.name}.</b> {shown.text}
    {#if !shown.solo}<span><Icon name="people" size={18} /> Só em sala</span>{/if}
  </p>
  <div class="groups">
    {#each GROUPS as group, g (group)}
      <div>
        <h3 id="modes-{g}">{group}</h3>
        <div class="names" role="group" aria-labelledby="modes-{g}">
          {#each MODE_IDS.filter((id) => MODES[id].group === group) as id (id)}
            <button type="button" aria-pressed={id === value} onclick={() => onpick(id)} onpointerenter={(e) => e.pointerType === 'mouse' && (peek = id)} onpointerleave={() => (peek = null)}>
              <span class={id}>{MODES[id].name}</span>
            </button>
          {/each}
        </div>
      </div>
    {/each}
  </div>
</section>

<style>
  .top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }
  .draw {
    min-height: 44px;
    padding: 0 4px;
    font-weight: 650;
    text-decoration: underline;
    text-underline-offset: 0.22em;
  }
  h3 {
    margin-top: 18px;
    color: var(--soft);
    font-size: 0.9375rem;
    font-weight: 450;
  }
  .names {
    display: flex;
    flex-wrap: wrap;
    gap: 0 20px;
  }
  .names button {
    min-height: 44px;
    font-size: clamp(1.5rem, 6.4vw, 1.875rem);
    font-weight: 750;
    line-height: 1.2;
    letter-spacing: -0.02em;
    color: rgb(255 255 255 / 0.62);
    transition: color 0.2s;
  }
  .names button:hover {
    color: rgb(255 255 255 / 0.85);
  }
  .names button[aria-pressed='true'] {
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
  .banco {
    font-stretch: 115%;
    font-weight: 800;
  }
  .juntos {
    font-weight: 700;
    letter-spacing: -0.055em;
  }
  .mashup {
    text-shadow: 0.09em 0.07em 0 rgb(255 255 255 / 0.32);
  }
  .capas {
    font-weight: 500;
  }
  .pesadelo {
    font-weight: 900;
    font-stretch: 62%;
    letter-spacing: 0.08em;
    transform: rotate(-3deg) skewX(10deg);
  }
  .assalto {
    font-stretch: 75%;
    font-weight: 900;
    transform: skewX(-8deg);
  }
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
  @media (min-width: 1024px) {
    .groups {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0 28px;
    }
    .names {
      display: grid;
      justify-items: start;
    }
    .names button {
      min-height: 38px;
      font-size: 1.3125rem;
    }
    .about {
      max-width: 72ch;
    }
  }
</style>
