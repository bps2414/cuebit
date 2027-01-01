<script lang="ts">
  import type { Snippet } from 'svelte'
  /** Lays the answers out by the room they have: in a line on a phone, two by two where it is wide. */
  let { many = false, art = false, children }: { many?: boolean; art?: boolean; children: Snippet } = $props()
</script>

<div class="room"><div class={['options', { many, art }]}>{@render children()}</div></div>

<style>
  .room {
    container-type: inline-size;
  }
  .options {
    display: grid;
    gap: var(--space-2);
  }
  .many {
    --choice: 3rem;
    gap: 0.375rem;
  }
  .art {
    grid-template-columns: 1fr 1fr;
    max-width: 50svh;
    margin-inline: auto;
  }
  .art.many {
    grid-template-columns: repeat(3, 1fr);
    max-width: 100%;
  }
  @container (min-width: 32rem) {
    .options {
      grid-template-columns: 1fr 1fr;
      gap: var(--space-3);
    }
    .many {
      --choice: 4rem;
    }
    .art {
      grid-template-columns: repeat(4, 1fr);
      max-width: 100%;
    }
    .art.many {
      grid-template-columns: repeat(3, 1fr);
      max-width: 78svh;
    }
  }
</style>
