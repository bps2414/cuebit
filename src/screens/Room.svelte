<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import { getRoom } from '../lib/api.ts'
  import { unlock } from '../lib/audio.ts'
  import Backdrop from '../lib/Backdrop.svelte'
  import { Game } from '../lib/game.svelte.ts'
  import { loadName, saveName } from '../lib/store.ts'
  import End from './End.svelte'
  import Lobby from './Lobby.svelte'
  import Round from './Round.svelte'

  let { code, entered, go }: { code: string; entered: boolean; go: (to: string, joined?: boolean) => void } = $props()

  let game = $state.raw<Game | null>(null)
  let info = $state.raw<{ solo: boolean; players: string[] } | null>(null)
  let missing = $state('')
  let name = $state(loadName())

  const snap = $derived(game?.snap ?? null)
  const cover = $derived(
    snap?.round?.cover ??
      (snap?.phase === 'end' ? snap.history?.find((h) => h.picks[snap.me]?.i === h.correct)?.song.cover : null) ??
      snap?.lists.find((l) => l.covers[0])?.covers[0] ??
      null,
  )

  function enter() {
    unlock()
    saveName(name.trim())
    game = new Game(code, name.trim())
  }
  onMount(async () => {
    // svelte-ignore state_referenced_locally
    if (entered) return enter()
    try {
      info = await getRoom(code)
    } catch (e) {
      missing = (e as Error).message
    }
  })
  onDestroy(() => game?.leave())
</script>

<Backdrop {cover} />

{#if missing}
  <main class="gate">
    <h1>Sala fechada</h1>
    <p>{missing}</p>
    <button class="btn main" onclick={() => go('/')}>Ir para o início</button>
  </main>
{:else if game?.status === 'closed'}
  <main class="gate">
    <h1>Você saiu da sala</h1>
    <p>{game.notice}</p>
    <button class="btn main" onclick={() => location.reload()}>Entrar de novo</button>
    <button class="btn" onclick={() => go('/')}>Ir para o início</button>
  </main>
{:else if !game && info}
  <main class="gate">
    {#if info.solo}
      <h1>Sua partida está aqui</h1>
      <button class="btn main" onclick={enter}>Continuar</button>
    {:else}
      <h1>Sala <span>{code}</span></h1>
      <p>{info.players.length ? `${new Intl.ListFormat('pt-BR').format(info.players)} já ${info.players.length > 1 ? 'entraram' : 'entrou'}.` : 'Você é a primeira pessoa aqui.'}</p>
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
  {#if snap.phase === 'lobby' && !snap.solo}
    <Lobby {game} {snap} {go} />
  {:else if snap.phase === 'end'}
    <End {game} {snap} {go} />
  {:else if snap.round}
    <Round {game} {snap} {go} />
  {:else}
    <main class="gate">
      {#if game.notice}
        <h1>Não deu pra começar</h1>
        <p>{game.notice}</p>
        <button class="btn main" onclick={() => go('/')}>Escolher outras playlists</button>
      {:else}<p aria-live="polite">Sorteando as músicas…</p>{/if}
    </main>
  {/if}
  {#if game.status === 'lost'}<p class="toast" role="status">Reconectando…</p>
  {:else if game.notice && snap.phase !== 'load' && (snap.round || snap.phase !== 'play') && !(snap.solo && snap.phase === 'lobby')}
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
