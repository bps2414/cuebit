<script lang="ts">
  import { isQuiz, LIVES, MODES, type Mode } from '../../shared/modes.ts'
  import type { Snapshot } from '../../shared/types.ts'
  import ChatButton from './ChatButton.svelte'
  import { desktop } from './device.svelte.ts'
  import { formatNum } from './format.ts'
  import type { Game } from './game.svelte.ts'
  import Icon from './Icon.svelte'
  import Volume from './Volume.svelte'

  /** The top of a game on a phone or desktop: the way out, where the game is, the points, chat and sound. */
  let { game, snap, round }: { game: Game; snap: Snapshot; round: number } = $props()
  const mode: Mode = $derived(MODES[snap.settings.mode])
  const me = $derived(snap.players.find((p) => p.n === snap.me)!)
  const hearts = $derived((mode.rule === 'lives' || mode.rule === 'coop') && me.outAt !== -1)
  const started = $derived(snap.total > 0)
</script>

<header>
  <button class="icon-btn" onclick={() => (game.exiting = true)} aria-label="Sair da partida"><Icon name="x" /></button>
  <p>
    {#if started}<b class="num">{#if mode.rule === 'lives'}Música {round + 1}{:else}{round + 1} de {snap.total}{/if}</b>{/if}
    <small>{mode.name}</small>
  </p>
  {#if hearts}
    <span class="lives" role="img" aria-label="{me.lives} de {LIVES} vidas">
      {#each { length: LIVES } as _, i}<span class={{ gone: i >= me.lives }}><Icon name="heart" size={20} fill={i < me.lives} /></span>{/each}
    </span>
  {/if}
  <strong class="num">{formatNum(me.score)}<span class="sr"> pontos</span></strong>
  <div class="tools">
    {#if !snap.solo && !desktop.current}<ChatButton {game} />{/if}
    {#if !snap.tvAudio}
      {#if isQuiz(snap.settings.mode)}<Volume on={game.hears(snap)} onswitch={(on) => game.setSound(on)} />
      {:else if game.hears(snap)}<Volume />{/if}
    {/if}
  </div>
</header>

<style>
  header {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    padding: max(var(--space-1), env(safe-area-inset-top)) calc(var(--pad) - 0.75rem) var(--space-1);
  }
  p {
    flex: 1;
    min-width: 0;
    line-height: 1.2;
  }
  b,
  small {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  b {
    font-weight: var(--w-bold);
  }
  small {
    color: var(--soft);
    font-size: var(--type-note);
  }
  strong {
    font-size: var(--type-lead);
    font-weight: var(--w-black);
  }
  .lives,
  .tools {
    display: flex;
    flex: none;
    align-items: center;
  }
  .gone {
    opacity: 0.4;
  }
  @media (min-width: 1024px) {
    header {
      gap: var(--space-4);
      padding: var(--space-4) calc(var(--space-5) + 0.25rem) 0;
    }
  }
</style>
