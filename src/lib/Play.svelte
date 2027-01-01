<script lang="ts">
  import type { Snippet } from 'svelte'
  import { MODES, type Mode } from '../../shared/modes.ts'
  import { CHAT_REACTIONS, type Snapshot } from '../../shared/types.ts'
  import { unlock } from './audio.ts'
  import Board from './Board.svelte'
  import type ChatType from './Chat.svelte'
  import Clock from './Clock.svelte'
  import Countdown from './Countdown.svelte'
  import Crowd from './Crowd.svelte'
  import { desktop } from './device.svelte.ts'
  import Dock from './Dock.svelte'
  import FitTitle from './FitTitle.svelte'
  import type { Game } from './game.svelte.ts'
  import GameHeader from './GameHeader.svelte'
  import Hits from './Hits.svelte'
  import { stageHue } from './hue.ts'
  import Icon from './Icon.svelte'
  import Intro from './Intro.svelte'
  import Outcome, { type Verdict } from './Outcome.svelte'
  import { isLast, tookPart } from './results.ts'
  import Stage from './Stage.svelte'

  interface Props {
    game: Game
    snap: Snapshot
    round: number
    /** Set until the round begins: what the countdown goes to, 0 while loading. */
    intro: { until: number; note?: string } | null
    ask: string
    startAt: number
    endsAt: number
    worth?: string
    /** How many clues the round has, each worth less than the one before. */
    steps?: number
    /** What there is to recognise, above the question: a picture, or words and emojis. Songs have nothing to show. */
    clue?: Snippet
    picture?: boolean
    choices: Snippet
    /** How many of them the number keys answer. */
    keyed?: number
    onpick: (i: number) => void
    answer?: { title: string; sub?: string; about?: string[]; cover?: string | null }
    verdict?: Verdict | null
    /** Between the answer and the scoreboard, for the rules that ask something more of someone. */
    more?: Snippet
    /** Next to the countdown, before the button that skips it. */
    actions?: Snippet
    /** Whether this player may skip the countdown at all, and what the button says when it is not just that. */
    canNext: boolean
    skip?: string
    onkey?: (key: string) => void
    /** Keys only this kind of round has. */
    keys?: Snippet
  }
  let {
    game, snap, round, intro, ask, startAt, endsAt, worth, steps, clue, picture = false, choices, keyed = 0, onpick,
    answer, verdict, more, actions, canNext, skip, onkey, keys,
  }: Props = $props()

  const mode: Mode = $derived(MODES[snap.settings.mode])
  const hears = $derived(game.hears(snap))
  const last = $derived(!!answer && isLast(snap))
  const crowded = $derived(tookPart(snap).length > 4)
  const quiet = $derived(
    hears ? '' : snap.tvAudio === 'waiting' ? 'Ative o som na TV' : keyedSound() ? '' : snap.tvAudio ? 'O som sai na TV' : `O som sai no aparelho de ${snap.players.find((p) => p.n === snap.host)?.name ?? 'quem criou'}`,
  )
  /** Scene rounds are played with the eyes: where the soundtrack comes from matters to nobody. */
  function keyedSound() {
    return !snap.round
  }

  let ChatComp = $state.raw<typeof ChatType | null>(null)
  let chatJob: Promise<typeof ChatType> | null = null
  $effect(() => {
    if (desktop.current && !snap.solo && !ChatComp) chatJob ??= import('./Chat.svelte').then((m) => (ChatComp = m.default))
  })

  const next = () => canNext && game.skippable(snap) && !game.busy('next') && game.act({ t: 'next', i: round })
  const typing = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    (target.isContentEditable || (target instanceof HTMLInputElement && target.type !== 'range') || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement)

  function onkeydown(e: KeyboardEvent) {
    if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey || e.repeat || game.exiting || game.chatOpen) return
    const key = e.key.toLowerCase()
    if (key === 't' && desktop.current && !snap.solo) {
      e.preventDefault()
      document.querySelector<HTMLInputElement>('[data-chat-input]')?.focus()
      return
    }
    if (intro) return
    const n = Number(e.key)
    if (!answer && n >= 1 && n <= keyed) return onpick(n - 1)
    // A focused button already answers to Enter on its own.
    if (answer && (key === 'arrowright' || (key === 'enter' && !(e.target instanceof HTMLButtonElement)))) return void next()
    onkey?.(key)
  }
</script>

<svelte:window {onkeydown} />

