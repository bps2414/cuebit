<script lang="ts">
  import { untrack } from 'svelte'
  import { CURSE_IDS, CURSES, MODES, twistLabel, type Mode } from '../../shared/modes.ts'
  import { speedOf, valueAt } from '../../shared/score.ts'
  import { coverUrl, INTRO_MS, pairCode, pairOf, type PublicRound, type Snapshot } from '../../shared/types.ts'
  import { along, FADE } from '../lib/along.ts'
  import Choice from '../lib/Choice.svelte'
  import Choices from '../lib/Choices.svelte'
  import { formatList, formatNum, formatSeconds } from '../lib/format.ts'
  import type { Game } from '../lib/game.svelte.ts'
  import type { Verdict } from '../lib/Outcome.svelte'
  import Play from '../lib/Play.svelte'
  import { isLast } from '../lib/results.ts'

  /** A round of music. */
  let { game, snap }: { game: Game; snap: Snapshot } = $props()

  /** Stands in while the server is still looking for the clip, or for the lyrics. */
  const BLANK: PublicRound = {
    i: 0, preview: null, preview2: null, offset: 0, cover: null, options: [], cut: [], clue: '', startAt: 0, endsAt: 0, curse: null, myPick: null, mates: null,
    twist: { ask: 'song', rate: 1, reverse: false, clip: 0, muffle: 'none', bare: false },
  }
  let latest = -1
  const r = $derived.by(() => {
    if (snap.round) latest = snap.round.i
    return snap.round ?? { ...BLANK, i: latest + 1 }
  })
  const mode: Mode = $derived(MODES[snap.settings.mode])
  const playerById = $derived(new Map(snap.players.map((p) => [p.n, p])))
  const me = $derived(playerById.get(snap.me)!)
  const answer = $derived(r.answer)
  const span = $derived(r.endsAt - r.startAt)
  const started = $derived((snap.phase === 'play' || snap.phase === 'reveal') && game.now >= r.startAt)
  const startAt = $derived(r.startAt)
  const endsAt = $derived(r.endsAt)
  const intro = $derived(
    started
      ? null
      : {
          until: snap.phase === 'play' && r.startAt - game.now <= INTRO_MS + 500 ? r.startAt : 0,
          note: snap.settings.mode === 'letras' ? 'Buscando as letras da playlist…' : snap.phase === 'lobby' ? 'Sorteando as músicas…' : 'Buscando o trecho…',
        },
  )
  const locked = $derived(r.myPick !== null)
  const speed = $derived(speedOf(mode, snap.settings.speed))
  /** When this player answered, by their own screen. The server pays by the same measure. */
  let took = $state<number | null>(null)
  const worth = $derived(mode.rule === 'steal' ? 500 : valueAt(locked && took !== null ? took : game.now - r.startAt, span, speed, r.twist.ask))
  const two = $derived(r.twist.ask === 'pair')
  const gain = $derived(answer?.gains[snap.me] ?? 0)
  const show = formatNum
  const out = $derived(me.outAt !== null && !(snap.phase === 'reveal' && me.outAt === r.i))
  const mine = $derived(answer?.picks[snap.me])
  const hit = $derived(!!answer && mine?.i === answer.correct)
  const nameOf = (n: number) => (n === snap.me ? 'você' : (playerById.get(n)?.name ?? 'alguém'))
  const last = $derived(!!answer && isLast(snap))

  const ask = $derived(
    me.outAt === -1 ? 'A partida já começou. Você entra na próxima'
    : out ? 'Você está fora, mas pode torcer'
    : r.curse && r.curse.by !== snap.me ? `${nameOf(r.curse.by)} te sabotou: ${CURSES[r.curse.id].name.toLowerCase()}`
    : r.curse ? 'Limpa pra você, sabotada pros outros'
    : twistLabel(r.twist),
  )

  /** The sum behind the points, so that nobody has to guess where they came from. */
  const sum = $derived.by(() => {
    if (!mine?.value || mode.rule === 'bank' || out) return ''
    const parts = [`Respondeu em ${formatSeconds(mine.ms)}: ${show(mine.value)}`]
    if (mine.bonus) parts.push(`+${mine.bonus} por ${me.streak} seguidas`)
    if (mine.times === 0.5) parts.push('metade por causa da dica')
    else if (mine.times !== 1) parts.push(`× ${show(mine.times)}`)
    return parts.join(', ')
  })
  const source = $derived.by(() => {
    const owners = answer?.song.owners ?? []
    if (snap.solo || answer?.second || !owners.length || new Set(snap.lists.map((l) => l.owner)).size < 2) return ''
    if (owners.length > 1) return `${formatList(owners.map(nameOf)).replace(/^v/, 'V')} têm essa na playlist`
    return owners[0] === snap.me ? 'Essa é da sua playlist' : `Da playlist de ${nameOf(owners[0]!)}`
  })
  const first = $derived(
    answer && mode.rule === 'first' ? Object.entries(answer.picks).find(([, p]) => p.i === answer.correct)?.[0] : undefined,
  )
  const verdict = $derived.by((): Verdict | null => {
    if (!answer) return null
    const miss = (text: string): Verdict => ({ text: gain < 0 && mode.rule !== 'bank' ? `${text}, ${show(gain)}` : text, hit: false, note: sum })
    const points = (text: string): Verdict => ({ text, big: true, hit: true, note: sum })
    if (first && Number(first) !== snap.me) return miss(`${nameOf(Number(first))} levou essa`)
    if (out) return null
    if (mode.rule === 'bank' && !hit && gain < 0) return miss(`Perdeu ${show(-gain)} que estavam em risco`)
    if (mode.rule === 'coop') return gain ? points(`+${show(gain)} pro time`) : miss('Ninguém acertou, uma vida a menos')
    if (hit) return points(mode.rule === 'bank' ? (me.pot ? `${show(me.pot)} em risco` : 'Guardado') : `+${show(gain)}`)
    if (two && mine?.pts) return { text: `Pegou uma das duas, +${show(gain)}`, hit: true, note: sum }
    if (!mine) return miss(mode.rule === 'first' ? 'Ninguém levou essa' : 'O tempo acabou')
    if (two) return miss(`Você foi de ${pairOf(mine.i).map((i) => r.options[i]?.title).join(' e ')}`)
    return miss(r.options.length ? `Você foi de ${r.options[mine.i]?.title}` : 'Não foi dessa vez')
  })
  const told = $derived.by(() => {
    if (!answer) return undefined
    const { song, second } = answer
    const about = source ? [source] : []
    if (r.twist.ask === 'artist') return { title: song.artist, sub: song.title, about, cover: r.cover }
    if (second) return { title: `${song.title} + ${second.title}`, sub: `${song.artist} e ${second.artist}`, about, cover: r.cover }
    return { title: song.title, sub: song.artist, about, cover: r.cover }
  })

  let bet = $state(1)
  /** Cards marked so far when the round asks for two. */
  let marks = $state.raw<number[]>([])
  const marked = $derived(marks.filter((m) => !r.cut.includes(m)))
  const picked = $derived(r.myPick === null ? marked : two ? pairOf(r.myPick) : [r.myPick])
  let text = $state('')
  let shake = $state(false)
  let field = $state<HTMLInputElement>()

  const roundIndex = $derived(r.i)
  $effect(() => {
    void roundIndex
    bet = 1
    text = ''
    marks = []
    took = null
  })
  // The options only come on screen when the round starts, and their covers should already be here by then.
  const covers = $derived(r.options.map((o) => o.cover && coverUrl(o.cover, r.twist.ask === 'cover' ? 264 : 120)).filter((c) => c).join(' '))
  $effect(() => {
    for (const src of covers.split(' ')) if (src) new Image().src = src
  })
  $effect(() => {
    if (started && r.twist.ask === 'type' && snap.phase === 'play') field?.focus()
  })
  let seen = untrack(() => game.misses)
  $effect(() => {
    if (game.misses === seen) return
    seen = game.misses
    shake = true
    const t = setTimeout(() => (shake = false), 450)
    return () => clearTimeout(t)
  })

  const canNext = $derived(!!answer && (snap.solo || (snap.host === snap.me && answer.saboteur === null && mode.rule !== 'bank')))
  const canHint = $derived(!game.busy('hint') && snap.phase === 'play' && !out && !locked && started && !r.cut.length && !r.clue && snap.hints > 0)

  function pick(i: number) {
    if (snap.phase !== 'play' || !started || locked || out || i >= r.options.length || r.cut.includes(i)) return
    if (two) {
      marks = marked.includes(i) ? marked.filter((m) => m !== i) : [...marked, i].slice(-2)
      if (marked.length === 2) send(pairCode(marked[0]!, marked[1]!))
      return
    }
    send(i)
  }
  function send(choice: number) {
    took = game.since(r.startAt)
    navigator.vibrate?.(12)
    game.act({ t: 'answer', i: r.i, pick: choice, bet, at: took })
  }
  const bank = () => game.act({ t: 'bank', i: r.i })
  const hint = () => game.act({ t: 'hint', i: r.i })
  function onkey(key: string) {
    if (key === 'd' && canHint) return hint()
    const stake = ['q', 'w', 'e'].indexOf(key)
    if (stake >= 0 && mode.rule === 'bet' && !answer && !locked) return void (bet = stake + 1)
    if (key === 'g' && answer && me.pot > 0) bank()
  }
