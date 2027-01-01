<script lang="ts">
  import { isQuiz, MODES, type Mode } from '../../shared/modes.ts'
  import { HINT_CHOICES, PAUSE_CHOICES, ROUND_CHOICES, SECOND_CHOICES, type Settings } from '../../shared/types.ts'
  import Segmented from './Segmented.svelte'
  let { value, room = false, onset }: { value: Settings; room?: boolean; onset: (s: Partial<Settings>) => void } = $props()
  const mode: Mode = $derived(MODES[value.mode])
  // Fora de foco already depends on hearing and seeing the whole round.
  const levels = $derived(!mode.hard && mode.twist.muffle !== 'open')
  const hardText = $derived(
    {
      song: 'Seis opções sem capa nem artista, e a música toca só alguns segundos.',
      pair: 'Seis opções sem capa nem artista, e as músicas tocam só alguns segundos.',
      artist: 'Seis artistas sem capa, e a música toca só alguns segundos.',
      cover: 'Seis capas, e a música toca só alguns segundos.',
      lyrics: 'Um ou dois versos e seis títulos, sem o nome do artista.',
      type: 'Sem capa de pista, e a música toca só alguns segundos.',
    }[mode.twist.ask ?? 'song'],
  )
  const plain = (list: number[], unit = '') => list.map((value) => ({ value, text: `${value}${unit}` }))
</script>

<section>
  {#if isQuiz(value.mode)}
    <div class="row">
      <Segmented label="Quantas rodadas" value={value.rounds === 5 ? 5 : 10} options={plain([5, 10])} onpick={(rounds) => onset({ rounds })} />
      <Segmented label="Pausa entre rodadas" value={value.pause} options={plain(PAUSE_CHOICES, ' s')} onpick={(pause) => onset({ pause })} />
      {#if room}
        <Segmented
          label="Onde sai o som"
          value={value.sound === 'tv' ? 'tv' : 'all'}
          options={[{ value: 'all', text: 'Nos aparelhos' }, { value: 'tv', text: 'Só na TV' }]}
          onpick={(sound) => onset({ sound })}
        />
      {/if}
    </div>
  {:else}
  <div class="row">
    {#if mode.rule !== 'lives'}
      <Segmented label="Quantas músicas" value={value.rounds} options={plain(ROUND_CHOICES)} onpick={(rounds) => onset({ rounds })} />
    {/if}
    <Segmented label="Segundos pra responder" value={value.seconds} options={plain(SECOND_CHOICES)} onpick={(seconds) => onset({ seconds })} />
    {#if levels}
      <Segmented
        label="Dificuldade"
        value={value.level}
        options={[
          { value: 'normal', text: 'Normal' },
          { value: 'hard', text: 'Difícil' },
        ]}
        onpick={(level) => onset({ level })}
      />
    {/if}
    {#if mode.calm}
      <p>Nesse modo, responder rápido não dá ponto a mais.</p>
    {:else if mode.rule !== 'first'}
      <Segmented
        label="Responder rápido vale mais?"
        value={value.speed}
        options={[
          { value: 'off', text: 'Não' },
          { value: 'light', text: 'Um pouco' },
          { value: 'full', text: 'Muito' },
        ]}
        onpick={(speed) => onset({ speed })}
      />
    {/if}
    {#if room && mode.rule !== 'sabotage'}
      <Segmented
        label="Onde sai o som"
        value={value.sound}
        options={[
          { value: 'all', text: 'Todos' },
          { value: 'host', text: 'Só o criador' },
          { value: 'tv', text: 'Só na TV' },
        ]}
        onpick={(sound) => onset({ sound })}
      />
    {/if}
  </div>
  {#if value.level === 'hard' && levels}
    <p class="hard">{hardText}</p>
  {/if}
  <details>
    <summary>Mais opções</summary>
    <div class="row">
      <Segmented
        label="Dicas por pessoa"
        value={value.hints}
        options={HINT_CHOICES.map((value) => ({ value, text: value ? String(value) : 'Sem' }))}
        onpick={(hints) => onset({ hints })}
      />
      {#if mode.twist.ask !== 'cover' && mode.twist.ask !== 'type' && mode.twist.ask !== 'lyrics' && !mode.hard && !(levels && value.level === 'hard')}
        <Segmented
          label="Capinhas nas opções"
          value={value.covers ? 'on' : 'off'}
          options={[
            { value: 'on', text: 'Mostrar' },
            { value: 'off', text: 'Esconder' },
          ]}
          onpick={(v) => onset({ covers: v === 'on' })}
        />
      {/if}
      <Segmented label="Pausa entre as músicas" value={value.pause} options={plain(PAUSE_CHOICES, ' s')} onpick={(pause) => onset({ pause })} />
    </div>
  </details>
  {/if}
</section>

<style>
  @media (min-width: 1024px) {
    section {
      margin-top: -20px;
    }
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 20px 32px;
  }
  @media (max-width: 1023px) {
    .row {
      gap: 22px;
    }
    summary {
      min-height: 48px;
    }
  }
  p {
    max-width: 46ch;
    padding-bottom: 6px;
    color: var(--soft);
  }
  .hard {
    max-width: 46ch;
    margin-top: 12px;
  }
  summary {
    width: max-content;
    margin-top: 18px;
    padding: 8px 0;
    font-weight: 650;
    cursor: pointer;
  }
  details .row {
    padding-top: 10px;
  }
</style>
