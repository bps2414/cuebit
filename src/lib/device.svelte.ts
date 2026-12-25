import { MediaQuery } from 'svelte/reactivity'

/** Room for a sidebar: these screens get their own layout instead of a stretched phone one. */
export const desktop = new MediaQuery('(min-width: 1024px)', false)

const hints = navigator as { deviceMemory?: number; hardwareConcurrency?: number }
/**
 * Used only for non-visual tuning (e.g. FFT polling cadence) now that visuals run on compositor-only paths
 * without degrading image or animation quality on weak phones.
 */
export const lite = {
  on: (hints.deviceMemory ?? 8) <= 4 || (hints.hardwareConcurrency ?? 8) <= 4,
}
