<script lang="ts">
  import Home from './screens/Home.svelte'
  import type RoomType from './screens/Room.svelte'

  let path = $state(location.pathname)
  /** Set when the player has just tapped their way in, so the join screen can be skipped. */
  let entered = $state(false)
  const room = $derived(path.match(/^\/(s|tv)\/([a-z]{4})\/?$/i))
  const code = $derived(room?.[2]?.toUpperCase())
  const tv = $derived(room?.[1]?.toLowerCase() === 'tv')

  // A TV is read from the sofa: src/app.css scales everything by this.
  $effect.pre(() => {
    if (tv) document.documentElement.dataset.screen = 'tv'
    else delete document.documentElement.dataset.screen
  })

  let RoomComp = $state.raw<typeof RoomType | null>(null)
  let loadingRoom: Promise<typeof RoomType> | null = null
  function ensureRoom() {
    if (RoomComp) return
    loadingRoom ??= import('./screens/Room.svelte').then((m) => (RoomComp = m.default))
  }
  $effect(() => {
    if (code) ensureRoom()
  })

  function go(to: string, joined = false) {
    if (to.startsWith('/s/')) ensureRoom()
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
  {#if RoomComp}
    {#key path}<RoomComp {code} {tv} {entered} {go} />{/key}
  {/if}
{:else}
  <Home {go} />
{/if}
