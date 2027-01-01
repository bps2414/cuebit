<script lang="ts">
  import { onMount } from 'svelte'
  import { categoryOf, isQuiz, MODES } from '../../shared/modes.ts'
  import {
    coverUrl,
    DEFAULT_SETTINGS,
    songCount,
    type ListDetail,
    type ListSummary,
    type RoomInfo,
    type Settings,
  } from '../../shared/types.ts'
  import AddList from '../lib/AddList.svelte'
  import { createRoom, ApiError, getFeatured, getList, getRoom, listName } from '../lib/api.ts'
  import { unlock } from '../lib/audio.ts'
  import Backdrop from '../lib/Backdrop.svelte'
  import { paintBlurred } from '../lib/blur.ts'
  import { desktop } from '../lib/device.svelte.ts'
  import { formatList } from '../lib/format.ts'
  import Icon from '../lib/Icon.svelte'
  import ListTile from '../lib/ListTile.svelte'
  import ModePicker from '../lib/ModePicker.svelte'
  import { settingsLine } from '../lib/settings.ts'
  import SettingsPicker from '../lib/SettingsPicker.svelte'
  import Sheet from '../lib/Sheet.svelte'
  import { topicOf } from '../lib/topics.ts'
  import * as store from '../lib/store.ts'

  let { go }: { go: (to: string, joined?: boolean) => void } = $props()

  let mine = $state.raw<ListSummary[]>(store.loadLists())
  let featured = $state.raw<ListSummary[]>([])
  let featuredState = $state<'loading' | 'ok' | 'failed'>('loading')
  let chosen = $state.raw<string[]>(store.loadChosen())
  let settings = $state.raw<Settings>({ ...DEFAULT_SETTINGS, ...store.loadSettings() })
  let name = $state(store.loadName())
  let busy = $state<'' | 'solo' | 'room' | 'code'>('')
  let error = $state('')
  let naming = $state(false)
  let adjusting = $state(false)
  let code = $state('')
  let details = $state.raw<Record<string, ListDetail>>({})
  let nameField = $state<HTMLInputElement>()
  let removed = $state.raw<{ list: ListSummary; chosen: boolean } | null>(null)
  let removedTimer = 0
  let open = $state.raw<(RoomInfo & { code: string }) | null>(null)

  const all = $derived([...mine, ...featured.filter((f) => !mine.some((m) => m.id === f.id))])
  const picked = $derived(all.filter((l) => chosen.includes(l.id)))
  const songs = $derived(picked.reduce((n, l) => n + l.total, 0))
  const quiz = $derived(isQuiz(settings.mode))
  const topic = $derived(topicOf(settings.mode))
  const soloOk = $derived(MODES[settings.mode].solo)
  const missed = $derived(mine.filter((l) => chosen.includes(l.id)).flatMap((l) => details[l.id]?.missed ?? []))
  const playable = $derived(picked.reduce((n, l) => n + (details[l.id] ?? l).ready, 0))
  const pending = $derived(mine.some((l) => chosen.includes(l.id) && (details[l.id]?.pending ?? 0) > 0))

  // The hero walks through the covers of what is selected: each one arrives blurred and comes into focus.
  const covers = $derived.by(() => {
    const from = picked.length ? picked : all
    return [...new Set([0, 1, 2, 3].flatMap((i) => from.map((l) => l.covers[i]).filter((c): c is string => !!c)))].slice(0, 12)
  })
  let turn = $state(0)
  let heroVisible = true
  const cover = $derived(!quiz && covers.length ? covers[turn % covers.length]! : null)

  const blurHero = (url: string) => (canvas: HTMLCanvasElement) =>
    paintBlurred(canvas, url, { size: 64, blur: 6, fallbackSize: 10 })

  const watchHero = (el: HTMLElement) => {
    const io = new IntersectionObserver(
      (entries) => {
        heroVisible = entries.some((e) => e.isIntersecting)
      },
      { threshold: 0.05 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      heroVisible = true
    }
  }

  let requested = false
  $effect(() => {
    if (quiz || requested) return
    requested = true
    void loadFeatured()
  })

  onMount(() => {
    void findRoom()
    const timer = setInterval(() => {
      if (!document.hidden && heroVisible) turn++
    }, 6000)
    return () => clearInterval(timer)
  })

  /** Leaving a room does not close it, so the way back stays on this screen. */
  async function findRoom() {
    const last = store.loadRoom()
    if (!last) return
    try {
      open = { ...(await getRoom(last)), code: last }
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) store.saveRoom('')
    }
  }
  function comeBack() {
    unlock()
    go(`/s/${open!.code}`, true)
  }

  async function loadFeatured() {
    featuredState = 'loading'
    try {
      featured = await getFeatured()
      featuredState = 'ok'
    } catch {
      featuredState = 'failed'
    }
  }

  // Follow the matching of the player's own playlists until every song was looked up.
  $effect(() => {
    if (quiz) return
    const ids = mine.filter((l) => chosen.includes(l.id)).map((l) => l.id)
    let timer = 0
    let live = true
    const poll = async () => {
      const got = await Promise.all(ids.map((id) => getList(id).catch(() => null)))
      if (!live) return
      details = Object.fromEntries(got.filter((d) => d !== null).map((d) => [d.id, d]))
      if (got.some((d) => d?.pending)) timer = window.setTimeout(poll, 2500)
    }
    if (ids.length) void poll()
    return () => {
      live = false
      clearTimeout(timer)
    }
  })

  function choose(ids: string[]) {
    chosen = ids
    store.saveChosen(ids)
    error = ''
  }
  function toggle(id: string) {
    if (picked.length >= 24 && !chosen.includes(id)) return void (error = 'Cabem 24 playlists por partida.')
    flip(id)
  }
  const flip = (id: string) => choose(chosen.includes(id) ? chosen.filter((c) => c !== id) : [...chosen, id])
  function add(l: ListSummary) {
    mine = [l, ...mine.filter((m) => m.id !== l.id)]
    store.saveLists(mine)
    choose([...new Set([...chosen, l.id])])
  }
  function remove(id: string) {
    removed = { list: mine.find((m) => m.id === id)!, chosen: chosen.includes(id) }
    clearTimeout(removedTimer)
    removedTimer = window.setTimeout(() => (removed = null), 6000)
    mine = mine.filter((m) => m.id !== id)
    store.saveLists(mine)
    if (!featured.some((f) => f.id === id)) choose(chosen.filter((c) => c !== id))
  }
  function undo() {
    if (!removed) return
    mine = [removed.list, ...mine]
    store.saveLists(mine)
    if (removed.chosen) choose([...new Set([...chosen, removed.list.id])])
    removed = null
  }
  function set(s: Partial<Settings>) {
    error = ''
    settings = { ...settings, ...s }
    store.saveSettings(settings)
  }

  async function start(solo: boolean) {
    unlock()
    error = ''
    if (!quiz && solo && !picked.length) return void (error = 'Escolha pelo menos uma playlist.')
    if (!solo && !name.trim()) return
    busy = solo ? 'solo' : 'room'
    store.saveName(name.trim())
    try {
      const { code } = await createRoom({ solo, pid: store.playerId, lists: quiz ? [] : picked.map((l) => l.id), settings, avoid: store.loadHeard() })
      go(`/s/${code}`, true)
    } catch (e) {
      error = (e as Error).message
      busy = ''
    }
  }

  function askName() {
    unlock()
    naming = true
    setTimeout(() => nameField?.focus())
  }

  async function join(e: Event) {
    e.preventDefault()
    error = ''
    busy = 'code'
    try {
      await getRoom(code)
      go(`/s/${code.toUpperCase()}`)
    } catch (err) {
      error = (err as Error).message
    } finally {
      busy = ''
    }
  }
