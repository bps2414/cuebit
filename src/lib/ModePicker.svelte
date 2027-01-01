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
        {name}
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
  {#if isQuiz(value) && !room}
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
    border-bottom: 1px solid var(--line);
    gap: 4px;
    margin-bottom: 18px;
  }
  .topics button {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 0;
    min-height: 72px;
    font-size: clamp(0.75rem, 3.4vw, 1rem);
    font-weight: 660;
    color: var(--soft);
    border-bottom: 3px solid transparent;
  }
  .topics svg {
    width: 24px;
    height: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .topics button[aria-pressed='true'] {
    color: var(--accent);
    border-color: currentColor;
  }
  @media (hover: hover) { .topics button:hover { background: var(--fill) } }
  @media (max-width: 540px) {
    /* Four fit in a line when the longest one may take more room. */
    .topics button { flex: auto; white-space: nowrap }
  }
  .current .title {
    color: var(--accent);
    font-size: 1.5rem;
    font-weight: 750;
    line-height: 1.2;
    letter-spacing: -0.02em;
  }
  .current small { margin-top: 5px }
  .current .foco { filter: none }
  .row-btn .swap {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 2px;
    font-weight: 700;
  }
  .modes { margin: 4px calc(var(--pad) * -1) 0 }
  .modes button {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 2px 12px;
    align-items: center;
    width: 100%;
    min-height: 64px;
    padding: 11px var(--pad);
  }
  .modes button:active { background: var(--fill) }
  .modes button[aria-pressed='true'] { background: var(--fill-up) }
  .modes .title { font-size: 1.1875rem; font-weight: 720; line-height: 1.25 }
  .modes small { grid-column: 1 / -1; color: var(--soft); font-size: .9375rem; line-height: 1.35 }
  .modes em {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--soft);
    font-size: .875rem;
    font-style: normal;
  }
  .explore {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    font-weight: 650;
    color: var(--accent);
  }
  .featured.names { display: flex; gap: 4px 22px }
  .featured.names button { font-size: clamp(1.3rem, 4vw, 1.875rem) }
  .names button :global(svg) { margin-left: 5px }
  .about { margin-top: 12px }
  details { color: var(--soft); font-size: .8125rem }
  summary { width: fit-content; padding: 12px 0; cursor: pointer }
  details p { max-width: 60ch }
  .tmdb { display: inline-block; padding: 12px 0 }
  .tmdb img { display: block }
  @media (min-width: 1200px) {
    .topics button { flex-direction: row; gap: 9px; min-height: 56px }
  }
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
    color: var(--accent);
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
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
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