{#snippet countdown()}
  <Countdown {game} {snap} text={last ? 'Resultado' : 'Próxima'}>
    {@render actions?.()}
    {#if canNext}
      <button class={['btn', { main: !actions }]} disabled={!game.skippable(snap) || game.busy('next')} onclick={next}>{skip ?? (last ? 'Ver agora' : 'Ir agora')}<Icon name="next" size={20} /></button>
    {/if}
  </Countdown>
{/snippet}

<div class={['play', { room: !snap.solo, reveal: answer, covered: answer?.cover, picture, clued: clue }]}>
  <Stage {round} hue={stageHue(snap.settings.mode, round)} cover={answer?.cover} />
  <GameHeader {game} {snap} {round} />

  <div class="body">
    {#if intro}
      <Intro {game} {snap} {round} until={intro.until} note={intro.note} />
    {:else}
      <div class="mid">
        {#if quiet}<p class="quiet"><Icon name={snap.tvAudio ? 'tv' : 'sound'} size={18} />{quiet}</p>
        {:else if hears && game.silent && snap.round?.preview}<button class="btn main" onclick={unlock}><Icon name="sound" />Toque para ouvir</button>{/if}
        {#if clue}<div class="clue">{@render clue()}</div>{/if}
      </div>

      <main>
        {#if answer}
          <div class="answer enter" aria-live="polite">
            <FitTitle text={answer.title} />
            {#if answer.sub}<p class="sub">{answer.sub}</p>{/if}
            {#each answer.about ?? [] as line}<p class="about">{line}</p>{/each}
          </div>
          <div class="how enter" style:--after="0.4s">
            {#if verdict}<Outcome {verdict} />{/if}
            {@render more?.()}
            {#if !snap.solo && !desktop.current && crowded}<Hits {snap} />{/if}
          </div>
          {#if !snap.solo && !desktop.current}<div class="enter" style:--after="0.9s"><Board {snap} /></div>{/if}
          {#if desktop.current}<div class="onward">{@render countdown()}</div>
          {:else}
            <Dock>
              {#if !snap.solo}
                <div class="reactions" role="group" aria-label="Reagir">
                  {#each CHAT_REACTIONS as emoji (emoji)}<button onclick={() => game.sendChat(emoji, true)} aria-label="Reagir com {emoji}">{emoji}</button>{/each}
                </div>
              {/if}
              {@render countdown()}
            </Dock>
          {/if}
        {:else}
          <Clock {game} {ask} {startAt} {endsAt} {worth} {steps} />
          {@render choices()}
          {#if !snap.solo && !desktop.current}<div class="crowd"><Crowd {snap} /></div>{/if}
        {/if}
        {#if desktop.current}
          <p class="keys">
            {#if answer && canNext}<span><kbd>Enter</kbd> ir agora</span>{/if}
            {#if !answer && keyed}<span><kbd>1</kbd> a <kbd>{keyed}</kbd> responder</span>{/if}
            {@render keys?.()}
            {#if !snap.tvAudio && (hears || !snap.round)}<span><kbd>M</kbd> som</span>{/if}
            {#if !snap.solo}<span><kbd>T</kbd> chat</span>{/if}
          </p>
        {/if}
      </main>
    {/if}
  </div>

  {#if desktop.current && !snap.solo}
    <aside aria-label="Placar e chat">
      <div class="standings" style:--after="0.6s">
        <h2>Sala {snap.code}</h2>
        <Board {snap} />
      </div>
      <div class="side-chat">{#if ChatComp}<ChatComp {game} {snap} inline compact />{/if}</div>
    </aside>
  {/if}
</div>

<style>
  .play {
    --choice: clamp(2.875rem, 7.2svh, 4rem);
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    min-height: 100svh;
    /* The shade and the dock go from side to side, and 100vw counts the scrollbar too. */
    overflow-x: clip;
  }
  .body {
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 45rem;
    min-width: 0;
    margin: 0 auto;
    padding: 0 var(--pad) max(var(--space-3), env(safe-area-inset-bottom));
  }
  /* What there is to recognise takes what the question leaves. The question never moves when more of it arrives. */
  .mid {
    container-type: inline-size;
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
    padding-bottom: var(--space-3);
  }
  .clue {
    display: grid;
    align-content: center;
    flex: 1;
    width: 100%;
  }
  .picture .clue {
    align-content: end;
    width: min(100% + var(--pad) * 2, 40svh * 16 / 9);
  }
  .quiet {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--type-support);
    font-weight: var(--w-strong);
    text-shadow: var(--shadow-text);
  }
  main {
    container-type: inline-size;
  }
  .crowd {
    margin-top: var(--space-3);
  }

  .reveal .body {
    padding-bottom: 0;
  }
  .reveal main {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
  }
  .covered .mid {
    min-height: 15svh;
  }
  /* Long scoreboards push the title up over the bare cover, so it brings its own shade along. */
  .covered main {
    margin-inline: calc(50% - 50vw);
    padding: 4rem calc(50vw - 50%) 0;
    background: linear-gradient(transparent, var(--well-on) 6rem, var(--well));
  }
  .answer {
    text-shadow: var(--shadow-text);
  }
  .sub {
    margin-top: var(--space-2);
    font-size: var(--type-lead);
    font-weight: var(--w-strong);
    line-height: 1.2;
  }
  .about {
    margin-top: var(--space-2);
    color: var(--soft);
  }
  .how {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
  }
  .reactions {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: var(--space-2);
  }
  .reactions button {
    min-height: var(--touch);
    border-radius: var(--r-m);
    background: var(--lift);
    font-size: var(--type-lead);
    text-align: center;
    transition: transform var(--quick) var(--ease);
  }
  .reactions button:active {
    background: var(--lift-on);
    transform: scale(0.9);
  }

  /* A phone on its side: the clue on one half, the question on the other. */
  @media (max-width: 1023px) and (orientation: landscape) and (max-height: 520px) {
    .play {
      --choice: 2.75rem;
      --type-clock: 2rem;
      --type-ask: var(--type-lead);
    }
    .play :global(.options:not(.art)) {
      grid-template-columns: 1fr 1fr;
    }
    .play:not(.covered) .body {
      flex-direction: row;
      align-items: center;
      gap: var(--space-5);
      max-width: none;
    }
    .play:not(.covered, .clued) .mid {
      display: none;
    }
    .play main {
      flex: 1;
    }
    .picture .clue {
      width: 100%;
    }
    .reveal:not(.covered) .mid {
      align-self: flex-start;
    }
    .reveal:not(.covered) :global(.dock) {
      margin-inline: 0;
      padding-inline: 0;
    }
  }

  /* Desktop: everything lines up in one column, as wide as the picture when there is one. The score and the chat stay beside it. */
  @media (min-width: 1024px) {
    .play {
      --choice: 5.25rem;
      --half: 50vw;
    }
    .room {
      --half: calc((100vw - 21.5rem) / 2);
      grid-template-columns: minmax(0, 1fr) 21.5rem;
    }
    .play > :global(header) {
      grid-column: 1 / -1;
    }
    .body {
      justify-content: center;
      max-width: 71rem;
      padding: var(--space-5) var(--space-6) var(--space-6);
    }
    .mid {
      flex: none;
      padding-bottom: var(--space-5);
    }
    .mid:empty {
      display: none;
    }
    .picture:not(.reveal) .body {
      --choice: 4rem;
      max-width: calc(clamp(32rem, (100svh - 29.5rem) * 16 / 9, 66rem) + var(--space-6) * 2);
    }
    .picture .clue {
      width: 100%;
      border-radius: var(--r-l);
      overflow: hidden;
    }
    .picture .mid {
      padding-bottom: var(--space-4);
    }
    .play main {
      max-width: none;
    }
    .reveal main {
      gap: var(--space-5);
    }
    .reveal:is(.covered, .picture) .body {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      align-items: center;
      gap: var(--space-6);
      max-width: none;
    }
    .reveal .mid {
      padding: 0;
    }
    .covered main {
      grid-column: 2;
      margin: 0;
      padding: 0;
      background: none;
    }
    .reveal:not(.covered, .picture) .body {
      max-width: 52rem;
    }
    aside {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      min-width: 0;
      max-height: calc(100svh - 7rem);
      margin: var(--space-4) var(--space-5) var(--space-5) 0;
      padding: var(--space-4) 1.25rem;
      border-radius: var(--r-l);
      background: var(--well);
    }
    .standings {
      flex: none;
      max-height: 50%;
      overflow-y: auto;
      scrollbar-width: thin;
    }
    .standings h2 {
      margin-bottom: var(--space-2);
    }
    .side-chat {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 13rem;
      padding-top: var(--space-4);
      border-top: 1px solid var(--line);
    }
    .keys {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2) var(--space-5);
      min-height: 1.75rem;
      margin-top: var(--space-5);
      color: var(--soft);
      font-size: var(--type-support);
    }
    .reveal .keys {
      margin-top: 0;
    }
    .keys :global(kbd) {
      display: inline-block;
      min-width: 1.625rem;
      padding: 0 var(--space-2);
      border: 1px solid var(--line);
      border-radius: var(--r-s);
      color: var(--text);
      font: inherit;
      text-align: center;
    }
  }
</style>
