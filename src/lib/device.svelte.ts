import { MediaQuery } from 'svelte/reactivity'

/** Room for a sidebar: these screens get their own layout instead of a stretched phone one. */
export const desktop = new MediaQuery('(min-width: 1024px)', false)

const hints = navigator as { deviceMemory?: number; hardwareConcurrency?: number }
let weak = $state((hints.deviceMemory ?? 8) <= 3 || (hints.hardwareConcurrency ?? 8) <= 4)

/** Weak phones drop the blurs and the pulse, which fight the music for the processor. */
export const lite = {
  get on() {
    return weak
  },
}

let frames = 0
let since = 0
let last = 0
/** Fed with every animation frame of a round: a device that cannot keep 40 a second turns lite for good. */
export function measure(now: number) {
  if (weak) return
  // A pause means the tab was in the background, not that the device is slow.
  if (now - last > 500) {
    frames = 0
    since = now
  }
  last = now
  if (++frames < 90) return
  if (now - since > 90 * 25) weak = true
  frames = 0
  since = now
}
$effect.root(() => {
  $effect(() => {
    document.documentElement.classList.toggle('lite', weak)
  })
})
