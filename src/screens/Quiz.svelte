<script lang="ts">
  import { clueValueAt, type QuizView } from '../../shared/quiz.ts'
  import type { Snapshot } from '../../shared/types.ts'
  import Choice from '../lib/Choice.svelte'
  import Choices from '../lib/Choices.svelte'
  import { formatNum, formatSeconds } from '../lib/format.ts'
  import type { Game } from '../lib/game.svelte.ts'
  import Hints from '../lib/Hints.svelte'
  import type { Verdict } from '../lib/Outcome.svelte'
  import Play from '../lib/Play.svelte'
  import Scene from '../lib/Scene.svelte'

  /** A round of everything that is not music: scenes, emojis and questions. */
  let { game, snap }: { game: Game; snap: Snapshot } = $props()

  /** Stands in while the round loads. */
  const BLANK: QuizView = { i: 0, prompt: '', clues: [], options: [], startAt: 0, endsAt: 0 }
  const q = $derived(snap.quiz ?? { ...BLANK, i: snap.scene?.i ?? 0 })
  const trivia = $derived(snap.settings.mode === 'geral')
  const scene = $derived(q.clues.at(-1))
  const startAt = $derived(q.startAt)
  const endsAt = $derived(q.endsAt)
  const result = $derived(q.answer?.results[snap.me])
  const open = $derived(!q.answer && q.mine === undefined && game.now < q.endsAt)
  const intro = $derived(snap.quiz ? null : { until: snap.since ? snap.until : 0 })

  const verdict = $derived.by((): Verdict | null => {
    if (!q.answer) return null
    if (!result) return { text: 'O tempo acabou', hit: false }
    if (!result.hit) return { text: `Você foi de ${q.options[result.choice]}`, hit: false }
    return { text: `+${formatNum(result.points)}`, big: true, hit: true, note: result.ms ? `Respondeu em ${formatSeconds(result.ms)}` : '' }
  })
  const emojis = $derived(!trivia && !scene?.media)
  const answer = $derived(
    q.answer && {
      title: q.options[q.answer.correct]!,
      sub: emojis ? q.clues.map((c) => c.text).join('') : '',
      about: [...(trivia ? [q.prompt] : []), ...(q.answer.explanation ? [q.answer.explanation] : [])],
      cover: q.answer.poster?.url,
    },
  )

  /** What the answer was worth when this player gave it, which the next clue no longer changes. */
  let locked = $state({ i: -1, value: 0 })
  const valueNow = (ms: number) => clueValueAt(ms, q.endsAt - q.startAt)
  const worth = $derived(q.mine === undefined ? `vale ${formatNum(valueNow(game.now - q.startAt))}` : locked.i === q.i ? `valendo ${formatNum(locked.value)}` : '')

  function pick(choice: number) {
    if (!open || !q.options[choice]) return
    const at = game.since(q.startAt)
    locked = { i: q.i, value: valueNow(at) }
    navigator.vibrate?.(12)
    game.act({ t: 'solve', i: q.i, choice, at })
  }
</script>

{#snippet clue()}
  {#if scene?.media}
    <Scene media={scene.media} rest={q.answer?.rest} alt={q.answer?.rest ? 'A cena continua.' : scene.text} />
    <p class="sr" aria-live="polite">{scene.text}</p>
  {:else if trivia}
    <Hints hints={q.clues.slice(1).map((c) => c.text)} />
  {:else}
    <p class="emojis" aria-live="polite">{#each q.clues as c, i (i)}<span>{c.text}</span>{/each}</p>
  {/if}
{/snippet}

{#snippet choices()}
  <Choices>
    {#each q.options as option, i (i)}
      <Choice title={option} n={i + 1} state={q.mine === i ? 'chosen' : ''} disabled={!open} onpick={() => pick(i)} />
    {/each}
  </Choices>
{/snippet}

<Play
  {game}
  {snap}
  {intro}
  {startAt}
  {endsAt}
  clue={q.answer && !scene?.media ? undefined : clue}
  {choices}
  {answer}
  {verdict}
  round={q.i}
  ask={q.prompt}
  {worth}
  steps={3}
  picture={!!scene?.media}
  keyed={q.options.length}
  onpick={pick}
  canNext={!!q.answer && (snap.solo || snap.host === snap.me)}
/>

<style>
  .emojis {
    display: flex;
    flex-wrap: wrap;
    place-content: center;
    align-items: center;
    gap: 0.12em 0.3em;
    /* Small enough for five in a line on a phone, with room for two lines. */
    min-height: 2.5em;
    font-size: clamp(2.75rem, 14cqi, 5.5rem); /* design: emojis are the picture here */
    line-height: 1.2;
  }
  .emojis span {
    margin-right: -0.12em;
    letter-spacing: 0.12em;
    animation: pop var(--show) var(--ease) both;
  }
  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.4);
    }
  }
</style>
