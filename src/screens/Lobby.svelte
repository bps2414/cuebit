<script lang="ts">
  import { tick } from 'svelte'
  import { renderSVG } from 'uqr'
  import { coverUrl, listLink, songCount, type ListSummary, type Snapshot } from '../../shared/types.ts'
  import { isQuiz, MODES } from '../../shared/modes.ts'
  import AddList from '../lib/AddList.svelte'
  import { getFeatured, listName } from '../lib/api.ts'
  import Chat from '../lib/Chat.svelte'
  import { desktop } from '../lib/device.svelte.ts'
  import { formatList } from '../lib/format.ts'
  import type { Game } from '../lib/game.svelte.ts'
  import Icon from '../lib/Icon.svelte'
  import ListTile from '../lib/ListTile.svelte'
  import ModePicker from '../lib/ModePicker.svelte'
  import SettingsPicker from '../lib/SettingsPicker.svelte'
  import { loadLists, saveLists } from '../lib/store.ts'
  import Volume from '../lib/Volume.svelte'

  let { game, snap, go, onreview }: { game: Game; snap: Snapshot; go: (to: string) => void; onreview?: () => void } = $props()

  let mine = $state.raw(loadLists())
  let featured = $state.raw<ListSummary[]>([])
  let shelfState = $state<'loading' | 'ok' | 'failed'>('loading')
  let copied = $state('')
  async function loadShelf() {
    shelfState = 'loading'
    try {
      featured = await getFeatured()
      shelfState = 'ok'
    } catch {
      shelfState = 'failed'
    }
  }
  const quiz = $derived(isQuiz(snap.settings.mode))
  let requested = false
  $effect(() => {
    if (quiz || requested) return
    requested = true
    void loadShelf()
  })

  const link = $derived(`${location.origin}/s/${snap.code}`)
  const tvLink = $derived(`${location.origin}/tv/${snap.code}`)
  const qr = $derived(renderSVG(link, { border: 1, whiteColor: 'transparent', blackColor: '#100e14' }))
  const here = $derived(snap.players.filter((p) => p.on))
  const me = $derived(snap.players.find((p) => p.n === snap.me)!)
  const waiting = $derived(here.filter((p) => !p.ready && p.n !== snap.me).map((p) => p.name))
  const owns = (id: string) => snap.lists.some((l) => l.id === id && l.owner === snap.me)
  const shelf = $derived([...mine, ...featured.filter((f) => !mine.some((m) => m.id === f.id))])
  const people = $derived([me, ...snap.players.filter((p) => p.n !== snap.me && (p.on || snap.lists.some((l) => l.owner === p.n)))])
  const names = (list: string[]) =>
    formatList(list.length > 3 ? [...list.slice(0, 2), `mais ${list.length - 2}`] : list)
  const missing = $derived(here.filter((p) => !snap.lists.some((l) => l.owner === p.n)).map((p) => (p.n === snap.me ? 'você' : p.name)))
  const block = $derived(
    snap.tvAudio === 'waiting'
      ? 'Conecte a TV e ative o som nela ou mude a saída de som.'
      : here.length < 2
        ? 'Mande o código pra alguém entrar.'
        : !quiz && !snap.lists.length
          ? 'Falta colocar uma playlist.'
          : MODES[snap.settings.mode].rule === 'duel' && missing.length
            ? `No Duelo de gostos cada um coloca a sua. Falta a de ${names(missing)}.`
            : '',
  )

  function toggle(l: ListSummary) {
    game.send(owns(l.id) ? { t: 'removeList', id: l.id, owner: snap.me } : { t: 'addList', id: l.id })
  }
  function add(l: ListSummary) {
    mine = [l, ...mine.filter((m) => m.id !== l.id)]
    saveLists(mine)
    if (!owns(l.id)) game.send({ t: 'addList', id: l.id })
  }
  async function share(url: string) {
    try {
      const text = url === tvLink ? `Abra na TV para acompanhar a sala ${snap.code}` : `Entra na minha sala: ${snap.code}`
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ title: 'Cuebit', text, url })
      await navigator.clipboard.writeText(url)
      copied = url
      setTimeout(() => (copied = ''), 2000)
    } catch {
      // Share sheet dismissed.
    }
  }
  function keys(e: KeyboardEvent) {
    if (!desktop.current || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    const target = e.target
    if (target instanceof HTMLElement && (target.isContentEditable || target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement)) return
    if (e.key.toLowerCase() === 't') {
      e.preventDefault()
      game.setChatOpen(true)
      void tick().then(() => document.querySelector<HTMLInputElement>('[data-chat-input]')?.focus())
    }
  }
</script>

<svelte:window onkeydown={keys} />

{#snippet volume()}
  {#if snap.tvAudio}<span class="tv-audio"><Icon name="tv" size={18} /> Só na TV</span>
  {:else if quiz}<Volume on={game.hears(snap)} onswitch={(on) => game.setSound(on)} />{/if}
{/snippet}
{#snippet invite()}
  <div class="invite">
    <div>
      <h1 aria-label="Código da sala: {snap.code.split('').join(' ')}">{snap.code}</h1>
      <p>Compartilhe o código ou o link para chamar a galera.</p>
      <button class="btn main" onclick={() => share(link)}><Icon name="share" size={20} />{copied === link ? 'Link copiado' : 'Mandar o link'}</button>
      {#if onreview}<button class="btn" onclick={onreview}>Ver último resultado</button>{/if}
      <details>
        <summary><Icon name="tv" size={20} />Modo TV</summary>
        <p>Na TV, abra {location.host}, digite <b>{snap.code}</b> e escolha <b>Sou a TV</b>. Ou envie o link direto.</p>
        {#if snap.settings.mode === 'sabotagem'}
          <p>Na Sabotagem cada um ouve um trecho diferente no próprio aparelho.</p>
        {:else}
          <p>Em “Onde sai o som”, escolha <b>Só na TV</b> para silenciar os celulares.</p>
        {/if}
        <button class="btn" onclick={() => share(tvLink)}>{copied === tvLink ? 'Link copiado' : 'Enviar link da TV'}</button>
        <a href={tvLink} target="_blank" rel="noopener">Abrir em outra aba</a>
      </details>
    </div>
    <div class="qr" role="img" aria-label="QR code do link da sala">{@html qr}</div>
  </div>
{/snippet}
{#snippet everyone()}
  <section>
    <h2>{quiz ? 'Na sala' : 'O gosto de cada um'}</h2>
    <ul class="people">
      {#each people as p (p.n)}
        {const lists = $derived(snap.lists.filter((l) => l.owner === p.n))}
        <li class={{ off: !p.on }}>
          <div class="who">
            <strong>{p.name}{p.n === snap.me ? ' (você)' : ''}</strong>
            <span class={{ ready: p.ready }}>
              {#if !p.on}saiu{:else if p.ready}<Icon name="check" size={18} /> pronto{:else}escolhendo{/if}
            </span>
          </div>
          {#if !quiz}
          {#each lists as l (l.id)}
            <div class="list">
              <span class="strip" aria-hidden="true">
                {#each l.covers as c}<img src={coverUrl(c, 120)} alt="" width="56" height="56" loading="lazy" decoding="async" />{/each}
              </span>
              <a href={listLink(l.id)} target="_blank" rel="noreferrer">
                {listName(l)}<small class="num">{songCount(l.total)}</small>
              </a>
              {#if p.n === snap.me || !p.on}
                <button class="icon-btn" onclick={() => game.send({ t: 'removeList', id: l.id, owner: p.n })} aria-label="Tirar {listName(l)}"><Icon name="x" size={20} /></button>
              {/if}
            </div>
          {:else}
            <p class="none">{p.n === snap.me ? 'Coloque a sua aqui embaixo.' : 'Ainda sem playlist.'}</p>
          {/each}
          {/if}
        </li>
      {/each}
    </ul>
  </section>
{/snippet}
{#snippet playlists()}
  <section>
    <h2>Sua playlist</h2>
    <AddList onadd={add} />
    <ul class="shelf">
      {#each shelf as l (l.id)}<ListTile list={l} on={owns(l.id)} onpick={() => toggle(l)} />{/each}
    </ul>
    {#if shelfState === 'loading'}<p class="none">Carregando as playlists prontas…</p>
    {:else if shelfState === 'failed'}
      <p class="none">As playlists prontas não carregaram.</p>
      <button class="btn retry" onclick={loadShelf}>Tentar de novo</button>
    {/if}
  </section>
{/snippet}
{#snippet dock()}
  <div class="dock">
    <p aria-live="polite">
      {#if block}{block}
      {:else if me.ready}{waiting.length ? `Falta ${names(waiting)} ${waiting.length > 1 ? 'concordarem' : 'concordar'}.` : 'Começando…'}
      {:else if waiting.length < here.length - 1}{names(here.filter((p) => p.ready).map((p) => p.name))} já {here.filter((p) => p.ready).length > 1 ? 'concordaram' : 'concordou'}. E você?
      {:else}Começa quando todo mundo concordar.{/if}
    </p>
    <button class={['btn', { main: !me.ready }]} disabled={!!block && !me.ready} onclick={() => game.send({ t: 'agree', on: !me.ready })}>
      {#if me.ready}Mudei de ideia{:else}<Icon name="check" size={20} />Concordo, vamos{/if}
    </button>
  </div>
{/snippet}

{#if desktop.current}
  <div class="desk">
    <main>
      <div class="top">
        <button class="icon-btn" onclick={() => go('/')} aria-label="Sair da sala"><Icon name="back" /></button>
        <p>Combinem a categoria e o modo. Tudo que alguém muda aparece pra todos.</p>
        {@render volume()}
      </div>
      <ModePicker room value={snap.settings.mode} onpick={(mode) => game.send({ t: 'settings', settings: { mode } })} />
      {#if !quiz}{@render playlists()}{/if}
      <SettingsPicker value={snap.settings} room onset={(settings) => game.send({ t: 'settings', settings })} />
    </main>
    <aside aria-label="Sala">
      <div class="tabs" role="tablist" aria-label="Painel da sala">
        <button role="tab" aria-selected={!game.chatOpen} onclick={() => game.setChatOpen(false)}>Sala</button>
        <button role="tab" aria-selected={game.chatOpen} onclick={() => game.setChatOpen(true)}>
          <Icon name="chat" size={18} />
          Chat
          {#if game.chatUnread > 0}<span class="badge num">{game.chatUnread > 9 ? '9+' : game.chatUnread}</span>{/if}
        </button>
      </div>
      {#if game.chatOpen}
        <div class="chat-pane">
          <Chat {game} {snap} inline />
        </div>
      {:else}
        <div class="setup">
          {@render invite()}
          {@render everyone()}
        </div>
      {/if}
      {@render dock()}
    </aside>
  </div>
{:else}
  <div class="lobby">
    <header>
      <div class="bar-top">
        <button class="icon-btn" onclick={() => go('/')} aria-label="Sair da sala"><Icon name="back" /></button>
        <span class="gap"></span>
        {@render volume()}
        <button class="chat-pill" onclick={() => game.setChatOpen(true)} aria-label="Abrir chat da sala">
          <Icon name="chat" size={19} />
          <span>Chat</span>
          {#if game.chatUnread > 0}<span class="badge num">{game.chatUnread > 9 ? '9+' : game.chatUnread}</span>{/if}
        </button>
      </div>
      {@render invite()}
    </header>
    <main>
      {@render everyone()}
      <ModePicker room value={snap.settings.mode} onpick={(mode) => game.send({ t: 'settings', settings: { mode } })} />
      {#if !quiz}{@render playlists()}{/if}
      <SettingsPicker value={snap.settings} room onset={(settings) => game.send({ t: 'settings', settings })} />
    </main>
    {@render dock()}
  </div>
{/if}

<style>
  .lobby {
    max-width: 1120px;
    margin: 0 auto;
  }
  header {
    padding: max(12px, env(safe-area-inset-top)) var(--pad) 0;
  }
  .bar-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .bar-top > .icon-btn {
    margin-left: -12px;
  }
  .gap {
    flex: 1;
  }
  .tv-audio { display: flex; align-items: center; gap: 6px; white-space: nowrap }
  .chat-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 44px;
    padding: 0 14px;
    border-radius: 22px;
    background: var(--fill-up);
    font-weight: 700;
    font-size: 0.9375rem;
  }
  .chat-pill:hover {
    background: rgb(255 255 255 / 0.25);
  }
  .badge {
    display: inline-grid;
    place-items: center;
    min-width: 20px;
    height: 20px;
    padding: 0 6px;
    border-radius: 99px;
    background: #fff;
    color: var(--ink);
    font-size: 0.75rem;
    font-weight: 800;
  }
  .invite {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 24px;
    margin: 12px 0 44px;
  }
  .invite > div:first-child { min-width: 0; overflow-wrap: anywhere }
  h1 {
    margin-left: -0.04em;
    font-size: clamp(4rem, 22vw, 6rem);
    font-weight: 880;
    font-stretch: 100%;
    line-height: 0.95;
  }
  .invite p {
    max-width: 34ch;
    margin: 12px 0 20px;
    font-size: 1.0625rem;
  }
  .qr {
    display: none;
    flex: none;
    width: 176px;
    padding: 8px;
    border-radius: 16px;
    background: #fff;
  }
  .qr :global(svg) {
    display: block;
    width: 100%;
    height: auto;
  }
  main {
    display: grid;
    gap: 48px;
    padding: 0 var(--pad) 48px;
  }
  main > :global(section) {
    min-width: 0;
  }
  h2 {
    margin-bottom: 14px;
  }
  .people {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
    gap: 30px 40px;
  }
  .people > li {
    min-width: 0;
  }
  .off {
    opacity: 0.6;
  }
  .who {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
  }
  .who strong {
    font-size: 1.1875rem;
    font-weight: 750;
    overflow-wrap: anywhere;
  }
  .who span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--soft);
  }
  .who .ready {
    color: var(--right);
    font-weight: 650;
  }
  .list {
    display: flex;
    align-items: center;
    gap: 14px;
    padding-top: 14px;
  }
  .strip {
    display: flex;
    flex: none;
  }
  .strip img {
    border-radius: 7px;
    box-shadow: 0 3px 10px -2px rgb(0 0 0 / 0.5);
  }
  .strip img + img {
    margin-left: -38px;
  }
  .list a {
    flex: 1;
    min-width: 0;
    font-weight: 650;
    line-height: 1.25;
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  .list a:hover {
    text-decoration: underline;
  }
  .list small {
    display: block;
    color: var(--soft);
    font-size: 0.9375rem;
    font-weight: 450;
  }
  .invite .btn {
    margin: 0 6px 8px 0;
  }
  summary {
    display: flex;
    align-items: center;
    gap: 8px;
    width: fit-content;
    padding: 10px 0;
    font-weight: 700;
    cursor: pointer;
  }
  details a { display: inline-block; padding: 8px 0 }
  .retry {
    margin-top: 12px;
  }
  .none {
    padding-top: 14px;
    color: var(--soft);
  }
  .shelf {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(124px, 28vw), 1fr));
    gap: 20px 14px;
    margin-top: 22px;
  }
  .dock {
    position: sticky;
    bottom: 0;
    z-index: 2;
    display: grid;
    gap: 12px;
    padding: 14px var(--pad) max(16px, env(safe-area-inset-bottom));
    background: rgb(16 14 20 / 0.88);
    backdrop-filter: blur(10px) saturate(1.4);
  }
  @media (min-width: 720px) {
    .qr {
      display: block;
    }
    .dock {
      grid-template-columns: 1fr auto;
      align-items: center;
    }
  }

  /* Desktop: what to play on the left, the room and its people always in sight on the right. */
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
    gap: 12px;
    margin-left: -12px;
    color: var(--soft);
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
  .tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    margin: 20px 24px 0;
    padding: 4px;
    border-radius: 18px;
    background: rgb(255 255 255 / 0.08);
  }
  .tabs button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 40px;
    border-radius: 14px;
    font-weight: 700;
    color: var(--soft);
    transition: background-color 0.2s, color 0.2s;
  }
  .tabs button[aria-selected='true'] {
    background: #fff;
    color: var(--ink);
  }
  .tabs button[aria-selected='true'] .badge {
    background: var(--ink);
    color: #fff;
  }
  .chat-pane {
    flex: 1;
    min-height: 0;
    padding: 16px 24px 18px;
  }
  .setup {
    flex: 1;
    min-height: 0;
    padding: 24px 28px 28px;
    overflow-y: auto;
    scrollbar-width: thin;
  }
  .desk .invite {
    align-items: flex-start;
    gap: 16px;
    margin: 0 0 36px;
  }
  .desk h1 {
    font-size: 4rem;
  }
  .desk .invite p {
    margin: 10px 0 16px;
    font-size: 1rem;
  }
  .desk .qr {
    width: 128px;
  }
  .desk .dock {
    position: static;
    grid-template-columns: 1fr;
    padding: 16px 28px 24px;
    background: none;
    backdrop-filter: none;
    border-top: 1px solid var(--line);
  }
</style>
