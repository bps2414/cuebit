<script lang="ts">
  import { tick } from 'svelte'
  import { renderSVG } from 'uqr'
  import { coverUrl, listLink, songCount, type ListSummary, type Settings, type Snapshot } from '../../shared/types.ts'
  import { isQuiz, MODES } from '../../shared/modes.ts'
  import AddList from '../lib/AddList.svelte'
  import { getFeatured, listName } from '../lib/api.ts'
  import Badge from '../lib/Badge.svelte'
  import Chat from '../lib/Chat.svelte'
  import ChatButton from '../lib/ChatButton.svelte'
  import Countdown from '../lib/Countdown.svelte'
  import Desk from '../lib/Desk.svelte'
  import { desktop } from '../lib/device.svelte.ts'
  import Dock from '../lib/Dock.svelte'
  import FitTitle from '../lib/FitTitle.svelte'
  import { formatList } from '../lib/format.ts'
  import type { Game } from '../lib/game.svelte.ts'
  import Icon from '../lib/Icon.svelte'
  import ListTile from '../lib/ListTile.svelte'
  import ModePicker from '../lib/ModePicker.svelte'
  import { settingsLine } from '../lib/settings.ts'
  import SettingsPicker from '../lib/SettingsPicker.svelte'
  import Sheet from '../lib/Sheet.svelte'
  import Shelf from '../lib/Shelf.svelte'
  import Who from '../lib/Who.svelte'
  import { loadLists, saveLists } from '../lib/store.ts'
  import Volume from '../lib/Volume.svelte'

  let { game, snap, go, onreview }: { game: Game; snap: Snapshot; go: (to: string) => void; onreview?: () => void } = $props()

  let mine = $state.raw(loadLists())
  let featured = $state.raw<ListSummary[]>([])
  let shelfState = $state<'loading' | 'ok' | 'failed'>('loading')
  let copied = $state('')
  let sheet = $state<'' | 'qr' | 'tv' | 'settings'>('')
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
  /** Dropped a moment ago: the game holds on for them. */
  const returning = $derived(snap.players.filter((p) => !p.on && p.away).map((p) => p.name))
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

  const change = (settings: Partial<Settings>) => game.act({ t: 'settings', settings })
  const put = (l: ListSummary) =>
    game.act({ t: 'addList', id: l.id }, (s) =>
      s.lists.some((o) => o.id === l.id && o.owner === s.me)
        ? s
        : { ...s, lists: [...s.lists, { id: l.id, title: l.title, total: l.total, covers: l.covers, owner: s.me }], players: s.players.map((p) => ({ ...p, ready: false })) },
    )
  function toggle(l: ListSummary) {
    if (owns(l.id)) game.act({ t: 'removeList', id: l.id, owner: snap.me })
    else put(l)
  }
  function add(l: ListSummary) {
    mine = [l, ...mine.filter((m) => m.id !== l.id)]
    saveLists(mine)
    if (!owns(l.id)) put(l)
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
  {#if snap.tvAudio}<span class="tv-audio"><Icon name="tv" size={18} />Só na TV</span>
  {:else if quiz}<Volume on={game.hears(snap)} onswitch={(on) => game.setSound(on)} />{/if}
{/snippet}
{#snippet roomCode()}<FitTitle text={snap.code} label="Código da sala: {snap.code.split('').join(' ')}" />{/snippet}
{#snippet invite()}
  <div class="invite">
    {@render roomCode()}
    <div class="ways">
      <div class="qr" role="img" aria-label="QR code do link da sala">{@html qr}</div>
      <div>
        <p>Mostre o QR code ou mande o link pra galera.</p>
        <button class="btn main" onclick={() => share(link)}><Icon name="share" size={20} />{copied === link ? 'Link copiado' : 'Convidar'}</button>
      </div>
    </div>
    <div class="ways">
      <button class="btn" onclick={() => (sheet = 'tv')}><Icon name="tv" size={20} />TV</button>
      {#if onreview}<button class="btn" onclick={onreview}>Último resultado</button>{/if}
    </div>
  </div>
{/snippet}
{#snippet tvHelp()}
  <div class="tv-help">
    <p>Na TV, abra {location.host}, digite <b>{snap.code}</b> e escolha <b>Sou a TV</b>. Ou envie o link direto.</p>
        {#if snap.settings.mode === 'sabotagem'}
          <p>Na Sabotagem cada um ouve um trecho diferente no próprio aparelho.</p>
        {:else}
          <p>Em “Onde sai o som”, escolha <b>Só na TV</b> para silenciar os celulares.</p>
        {/if}
        <button class="btn" onclick={() => share(tvLink)}>{copied === tvLink ? 'Link copiado' : 'Enviar link da TV'}</button>
        <a href={tvLink} target="_blank" rel="noopener">Abrir em outra aba</a>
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
            <Who n={p.n} name={p.name} off={!p.on} />
            <strong>{p.name}{p.n === snap.me ? ' (você)' : ''}</strong>
            <span class={{ ready: p.ready }}>
              {#if p.away}volta já{:else if !p.on}saiu{:else if p.ready}<Icon name="check" size={18} /> pronto{:else}escolhendo{/if}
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
                <button class="icon-btn" onclick={() => game.act({ t: 'removeList', id: l.id, owner: p.n })} aria-label="Tirar {listName(l)}"><Icon name="x" size={20} /></button>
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
    <Shelf>{#each shelf as l (l.id)}<ListTile list={l} on={owns(l.id)} onpick={() => toggle(l)} />{/each}</Shelf>
    {#if shelfState === 'loading'}<p class="none">Carregando as playlists prontas…</p>
    {:else if shelfState === 'failed'}
      <p class="none">As playlists prontas não carregaram.</p>
      <button class="btn retry" onclick={loadShelf}>Tentar de novo</button>
    {/if}
  </section>
{/snippet}
{#snippet agree()}
    {#if snap.until}<Countdown {game} {snap} text="Começa" />
    {:else}<p aria-live="polite">
      {#if block}{block}
      {:else if me.ready && !waiting.length && returning.length}Esperando {names(returning)} voltar.
      {:else if me.ready}{waiting.length ? `${waiting.length > 1 ? 'Faltam' : 'Falta'} ${names(waiting)}.` : 'Começando…'}
      {:else if waiting.length < here.length - 1}{names(here.filter((p) => p.ready).map((p) => p.name))} já {here.filter((p) => p.ready).length > 1 ? 'estão prontos' : 'está pronto'}. E você?
      {:else}Começa quando todo mundo estiver pronto.{/if}
    </p>{/if}
    <button class={['btn', { main: !me.ready }]} disabled={!!block && !me.ready} onclick={() => game.act({ t: 'agree', on: !me.ready })}>
      {#if me.ready}Mudei de ideia{:else}<Icon name="check" size={20} />Estou pronto{/if}
    </button>
{/snippet}

{#if desktop.current}
  <Desk label="Sala" fixed={game.chatOpen} foot={agree}>
    <div class="top">
      <button class="icon-btn" onclick={() => go('/')} aria-label="Sair da sala"><Icon name="back" /></button>
      <p>Combinem a categoria e o modo. Tudo que alguém muda aparece pra todos.</p>
      {@render volume()}
    </div>
    <ModePicker room value={snap.settings.mode} onpick={(mode) => change({ mode })} />
    {#if !quiz}{@render playlists()}{/if}
    <SettingsPicker value={snap.settings} room onset={change} />
    {#snippet top()}
      <div class="tabs" role="tablist" aria-label="Painel da sala">
        <button role="tab" aria-selected={!game.chatOpen} onclick={() => game.setChatOpen(false)}>Sala</button>
        <button role="tab" aria-selected={game.chatOpen} onclick={() => game.setChatOpen(true)}>Chat <Badge count={game.chatUnread} /></button>
      </div>
    {/snippet}
    {#snippet side()}
      {#if game.chatOpen}<Chat {game} {snap} inline />
      {:else}{@render invite()}{@render everyone()}{/if}
    {/snippet}
  </Desk>
{:else}
  <div class="lobby">
    <header>
      <div class="bar">
        <button class="icon-btn" onclick={() => go('/')} aria-label="Sair da sala"><Icon name="back" /></button>
        <span class="gap"></span>
        {@render volume()}
        <ChatButton {game} />
      </div>
      {@render roomCode()}
      <div class="calls">
        <button class="btn main" onclick={() => share(link)}><Icon name="share" size={20} />{copied === link ? 'Link copiado' : 'Convidar'}</button>
        <button class="btn" onclick={() => (sheet = 'qr')}>QR code</button>
        <button class="btn" onclick={() => (sheet = 'tv')}><Icon name="tv" size={20} />TV</button>
      </div>
      {#if onreview}<button class="btn last" onclick={onreview}>Último resultado</button>{/if}
    </header>
    <main>
      {@render everyone()}
      <section>
        <h2>O que jogar</h2>
        <ModePicker room value={snap.settings.mode} onpick={(mode) => change({ mode })} />
        <button class="row-btn rules" onclick={() => (sheet = 'settings')} aria-haspopup="dialog">
          <span><b>Ajustes</b><small>{settingsLine(snap.settings, true)}</small></span>
          <Icon name="next" size={20} />
        </button>
      </section>
      {#if !quiz}{@render playlists()}{/if}
    </main>
    <Dock>{@render agree()}</Dock>
  </div>
{/if}

<Sheet bind:open={() => sheet === 'qr', () => (sheet = '')} title="Entrar na sala {snap.code}">
      <div class="qr big" role="img" aria-label="QR code do link da sala">{@html qr}</div>
      <p class="under">Aponte a câmera do outro celular pra cá.</p>
    </Sheet>
    <Sheet bind:open={() => sheet === 'tv', () => (sheet = '')} title="Jogar com a TV">{@render tvHelp()}</Sheet>
    <Sheet bind:open={() => sheet === 'settings', () => (sheet = '')} title="Ajustes da partida">
      <SettingsPicker value={snap.settings} room onset={change} />
    </Sheet>

<style>
  .lobby {
    --dock-pad: var(--pad);
    display: flex;
    flex-direction: column;
    min-height: 100svh;
    padding-inline: max(0px, 50vw - 22.5rem);
    overflow-x: clip;
  }
  header {
    container-type: inline-size;
    padding: max(var(--space-1), env(safe-area-inset-top)) var(--pad) var(--space-6);
  }
  .bar {
    display: flex;
    align-items: center;
    margin: 0 -0.75rem var(--space-3);
  }
  .gap {
    flex: 1;
  }
  .tv-audio {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--soft);
    font-size: var(--type-support);
    white-space: nowrap;
  }
  .calls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-top: var(--space-4);
  }
  .calls .btn {
    flex: 1 1 auto;
    padding: 0 var(--space-3);
  }
  .last {
    width: 100%;
    margin-top: var(--space-2);
  }
  main {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-6);
    padding: 0 var(--pad) var(--space-6);
  }
  h2 {
    margin-bottom: var(--space-3);
  }
  .rules {
    margin-top: var(--space-2);
  }
  .people > li {
    border-bottom: 1px solid var(--line);
  }
  .off {
    opacity: 0.55;
  }
  .who {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 3.25rem;
  }
  .who strong {
    flex: 1;
    min-width: 0;
    font-weight: var(--w-bold);
    overflow-wrap: anywhere;
  }
  .who > span:last-child {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: var(--space-1);
    color: var(--soft);
    font-size: var(--type-support);
  }
  .who > .ready:last-child {
    color: var(--right);
    font-weight: var(--w-strong);
  }
  .list {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 3.5rem;
    padding-bottom: var(--space-3);
  }
  .strip {
    display: flex;
    flex: none;
  }
  .strip img {
    width: 2.75rem;
    height: 2.75rem;
    border-radius: var(--r-s);
  }
  .strip img + img {
    margin-left: -2rem;
  }
  .list a {
    flex: 1;
    align-content: center;
    min-height: var(--touch);
    min-width: 0;
    font-weight: var(--w-strong);
    line-height: 1.25;
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  @media (hover: hover) {
    .list a:hover {
      text-decoration: underline;
    }
  }
  .list small {
    display: block;
    color: var(--soft);
    font-size: var(--type-support);
    font-weight: var(--w-text);
  }
  .none {
    padding-bottom: var(--space-3);
    color: var(--soft);
    font-size: var(--type-support);
  }
  .retry {
    margin-top: var(--space-3);
  }
  .qr {
    flex: none;
    width: 8rem;
    padding: var(--space-1);
    border-radius: var(--r-s);
    background: var(--text);
  }
  .qr :global(svg) {
    display: block;
    width: 100%;
    height: auto;
  }
  .qr.big {
    width: min(100%, 20rem);
    margin: 0 auto var(--space-4);
  }
  .under {
    color: var(--soft);
    text-align: center;
  }
  .tv-help {
    display: grid;
    gap: var(--space-3);
  }
  .tv-help a {
    padding: var(--space-3) 0;
    text-align: center;
  }

  /* Desktop */
  .top {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    margin-left: -0.75rem;
    color: var(--soft);
  }
  .top p {
    flex: 1;
  }
  .tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    margin: var(--space-5) var(--inset) var(--space-4);
    padding: var(--space-1);
    border-radius: var(--r-l);
    background: var(--well);
  }
  .tabs button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: 2.625rem;
    border-radius: var(--r-m);
    color: var(--soft);
    font-weight: var(--w-bold);
    transition: background-color var(--quick);
  }
  .tabs button[aria-selected='true'] {
    background: var(--text);
    color: var(--ink);
  }
  .invite {
    container-type: inline-size;
    display: grid;
    gap: var(--space-4);
    margin: var(--space-2) 0 var(--space-6);
  }
  .ways {
    display: flex;
    align-items: center;
    gap: var(--space-3) var(--space-4);
  }
  .ways > .btn {
    flex: 1;
    padding: 0 var(--space-3);
  }
  .ways p {
    margin-bottom: var(--space-3);
    color: var(--soft);
    font-size: var(--type-support);
  }
</style>
