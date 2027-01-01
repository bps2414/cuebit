<script lang="ts" module>
  const PATHS = {
    check: 'M5 12.5l4.5 4.5L19 7.5',
    x: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
    plus: 'M12 5v14M5 12h14',
    back: 'M14.5 5.5L8 12l6.5 6.5',
    next: 'M9.5 5.5L16 12l-6.5 6.5',
    people: 'M9 11a3.2 3.2 0 100-6.4A3.2 3.2 0 009 11zM3 19c.4-3.2 2.9-5 6-5s5.6 1.8 6 5M16 5a3 3 0 010 5.800M17.5 14.300c2 .6 3.3 2.2 3.5 4.7',
    share: 'M12 15V4M8 7.500L12 3.800l4 3.700M6 12v6.500h12V12',
    tv: 'M4 4.5h16a1.5 1.5 0 011.5 1.5v10a1.5 1.5 0 01-1.5 1.5H4A1.5 1.5 0 012.5 16V6A1.5 1.5 0 014 4.5zM8 20.5h8',
    expand: 'M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15',
    shrink: 'M9 4.5V9H4.5M19.5 9H15V4.5M15 19.5V15h4.5M4.5 15H9v4.5',
    sound: 'M4.5 9.500v5H8l4.5 3.800V5.700L8 9.500zM16 9.200c1.5 1.6 1.5 4 0 5.600M18.6 6.800c2.8 3 2.8 7.4 0 10.4',
    mute: 'M4.5 9.500v5H8l4.5 3.800V5.700L8 9.500zM16.5 9.800l4.4 4.400M20.9 9.800l-4.4 4.4',
    heart: 'M12 19.500S4.5 15 4.5 9.500A4 4 0 0112 7.600a4 4 0 017.5 1.900C19.5 15 12 19.5 12 19.500z',
    out: 'M13 5h6v6M19 5l-8.5 8.500M10 6H5v13h13v-5',
    chat: 'M4.5 12c0-4.1 3.4-7.2 7.5-7.2s7.5 3.1 7.5 7.2-3.4 7.2-7.5 7.2c-1.2 0-2.4-.3-3.4-.8L4.5 19.5l1.1-3.6C4.9 14.8 4.5 13.4 4.5 12z',
    send: 'M4.5 12h14.5M13.5 6.5L19 12l-5.5 5.5',
  }
  export type IconName = keyof typeof PATHS
</script>

<script lang="ts">
  /** `size` is in pixels at the usual text size; a TV scales it along with everything else. */
  let { name, size = 22, fill = false }: { name: IconName; size?: number; fill?: boolean } = $props()
</script>

<svg
  width="{size / 16}rem"
  height="{size / 16}rem"
  viewBox="0 0 24 24"
  fill={fill ? 'currentColor' : 'none'}
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"><path d={PATHS[name]} /></svg
>
