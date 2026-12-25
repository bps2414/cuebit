<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import type { RoomInfo } from '../../shared/types.ts'
  import { ApiError, getRoom } from '../lib/api.ts'
  import { unlock } from '../lib/audio.ts'
  import Backdrop from '../lib/Backdrop.svelte'
  import { Game } from '../lib/game.svelte.ts'
  import { loadName, saveName, saveRoom } from '../lib/store.ts'
  import { roundHue } from '../lib/hue.ts'
  import End from './End.svelte'
  import Lobby from './Lobby.svelte'
  import Round from './Round.svelte'

  let { code, entered, go }: { code: string; entered: boolean; go: (to: string, joined?: boolean) => void } = $props()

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
    guessing
      ? null
      : snap?.round?.cover ??
      (snap?.phase === 'end' ? snap.history?.find((h) => h.picks[snap.me]?.i === h.correct)?.song.cover : null) ??
      snap?.lists.find((l) => l.covers[0])?.covers[0] ??
      null,
  )

  // Each phase is its own screen, so it opens from the top.
  const screen = $derived(!snap ? 'gate' : snap.round ? `round ${snap.round.i}` : review ? 'review' : snap.phase)
  $effect(() => {
    void screen
    scrollTo(0, 0)
  })

  function enter() {
    unlock()
    saveName(name.trim())
    saveRoom(code)
    game = new Game(code, name.trim())
  }
  async function look() {
    missing = ''
    try {
      info = await getRoom(code)
    } catch (e) {
      missing = (e as Error).message
      gone = e instanceof ApiError && e.status === 404
    }
  }
  onMount(() => {
    // svelte-ignore state_referenced_locally
    if (entered) enter()
    else void look()
  })
  onDestroy(() => game?.leave())
</script>

<Backdrop {cover} hue={roundHue(snap?.round?.i ?? 0)} />

{#if missing}
  <main class="gate">
    <h1>{gone ? 'Sala fechada' : 'Não deu pra abrir a sala'}</h1>
    <p>{missing}</p>
    {#if !gone}<button class="btn main" onclick={look}>Tentar de novo</button>{/if}
    <button class={['btn', { main: gone }]} onclick={() => go('/')}>Ir para o início</button>
  </main>
{:else if game?.status === 'closed'}
  <main class="gate">
    <h1>{game.closeCode === 4001 ? 'A sala abriu em outro lugar' : game.closeCode === 4003 ? 'Não deu pra ficar na sala' : 'A conexão caiu'}</h1>
    <p>{game.notice}</p>
    <button class="btn main" onclick={() => location.reload()}>Entrar de novo</button>
    <button class="btn" onclick={() => go('/')}>Ir para o início</button>
  </main>
{:else if !game && info}
  <main class="gate">
    {#if info.solo && !info.known}
      <h1>Essa partida é solo</h1>
      <p>Quem criou está jogando sozinho. Você pode começar a sua.</p>
      <button class="btn main" onclick={() => go('/')}>Começar a minha</button>
    {:else if info.solo}
      <h1>Sua partida está aqui</h1>
      <button class="btn main" onclick={enter}>Continuar</button>
    {:else}
      <h1>Sala <span>{code}</span></h1>
      <p>{info.players.length ? `${new Intl.ListFormat('pt-BR').format(info.players)} já ${info.players.length > 1 ? 'entraram' : 'entrou'}.` : info.known ? 'Só falta você voltar.' : 'Ninguém está aqui agora, mas dá pra entrar e esperar.'}</p>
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
    {/if}
  </main>
{:else if game && snap}
  {#if snap.phase === 'lobby' && !snap.solo && review && game.lastEnd}
    <End {game} snap={game.lastEnd} {go} onback={() => (review = false)} />
  {:else if snap.phase === 'lobby' && !snap.solo}
    <Lobby {game} {snap} {go} onreview={game.lastEnd ? () => (review = true) : undefined} />
  {:else if snap.phase === 'end'}
    <End {game} {snap} {go} />
  {:else if snap.round}
    <Round {game} {snap} {go} />
  {:else}
    <main class="gate">
      {#if game.failed}
        <h1>Não deu pra começar</h1>
        <p>{game.failed}</p>
        <button
          class="btn main"
          onclick={() => {
            game?.send({ t: 'again' })
            if (game) game.failed = ''
          }}>Tentar de novo</button
        >
      {:else}<p aria-live="polite">{snap.settings.mode === 'letras' ? 'Buscando as letras da playlist…' : snap.phase === 'load' ? 'Buscando o trecho…' : 'Sorteando as músicas…'}</p>{/if}
      <button class="btn" onclick={() => go('/')}>Voltar ao início</button>
    </main>
  {/if}
  {#if game.status === 'lost'}<p class="toast" role="status">Reconectando…</p>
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
</style>
