<script lang="ts">
  import { categoryOf, GROUPS, isQuiz, MODES, type ModeId } from '../../shared/modes.ts'
  import { lastPlayed } from './store.ts'
  import { topicModes, topics } from './topics.ts'
  import { desktop } from './device.svelte.ts'
  import Icon from './Icon.svelte'
  import Sheet from './Sheet.svelte'

  let { value, onpick, room = false }: { value: ModeId; onpick: (m: ModeId) => void; room?: boolean } = $props()
  let expanded = $state(false)
  let peek = $state<ModeId | null>(null)
  let listing = $state(false)
  const category = $derived(categoryOf(value))
  const ids = $derived(topicModes(category))
  const groups = $derived(isQuiz(value) ? [...new Set(ids.map((id) => MODES[id].group))] : GROUPS)
  const featured = $derived<ModeId[]>(isQuiz(value) ? ids : ['classico', 'artista'])
  const recent = $derived(lastPlayed(category))
  const visible = $derived([...new Set([...featured, ...(recent ? [recent] : []), value])])
  const shown = $derived(MODES[peek && ids.includes(peek) ? peek : value])
  const others = $derived(ids.filter((id) => id !== value && (room || MODES[id].solo)))

  function pick(id: ModeId) {
    peek = null
    listing = false
    expanded = false
    onpick(id)
  }

  function change(name: string) {
    if (category === name) return
    pick(lastPlayed(name) ?? (name === 'Música' ? 'classico' : topicModes(name)[0]!))
  }
</script>

