<script lang="ts">
  import Home from './screens/Home.svelte'
  import Room from './screens/Room.svelte'

  let path = $state(location.pathname)
  /** Set when the player has just tapped their way in, so the join screen can be skipped. */
  let entered = $state(false)
  const code = $derived(path.match(/^\/s\/([a-z]{4})\/?$/i)?.[1]?.toUpperCase())

  function go(to: string, joined = false) {
    entered = joined
    history.pushState(null, '', to)
    path = to
    scrollTo(0, 0)
  }
</script>

<svelte:window
  onpopstate={() => {
    entered = false
    path = location.pathname
  }}
/>

{#if code}
  {#key code}<Room {code} {entered} {go} />{/key}
{:else}
  <Home {go} />
{/if}
