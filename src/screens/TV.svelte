<script lang="ts">
  import { flip } from 'svelte/animate'
  import { renderSVG } from 'uqr'
  import { isQuiz, MODES, twistLabel, type Mode } from '../../shared/modes.ts'
  import { speedOf, valueAt } from '../../shared/score.ts'
  import { coverUrl, pairOf, type ChatMessage, type Snapshot } from '../../shared/types.ts'
  import { along, DRAIN } from '../lib/along.ts'
  import { listName } from '../lib/api.ts'
  import { awards } from '../lib/awards.ts'
  import FitTitle from '../lib/FitTitle.svelte'
  import { formatList, formatNum, formatSeconds } from '../lib/format.ts'
  import type { Game } from '../lib/game.svelte.ts'
  import Icon from '../lib/Icon.svelte'
  import { standings } from '../lib/ranking.ts'
  import Scene from '../lib/Scene.svelte'
  import { settingsLine } from '../lib/settings.ts'
  import Volume from '../lib/Volume.svelte'
  import Who from '../lib/Who.svelte'

  let { game, snap, go }: { game: Game; snap: Snapshot; go: (to: string) => void } = $props()
  const code = $derived(snap.code)
  const qr = $derived(renderSVG(`${location.origin}/s/${code}`, { border: 2, blackColor: '#100e14' }))
  const mode: Mode = $derived(MODES[snap.settings.mode])
  const r = $derived(snap.round)
  const q = $derived(snap.quiz)
  const clue = $derived(q?.clues.at(-1))
  const round = $derived(q ?? r)
  const lobby = $derived(snap.phase === 'lobby')
  const end = $derived(snap.phase === 'end')
  const reveal = $derived(snap.phase === 'reveal')
  const startAt = $derived(round?.startAt ?? 0)
  const endsAt = $derived(round?.endsAt ?? 0)
  const until = $derived(r?.answer?.until ?? q?.answer?.until ?? 0)
  const countdown = $derived(round ? Math.ceil((startAt - game.now) / 1000) : 0)
  const left = $derived(round ? Math.max(0, Math.min(Math.ceil((endsAt - startAt) / 1000), Math.ceil((endsAt - game.now) / 1000))) : 0)
  const speed = $derived(speedOf(mode, snap.settings.speed))
  const worth = $derived(q ? q.value : r && speed !== 'off' ? valueAt(game.now - startAt, endsAt - startAt, speed, r.twist.ask) : 0)

  const { ranking, tie } = $derived(standings(snap))
  const players = $derived(lobby ? snap.players.filter((p) => p.on || p.away) : ranking)
  const first = $derived(ranking[0])
  const top = $derived(Math.max(1, first?.score ?? 1))
  const playing = $derived(snap.players.filter((p) => p.on && p.outAt === null))
  const answered = $derived(playing.filter((p) => p.answered).length)
  const options = $derived(q ? q.options.map((title) => ({ title, artist: '', cover: undefined })) : (r?.options ?? []))
  const nameOf = (n: number) => snap.players.find((p) => p.n === n)?.name ?? 'Alguém'
  const honours = $derived(end ? awards(snap) : [])
  const lists = $derived(lobby && !isQuiz(snap.settings.mode) ? snap.lists : [])
  const podium = $derived([ranking[1], ranking[0], ranking[2]].filter((p) => p !== undefined))

  /** What each one answered and how it went, whatever the kind of round. */
  function result(n: number) {
    const solved = q?.answer?.results[n]
    if (q?.answer) return { choices: solved ? [solved.choice] : [], hit: !!solved?.hit, gain: solved?.points ?? 0, ms: solved?.ms ?? 0 }
    const answer = r?.answer
    const pick = answer?.picks[n]
    const gain = answer?.gains[n] ?? 0
    if (!pick || !answer) return { choices: [], hit: false, gain, ms: 0 }
    return { choices: answer.second ? pairOf(pick.i) : [pick.i], hit: pick.i === answer.correct, gain, ms: pick.ms }
  }
  const right = $derived<number[]>(q?.answer ? [q.answer.correct] : r?.answer ? (r.answer.second ? pairOf(r.answer.correct) : [r.answer.correct]) : [])
  const voters = (i: number) => snap.players.filter((p) => result(p.n).choices.includes(i))
  const hits = $derived(reveal ? snap.players.map((p) => ({ n: p.n, ...result(p.n) })).filter((x) => x.hit).sort((a, b) => a.ms - b.ms) : [])
  /** One line about how the round went, for the room to talk about. */
  const remark = $derived.by(() => {
    if (!reveal) return ''
    const quickest = hits[0]
    if (!quickest) return 'Ninguém acertou essa.'
    if (hits.length === 1 && playing.length > 1) return `Só ${nameOf(quickest.n)} acertou${quickest.ms ? `, em ${formatSeconds(quickest.ms)}` : ''}.`
    if (hits.length === playing.length && playing.length > 1) return `Todo mundo acertou. ${nameOf(quickest.n)} foi mais rápido: ${formatSeconds(quickest.ms)}.`
    return quickest.ms ? `${nameOf(quickest.n)} acertou primeiro, em ${formatSeconds(quickest.ms)}.` : ''
  })
  /** What is at stake, while the next round loads. */
  const story = $derived.by(() => {
    const [a, b] = ranking
    const i = round?.i ?? snap.scene?.i ?? 0
    if (!i || !a) return mode.text
    const last = i + 1 === snap.total && mode.rule !== 'lives'
    if (mode.rule === 'coop') return `O time tem ${formatNum(a.score)} pontos e ${a.lives} ${a.lives === 1 ? 'vida' : 'vidas'}.`
    const hot = [...ranking].sort((x, y) => y.streak - x.streak)[0]!
    if (last && b) return a.score === b.score ? `Última rodada, e ${a.name} e ${b.name} estão empatados.` : `Última rodada. ${a.name} defende ${formatNum(a.score - b.score)} pontos de vantagem.`
    if (hot.streak > 2) return `${hot.name} já acertou ${hot.streak} seguidas.`
    if (!b) return mode.text
    return a.score === b.score ? `${a.name} e ${b.name} dividem a ponta.` : `${a.name} lidera, ${formatNum(a.score - b.score)} pontos à frente de ${b.name}.`
  })

  // Reactions fly over whatever is on; messages stay just long enough to be read.
  let flying = $state.raw<{ id: number; text: string; name: string; x: number }[]>([])
  let said = $state.raw<ChatMessage[]>([])
  let seen = -1
  $effect(() => {
    const chat = game.chat
    const news = chat.filter((m) => m.id > seen)
    seen = chat.at(-1)?.id ?? seen
    for (const m of news) {
      if (m.kind === 'react') {
        flying = [...flying.slice(-14), { id: m.id, text: m.text, name: m.name, x: 6 + Math.random() * 84 }]
        setTimeout(() => (flying = flying.filter((f) => f.id !== m.id)), 4200)
      } else if (!m.kind) {
        said = [...said.slice(-2), m]
        setTimeout(() => (said = said.filter((f) => f.id !== m.id)), 8000)
      }
    }
  })

  // Older TV browsers only ship the webkit-prefixed fullscreen API.
  const doc = document as Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void }
  const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }
  const canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen)
  const isFull = () => !!(doc.fullscreenElement ?? doc.webkitFullscreenElement)
  let full = $state(isFull())

  async function setFull(on: boolean) {
    try {
      if (on) await (root.requestFullscreen ? root.requestFullscreen() : root.webkitRequestFullscreen?.())
      else await (doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.())
    } catch {
      if (on) game.say('Este navegador não deixou abrir em tela cheia.')
    }
  }

  $effect(() => {
    const sync = () => (full = isFull())
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
      if (isFull()) setFull(false)
    }
  })
