<script lang="ts">
  import { onMount } from 'svelte'
  import { MODES } from '../../shared/modes.ts'
  import { coverUrl, songCount, songLink, type Snapshot } from '../../shared/types.ts'
  import { awards } from '../lib/awards.ts'
  import Countdown from '../lib/Countdown.svelte'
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
  const nameOf = (n: number) => (n === snap.me ? 'Você' : (snap.players.find((p) => p.n === n)?.name ?? 'Alguém'))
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
    <div class="go">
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
      <button class="btn" onclick={() => go('/')}>Início</button>
    </div>
    {#if onback}<p class="back">A sala já voltou pro lobby. Leia com calma, a próxima só começa com você.</p>
    {:else if !snap.solo}<div class="back"><Countdown {game} {snap} text="Volta pra sala" /></div>{/if}
    {#if !onback && suggested}
      <button class="suggest" disabled={busy || early} onclick={tryMode}>
        {snap.solo ? 'Experimentar' : 'Sugerir na sala'} <b>{MODES[suggested].name}</b> <Icon name="next" size={16} />
      </button>
    {/if}
  </header>
    {#if !snap.solo}
      <section>
        <h2>Placar</h2>
        <ol class="ranking">
          {#each ranking as p (p.n)}
            <li>
              <Who n={p.n} name={p.name} />
              <span class="name">{call(p)}</span>
              <span class="num soft">
                {#if mode.rule === 'lives'}{p.outAt === -1 ? 'chegou depois' : p.outAt === null ? 'sobreviveu' : `caiu na música ${p.outAt + 1}`}
                {:else}{p.hits} {p.hits === 1 ? 'acerto' : 'acertos'}{/if}
              </span>
              <strong class="num">{formatNum(p.score)}</strong>
            </li>
          {/each}
        </ol>
      </section>
    {/if}

    {#if honours.length}
      <section>
        <h2>Destaques</h2>
        <ul class="honours">
          {#each honours as h (h.title)}
            <li><Who n={h.n} name={nameOf(h.n)} /><span><b>{h.title}</b>{nameOf(h.n)} {h.text}</span></li>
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
              {call(t.who)} nas músicas {t.of.n === snap.me ? 'da sua playlist' : `da playlist de ${t.of.name}`}
            </li>
          {/each}
          {#if shared}<li class="num"><b>{shared}</b> {shared === 1 ? 'música estava' : 'músicas estavam'} na playlist de mais de uma pessoa</li>{/if}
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
              <span class={{ hit: r.results[snap.me]?.hit }}>+{formatNum(r.results[snap.me]?.points ?? 0)} pts</span>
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
</div>

<style>
  header .back { margin: 20px 0 0; max-width: 420px; color: var(--soft); font-size: var(--type-support) }
  .suggest { margin-top: 16px; min-height: 44px }
  .suggest b { text-decoration: underline; text-underline-offset: 4px }
  .questions li { display: grid; gap: 5px; padding: 16px 0; border-bottom: 1px solid var(--line) }
  .questions b { font-size: 1.125rem }
  .questions small, .questions p { color: var(--soft) }
  .hit { color: var(--right) }
  .end {
    max-width: 1120px;
    margin: 0 auto;
    padding: max(36px, 7svh) var(--pad) 96px;
  }
  .end,
  .result {
    display: grid;
    align-content: start;
    gap: 48px;
  }
  .result {
    min-width: 0;
  }
  header {
    container-type: inline-size;
  }
  header p {
    margin: 14px 0 24px;
    font-size: 1.1875rem;
  }
  .go {
    display: flex;
    gap: 10px;
  }
  @media (max-width: 1023px) {
    .go .main {
      flex: 1;
    }
    .suggest {
      min-height: 48px;
    }
  }
  section {
    min-width: 0;
  }
  h2 {
    margin-bottom: 10px;
  }
  .honours li { display: flex; align-items: center; gap: 14px; padding: 9px 0; line-height: 1.35 }
  .honours b { display: block; font-weight: 750 }
  .ranking li {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 0;
    border-bottom: 1px solid var(--line);
    font-size: 1.125rem;
  }
  .ranking li:first-child {
    font-size: 1.625rem;
    font-weight: 780;
    letter-spacing: -0.02em;
  }
  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .soft {
    color: var(--soft);
    font-size: 1rem;
    font-weight: 450;
    letter-spacing: 0;
  }
  .taste li {
    padding: 8px 0;
    font-size: 1.0625rem;
  }
  .taste b {
    display: inline-block;
    min-width: 4.4em;
    font-weight: 800;
  }
  .songs li {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 9px 0;
    contain: layout style;
  }
  .songs a {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 14px;
    min-width: 0;
    text-decoration: none;
  }
  .songs a:hover b {
    text-decoration: underline;
  }
  .songs img {
    flex: none;
    border-radius: 8px;
  }
  .songs b,
  .songs small {
    display: block;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  .songs b {
    font-weight: 680;
  }
  .songs small {
    color: var(--soft);
    font-size: 0.9375rem;
  }
  .marks {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 4px 12px;
    max-width: 40%;
  }
  .marks > span {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    color: var(--wrong);
  }
  .marks > .ok {
    color: var(--right);
  }
  .marks i {
    font-style: normal;
    font-weight: 700;
  }
  /* Desktop: the result stays put while the songs scroll. */
  @media (min-width: 1024px) {
    .end {
      grid-template-columns: minmax(360px, 5fr) minmax(0, 7fr);
      gap: 72px;
      max-width: 1440px;
      padding: 0 56px;
    }
    .result {
      position: sticky;
      top: 0;
      align-content: safe center;
      max-height: 100svh;
      min-height: 100svh;
      padding: 40px 0;
      overflow-y: auto;
      scrollbar-width: none;
    }
    main {
      padding: 56px 0;
    }
    .songs img {
      width: 64px;
      height: 64px;
    }
    .songs b {
      font-size: 1.125rem;
    }
  }
</style>
