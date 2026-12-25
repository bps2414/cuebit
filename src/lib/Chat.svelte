<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte'
  import { CHAT_REACTIONS, type ChatMessage, type Snapshot } from '../../shared/types.ts'
  import type { Game } from './game.svelte.ts'
  import { roundHue } from './hue.ts'
  import Icon from './Icon.svelte'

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

  function react(emoji: string) {
    game.sendChat(emoji, true)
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
        <strong>Chat da sala</strong>
        {#if guessing}<small>Nomes de músicas ficam censurados</small>{/if}
      </div>
      {#if onclose}
        <button class="icon-btn" type="button" onclick={onclose} aria-label="Fechar chat"><Icon name="x" size={20} /></button>
      {/if}
    </div>
  {:else if guessing}
    <p class="shield">Nomes de músicas ficam censurados durante a rodada.</p>
  {/if}

  <div class="feed-wrap">
    <div class="feed" bind:this={scroller} onscroll={onScroll} role="log" aria-live="polite" aria-relevant="additions">
      {#if !messages.length}
        <p class="empty">
          Converse com a sala por aqui. Durante a música, nomes de faixas e artistas são censurados automaticamente.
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
        {missed === 1 ? '1 nova mensagem' : `${missed} novas mensagens`} ↓
      </button>
    {/if}
  </div>

  <div class="reactions" role="group" aria-label="Reações rápidas">
    {#each CHAT_REACTIONS as emoji (emoji)}
      <button type="button" onclick={() => react(emoji)} aria-label="Reagir com {emoji}">{emoji}</button>
    {/each}
  </div>

  <form class="composer" onsubmit={submit}>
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
    <button class="send" type="submit" disabled={!game.chatDraft.trim()} aria-label="Enviar mensagem">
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
    gap: 10px;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--line);
  }
  .head strong {
    display: block;
    font-size: 1.0625rem;
    font-weight: 760;
    line-height: 1.15;
  }
  .head small,
  .shield {
    display: block;
    color: var(--soft);
    font-size: 0.8125rem;
    line-height: 1.25;
  }
  .shield {
    padding: 6px 10px;
    border-radius: 12px;
    background: rgb(255 255 255 / 0.06);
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
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-right: 4px;
    scrollbar-width: thin;
  }
  .empty {
    margin: auto 0;
    padding: 16px 8px;
    color: var(--soft);
    font-size: 0.9375rem;
    text-align: center;
    text-wrap: balance;
  }
  .sys {
    margin: 4px 0;
    color: var(--soft);
    font-size: 0.8125rem;
    text-align: center;
    opacity: 0.8;
  }
  .msg {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    max-width: 92%;
    contain: layout style;
  }
  .msg.me {
    align-self: flex-end;
    align-items: flex-end;
  }
  .msg.grouped {
    margin-top: -3px;
  }
  .author {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding-left: 2px;
    color: var(--soft);
    font-size: 0.8125rem;
    font-weight: 650;
  }
  .author i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: oklch(0.76 0.16 var(--hue));
  }
  .bubble {
    padding: 7px 12px;
    border-radius: 16px;
    border-top-left-radius: 6px;
    background: rgb(255 255 255 / 0.11);
    font-size: 0.9375rem;
    line-height: 1.32;
    overflow-wrap: anywhere;
  }
  .msg.me .bubble {
    border-top-left-radius: 16px;
    border-top-right-radius: 6px;
    background: #fff;
    color: var(--ink);
    font-weight: 520;
  }
  .mask-note {
    display: inline-block;
    margin-left: 6px;
    padding: 1px 6px;
    border-radius: 8px;
    background: rgb(16 14 20 / 0.2);
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    vertical-align: middle;
  }
  .msg:not(.me) .mask-note {
    background: rgb(255 255 255 / 0.14);
    color: var(--soft);
  }
  .msg.react .emoji {
    font-size: 1.6rem;
    line-height: 1.1;
    padding: 2px 4px;
  }
  .jump {
    position: absolute;
    left: 50%;
    bottom: 8px;
    transform: translateX(-50%);
    padding: 5px 12px;
    border-radius: 99px;
    background: #fff;
    color: var(--ink);
    font-size: 0.8125rem;
    font-weight: 700;
    box-shadow: 0 8px 20px -6px rgb(0 0 0 / 0.7);
  }
  .reactions {
    display: flex;
    gap: 6px;
  }
  .reactions button {
    flex: 1;
    min-height: 36px;
    border-radius: 14px;
    background: rgb(255 255 255 / 0.08);
    text-align: center;
    font-size: 1.125rem;
    transition:
      background-color 0.15s,
      transform 0.15s var(--ease);
  }
  .reactions button:hover {
    background: rgb(255 255 255 / 0.18);
  }
  .reactions button:active {
    transform: scale(0.92);
  }
  .composer {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px;
    border-radius: 24px;
    background: rgb(0 0 0 / 0.34);
    border: 1px solid var(--line);
    transition: border-color 0.2s;
  }
  .composer:focus-within {
    border-color: #fff;
  }
  .composer input {
    flex: 1;
    min-width: 0;
    height: 40px;
    padding: 0 4px 0 14px;
    border: 0;
    outline: 0;
    background: none;
    /* 16px prevents iOS Safari auto-zoom */
    font-size: 1rem;
    caret-color: #fff;
  }
  .composer input::placeholder {
    color: rgb(255 255 255 / 0.62);
    opacity: 1;
  }
  .send {
    display: grid;
    place-items: center;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: #fff;
    color: var(--ink);
    transition: opacity 0.15s, transform 0.15s var(--ease);
  }
  .send:disabled {
    opacity: 0.32;
  }
  .send:active:not(:disabled) {
    transform: scale(0.94);
  }
  .compact .bubble {
    padding: 6px 10px;
    font-size: 0.875rem;
  }
  .compact .reactions button {
    min-height: 32px;
    font-size: 1rem;
  }
  .compact .composer input {
    height: 36px;
    font-size: 0.9375rem;
  }
  .compact .send {
    width: 36px;
    height: 36px;
  }
</style>