</script>

{#snippet votes()}
  <ol class={['options', { artwork: r?.twist.ask === 'cover' }]}>
    {#each options as option, i}
      <li class={{ right: right.includes(i), wrong: reveal && !right.includes(i) }}>
        <b>{#if right.includes(i)}<Icon name="check" size={28} />{:else}{q ? String.fromCharCode(65 + i) : i + 1}{/if}</b>
        {#if option.cover && r?.twist.ask === 'cover'}
          <img src={coverUrl(option.cover, 264)} alt={`Capa ${i + 1}`} />
        {:else}
          <span>{option.title}{#if option.artist}<small>{option.artist}</small>{/if}</span>
        {/if}
        {#if reveal}<div class="voters">{#each voters(i) as p (p.n)}<Who n={p.n} name={p.name} />{/each}</div>{/if}
      </li>
    {/each}
  </ol>
{/snippet}

<main>
  <header>
    <strong><Icon name="tv" size={30} /> Sala {code}</strong>
    <span>{mode.name}{#if round}, {round.i + 1}{mode.rule === 'lives' ? 'ª música' : ` de ${snap.total}`}{/if}</span>
    {#if snap.tvAudio === 'waiting'}
      <button class="btn main" onclick={() => game.enableTvSound()}><Icon name="sound" />Ativar som na TV</button>
    {:else if snap.tvAudio === 'here'}
      <Volume />
    {:else if snap.tvAudio === 'elsewhere'}
      <span>Som em outra TV</span>
    {/if}
    {#if canFull}
      <button onclick={() => setFull(!full)}><Icon name={full ? 'shrink' : 'expand'} />{full ? 'Sair da tela cheia' : 'Tela cheia'}</button>
    {/if}
    <button onclick={() => go('/')}>Sair da TV <Icon name="x" /></button>
  </header>

  <section aria-label="Partida">
    {#if lobby}
      <div class="join">
        <div class="qr" role="img" aria-label="QR code para jogar pelo celular">{@html qr}</div>
        <div>
          <h1>{code}</h1>
          <p>Aponte a câmera do celular ou digite o código em <b>{location.host}</b></p>
        </div>
      </div>
      <div class="plan">
        <h2>{mode.name}</h2>
        <p>{mode.text}</p>
        <p class="soft">{settingsLine(snap.settings, true)}</p>
        {#if lists.length}
          <ul class="lists">
            {#each lists.slice(0, 5) as l (l.id + l.owner)}
              <li>{#if l.covers[0]}<img src={coverUrl(l.covers[0], 264)} alt="" />{/if}<span>{listName(l)}<small>de {nameOf(l.owner)}</small></span></li>
            {/each}
          </ul>
        {/if}
      </div>
    {:else if end}
      {#if !first}<h1>Placar final</h1>
      {:else if mode.rule === 'coop'}<h1>{formatNum(first.score)} pts</h1><p>Pontuação do grupo</p>
      {:else}
        <FitTitle text={tie ? 'Empate' : `${first.name} venceu`} max={0.8} />
        {#if ranking.length > 1}
          <ol class="podium">
            {#each podium as p (p.n)}
              {const place = $derived(ranking.indexOf(p))}
              <li class={`p${place}`}>
                <Who n={p.n} name={p.name} />
                <strong>{p.name}</strong>
                <span class="num">{formatNum(p.score)}</span>
                <div><b>{place + 1}º</b></div>
              </li>
            {/each}
          </ol>
        {/if}
      {/if}
      {#if honours.length}
        <ul class="honours">
          {#each honours as h, i (h.title)}
            <li style:--i={i}><Who n={h.n} name={nameOf(h.n)} /><span><b>{h.title}</b><small>{nameOf(h.n)} {h.text}</small></span></li>
          {/each}
        </ul>
      {/if}
      {#if snap.history?.length}
        <div class="played" aria-hidden="true">{#each snap.history.slice(-12) as h}<img src={coverUrl(h.song.cover, 120)} alt="" />{/each}</div>
      {/if}
    {:else if !round || snap.phase === 'load'}
      <h2 class="story">{story}</h2>
      <p class="soft">{(round?.i ?? snap.scene?.i ?? 0) ? 'A próxima já vem' : 'Preparem-se'}</p>
    {:else if reveal}
      {#if q?.answer}
        {#if clue?.media}
          <Scene media={clue.media} rest={q.answer.rest} alt={clue.text} />
        {:else if q.answer.poster}
          <img class="art" src={q.answer.poster.url} alt="" />
        {/if}
        {#if snap.settings.mode === 'geral'}<p class="soft">{q.prompt}</p>{/if}
        <FitTitle text={q.options[q.answer.correct]!} max={0.6} />
        {#if q.answer.explanation}<p>{q.answer.explanation}</p>{/if}
      {:else if r?.answer}
        {const { song, second } = $derived(r.answer)}
        <div class="answer">
          <div class="covers">
            <img class="art" src={coverUrl(song.cover, 500)} alt="" />
            {#if second}<img class="art" src={coverUrl(second.cover, 500)} alt="" />{/if}
          </div>
          <div>
            {#if r.twist.ask === 'artist'}
              <FitTitle text={song.artist} max={0.72} /><p>{song.title}</p>
            {:else}
              <FitTitle text={second ? song.title + ' + ' + second.title : song.title} max={0.72} />
              <p>{song.artist}{second ? ' + ' + second.artist : ''}</p>
            {/if}
            {#if snap.lists.length > 1 && !second && song.owners.length}<p class="soft">Da playlist de {formatList(song.owners.map(nameOf))}</p>{/if}
          </div>
        </div>
      {/if}
      {#if remark}<p class="remark">{remark}</p>{/if}
      {#if options.length}{@render votes()}{/if}
      <div class="bar" role="presentation"><i {@attach along(game, DRAIN, game.clock(), until)}></i></div>
    {:else if countdown > 0}
      {#if round.i === 0}<p>Preparem-se</p>{/if}
      {#key countdown}<h1 class="num beat">{countdown}</h1>{/key}
    {:else}
      <div class="question">
        <h2>{q?.prompt ?? (r && twistLabel(r.twist))}{#if r?.curse}<small>{nameOf(r.curse.by)} sabotou essa</small>{/if}</h2>
        <div class="clock"><strong class={['num', { late: left <= 5 }]}>{left}</strong>{#if worth}<small class="num">vale {formatNum(worth)}</small>{/if}</div>
      </div>
      <div class="bar" role="presentation"><i {@attach along(game, DRAIN, startAt, endsAt)}></i></div>
      {#if clue?.media}
        <Scene media={clue.media} alt={clue.text} />
      {:else if q && snap.settings.mode === 'geral'}
        <div class="verses">{#each q.clues.slice(1) as hint, i}<p><b>Dica {i + 1}</b> {hint.text}</p>{/each}</div>
      {:else if q}
        <div class="emojis">{q.clues.map((c) => c.text).join(' ')}</div>
      {:else if r?.verses}
        <div class="verses">{#each r.verses as line}<p dir="auto">{line}</p>{/each}</div>
      {/if}
      {#if options.length}{@render votes()}
      {:else}<p>Escrevam a resposta no celular</p>{/if}
    {/if}
  </section>

  <aside class={{ compact: players.length >= 7 }}>
    <h2>
      {#if lobby}{players.length ? `${players.filter((p) => p.ready).length} de ${players.length} prontos` : 'Na sala'}
      {:else if snap.phase === 'play' && countdown <= 0}{answered} de {playing.length} responderam
      {:else}{end ? 'Placar final' : 'Placar'}{/if}
    </h2>
    <ol>
      {#each players as p, i (p.n)}
        {const got = $derived(reveal ? result(p.n) : null)}
        {const fallen = $derived(p.outAt !== null && p.outAt !== r?.i)}
        <li class={{ off: !p.on || (fallen && !end) }} animate:flip={{ duration: 700 }}>
          {#if !lobby}<em class="num">{i + 1}</em>{/if}
          <Who n={p.n} name={p.name} done={lobby ? p.ready : snap.phase === 'play' && p.answered} off={p.away} />
          <span>
            {p.name}
            {#if lobby}<small>{p.away ? 'volta já' : p.ready ? 'pronto' : 'escolhendo'}</small>
            {:else if fallen}<small>{p.outAt === -1 ? 'entra na próxima' : 'fora'}</small>
            {:else if got}
              <small class={{ hit: got.hit, miss: !got.hit }}>{got.hit ? `acertou${got.ms ? ` em ${formatSeconds(got.ms)}` : ''}` : got.choices.length ? 'errou' : 'não respondeu'}</small>
            {:else if mode.rule === 'lives'}<small>{p.lives} {p.lives === 1 ? 'vida' : 'vidas'}</small>
            {:else if p.pot}<small>{formatNum(p.pot)} em risco</small>
            {:else if p.streak > 1 && !end}<small class="hit">{p.streak} seguidas</small>{/if}
          </span>
          {#if !lobby}
            {#if got?.gain && mode.rule !== 'bank'}<b class={['num gain', got.gain > 0 ? 'hit' : 'miss']}>{got.gain > 0 ? '+' : ''}{formatNum(got.gain)}</b>{/if}
            <strong class="num">{formatNum(p.score)}</strong>
            <i class="reach" style:transform="scaleX({Math.max(0, p.score) / top})"></i>
          {/if}
        </li>
      {:else}
        <li>Ninguém entrou ainda. Quem será o primeiro?</li>
      {/each}
    </ol>
    {#if !lobby && players.length < 8}
      <div class="late-join"><div class="qr" aria-hidden="true">{@html qr}</div><p>Chegou agora? <b>{code}</b> em {location.host}</p></div>
    {/if}
  </aside>

  <div class="said" aria-live="polite">
    {#each said as m (m.id)}<p><Who n={m.n} name={m.name} /><span><b>{m.name}</b> {m.text}</span></p>{/each}
  </div>
  <div class="flying" aria-hidden="true">
    {#each flying as f (f.id)}<span style:left="{f.x}%">{f.text}<small>{f.name}</small></span>{/each}
  </div>
</main>

<style>
  main {
    position: relative;
    min-height: 100svh;
    padding: 3svh 3.6vw;
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    gap: 2svh 3.6vw;
    font-size: clamp(1rem, min(1.9vw, 3.4svh), 3rem);
    line-height: 1.18;
  }
  header, header strong, button, .question, .covers, .join, .honours li, .lists li {
    display: flex;
    align-items: center;
    gap: .6em;
  }
  header, .question { justify-content: space-between; width: 100% }
  header {
    flex-wrap: wrap;
    grid-column: 1 / -1;
    border-bottom: 1px solid var(--line);
    padding-bottom: 1.6svh;
    font-size: .8em;
  }
  header span, button, small, .soft { color: var(--soft) }
  header .btn.main { color: var(--ink) }
  button { min-height: 44px; white-space: nowrap }
  section {
    container-type: inline-size;
    display: grid;
    grid-template-columns: 100%;
    align-content: center;
    justify-items: center;
    gap: 2.2svh;
    text-align: center;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }
  h1 { font-size: min(10vw, 17svh); line-height: 1; font-weight: 880; letter-spacing: -.02em }
  h2 { font-size: 1.18em }
  small { display: block; font-size: .8em; font-weight: 500 }

  .join { gap: 1.2em; text-align: left }
  .qr { flex: none; width: min(34svh, 30cqi); padding: 8px; background: white; border-radius: 5% }
  .qr :global(svg) { display: block; width: 100%; height: auto }
  .plan { width: 100%; padding-top: 3svh; margin-top: 1svh; border-top: 1px solid var(--line) }
  .plan p { margin-top: .4em }
  .lists { display: flex; flex-wrap: wrap; justify-content: center; gap: 1.4svh 1.4em; margin-top: 2.4svh; text-align: left; font-size: .8em }
  .lists img { width: 3em; height: 3em; border-radius: .4em }

  .story { max-width: 22ch; font-size: 2.1em; font-weight: 800; line-height: 1.1; letter-spacing: -.02em }
  .beat { font-size: 34svh; animation: beat .8s var(--ease) both }
  @keyframes beat { from { transform: scale(1.35); opacity: 0 } }

  .question { text-align: left }
  .question h2 { font-size: 1.5em }
  .clock { display: flex; align-items: baseline; gap: .6em }
  .clock strong { font-size: 2.9em; line-height: .9; font-weight: 850; letter-spacing: -.03em }
  .late { color: var(--wrong) }
  .bar { width: 100%; height: max(6px, .9svh); border-radius: 99px; background: rgb(255 255 255 / .2); overflow: hidden }
  .bar i { display: block; height: 100%; border-radius: inherit; background: #fff; transform-origin: left }
  .emojis { font-size: min(7cqi, 11svh) }
  .verses { font-size: 1.25em; font-weight: 650 }

  .options { width: 100%; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.3svh }
  .options li {
    display: flex;
    align-items: center;
    gap: .7em;
    min-height: 3.6em;
    padding: .6em .8em;
    border-radius: .7em;
    background: rgb(16 14 20 / .46);
    font-weight: 700;
    text-align: left;
    transition: opacity .4s, background-color .4s;
  }
  .options li > b { flex: none; min-width: 1.2em; color: var(--soft); text-align: center }
  .options li > span { flex: 1; min-width: 0 }
  .options .right { background: #fff; color: var(--ink) }
  .options .right > b, .options .right small { color: inherit }
  .options .wrong { opacity: .62 }
  .options img { width: min(18svh, 14cqi); border-radius: .35em }
  .artwork { grid-template-columns: repeat(4, minmax(0, 1fr)) }
  .artwork li { flex-wrap: wrap; justify-content: center }
  .voters { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: .25em; font-size: .72em; animation: beat .6s .25s var(--ease) both }

  .answer { display: flex; align-items: center; gap: 1.4em; width: 100%; text-align: left }
  .answer > div:last-child { container-type: inline-size; flex: 1; min-width: 0 }
  .answer p { margin-top: .4em }
  .art { height: 30svh; max-width: 30cqi; object-fit: contain; border-radius: 12px; animation: beat .7s var(--ease) both }
  .remark { font-size: 1.1em; font-weight: 700 }

  .podium { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 11em); align-items: end; justify-content: center; gap: .6em; width: 100% }
  .podium li { display: grid; justify-items: center; gap: .3em; min-width: 0 }
  .podium strong { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
  .podium span { color: var(--soft) }
  .podium div { display: grid; place-items: start center; width: 100%; padding-top: .3em; border-radius: .6em .6em 0 0; background: var(--fill-up); font-size: 1.6em; transform-origin: bottom; animation: grow .9s var(--ease) both }
  .podium .p0 div { height: 20svh; background: #fff; color: var(--ink); animation-delay: 1.1s }
  .podium .p1 div { height: 13svh; animation-delay: .6s }
  .podium .p2 div { height: 8svh; animation-delay: .1s }
  @keyframes grow { from { transform: scaleY(0) } }
  .honours { display: grid; grid-template-columns: 1fr 1fr; gap: 1.4svh 1.6em; text-align: left; font-size: .85em }
  .honours li { animation: beat .6s calc(1.7s + var(--i) * .25s) var(--ease) both }
  .played { display: flex; justify-content: center; gap: .4em; width: 100% }
  .played img { width: min(7svh, 7cqi); border-radius: .3em }

  aside { display: flex; flex-direction: column; justify-content: center; min-width: 0 }
  aside h2 { margin-bottom: 1svh }
  aside li { position: relative; display: flex; align-items: center; gap: .6em; padding: .5em 0; border-top: 1px solid var(--line) }
  aside li > span:not(:global(.who)) { flex: 1; min-width: 0; font-weight: 650 }
  aside li > span:not(:global(.who)), aside small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
  aside li > :global(.who) { font-size: .8em }
  aside em { min-width: 1.2em; color: var(--soft); font-style: normal; font-weight: 700 }
  /* How far each one is from the leader, drawn on the line that divides them. */
  .reach { position: absolute; inset: auto 0 -1px; height: 3px; background: #fff; transform-origin: left; transition: transform .9s var(--ease) }
  .gain { animation: beat .6s var(--ease) both }
  .off { opacity: .5 }
  .compact { font-size: max(14px, 2.5svh) }
  .compact li { padding: .28em 0 }
  .hit { color: var(--right) }
  .miss { color: var(--wrong) }
  .late-join { display: flex; align-items: center; gap: .8em; margin-top: 2.4svh; color: var(--soft); font-size: .8em }
  .late-join .qr { width: 11svh }

  .said { position: absolute; left: 3.6vw; bottom: 3svh; z-index: 2; display: grid; gap: .5em; max-width: 50vw; font-size: .85em; pointer-events: none }
  .said p { display: flex; align-items: center; gap: .6em; width: fit-content; padding: .4em .9em .4em .4em; border-radius: 1.6em; background: rgb(16 14 20 / .88); animation: beat .4s var(--ease) both }
  .flying { position: absolute; inset: 0; z-index: 3; overflow: hidden; pointer-events: none }
  .flying span { position: absolute; bottom: 0; font-size: 11svh; line-height: 1; text-align: center; animation: fly 4.1s linear both }
  .flying small { margin-top: .3em; color: #fff; font-size: 2.6svh; font-weight: 700 }
  @keyframes fly {
    from { transform: translateY(100%) scale(.6); opacity: 0 }
    12% { transform: translateY(-12svh) scale(1); opacity: 1 }
    75% { opacity: 1 }
    to { transform: translateY(-88svh) scale(1); opacity: 0 }
  }
  @media (max-aspect-ratio: 1/1) {
    main { grid-template-columns: 100%; grid-template-rows: auto 1fr auto; gap: 4svh }
    header strong { white-space: nowrap }
    .art { max-width: 42vw; height: 22svh }
    .artwork { grid-template-columns: 1fr 1fr }
    .join { flex-direction: column; text-align: center }
    .compact { font-size: 1rem }
  }
</style>
