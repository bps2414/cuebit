<script lang="ts">
  import { flip } from 'svelte/animate'
  import { MODES, type Mode } from '../../shared/modes.ts'
  import type { PublicPlayer, Snapshot } from '../../shared/types.ts'
  import { formatNum, formatSeconds } from './format.ts'
  import Icon from './Icon.svelte'
  import { standings } from './ranking.ts'
  import { resultOf } from './results.ts'
  import Who from './Who.svelte'

  /** The scoreboard, the same in every category. `detail` says in words how each one did, where there is room. */
  let { snap, detail = false }: { snap: Snapshot; detail?: boolean } = $props()
  const mode: Mode = $derived(MODES[snap.settings.mode])
  const people = $derived(standings(snap).ranking)
  const reveal = $derived(snap.phase === 'reveal')

  const over = $derived(snap.phase === 'end')

  function standing(p: PublicPlayer) {
    if (over && mode.rule === 'lives') return p.outAt === -1 ? 'chegou depois' : p.outAt === null ? 'sobreviveu' : `caiu na música ${p.outAt + 1}`
    if (over) return `${p.hits} ${p.hits === 1 ? 'acerto' : 'acertos'}`
    if (p.outAt === -1) return 'entra na próxima'
    if (p.outAt !== null && p.outAt !== snap.round?.i) return 'fora'
    const got = resultOf(snap, p.n)
    if (detail && got) return got.hit ? `acertou${got.ms ? ` em ${formatSeconds(got.ms)}` : ''}` : got.choices.length ? 'errou' : 'não respondeu'
    if (mode.rule === 'lives') return `${p.lives} ${p.lives === 1 ? 'vida' : 'vidas'}`
    if (mode.rule === 'bank' && p.pot) return `${formatNum(p.pot)} em risco`
    return ''
  }
</script>

<ol class={['board', { tight: people.length > 6 }]}>
  {#each people as p (p.n)}
    {const got = $derived(resultOf(snap, p.n))}
    {const note = $derived(standing(p))}
    <li class={{ me: p.n === snap.me, off: !over && (!p.on || (p.outAt !== null && p.outAt !== snap.round?.i)) }} animate:flip={{ duration: 600 }}>
      {#if !over}<span class={['tick', { ok: got?.hit, done: !got }]}>
        {#if got}<Icon name={got.hit ? 'check' : 'x'} size={20} /><span class="sr">{got.hit ? 'acertou' : 'não acertou'}</span>
        {:else if p.answered}<Icon name="check" size={20} /><span class="sr">já respondeu</span>{/if}
      </span>{/if}
      <Who n={p.n} name={p.name} off={!p.on || p.away} />
      <span class="name"><b>{p.name}</b>{#if note}<small class="num">{note}</small>{/if}</span>
      {#if reveal && got?.gain && mode.rule !== 'bank'}<span class={['gain num', { minus: got.gain < 0 }]}>{got.gain > 0 ? '+' : ''}{formatNum(got.gain)}</span>{/if}
      <strong class="num">{formatNum(p.score)}</strong>
    </li>
  {/each}
</ol>

<style>
  li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 3rem;
    padding: var(--space-1) 0;
  }
  li + li {
    border-top: 1px solid var(--line);
  }
  li > :global(.who) {
    font-size: var(--type-support);
  }
  .tick {
    flex: none;
    width: 1.25rem;
    height: 1.25rem;
    color: var(--wrong);
  }
  .ok {
    color: var(--right);
  }
  .done {
    color: var(--text);
  }
  .tick:not(.done),
  .gain {
    animation: pop var(--show) var(--after, 0s) var(--ease) both;
  }
  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.5);
    }
  }
  .name {
    flex: 1;
    min-width: 0;
    line-height: 1.2;
  }
  .name b,
  .name small {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .name b {
    font-weight: var(--w-text);
  }
  .me .name b {
    font-weight: var(--w-bold);
  }
  .name small {
    color: var(--soft);
    font-size: var(--type-note);
  }
  .gain {
    color: var(--right);
    font-weight: var(--w-strong);
  }
  .minus {
    color: var(--wrong);
  }
  strong {
    min-width: 3.2em;
    font-weight: var(--w-bold);
    text-align: right;
  }
  .off {
    opacity: 0.55;
  }
  .tight li {
    min-height: var(--row, 2.125rem);
    padding: 0.125rem 0;
  }
  .tight li > :global(.who) {
    font-size: 0.6875rem; /* design: the size of an avatar, so that twelve rows fit */
  }
</style>
