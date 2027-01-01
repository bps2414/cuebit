<script lang="ts">
  import Badge from './Badge.svelte'
  import type { Game } from './game.svelte.ts'
  import Icon from './Icon.svelte'

  /** Opens the chat on the screens where it does not fit beside the game. */
  let { game }: { game: Game } = $props()
</script>

<button class="icon-btn" onclick={() => game.setChatOpen(true)} aria-label="Abrir chat da sala">
  <Icon name="chat" />
  <span><Badge count={game.chatUnread} /></span>
</button>

<style>
  button {
    position: relative;
  }
  span {
    position: absolute;
    top: 0;
    right: 0;
  }
</style>
