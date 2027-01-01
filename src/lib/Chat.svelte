<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte'
  import type { ChatMessage, Snapshot } from '../../shared/types.ts'
  import type { Game } from './game.svelte.ts'
  import { roundHue } from './hue.ts'
  import Icon from './Icon.svelte'
  import Reactions from './Reactions.svelte'

  let {
    game,
    snap,
    inline = false,
    compact = false,
    onclose,
  }: { game: Game; snap: Snapshot; inline?: boolean; compact?: boolean; onclose?: () => void } = $props()

  let scroller = $state<HTMLDivElement>()
  let input = $state<HTMLInputElement>()
  let pinned = $state(true)
  let missed = $state(0)
  let lastSeenId = 0

  const guessing = $derived(snap.phase === 'load' || snap.phase === 'play')
  const messages = $derived(game.chat)

  function scrollToBottom(instant = false) {
    if (!scroller) return
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: instant ? 'instant' : 'smooth' })
    pinned = true
    missed = 0
  }

  function onScroll() {
    if (!scroller) return
    const gap = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight
    pinned = gap < 36
    if (pinned) missed = 0
  }

  function submit(e: SubmitEvent) {
    e.preventDefault()
    const text = game.chatDraft.trim()
    if (!text) return
    game.sendChat(text)
    game.chatDraft = ''
    pinned = true
  }

  function grouped(list: ChatMessage[], idx: number) {
    if (idx === 0) return false
    const prev = list[idx - 1]!
    const cur = list[idx]!
    return !prev.kind && !cur.kind && prev.n === cur.n && cur.at - prev.at < 90_000
  }

  onMount(() => {
    game.setChatVisible(true)
    lastSeenId = game.chat[game.chat.length - 1]?.id ?? 0
    void tick().then(() => scrollToBottom(true))
  })
  onDestroy(() => {
    game.setChatVisible(false)
  })

  $effect(() => {
    const list = messages
    const newest = list[list.length - 1]
    if (!newest || newest.id === lastSeenId) return
    const mine = newest.n === snap.me
    lastSeenId = newest.id
    if (pinned || mine) {
      void tick().then(() => scrollToBottom(false))
    } else if (newest.kind !== 'sys') {
      missed++
    }
  })
</script>

<div class={['chat', { inline, compact }]}>
  {#if !inline || onclose}
    <div class="head">
      <div>
        <h2>Chat da sala</h2>
        {#if guessing}<small>Possíveis respostas ficam ocultas</small>{/if}
      </div>
      {#if onclose}
        <button class="icon-btn" type="button" onclick={onclose} aria-label="Fechar chat"><Icon name="x" size={20} /></button>
      {/if}
    </div>
  {:else if guessing}
    <p class="shield">Possíveis respostas ficam ocultas durante a rodada.</p>
  {/if}

  <div class="feed-wrap">
    <div class="feed" bind:this={scroller} onscroll={onScroll} role="log" aria-live="polite" aria-relevant="additions">
      {#if !messages.length}
        <p class="empty">
          Converse com a sala por aqui. Durante a rodada, o chat oculta possíveis respostas.
        </p>
      {:else}
        {#each messages as m, i (m.id)}
          {#if m.kind === 'sys'}
            <p class="sys">{m.text}</p>
          {:else if m.kind === 'react'}
            <div class={['msg react', { me: m.n === snap.me }]}>
              {#if m.n !== snap.me}
                <span class="author"><i style:--hue={roundHue(m.n)}></i>{m.name}</span>
              {/if}
              <span class="emoji" aria-label="{m.name} reagiu com {m.text}">{m.text}</span>
            </div>
          {:else}
            <div class={['msg', { me: m.n === snap.me, grouped: grouped(messages, i) }]}>
              {#if !grouped(messages, i) && m.n !== snap.me}
                <span class="author"><i style:--hue={roundHue(m.n)}></i>{m.name}</span>
              {/if}
              <p class="bubble" title={m.censored ? 'Nome censurado durante a rodada' : undefined}>
                {m.text}
                {#if m.censored}<span class="mask-note">censurado</span>{/if}
              </p>
            </div>
          {/if}
        {/each}
      {/if}
    </div>
    {#if missed > 0}
      <button class="jump" type="button" onclick={() => scrollToBottom(false)}>
        {missed === 1 ? '1 nova mensagem' : `${missed} novas mensagens`}
      </button>
    {/if}
  </div>

  <Reactions {game} onreact={() => (pinned = true)} />

  <form class="field" onsubmit={submit}>
    <input
      bind:this={input}
      bind:value={game.chatDraft}
      data-chat-input
      maxlength="240"
      autocomplete="off"
      enterkeyhint="send"
      placeholder={guessing ? 'Mensagem (nomes censurados)…' : 'Mensagem pra sala…'}
      aria-label="Mensagem no chat"
      onkeydown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          input?.blur()
          onclose?.()
        }
      }}
    />
    <button class="send icon-btn" type="submit" disabled={!game.chatDraft.trim()} aria-label="Enviar mensagem">
      <Icon name="send" size={18} />
    </button>
  </form>
</div>

<style>
  .chat {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
    gap: var(--space-3);
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }
  small,
  .shield {
    display: block;
    color: var(--soft);
    font-size: var(--type-note);
    line-height: 1.3;
  }
  .feed-wrap {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .feed {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding-right: var(--space-1);
    scrollbar-width: thin;
  }
  .empty {
    max-width: 34ch;
    margin: auto;
    color: var(--soft);
    font-size: var(--type-support);
    text-align: center;
    text-wrap: balance;
  }
  .sys {
    color: var(--soft);
    font-size: var(--type-note);
    text-align: center;
  }
  .msg {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-1);
    max-width: 92%;
    contain: layout style;
  }
  .msg.me {
    align-self: flex-end;
    align-items: flex-end;
  }
  .msg.grouped {
    margin-top: -0.25rem;
  }
  .author {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--soft);
    font-size: var(--type-note);
    font-weight: var(--w-strong);
  }
  .author i {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: oklch(0.8 0.13 var(--hue));
  }
  .bubble {
    padding: var(--space-2) var(--space-3);
    border-radius: 0 var(--r-m) var(--r-m) var(--r-m);
    background: var(--lift);
    font-size: var(--type-support);
    line-height: 1.32;
    overflow-wrap: anywhere;
  }
  .msg.grouped .bubble {
    border-radius: var(--r-m);
  }
  .msg.me .bubble {
    border-radius: var(--r-m) 0 var(--r-m) var(--r-m);
    background: var(--text);
    color: var(--ink);
  }
  .mask-note {
    margin-left: var(--space-2);
    font-size: var(--type-note);
    opacity: 0.76;
  }
  .emoji {
    font-size: var(--type-ask);
    line-height: 1.2;
  }
  .jump {
    position: absolute;
    left: 50%;
    bottom: var(--space-2);
    transform: translateX(-50%);
    min-height: var(--touch);
    padding: 0 var(--space-4);
    border-radius: var(--r-full);
    background: var(--text);
    color: var(--ink);
    font-size: var(--type-support);
    font-weight: var(--w-bold);
    white-space: nowrap;
    box-shadow: var(--shadow-float);
  }
  .send {
    width: var(--touch);
    height: var(--touch);
    background: var(--text);
    color: var(--ink);
  }
  @media (hover: hover) {
    .send:hover {
      background: var(--text);
    }
  }
  .send:disabled {
    opacity: 0.32;
  }
</style>
