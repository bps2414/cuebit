<script lang="ts">
  import { onMount } from 'svelte'
  import { MODES } from '../../shared/modes.ts'
  import { coverUrl, songCount, songLink, type Snapshot } from '../../shared/types.ts'
  import { awards } from '../lib/awards.ts'
  import Badge from '../lib/Badge.svelte'
  import Board from '../lib/Board.svelte'
  import ChatButton from '../lib/ChatButton.svelte'
  import Countdown from '../lib/Countdown.svelte'
  import { desktop } from '../lib/device.svelte.ts'
  import Dock from '../lib/Dock.svelte'
  import FitTitle from '../lib/FitTitle.svelte'
  import { formatNum } from '../lib/format.ts'
  import type { Game } from '../lib/game.svelte.ts'
  import Icon from '../lib/Icon.svelte'
  import { standings } from '../lib/ranking.ts'
  import { unlock } from '../lib/audio.ts'
  import Who from '../lib/Who.svelte'
  import { suggestion, loadSettings, saveSettings, updateRecord } from '../lib/store.ts'

  let { game, snap, go, onback }: { game: Game; snap: Snapshot; go: (to: string) => void; onback?: () => void } = $props()

  const mode = $derived(MODES[snap.settings.mode])
  const history = $derived(snap.history ?? [])
  const count = $derived(snap.review ? snap.review.length + ' rodadas' : songCount(history.length))
  const suggested = $derived(suggestion(snap.settings.mode, snap.solo))
  const me = $derived(snap.players.find((p) => p.n === snap.me)!)
  const { ranking, tie } = $derived(standings(snap))
  const honours = $derived(awards(snap))
  const realName = (n: number) => snap.players.find((p) => p.n === n)?.name ?? 'Alguém'
  const nameOf = (n: number) => (n === snap.me ? 'Você' : realName(n))
  const title = $derived(
    snap.solo ? formatNum(me.score) : mode.rule === 'coop' ? `Vocês fizeram ${formatNum(me.score)}` : tie ? 'Empate' : ranking[0]!.n === snap.me ? 'Você venceu' : `${ranking[0]!.name} venceu`,
  )

  let busy = $state(false)
  $effect(() => {
    if (game.notice) busy = false
  })

  let record = $state(0)
  onMount(() => {
    if (snap.solo) record = updateRecord(snap.settings, me.score)
  })

  const early = $derived(!game.skippable(snap))

  function tryMode() {
    if (!suggested || busy || early) return
    if (snap.solo) saveSettings({ ...loadSettings(), mode: suggested })
    busy = true
    game.act({ t: 'again', mode: suggested })
  }

  /** How much each one knows of the others' playlists. */
  const taste = $derived.by(() => {
    if (snap.solo) return []
    return snap.players
      .flatMap((p) =>
        snap.players
          .filter((o) => o.n !== p.n)
          .map((o) => {
            const theirs = history.filter((h) => !h.second && h.song.owners.includes(o.n) && !h.song.owners.includes(p.n))
            return { who: p, of: o, total: theirs.length, hits: theirs.filter((h) => h.picks[p.n]?.i === h.correct).length }
          }),
      )
      .filter((t) => t.total)
      .sort((a, b) => b.hits / b.total - a.hits / a.total)
      .slice(0, 6)
  })
  const shared = $derived(snap.solo ? 0 : history.filter((h) => h.song.owners.length > 1).length)
  /** Shortest start of the name that tells everybody apart. */
  const tag = (name: string) => {
    const letters = [...name]
    for (let n = 1; n < 4; n++) {
      const start = letters.slice(0, n).join('')
      if (ranking.filter((p) => [...p.name].slice(0, n).join('') === start).length < 2) return start
    }
    return letters.slice(0, 4).join('')
  }
  const call = (p: { n: number; name: string }) => (p.n === snap.me ? 'Você' : p.name)
</script>