</script>

<Backdrop {cover} hue={topic.hue} />

{#snippet art()}
  <div class="covers" aria-hidden="true" {@attach watchHero}>
      {#if quiz}
        <svg class="poster" style:--hue={topic.hue} viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice">
          {#each [160, 132, 104, 76] as radius}
            <circle cx="245" cy="101" r={radius} fill="none" stroke="currentColor" stroke-width="1" opacity=".36" />
          {/each}
          <path d={topic.path} transform="translate(147 23) rotate(-12 85 85) scale(7)" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      {/if}
      {#key cover}
        {#if cover}
          <div class="cover-frame">
            <img
              src={coverUrl(cover, 500)}
              srcset={`${coverUrl(cover, 500)} 500w, ${coverUrl(cover, 1000)} 1000w`}
              sizes="(min-width: 1024px) 400px, 100vw"
              decoding="async"
              fetchpriority="high"
              alt=""
            />
            <canvas class="cover-blur" width="64" height="64" {@attach blurHero(coverUrl(cover, 120))}></canvas>
          </div>
        {/if}
      {/key}
    </div>
{/snippet}
{#snippet chosenLists()}
  <p class="sum num">
    {#if picked.length === 1}<b>{listName(picked[0]!)}</b>, {songCount(songs)}
    {:else if picked.length}<b>{picked.length} playlists</b>, {songCount(songs)}
    {:else}Nenhuma playlist escolhida ainda{/if}
  </p>
{/snippet}
{#snippet comeBackTo()}
  {#if open}
    <section class="back">
      <p>
        {#if open.solo}<b>Sua partida parou no meio.</b>
        {:else}<b>A sala {open.code} continua aberta.</b>
          {open.players.length ? `${formatList(open.players)} ${open.players.length > 1 ? 'estão' : 'está'} lá.` : 'Entre para continuar.'}{/if}
      </p>
      <button class="btn main" onclick={comeBack}>{open.solo ? 'Continuar' : 'Voltar pra sala'}</button>
      <button
        class="icon-btn"
        aria-label="Esquecer essa sala"
        onclick={() => {
          store.saveRoom('')
          open = null
        }}><Icon name="x" size={20} /></button
      >
    </section>
  {/if}
{/snippet}
{#snippet playlists()}
  <section>
    <h2>Playlists</h2>
    <AddList onadd={add} />
    <ul class="shelf">
      {#each all as l (l.id)}
        <ListTile
          list={l}
          on={chosen.includes(l.id)}
          onpick={() => toggle(l.id)}
          onremove={mine.some((m) => m.id === l.id) ? () => remove(l.id) : undefined}
        />
      {/each}
      {#if featuredState === 'loading' && !all.length}
        {#each { length: 6 } as _}<li class="ghost"></li>{/each}
      {/if}
    </ul>
    {#if featuredState === 'failed'}
      <p class="note">As playlists prontas não carregaram. <button class="link" onclick={loadFeatured}>Tentar de novo</button></p>
    {/if}
    {#if pending}
      <p class="note" aria-live="polite">Procurando os trechos das suas músicas. {playable >= 15 ? 'Já dá pra jogar.' : 'Leva alguns segundos.'}</p>
    {:else if missed.length}
      <details>
        <summary>{missed.length === 1 ? '1 música ficou' : `${missed.length} músicas ficaram`} sem trecho e não {missed.length === 1 ? 'entra' : 'entram'} no jogo</summary>
        <ul>
          {#each missed as m}<li>{m.title} <span>{m.artist}</span></li>{/each}
        </ul>
      </details>
    {/if}
  </section>
{/snippet}
{#snippet joinForm()}
  <form class="field code" onsubmit={join}>
    <input
      bind:value={code}
      maxlength="4"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
      placeholder={desktop.current ? 'ABCD' : 'Código da sala'}
      enterkeyhint="go"
      aria-label="Código da sala"
    />
    <button class="btn" disabled={code.trim().length !== 4 || !!busy}>{busy === 'code' ? 'Abrindo…' : 'Entrar'}</button>
  </form>
{/snippet}
{#snippet dock()}
  <div class="dock">
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    {#if removed}
      <p class="sum" role="status">Playlist tirada. <button class="link" onclick={undo}>Desfazer</button></p>
    {/if}
    {#if naming}
      <form
        class="field"
        onsubmit={(e) => {
          e.preventDefault()
          if (name.trim()) start(false)
        }}
      >
        <button type="button" class="icon-btn" onclick={() => (naming = false)} aria-label="Voltar"><Icon name="back" /></button>
        <input bind:this={nameField} bind:value={name} onkeydown={(e) => e.key === 'Escape' && (naming = false)} maxlength="16" placeholder="Seu nome na sala" aria-label="Seu nome na sala" autocomplete="nickname" />
        <button class="btn main" disabled={!name.trim() || !!busy}>{busy ? 'Criando…' : 'Criar sala'}</button>
      </form>
    {:else}
      {#if !desktop.current && !quiz}{@render chosenLists()}{/if}
      <div class="go">
        <button class={['btn', { main: !soloOk }]} disabled={!!busy} onclick={askName}>
          <Icon name="people" />Criar sala
        </button>
        {#if soloOk}
          <button class="btn main" disabled={!!busy} onclick={() => start(true)}>{busy === 'solo' ? 'Preparando…' : 'Jogar sozinho'}</button>
        {/if}
      </div>
    {/if}
  </div>
{/snippet}

{#if desktop.current}
  <div class="desk">
    <main>
      <div class="top">
        <h1>Cuebit</h1>
        <p>Escolha o tema e descubra pelas pistas.</p>
        {@render joinForm()}
      </div>
      {@render comeBackTo()}
      <ModePicker value={settings.mode} onpick={(mode) => set({ mode })} />
      {#if !quiz}{@render playlists()}{/if}
    </main>
    <aside aria-label="Sua partida">
      <div class="setup">
        <div class="now">
          {@render art()}
          <h2>{MODES[settings.mode].name}</h2>
          {#if quiz}<p class="sum">{categoryOf(settings.mode)} · Sem playlist</p>{:else}{@render chosenLists()}{/if}
        </div>
        <SettingsPicker value={settings} onset={set} />
      </div>
      {@render dock()}
    </aside>
  </div>
{:else}
  <div class="home">
    <header>
      {@render art()}
      <div class="intro">
        <h1>Cuebit</h1>
        <p>Escolha o tema e adivinhe pelas pistas. Sozinho ou com a galera.</p>
      </div>
      {@render joinForm()}
    </header>
    <main>
      {@render comeBackTo()}
      <ModePicker value={settings.mode} onpick={(mode) => set({ mode })} />
      {#if !quiz}{@render playlists()}{/if}
      <button class="row-btn" onclick={() => (adjusting = true)} aria-haspopup="dialog">
        <span><b>Ajustes</b><small>{settingsLine(settings, false)}</small></span>
        <Icon name="next" size={20} />
      </button>
      <Sheet bind:open={adjusting} title="Ajustes"><SettingsPicker value={settings} onset={set} /></Sheet>
    </main>
    {@render dock()}
  </div>
{/if}

<style>
  header {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    min-height: clamp(150px, 26svh, 260px);
    padding: max(28px, env(safe-area-inset-top)) var(--pad) 8px;
  }
  .poster {
    width: 100%;
    height: 100%;
    color: hsl(var(--hue) 85% 82%);
    background: linear-gradient(130deg, hsl(var(--hue) 52% 22%), hsl(var(--hue) 65% 35%));
  }
  .covers {
    position: absolute;
    inset: 0;
    z-index: -1;
    overflow: hidden;
    mask-image: linear-gradient(#000 45%, transparent);
  }
  .cover-frame {
    position: absolute;
    inset: 0;
    will-change: transform, opacity;
    animation: focus-frame 6.4s var(--ease) both;
  }
  .cover-frame img,
  .cover-blur {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .cover-blur {
    will-change: opacity;
    animation: focus-veil 6.4s var(--ease) both;
  }
  .covers::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(transparent 20%, rgb(16 14 20 / 0.62) 78%);
  }
  @keyframes focus-frame {
    from {
      transform: scale(1.16);
      opacity: 0;
    }
    18% {
      opacity: 1;
    }
    60%,
    to {
      transform: none;
      opacity: 1;
    }
  }
  @keyframes focus-veil {
    from,
    10% {
      opacity: 1;
    }
    60%,
    to {
      opacity: 0;
    }
  }
  h1 {
    margin-left: -0.05em;
    font-size: clamp(2.75rem, 14vw, 4.5rem);
    font-weight: 880;
    font-stretch: 108%;
    line-height: 0.95;
    letter-spacing: -0.04em;
  }
  .intro p {
    max-width: 36ch;
    margin-top: 10px;
    font-size: 1.0625rem;
    text-wrap: pretty;
  }
  main {
    display: grid;
    gap: 28px;
    padding: 12px var(--pad) 48px;
  }
  main h2 {
    margin-bottom: 14px;
  }
  main > :global(section) {
    min-width: 0;
  }
  .back {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    padding: 14px 10px 14px 20px;
    border-radius: 24px;
    background: rgb(0 0 0 / 0.34);
  }
  .back p {
    flex: 1 1 180px;
  }
  .back b {
    display: block;
    font-weight: 700;
  }
  .shelf {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(136px, 29vw), 1fr));
    gap: 20px 14px;
    margin-top: 22px;
  }
  .ghost {
    aspect-ratio: 0.8;
    border-radius: 12px;
    background: var(--fill);
  }
  .note,
  details {
    margin-top: 20px;
    color: var(--soft);
  }
  .link {
    color: #fff;
    font-weight: 650;
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  summary {
    cursor: pointer;
  }
  details ul {
    margin-top: 10px;
    max-height: 240px;
    overflow: auto;
    font-size: 0.9375rem;
  }
  details li {
    padding: 4px 0;
    color: #fff;
  }
  details li span {
    color: var(--soft);
  }
  .desk .code {
    max-width: 260px;
  }
  .home .code {
    margin-top: 20px;
  }
  .code input::placeholder {
    letter-spacing: 0;
    text-transform: none;
    font-weight: 500;
  }
  /* Phones: two lines that slide sideways, so the whole shelf costs one glance and not five screens. */
  .home .shelf {
    grid-template-columns: none;
    grid-template-rows: auto auto;
    grid-auto-flow: column;
    grid-auto-columns: min(31vw, 150px);
    gap: 16px 12px;
    margin: 18px calc(var(--pad) * -1) 0;
    padding: 5px var(--pad);
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-padding-inline: var(--pad);
    scroll-snap-type: x proximity;
    scrollbar-width: none;
  }
  .home .shelf > :global(li) {
    scroll-snap-align: start;
  }
  .code input {
    font-weight: 750;
    letter-spacing: 0.18em;
    text-transform: uppercase;
  }
  .dock {
    position: sticky;
    bottom: 0;
    z-index: 2;
    padding: 14px var(--pad) max(16px, env(safe-area-inset-bottom));
    background: rgb(16 14 20 / 0.88);
    backdrop-filter: blur(10px) saturate(1.4);
  }
  .sum {
    margin-bottom: 10px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--soft);
    font-size: 0.9375rem;
  }
  .sum b {
    color: #fff;
    font-weight: 650;
  }
  .error {
    margin-bottom: 10px;
    color: var(--wrong);
  }
  .go {
    display: flex;
    gap: 10px;
  }
  .go .btn {
    flex: 1;
    padding: 0 0.8em;
  }

  /* Desktop: the library on the left, the game being set up always in sight on the right. */
  .desk {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 400px;
    max-width: 1760px;
    margin: 0 auto;
  }
  .desk main {
    align-content: start;
    gap: 40px;
    padding: 28px 48px 64px;
  }
  .top {
    display: flex;
    align-items: center;
    gap: 20px;
  }
  .top h1 {
    margin: 0;
    font-size: 2.25rem;
    line-height: 1;
  }
  .top p {
    flex: 1;
    min-width: 0;
    color: var(--soft);
  }
  .top .code {
    flex: none;
    width: 220px;
  }
  .desk .shelf {
    grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
    gap: 24px 18px;
  }
  .desk aside {
    position: sticky;
    top: 0;
    display: flex;
    flex-direction: column;
    height: 100svh;
    background: rgb(16 14 20 / 0.5);
  }
  .setup {
    flex: 1;
    min-height: 0;
    padding: 0 28px 28px;
    overflow-y: auto;
    scrollbar-width: thin;
  }
  .setup > :global(section) {
    margin-top: 24px;
  }
  .now {
    position: relative;
    z-index: 0;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    height: clamp(180px, 32svh, 320px);
    margin: 0 -28px;
    padding: 0 28px;
  }
  .now h2 {
    font-size: 1.875rem;
    font-weight: 800;
  }
  .now .sum {
    margin: 6px 0 0;
    color: #fff;
  }
  .desk .dock {
    position: static;
    padding: 16px 28px 24px;
    background: none;
    backdrop-filter: none;
    border-top: 1px solid var(--line);
  }
</style>
