<script lang="ts">
  import Icon from './Icon.svelte'

  export interface Verdict {
    text: string
    /** Points shown big; words stay at reading size. */
    big?: boolean
    hit: boolean
    /** Where the points came from. */
    note?: string
  }
  /** How the round went for whoever holds this device. */
  let { verdict }: { verdict: Verdict } = $props()
</script>

<p class={['outcome', { hit: verdict.hit, big: verdict.big }]}>
  <Icon name={verdict.hit ? 'check' : 'x'} size={verdict.big ? 28 : 22} />
  <span class="num">{verdict.text}</span>
  {#if verdict.note}<small class="num">{verdict.note}</small>{/if}
</p>

<style>
  .outcome {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: var(--space-1) var(--space-2);
    color: var(--wrong);
    font-size: var(--type-body);
    font-weight: var(--w-strong);
    line-height: 1.2;
  }
  .hit {
    color: var(--right);
  }
  .big span {
    font-size: var(--type-gain);
    font-weight: var(--w-black);
    letter-spacing: -0.02em;
    line-height: 1;
  }
  .outcome span {
    overflow-wrap: anywhere;
  }
  small {
    grid-column: 1 / -1;
    color: var(--soft);
    font-size: var(--type-support);
    font-weight: var(--w-text);
    line-height: 1.35;
  }
</style>
