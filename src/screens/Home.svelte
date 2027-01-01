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
  import Desk from '../lib/Desk.svelte'
  import { desktop } from '../lib/device.svelte.ts'
  import Dock from '../lib/Dock.svelte'
  import FitTitle from '../lib/FitTitle.svelte'
  import { formatList } from '../lib/format.ts'
  import Icon from '../lib/Icon.svelte'
  import ListTile from '../lib/ListTile.svelte'
  import ModePicker from '../lib/ModePicker.svelte'
  import { settingsLine } from '../lib/settings.ts'
  import SettingsPicker from '../lib/SettingsPicker.svelte'
  import Sheet from '../lib/Sheet.svelte'
  import Shelf from '../lib/Shelf.svelte'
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
    <Shelf>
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
    </Shelf>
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
{#snippet begin()}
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
{/snippet}

{#if desktop.current}
  <Desk label="Sua partida" foot={begin}>
    <div class="top">
      <h1>Cuebit</h1>
      <p>Escolha o tema e descubra pelas pistas.</p>
      {@render joinForm()}
    </div>
    {@render comeBackTo()}
    <ModePicker value={settings.mode} onpick={(mode) => set({ mode })} />
    {#if !quiz}{@render playlists()}{/if}
    {#snippet side()}
      <div class="now">
        {@render art()}
        <FitTitle tag="h2" text={MODES[settings.mode].name} max={0.8} />
        {#if quiz}<p class="sum">{categoryOf(settings.mode)}, sem playlist</p>{:else}{@render chosenLists()}{/if}
      </div>
      <SettingsPicker value={settings} onset={set} />
    {/snippet}
  </Desk>
{:else}
  <div class="home">
    <header>
      {@render art()}
      <div class="intro">
        <FitTitle text="Cuebit" />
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
    <Dock>{@render begin()}</Dock>
  </div>
{/if}

<style>
  .home {
    --dock-pad: var(--pad);
    display: flex;
    flex-direction: column;
    min-height: 100svh;
    padding-inline: max(0px, 50vw - 22.5rem);
    overflow-x: clip;
  }
  header {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    min-height: clamp(9.5rem, 26svh, 16rem);
    padding: max(var(--space-5), env(safe-area-inset-top)) var(--pad) var(--space-2);
  }
  .poster {
    width: 100%;
    height: 100%;
    color: hsl(var(--hue) 85% 82%);
    background: linear-gradient(130deg, hsl(var(--hue) 52% 22%), hsl(var(--hue) 65% 35%));
  }
  .covers {
    position: absolute;
    inset: 0 calc(50% - 50vw);
    z-index: var(--z-under);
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
    background: linear-gradient(var(--well), var(--scrim) 65%);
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
  .intro {
    container-type: inline-size;
    text-shadow: var(--shadow-text);
  }
  .intro p {
    max-width: 36ch;
    margin-top: var(--space-2);
    line-height: 1.35;
    text-wrap: pretty;
  }
  main {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-5);
    padding: var(--space-3) var(--pad) var(--space-6);
  }
  h2 {
    margin-bottom: var(--space-3);
  }
  .back {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-2) var(--space-3) var(--space-4);
    border-radius: var(--r-l);
    background: var(--well);
  }
  .back p {
    flex: 1 1 11rem;
  }
  .back b {
    display: block;
    font-weight: var(--w-bold);
  }
  .ghost {
    aspect-ratio: 0.8;
    border-radius: var(--r-s);
    background: var(--lift);
  }
  .note,
  details {
    margin-top: var(--space-4);
    color: var(--soft);
  }
  .link {
    min-height: var(--touch);
    color: var(--text);
    font-weight: var(--w-strong);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  summary {
    cursor: pointer;
  }
  details ul {
    max-height: 15rem;
    margin-top: var(--space-2);
    overflow: auto;
    font-size: var(--type-support);
  }
  details li {
    padding: var(--space-1) 0;
    color: var(--text);
  }
  details li span {
    color: var(--soft);
  }
  .home .code {
    margin-top: var(--space-4);
  }
  .code input {
    font-weight: var(--w-bold);
    letter-spacing: 0.18em;
    text-transform: uppercase;
  }
  .code input::placeholder {
    font-weight: var(--w-text);
    letter-spacing: 0;
    text-transform: none;
  }
  .sum {
    overflow: hidden;
    color: var(--soft);
    font-size: var(--type-support);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sum b {
    color: var(--text);
    font-weight: var(--w-strong);
  }
  .error {
    color: var(--wrong);
  }
  .go {
    display: flex;
    gap: var(--space-2);
  }
  .go .btn {
    flex: 1;
    padding: 0 var(--space-3);
  }

  /* Desktop */
  .top {
    display: flex;
    align-items: center;
    gap: var(--space-5);
  }
  h1 {
    font-size: var(--type-gain);
    font-weight: var(--w-black);
    font-stretch: 108%;
    line-height: 1;
    letter-spacing: -0.04em;
  }
  .top p {
    flex: 1;
    min-width: 0;
    color: var(--soft);
  }
  .top .code {
    flex: none;
    width: 14rem;
  }
  .now {
    container-type: inline-size;
    position: relative;
    z-index: 0;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: var(--space-2);
    height: clamp(11rem, 32svh, 20rem);
    margin: 0 calc(var(--inset) * -1) var(--space-5);
    padding: 0 var(--inset);
  }
  .now .sum {
    color: var(--text);
  }
</style>