{#snippet choice(id: ModeId)}
  <button type="button" aria-pressed={id === value} onclick={() => pick(id)}
    onpointerenter={(e) => e.pointerType === 'mouse' && (peek = id)} onpointerleave={() => (peek = null)}
    onfocus={() => (peek = id)} onblur={() => (peek = null)}>
    <span class={id}>{MODES[id].name}</span>
    {#if !MODES[id].solo}<Icon name="people" size={16} /><small class="sr">Só em sala</small>{/if}
  </button>
{/snippet}

{#snippet draw()}
  <button type="button" class="draw" disabled={!others.length} onclick={() => pick(others[Math.floor(Math.random() * others.length)]!)}>Sortear</button>
{/snippet}
{#snippet card()}
  <span><b class="title"><span class={value}>{MODES[value].name}</span></b><small>{MODES[value].text}{MODES[value].solo ? '' : ' Só em sala.'}</small></span>
{/snippet}

<section style:--accent={'hsl(' + topics[category]!.hue + ' 85% 82%)'}>
  <div class="topics" role="group" aria-label="Categoria">
    {#each Object.entries(topics) as [name, topic] (name)}
      <button type="button" aria-pressed={category === name} onclick={() => change(name)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={topic.path} /></svg>
        {name.replace(' e ', '\u00a0e ')}
      </button>
    {/each}
  </div>
  {#if !desktop.current}
    {#if ids.length > 1}
      <button type="button" class="row-btn current" onclick={() => (listing = true)} aria-haspopup="dialog">
        {@render card()}<span class="swap">Trocar<Icon name="next" size={18} /></span>
      </button>
    {:else}<div class="row-btn current">{@render card()}</div>{/if}
    <Sheet bind:open={listing} title="Modos" extra={draw}>
      {#each groups as group (group)}
        <h3>{group}</h3>
        <ul class="modes">
          {#each ids.filter((id) => MODES[id].group === group) as id (id)}
            <li>
              <button type="button" aria-pressed={id === value} onclick={() => pick(id)}>
                <b class="title"><span class={id}>{MODES[id].name}</span></b>
                {#if id === value}<Icon name="check" size={20} />{:else if !MODES[id].solo}<em><Icon name="people" size={16} />Sala</em>{/if}
                <small>{MODES[id].text}</small>
              </button>
            </li>
          {/each}
        </ul>
      {/each}
    </Sheet>
  {:else}
  <div class="top">
    <h2>{expanded ? 'Todos os modos' : ids.length > 1 ? 'Em destaque' : 'Modo único'}</h2>
    {#if ids.length > 1}{@render draw()}{/if}
  </div>
  {#if expanded}
    <div class="groups">
      {#each groups as group (group)}
        <div>
          <h3>{group}</h3>
          <div class="names" role="group" aria-label={group}>
            {#each ids.filter((id) => MODES[id].group === group) as id (id)}{@render choice(id)}{/each}
          </div>
        </div>
      {/each}
    </div>
  {:else}
    <div class="names featured">
      {#each visible as id (id)}{@render choice(id)}{/each}
    </div>
  {/if}
  <p class="about" aria-live="polite">
    <b>{shown.name}{shown.name.endsWith('?') ? '' : '.'}</b> {shown.text}
    {#if !shown.solo}<span><Icon name="people" size={18} /> Só em sala</span>{/if}
  </p>
  {/if}
  {#if isQuiz(value) && value !== 'geral' && !room}
    <!-- TVmaze and TMDB require this somewhere in the app. -->
    <details>
      <summary>Créditos das imagens</summary>
      {#if value === 'jogo'}
        <p>Capturas dos jogos: <a href="https://www.igdb.com" target="_blank" rel="noreferrer">IGDB</a>. Os jogos e as imagens são dos seus estúdios.</p>
      {:else if value === 'anime'}
        <p>Cenas dos animes: <a href="https://www.tvmaze.com" target="_blank" rel="noreferrer">TVmaze</a>. Os animes e as imagens são dos seus estúdios.</p>
      {:else}
        <p>
          Séries: <a href="https://www.tvmaze.com" target="_blank" rel="noreferrer">TVmaze</a>.
          Filmes: <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">TMDB</a>. Este jogo usa a API do TMDB, mas não é
          endossado nem certificado pelo TMDB.
        </p>
        <a class="tmdb" href="https://www.themoviedb.org" target="_blank" rel="noreferrer"><img src="/tmdb.svg" alt="TMDB" width="108" height="14" /></a>
      {/if}
    </details>
  {/if}
  {#if desktop.current && ids.length > 1}<button type="button" class="explore" aria-expanded={expanded} onclick={() => (expanded = !expanded)}>
    <Icon name={expanded ? 'back' : 'plus'} size={18} />
    {expanded ? 'Voltar aos destaques' : 'Explorar modos (' + ids.length + ')'}
  </button>{/if}
</section>

<style>
  .topics {
    display: flex;
    gap: clamp(0rem, 2vw - 0.4rem, var(--space-1));
    margin-bottom: var(--space-4);
    border-bottom: 1px solid var(--line);
  }
  .topics button {
    /* The longest names take more room, and two lines; the icons stay level. */
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    width: min-content;
    min-height: 4.5rem;
    padding: var(--space-2) 0;
    border-bottom: 0.1875rem solid transparent;
    color: var(--soft);
    font-size: var(--type-note);
    font-weight: var(--w-strong);
    line-height: 1.2;
    text-align: center;
  }
  .topics svg {
    flex: none;
    width: 1.5rem;
    height: 1.5rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .topics button[aria-pressed='true'] {
    border-color: currentColor;
    color: var(--accent);
  }
  @media (hover: hover) {
    .topics button:hover {
      background: var(--lift);
    }
  }
  .current .title {
    color: var(--accent);
    font-size: var(--type-ask);
    font-weight: var(--w-bold);
    line-height: 1.2;
    letter-spacing: -0.02em;
  }
  .current small {
    margin-top: var(--space-1);
  }
  .current .foco {
    filter: none;
  }
  .row-btn .swap {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: var(--space-1);
    font-weight: var(--w-bold);
  }
  .modes {
    margin: var(--space-1) calc(var(--pad) * -1) 0;
  }
  .modes button {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.125rem var(--space-3);
    align-items: center;
    width: 100%;
    min-height: 4rem;
    padding: var(--space-3) var(--pad);
  }
  .modes button:active {
    background: var(--lift);
  }
  .modes button[aria-pressed='true'] {
    background: var(--lift);
  }
  .modes .title {
    font-size: var(--type-lead);
    font-weight: var(--w-bold);
    line-height: 1.25;
  }
  .modes small {
    grid-column: 1 / -1;
    color: var(--soft);
    font-size: var(--type-support);
    line-height: 1.35;
  }
  .modes em {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--soft);
    font-size: var(--type-note);
    font-style: normal;
  }
  .explore {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--touch);
    color: var(--accent);
    font-weight: var(--w-strong);
  }
  details {
    color: var(--soft);
    font-size: var(--type-note);
  }
  summary {
    width: fit-content;
    min-height: var(--touch);
    align-content: center;
    cursor: pointer;
  }
  details p {
    max-width: 60ch;
  }
  .tmdb {
    display: inline-block;
    padding: var(--space-3) 0;
  }
  .top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }
  .draw {
    min-height: var(--touch);
    padding: 0 var(--space-1);
    font-weight: var(--w-strong);
    text-decoration: underline;
    text-underline-offset: 0.22em;
  }
  h3 {
    margin-top: var(--space-4);
    color: var(--soft);
    font-size: var(--type-support);
    font-weight: var(--w-text);
  }
  .names {
    display: grid;
    justify-items: start;
  }
  .names button {
    min-height: 2.375rem;
    color: var(--soft);
    font-size: var(--type-lead);
    font-weight: var(--w-bold);
    line-height: 1.2;
    letter-spacing: -0.02em;
    transition: color var(--quick);
  }
  .names button :global(svg) {
    margin-left: var(--space-1);
  }
  .names button:hover {
    color: var(--text);
  }
  .names button[aria-pressed='true'] {
    color: var(--accent);
    text-decoration: underline;
    text-decoration-thickness: 0.1875rem;
    text-underline-offset: 0.22em;
  }
  .featured {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-5);
  }
  .featured button {
    font-size: var(--type-gain);
  }
  .groups {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 12.5rem), 1fr));
    gap: 0 var(--space-5);
  }
  .about {
    max-width: 72ch;
    min-height: 3em;
    margin-top: var(--space-3);
    color: var(--soft);
  }
  .about span {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    margin-left: var(--space-2);
    color: var(--text);
    vertical-align: bottom;
  }
  @media (min-width: 1024px) {
    .topics button {
      flex-direction: row;
      justify-content: center;
      min-height: 3.5rem;
      font-size: var(--type-support);
    }
  }
  span {
    display: inline-block;
    transition: filter var(--show) var(--ease);
  }
  /* design off: each name is set the way its mode plays. */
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
  /* design on */
</style>
