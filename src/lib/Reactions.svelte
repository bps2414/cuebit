<script lang="ts">
  import { CHAT_REACTIONS } from '../../shared/types.ts'
  import type { Game } from './game.svelte.ts'
  let { game, onreact }: { game: Game; onreact?: () => void } = $props()
</script>

<div role="group" aria-label="Reagir">
  {#each CHAT_REACTIONS as emoji (emoji)}
    <button
      type="button"
      aria-label="Reagir com {emoji}"
      onclick={() => {
        game.sendChat(emoji, true)
        onreact?.()
      }}>{emoji}</button
    >
  {/each}
</div>

<style>
  div {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: var(--space-2);
  }
  button {
    min-height: var(--touch);
    border-radius: var(--r-m);
    background: var(--lift);
    font-size: var(--type-lead);
    line-height: 1;
    text-align: center;
    transition: transform var(--quick) var(--ease);
  }
  @media (hover: hover) {
    button:hover {
      background: var(--lift-on);
    }
  }
  button:active {
    background: var(--lift-on);
    transform: scale(0.9);
  }
</style>