</script>

{#snippet verses()}
  <blockquote aria-live="polite">
    {#each r.verses ?? [] as line}<p dir="auto">{line}</p>{/each}
    {#if r.clue}<p class="extra" dir="auto">{r.clue}</p>{/if}
  </blockquote>
{/snippet}

{#snippet guard()}<button class="btn main" onclick={bank}>Guardar {show(me.pot)}</button>{/snippet}

{#snippet more()}
  {#if mode.rule === 'bank' && me.pot > 0}
    <p class="soft num">{last ? 'Acabou: o que está em risco vai pro seu placar.' : `Se acertar a próxima vira ${show(Math.min(6400, me.pot * 2))}. Se errar, some.`}</p>
  {/if}
  {#if answer && answer.saboteur === snap.me}
    <div class="curses">
      <p>A sabotagem é sua. Como os outros vão ouvir a próxima?</p>
      <div>
        {#each CURSE_IDS as id (id)}
          <button class={['btn', { main: answer.curse === id }]} aria-pressed={answer.curse === id} onclick={() => game.act({ t: 'curse', i: r.i, id })}>{CURSES[id].name}</button>
        {/each}
      </div>
    </div>
  {:else if answer && answer.saboteur !== null}
    <p class="soft">{nameOf(answer.saboteur)} está preparando a sua sabotagem</p>
  {/if}
{/snippet}

{#snippet keys()}
  {#if answer}{#if me.pot > 0}<span><kbd>G</kbd> guardar</span>{/if}
  {:else}
    {#if mode.rule === 'bet' && !out}<span><kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> apostar</span>{/if}
    {#if canHint && r.options.length}<span><kbd>D</kbd> dica</span>{/if}
  {/if}
{/snippet}

{#snippet choices()}
  {#if r.twist.ask === 'type'}
    {#if locked}
      <p class="got">Acertou!</p>
    {:else}
      <form
        class={['field', { shake }]}
        onsubmit={(e) => {
          e.preventDefault()
          if (!text.trim() || out || !started) return
          took = game.since(r.startAt)
          game.act({ t: 'guess', i: r.i, text, at: took })
          text = ''
        }}
      >
        <input bind:this={field} bind:value={text} disabled={out} maxlength="120" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="Nome da música" aria-label="Nome da música" />
        <!-- Keeps the phone keyboard open between guesses. -->
        <button class="btn main" onmousedown={(e) => e.preventDefault()}>Chutar</button>
      </form>
      <p class="soft tip">Pode errar quantas vezes quiser. Acento e errinho de digitação não contam.</p>
    {/if}
  {:else}
    {#if mode.rule === 'bet'}
      <div class="bets" role="group" aria-label="Aposta">
        {#each [1, 2, 3] as b}
          <button aria-pressed={bet === b} disabled={locked} onclick={() => (bet = b)}>
            <b>{b === 1 ? 'Sem aposta' : b === 2 ? 'Dobro' : 'Triplo'}</b>
            <small class="num">{b === 1 ? 'erro não tira' : `erro tira ${300 * b}`}</small>
          </button>
        {/each}
      </div>
    {/if}
    <Choices many={r.options.length > 4} art={r.twist.ask === 'cover'}>
      {#each r.options as o, i (i)}
        {const mates = $derived(snap.players.filter((p) => p.n !== snap.me && r.mates?.[p.n] === i))}
        <Choice
          title={o.title}
          sub={o.artist}
          cover={o.cover}
          art={r.twist.ask === 'cover'}
          fog={r.twist.muffle === 'open' ? along(game, FADE, startAt, endsAt) : undefined}
          n={i + 1}
          hint="Capa {i + 1}"
          state={picked.includes(i) ? 'chosen' : r.cut.includes(i) ? 'cut' : ''}
          disabled={locked || out || r.cut.includes(i)}
          onpick={() => pick(i)}
        >
          {#if mates.length}<em>{mates.map((p) => p.name).join(', ')}</em>{/if}
        </Choice>
      {/each}
    </Choices>
  {/if}
  {#if r.clue && !r.verses}<p class="initials">{r.clue}</p>
  {:else if canHint}
    <button class="help" onclick={hint}>
      <b>{r.verses ? 'Mais um verso' : r.twist.ask === 'type' ? 'Dica: artista e iniciais' : r.options.length > 4 ? 'Dica: tirar três erradas' : two ? 'Dica: tirar uma errada' : 'Dica: tirar duas erradas'}</b>
      <span class="num">{mode.rule === 'bank' ? 'o risco não dobra' : 'vale metade'}, {snap.hints === 1 ? 'resta 1' : `restam ${snap.hints}`}</span>
    </button>
  {:else if snap.settings.hints > 0}<div class="help gone" aria-hidden="true"></div>{/if}
{/snippet}

<Play
  {game}
  {snap}
  {intro}
  {ask}
  {startAt}
  {endsAt}
  {verdict}
  {more}
  {choices}
  {canNext}
  {keys}
  {onkey}
  round={r.i}
  worth={!out && speed !== 'off' && (!locked || took !== null) ? `${locked ? 'valendo' : 'vale'} ${show(worth)}` : ''}
  clue={r.verses && !answer ? verses : undefined}
  keyed={out ? 0 : r.options.length}
  onpick={pick}
  answer={told}
  actions={mode.rule === 'bank' && me.pot > 0 ? guard : undefined}
  skip={me.pot > 0 && !last ? 'Arriscar' : undefined}
/>

<style>
  blockquote {
    max-width: 52ch;
    margin: 0 auto;
    font-size: clamp(1.125rem, 4.9cqi, 2rem); /* design: verses are the clue, and keep their own line breaks */
    font-weight: var(--w-strong);
    line-height: 1.35;
    text-align: center;
    text-wrap: balance;
    overflow-wrap: anywhere;
    text-shadow: var(--shadow-text);
  }
  .extra {
    color: var(--right);
  }
  .soft {
    color: var(--soft);
  }
  .tip {
    margin-top: var(--space-3);
  }
  .got {
    color: var(--right);
    font-size: var(--type-lead);
    font-weight: var(--w-bold);
  }
  em {
    flex: none;
    max-width: 40%;
    padding: var(--space-1) var(--space-3);
    border-radius: var(--r-full);
    background: var(--text);
    color: var(--ink);
    font-size: var(--type-support);
    font-style: normal;
    font-weight: var(--w-bold);
    overflow-wrap: anywhere;
  }
  :global(.option.chosen) em {
    background: var(--ink);
    color: var(--text);
  }
  :global(.option.art) em {
    position: absolute;
    right: var(--space-2);
    bottom: var(--space-2);
    max-width: 80%;
  }
  .help {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 var(--space-3);
    min-height: var(--touch);
    margin-top: var(--space-3);
    padding: var(--space-1) var(--space-4);
    border: 1px solid var(--line);
    border-radius: var(--r-l);
    font-size: var(--type-support);
    line-height: 1.25;
  }
  .help:active {
    background: var(--lift);
  }
  /* Keeps its place once used, so the answers stay under the finger. */
  .gone {
    border-color: transparent;
  }
  .help b {
    font-weight: var(--w-bold);
  }
  .help span {
    color: var(--soft);
  }
  .initials {
    margin-top: var(--space-3);
    font-size: var(--type-lead);
    font-weight: var(--w-bold);
    letter-spacing: 0.04em;
    overflow-wrap: anywhere;
  }
  .bets {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-1);
    max-width: 35rem;
    margin-bottom: var(--space-3);
    padding: var(--space-1);
    border-radius: var(--r-l);
    background: var(--well);
  }
  .bets button {
    min-height: 3rem;
    border-radius: var(--r-m);
    line-height: 1.2;
    text-align: center;
  }
  .bets b,
  .bets small {
    display: block;
  }
  .bets b {
    font-weight: var(--w-bold);
  }
  .bets small {
    font-size: var(--type-note);
    opacity: 0.85;
  }
  .bets button[aria-pressed='true'] {
    background: var(--text);
    color: var(--ink);
  }
  .curses p {
    margin-bottom: var(--space-3);
    font-weight: var(--w-strong);
  }
  .curses div {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .curses .btn {
    min-height: var(--touch);
    padding: 0 1.1em;
  }
  .field {
    max-width: 40rem;
  }
  .shake {
    animation: shake 0.42s;
    border-color: var(--wrong);
  }
  @keyframes shake {
    20%,
    60% {
      transform: translateX(-7px);
    }
    40%,
    80% {
      transform: translateX(7px);
    }
  }
</style>