{#snippet onward()}
  {#if onback}<p>A sala já voltou pro lobby. Leia com calma, a próxima só começa com você.</p>
  {:else if !snap.solo}<Countdown {game} {snap} text="Volta pra sala" />{/if}
  <div class="go">
    {#if !snap.solo && !desktop.current}<ChatButton {game} />{/if}
    <button class="btn" onclick={() => go('/')}>Início</button>
    {#if onback}
      <button class="btn main" onclick={onback}>Voltar pra sala</button>
    {:else}
      <button
        class="btn main"
        disabled={busy || early}
        onclick={() => {
          unlock()
          busy = true
          game.act({ t: 'again' })
        }}>{busy ? 'Preparando…' : snap.solo ? 'Jogar de novo' : 'Revanche'}</button
      >
    {/if}
    {#if !snap.solo && desktop.current}<button class="btn" onclick={() => game.setChatOpen(!game.chatOpen)}><Icon name="chat" size={20} />Chat <Badge count={game.chatUnread} /></button>{/if}
  </div>
{/snippet}

<div class="end">
  <div class="result">
  <header>
    <FitTitle text={title} />
    <p class="num">
      {#if snap.solo}
        {me.hits} de {count}.
        {#if me.score > record && me.score > 0}{record ? `Recorde novo, antes era ${formatNum(record)}.` : 'Primeiro recorde com essa configuração.'}
        {:else if record}Seu recorde é {formatNum(record)}.{/if}
      {:else}{mode.name}, {count}{/if}
    </p>
    {#if desktop.current}<div class="onward">{@render onward()}</div>{/if}
    {#if !onback && suggested}
      <button class="suggest" disabled={busy || early} onclick={tryMode}>
        {snap.solo ? 'Experimentar' : 'Sugerir na sala'} <b>{MODES[suggested].name}</b> <Icon name="next" size={16} />
      </button>
    {/if}
  </header>
    {#if !snap.solo}
      <section>
        <h2>Placar</h2>
        <Board {snap} />
      </section>
    {/if}

    {#if honours.length}
      <section>
        <h2>Destaques</h2>
        <ul class="honours">
          {#each honours as h (h.title)}
            <li><Who n={h.n} name={realName(h.n)} /><span><b>{h.title}</b><small>{nameOf(h.n)} {h.text}</small></span></li>
          {/each}
        </ul>
      </section>
    {/if}

    {#if taste.length}
      <section>
        <h2>Quem conhece o gosto de quem</h2>
        <ul class="taste">
          {#each taste as t}
            <li class="num">
              <b>{t.hits} de {t.total}</b>
              <span>{call(t.who)} nas músicas {t.of.n === snap.me ? 'da sua playlist' : `da playlist de ${t.of.name}`}</span>
            </li>
          {/each}
          {#if shared}<li class="num"><b>{shared}</b><span>{shared === 1 ? 'música estava' : 'músicas estavam'} na playlist de mais de uma pessoa</span></li>{/if}
        </ul>
      </section>
    {/if}
  </div>

  <main>
    <section>
      {#if snap.review}
        <h2>As respostas</h2>
        <ol class="questions">
          {#each snap.review as r, i}
            <li>
              <small>{i + 1}. {r.prompt}</small>
              <b>{r.answer}</b>
              {#if r.explanation}<p>{r.explanation}</p>{/if}
              <span class={{ hit: r.results[snap.me]?.hit }}>+{formatNum(r.results[snap.me]?.points ?? 0)}</span>
            </li>
          {/each}
        </ol>
      {:else}
        <h2>As músicas</h2>
        <ol class="songs">
        {#each history as h, i (i)}
          <li>
            <a href={songLink(h.song.vid)} target="_blank" rel="noreferrer">
              <img src={coverUrl(h.song.cover, 120)} alt="" width="56" height="56" loading="lazy" decoding="async" />
              <span><b>{h.song.title}{h.second ? ` + ${h.second.title}` : ''}</b><small>{h.song.artist}{h.second ? ` e ${h.second.artist}` : ''}</small></span>
            </a>
            <span class="marks">
              {#each snap.solo ? [me] : ranking as p (p.n)}
                {const ok = $derived(h.picks[p.n]?.i === h.correct)}
                <span class={{ ok }} title="{call(p)} {ok ? 'acertou' : 'não acertou'}">
                  {#if !snap.solo}<i aria-hidden="true">{tag(p.name)}</i>{/if}<Icon name={ok ? 'check' : 'x'} size={18} />
                  <span class="sr">{call(p)} {ok ? 'acertou' : 'não acertou'}</span>
                </span>
              {/each}
            </span>
          </li>
        {/each}
      </ol>
      {/if}
    </section>
  </main>
  {#if !desktop.current}<Dock>{@render onward()}</Dock>{/if}
</div>

<style>
  .end {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    max-width: 45rem;
    min-height: 100svh;
    margin: 0 auto;
    padding: max(var(--space-6), 7svh) var(--pad) 0;
    overflow-x: clip;
  }
  .result {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: var(--space-6);
  }
  header {
    container-type: inline-size;
  }
  header > p {
    margin-top: var(--space-3);
    font-size: var(--type-lead);
    line-height: 1.3;
  }
  .go {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .go .btn {
    padding: 0 var(--space-4);
  }
  .go .main {
    flex: 1;
  }
  .suggest {
    min-height: 3rem;
    margin-top: var(--space-2);
  }
  .suggest b {
    font-weight: var(--w-bold);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  h2 {
    margin-bottom: var(--space-2);
  }
  small {
    display: block;
    color: var(--soft);
    font-size: var(--type-support);
    line-height: 1.3;
  }
  b {
    font-weight: var(--w-bold);
  }
  .honours li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) 0;
    line-height: 1.3;
  }
  .honours b {
    display: block;
  }
  .taste li {
    display: grid;
    grid-template-columns: 4.4em minmax(0, 1fr);
    padding: var(--space-2) 0;
  }
  .questions li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: baseline;
    gap: var(--space-1) var(--space-3);
    padding: var(--space-3) 0;
    border-bottom: 1px solid var(--line);
  }
  .questions small,
  .questions p {
    grid-column: 1 / -1;
  }
  .questions b {
    font-size: var(--type-lead);
    line-height: 1.2;
  }
  .questions p {
    color: var(--soft);
  }
  .questions span {
    color: var(--wrong);
    font-weight: var(--w-strong);
  }
  .questions .hit,
  .marks > .ok {
    color: var(--right);
  }
  .songs li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) 0;
    contain: layout style;
  }
  .songs a {
    display: flex;
    flex: 1;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
    line-height: 1.25;
    text-decoration: none;
  }
  .songs a:hover b {
    text-decoration: underline;
  }
  .songs img {
    flex: none;
    width: 3.5rem;
    height: 3.5rem;
    border-radius: var(--r-s);
  }
  .songs b {
    display: block;
    overflow-wrap: anywhere;
  }
  .marks {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-1) var(--space-3);
    max-width: 40%;
  }
  .marks > span {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--wrong);
  }
  .marks i {
    font-style: normal;
    font-weight: var(--w-bold);
  }
  /* Desktop: the result stays put while the songs scroll. */
  @media (min-width: 1024px) {
    .end {
      display: grid;
      grid-template-columns: minmax(22.5rem, 5fr) minmax(0, 7fr);
      gap: 4.5rem;
      max-width: 90rem;
      padding: 0 var(--pad);
      overflow: visible;
    }
    .result {
      position: sticky;
      top: 0;
      align-content: safe center;
      height: 100svh;
      padding: var(--space-6) 0;
      overflow-y: auto;
      scrollbar-width: none;
    }
    .onward {
      display: grid;
      gap: var(--space-4);
      margin-top: var(--space-5);
    }
    .go .main {
      order: -1;
      flex: none;
      padding: 0 var(--space-5);
    }
    main {
      padding: var(--space-6) 0;
    }
  }
</style>
