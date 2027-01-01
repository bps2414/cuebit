<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte'
  import type { RoomInfo } from '../../shared/types.ts'
  import { ApiError, getRoom } from '../lib/api.ts'
  import { unlock } from '../lib/audio.ts'
  import Backdrop from '../lib/Backdrop.svelte'
  import type ChatType from '../lib/Chat.svelte'
  import { desktop } from '../lib/device.svelte.ts'
  import { formatList } from '../lib/format.ts'
  import { Game } from '../lib/game.svelte.ts'
  import Icon from '../lib/Icon.svelte'
  import Sheet from '../lib/Sheet.svelte'
  import { loadName, loadRoom, saveName, saveRoom } from '../lib/store.ts'
  import { roundHue } from '../lib/hue.ts'
  import type EndType from './End.svelte'
  import type LobbyType from './Lobby.svelte'
  import Round from './Round.svelte'
  import Quiz from './Quiz.svelte'
  import type TVType from './TV.svelte'
  import { isQuiz, MODES } from '../../shared/modes.ts'
  import { topicOf } from '../lib/topics.ts'

  let { code, tv, entered, go }: { code: string; tv: boolean; entered: boolean; go: (to: string, joined?: boolean) => void } = $props()

  let LobbyComp = $state.raw<typeof LobbyType | null>(null)
  let EndComp = $state.raw<typeof EndType | null>(null)
  let ChatComp = $state.raw<typeof ChatType | null>(null)
  let TVComp = $state.raw<typeof TVType | null>(null)
  let lobbyJob: Promise<typeof LobbyType> | null = null
  let endJob: Promise<typeof EndType> | null = null
  let chatJob: Promise<typeof ChatType> | null = null

  let game = $state.raw<Game | null>(null)
  let info = $state.raw<RoomInfo | null>(null)
  let missing = $state('')
  let gone = $state(false)
  let review = $state(false)
  let name = $state(loadName())

  const snap = $derived(game?.snap ?? null)
  // While a song plays no album art is on screen, not even the playlist's own: it could be the answer.
  const guessing = $derived(!!snap && (snap.phase === 'load' || snap.phase === 'play'))
  const cover = $derived(
    guessing || (snap && isQuiz(snap.settings.mode))
      ? null
      : snap?.round?.cover ??
      (snap?.phase === 'end' ? snap.history?.find((h) => h.picks[snap.me]?.i === h.correct)?.song.cover : null) ??
      snap?.lists.find((l) => l.covers[0])?.covers[0] ??
      null,
  )

  // Each phase is its own screen, so it opens from the top.
  const screen = $derived(!snap ? 'gate' : snap.quiz ? `quiz ${snap.quiz.i}` : snap.round ? `round ${snap.round.i}` : review ? 'review' : snap.phase)
  const inlineChat = $derived(desktop.current && !review && !!snap && !snap.solo && (snap.phase === 'lobby' || !!snap.round))
  const showFab = $derived(!tv && !!game && !!snap && !snap.solo && !inlineChat && (desktop.current || snap.phase === 'end' || review || (!snap.round && snap.phase !== 'lobby')))
  $effect(() => {
    void screen
    scrollTo(0, 0)
  })
  $effect(() => {
    if (!snap || tv) return
    if (snap.phase === 'lobby' && !snap.solo && !LobbyComp) {
      lobbyJob ??= import('./Lobby.svelte').then((m) => (LobbyComp = m.default))
    }
    if ((snap.phase === 'end' || review) && !EndComp) {
      endJob ??= import('./End.svelte').then((m) => (EndComp = m.default))
    }
    if (!snap.solo && !inlineChat && game?.chatOpen && !ChatComp) {
      chatJob ??= import('../lib/Chat.svelte').then((m) => (ChatComp = m.default))
    }
  })

  function roomKeys(e: KeyboardEvent) {
    if (!showFab || !desktop.current || !game || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    const t = e.target
    if (t instanceof HTMLElement && (t.isContentEditable || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement)) return
    if (e.key.toLowerCase() === 't') {
      e.preventDefault()
      game.setChatOpen(true)
      void tick().then(() => document.querySelector<HTMLInputElement>('[data-chat-input]')?.focus())
    }
  }

  function enter() {
    unlock()
    saveName(name.trim())
    saveRoom(code)
    game = new Game(code, name.trim())
  }
  const inGame = $derived(!!snap && (snap.phase === 'load' || snap.phase === 'play' || snap.phase === 'reveal'))
  /** One more step in the history, so that the phone's back gesture asks before leaving a game. Browsers only honour it after a tap. */
  function guard() {
    if (game && !tv && history.state?.guard !== code) history.pushState({ guard: code }, '')
  }
  function back() {
    if (!game || tv || location.pathname.toUpperCase() !== `/S/${code}`) return
    if (game.chatOpen) game.setChatOpen(false)
    else if (inGame) game.exiting = true
    else go('/')
  }
  let disposed = false
  async function look() {
    missing = ''
    try {
      const [room, display] = await Promise.all([getRoom(code), tv ? import('./TV.svelte') : null])
      info = room
      TVComp = display?.default ?? null
      if (tv && !info.solo && !disposed) game = new Game(code, null)
    } catch (e) {
      missing = (e as Error).message
      gone = e instanceof ApiError && e.status === 404
    }
  }
  onMount(() => {
    // svelte-ignore state_referenced_locally
    // The browser throws pages away to save memory: coming back to one leads straight to the same seat.
    if (entered || (!tv && loadRoom() === code && name.trim())) enter()
    else void look()
  })
  onDestroy(() => {
    disposed = true
    game?.leave()
  })
</script>

<svelte:window onkeydown={roomKeys} onpointerup={guard} onpopstate={back} />

<Backdrop {cover} hue={snap && isQuiz(snap.settings.mode) ? topicOf(snap.settings.mode).hue : roundHue(snap?.round?.i ?? 0)} />

{#if missing}
  <main class="gate">
    <h1>{gone ? 'Sala fechada' : 'Não deu pra abrir a sala'}</h1>
    <p>{missing}</p>
    {#if !gone}<button class="btn main" onclick={look}>Tentar de novo</button>{/if}
    <button class={['btn', { main: gone }]} onclick={() => go('/')}>Ir para o início</button>
  </main>
{:else if game?.status === 'closed'}
  <main class="gate">
    <h1>{game.closeCode === 404 ? 'Sala fechada' : game.closeCode === 4001 ? 'A sala abriu em outro lugar' : game.closeCode === 4003 ? 'Não deu pra ficar na sala' : 'A conexão caiu'}</h1>
    <p>{game.notice}</p>
    {#if game.closeCode !== 404}<button class="btn main" onclick={() => location.reload()}>Entrar de novo</button>{/if}
    <button class="btn" onclick={() => go('/')}>Ir para o início</button>
  </main>
{:else if !game && info}
  <main class="gate">
    {#if info.solo && (tv || !info.known)}
      <h1>Essa partida é solo</h1>
      <p>Quem criou está jogando sozinho. Você pode começar a sua.</p>
      <button class="btn main" onclick={() => go('/')}>Começar a minha</button>
    {:else if info.solo}
      <h1>Sua partida está aqui</h1>
      <button class="btn main" onclick={enter}>Continuar</button>
    {:else}
      <h1>Sala <span>{code}</span></h1>
      <p>{info.players.length ? `${formatList(info.players)} já ${info.players.length > 1 ? 'entraram' : 'entrou'}.` : info.known ? 'Só falta você voltar.' : 'Ninguém está aqui agora, mas dá pra entrar e esperar.'}</p>
      <form
        class="field"
        onsubmit={(e) => {
          e.preventDefault()
          if (name.trim()) enter()
        }}
      >
        <input bind:value={name} maxlength="16" placeholder="Seu nome" aria-label="Seu nome" autocomplete="nickname" />
        <button class="btn main" disabled={!name.trim()}>Entrar</button>
      </form>
      <button class="btn" onclick={() => {
        if (typeof AudioContext !== 'undefined') unlock()
        go(`/tv/${code}`)
      }}><Icon name="tv" />Sou a TV</button>
      <small>Mostra a partida e as respostas. Escolha onde sai o som pelo celular.</small>
    {/if}
  </main>
{:else if game && snap}
  {#if tv}
    {#if TVComp}<TVComp {game} {snap} {go} />{/if}
  {:else if snap.phase === 'lobby' && !snap.solo && review && game.lastEnd}
    {#if EndComp}<EndComp {game} snap={game.lastEnd} {go} onback={() => (review = false)} />{/if}
  {:else if snap.phase === 'lobby' && !snap.solo}
    {#if LobbyComp}<LobbyComp {game} {snap} {go} onreview={game.lastEnd ? () => (review = true) : undefined} />{/if}
  {:else if snap.phase === 'end'}
    {#if EndComp}<EndComp {game} {snap} {go} />{/if}
  {:else if snap.quiz}
    {#key snap.quiz.i}<Quiz {game} {snap} {go} />{/key}
  {:else if snap.round}
    <Round {game} {snap} />
  {:else}
    <main class="gate">
      {#if game.failed}
        <h1>Não deu pra começar</h1>
        <p>{game.failed}</p>
        <button
          class="btn main"
          onclick={() => {
            game?.act({ t: 'again' })
            if (game) game.failed = ''
          }}>Tentar de novo</button
        >
      {:else if isQuiz(snap.settings.mode)}
        <h1>{MODES[snap.settings.mode].name}</h1>
        <p aria-live="polite">{MODES[snap.settings.mode].text}</p>
      {:else}<p aria-live="polite">{snap.settings.mode === 'letras' ? 'Buscando as letras da playlist…' : snap.phase === 'load' ? 'Buscando o trecho…' : 'Sorteando as músicas…'}</p>{/if}
      <button class="btn" onclick={() => go('/')}>Voltar ao início</button>
    </main>
  {/if}
  {#if !snap.solo && !game.chatVisible && game.chatPeek}
    <button
      class="peek"
      type="button"
      onclick={() => game?.setChatOpen(true)}
      aria-label="Abrir chat: {game.chatPeek.name} disse {game.chatPeek.text}"
    >
      <Icon name="chat" size={16} />
      <span><b>{game.chatPeek.name}:</b> {game.chatPeek.text}</span>
    </button>
  {/if}
  {#if showFab}
    <button
      class="fab"
      type="button"
      onclick={() => game?.setChatOpen(!game.chatOpen)}
      aria-label={game.chatOpen ? 'Fechar chat' : 'Abrir chat da sala'}
    >
      <Icon name={game.chatOpen ? 'x' : 'chat'} size={22} />
      <span>Chat</span>
      {#if !game.chatOpen && game.chatUnread > 0}
        <span class="badge num">{game.chatUnread > 9 ? '9+' : game.chatUnread}</span>
      {/if}
    </button>
  {/if}
  {#if !snap.solo && !inlineChat && game.chatOpen}
    <div class="chat-layer">
      {#if !desktop.current}
        <button class="chat-scrim" type="button" aria-label="Fechar chat" onclick={() => game?.setChatOpen(false)}></button>
      {/if}
      <section class={['chat-panel', { sheet: !desktop.current }]} aria-label="Chat da sala">
        {#if ChatComp}<ChatComp {game} {snap} onclose={() => game?.setChatOpen(false)} />{/if}
      </section>
    </div>
  {/if}
  {#if !tv}
    <Sheet bind:open={game.exiting} title={snap.solo ? 'Parar por aqui?' : 'Sair da partida?'}>
      <div class="leave">
        <p>{snap.solo ? 'A partida fica guardada. Dá pra continuar pela tela inicial.' : `A sala ${code} continua aberta e dá pra voltar pela tela inicial.`}</p>
        <button class="btn main" onclick={() => game && (game.exiting = false)}>Continuar jogando</button>
        {#if !snap.solo && snap.host === snap.me}
          <button
            class="btn"
            onclick={() => {
              game?.act({ t: 'lobby' })
              if (game) game.exiting = false
            }}>Parar e levar todos pra sala</button
          >
        {/if}
        <button class="btn" onclick={() => go('/')}>Sair</button>
      </div>
    </Sheet>
  {/if}
  {#if game.status === 'lost'}<p class="toast lost" role="status">Reconectando…</p>
  {:else if game.notice}
    <p class="toast" role="alert">{game.notice}</p>
  {/if}
{:else}
  <main class="gate"><p aria-live="polite">Abrindo a sala…</p></main>
{/if}

<style>
  .gate {
    display: grid;
    align-content: center;
    justify-items: start;
    gap: 16px;
    min-height: 100svh;
    max-width: 560px;
    margin: 0 auto;
    padding: 32px var(--pad);
  }
  h1 {
    font-size: clamp(2.5rem, 11vw, 4rem);
    font-weight: 850;
    line-height: 1;
    letter-spacing: -0.03em;
    text-wrap: balance;
  }
  h1 span {
    letter-spacing: 0.04em;
  }
  p {
    font-size: 1.125rem;
  }
  .field {
    width: 100%;
    margin-top: 8px;
  }
  .toast {
    position: fixed;
    z-index: 9;
    left: 50%;
    top: max(14px, env(safe-area-inset-top));
    width: max-content;
    max-width: calc(100vw - 32px);
    transform: translateX(-50%);
    padding: 12px 20px;
    border-radius: 22px;
    background: #fff;
    color: var(--ink);
    font-size: 1rem;
    font-weight: 600;
    box-shadow: 0 12px 32px -8px rgb(0 0 0 / 0.6);
  }
  /* A blink in the signal is not worth a word. */
  .lost {
    animation: late 0.2s 0.8s both;
  }
  @keyframes late {
    from {
      opacity: 0;
    }
  }
  .leave {
    display: grid;
    gap: 10px;
  }
  .leave p {
    margin-bottom: 10px;
    color: var(--soft);
  }
  .peek {
    position: fixed;
    z-index: 7;
    left: 50%;
    top: max(62px, calc(env(safe-area-inset-top) + 52px));
    transform: translateX(-50%);
    display: inline-flex;
    align-items: center;
    gap: 8px;
    max-width: min(420px, calc(100vw - 28px));
    padding: 9px 15px;
    border-radius: 20px;
    background: rgb(24 21 30 / 0.92);
    border: 1px solid var(--line);
    color: #fff;
    font-size: 0.9375rem;
    box-shadow: 0 12px 30px -10px rgb(0 0 0 / 0.75);
    backdrop-filter: blur(10px);
  }
  .peek span {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .fab {
    position: fixed;
    z-index: 7;
    right: 20px;
    bottom: max(20px, env(safe-area-inset-bottom));
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 50px;
    padding: 0 18px;
    border-radius: 25px;
    background: #fff;
    color: var(--ink);
    font-weight: 760;
    box-shadow: 0 14px 36px -10px rgb(0 0 0 / 0.75);
  }
  .fab .badge {
    display: inline-grid;
    place-items: center;
    min-width: 20px;
    height: 20px;
    padding: 0 6px;
    border-radius: 99px;
    background: var(--ink);
    color: #fff;
    font-size: 0.75rem;
    font-weight: 800;
  }
  .chat-layer {
    position: fixed;
    inset: 0;
    z-index: 8;
    pointer-events: none;
  }
  .chat-scrim {
    position: fixed;
    inset: 0;
    background: rgb(16 14 20 / 0.62);
    pointer-events: auto;
  }
  .chat-panel {
    position: fixed;
    right: 24px;
    bottom: 84px;
    width: 360px;
    height: min(500px, calc(100svh - 120px));
    padding: 18px;
    border-radius: 24px;
    background: rgb(24 21 30 / 0.92);
    border: 1px solid var(--line);
    box-shadow: 0 24px 64px -16px rgb(0 0 0 / 0.8);
    backdrop-filter: blur(12px);
    pointer-events: auto;
  }
  .chat-panel.sheet {
    inset: auto 0 0;
    width: 100%;
    height: min(68svh, 520px);
    max-height: calc(100dvh - 56px);
    padding: 16px var(--pad) max(14px, env(safe-area-inset-bottom));
    border-radius: 24px 24px 0 0;
    border-bottom: 0;
    background: rgb(22 19 28 / 0.96);
    backdrop-filter: none;
  }
</style>
