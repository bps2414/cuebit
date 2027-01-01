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
  import FitTitle from '../lib/FitTitle.svelte'
  import Gate from '../lib/Gate.svelte'
  import Icon from '../lib/Icon.svelte'
  import Sheet from '../lib/Sheet.svelte'
  import { loadName, loadRoom, saveName, saveRoom } from '../lib/store.ts'
  import { stageHue } from '../lib/hue.ts'
  import type EndType from './End.svelte'
  import type LobbyType from './Lobby.svelte'
  import Round from './Round.svelte'
  import Quiz from './Quiz.svelte'
  import type TVType from './TV.svelte'
  import { isQuiz } from '../../shared/modes.ts'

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
  const screen = $derived(!snap ? 'gate' : review ? 'review' : `${snap.phase} ${(snap.round ?? snap.quiz)?.i ?? ''}`)
  const inlineChat = $derived(desktop.current && !review && !!snap && !snap.solo && snap.phase !== 'end')
  /** Desktop, reading the result: the chat opens over the page. */
  const floats = $derived(!tv && desktop.current && !!snap && !snap.solo && !inlineChat)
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

  // The room goes back to the lobby by itself, or because someone asked. Whoever is still reading the result keeps it.
  let was = ''
  $effect.pre(() => {
    const phase = snap?.phase ?? ''
    if (phase === was) return
    if (was === 'end' && phase === 'lobby' && !tv && !snap?.solo && !game?.called) review = true
    else if (phase !== 'lobby') review = false
    was = phase
  })

  function roomKeys(e: KeyboardEvent) {
    if (!floats || !game || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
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

<Backdrop {cover} hue={snap ? stageHue(snap.settings.mode, (snap.round ?? snap.quiz ?? snap.scene)?.i ?? 0) : undefined} />

{#if missing}
  <Gate>
    <FitTitle text={gone ? 'Sala fechada' : 'Não deu pra abrir a sala'} />
    <p>{missing}</p>
    {#if !gone}<button class="btn main" onclick={look}>Tentar de novo</button>{/if}
    <button class={['btn', { main: gone }]} onclick={() => go('/')}>Ir para o início</button>
  </Gate>
{:else if game?.status === 'closed'}
  <Gate>
    <FitTitle text={game.closeCode === 404 ? 'Sala fechada' : game.closeCode === 4001 ? 'A sala abriu em outro lugar' : game.closeCode === 4003 ? 'Não deu pra ficar na sala' : 'A conexão caiu'} />
    <p>{game.notice}</p>
    {#if game.closeCode !== 404}<button class="btn main" onclick={() => location.reload()}>Entrar de novo</button>{/if}
    <button class="btn" onclick={() => go('/')}>Ir para o início</button>
  </Gate>
{:else if !game && info}
  <Gate>
    {#if info.solo && (tv || !info.known)}
      <FitTitle text="Essa partida é solo" />
      <p>Quem criou está jogando sozinho. Você pode começar a sua.</p>
      <button class="btn main" onclick={() => go('/')}>Começar a minha</button>
    {:else if info.solo}
      <FitTitle text="Sua partida está aqui" />
      <button class="btn main" onclick={enter}>Continuar</button>
    {:else}
      <FitTitle text="Sala {code}" />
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
  </Gate>
{:else if game && snap}
  {#if tv}
    {#if TVComp}<TVComp {game} {snap} {go} />{/if}
  {:else if snap.phase === 'lobby' && !snap.solo && review && game.lastEnd}
    {#if EndComp}<EndComp {game} snap={game.lastEnd} {go} onback={() => (review = false)} />{/if}
  {:else if snap.phase === 'lobby' && !snap.solo}
    {#if LobbyComp}<LobbyComp {game} {snap} {go} onreview={game.lastEnd ? () => (review = true) : undefined} />{/if}
  {:else if snap.phase === 'end'}
    {#if EndComp}<EndComp {game} {snap} {go} />{/if}
  {:else if game.failed}
    <Gate>
      <FitTitle text="Não deu pra começar" />
      <p>{game.failed}</p>
      <button
        class="btn main"
        onclick={() => {
          game?.act({ t: 'again' })
          if (game) game.failed = ''
        }}>Tentar de novo</button
      >
      <button class="btn" onclick={() => go('/')}>Voltar ao início</button>
    </Gate>
  {:else if isQuiz(snap.settings.mode)}<Quiz {game} {snap} />
  {:else}<Round {game} {snap} />{/if}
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
  <Gate><p aria-live="polite">Abrindo a sala…</p></Gate>
{/if}

<style>
  .toast {
    position: fixed;
    z-index: var(--z-notice);
    left: 50%;
    top: max(var(--space-3), env(safe-area-inset-top));
    width: max-content;
    max-width: calc(100vw - var(--pad) * 2);
    transform: translateX(-50%);
    padding: var(--space-3) var(--space-4);
    border-radius: var(--r-l);
    background: var(--text);
    color: var(--ink);
    font-weight: var(--w-strong);
    box-shadow: var(--shadow-float);
  }
  /* A blink in the signal is not worth a word. */
  .lost {
    animation: late var(--quick) 0.8s both;
  }
  @keyframes late {
    from {
      opacity: 0;
    }
  }
  .leave {
    display: grid;
    gap: var(--space-2);
  }
  .leave p {
    margin-bottom: var(--space-2);
    color: var(--soft);
  }
  /* Just under the top bar, over the part of the round where nothing is ever tapped. */
  .peek {
    position: fixed;
    z-index: var(--z-float);
    left: 50%;
    top: calc(max(var(--space-1), env(safe-area-inset-top)) + 3.5rem);
    transform: translateX(-50%);
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    max-width: min(26rem, calc(100vw - var(--pad) * 2));
    min-height: var(--touch);
    padding: 0 var(--space-4);
    border-radius: var(--r-l);
    background: var(--panel);
    font-size: var(--type-support);
    box-shadow: var(--shadow-float);
  }
  .peek span {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .chat-layer {
    position: fixed;
    inset: 0;
    z-index: var(--z-panel);
    pointer-events: none;
  }
  .chat-scrim {
    position: fixed;
    inset: 0;
    background: var(--scrim);
    pointer-events: auto;
  }
  .chat-panel {
    position: fixed;
    right: var(--space-5);
    bottom: var(--space-5);
    width: 23rem;
    height: min(32rem, calc(100svh - 3rem));
    padding: var(--space-4);
    border-radius: var(--r-l);
    background: var(--panel);
    box-shadow: var(--shadow-float);
    pointer-events: auto;
  }
  .chat-panel.sheet {
    inset: auto 0 0;
    width: 100%;
    height: min(68svh, 32rem);
    max-height: calc(100dvh - 3.5rem);
    padding: var(--space-4) var(--pad) max(var(--space-3), env(safe-area-inset-bottom));
    border-radius: var(--r-l) var(--r-l) 0 0;
  }
</style>
