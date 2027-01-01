/**
 * Finds colours, text sizes, weights, corners and shadows written by hand instead of with the tokens of src/app.css.
 * Part of `pnpm run check`. The rules are in docs/design.md.
 *
 * Something that has to be written by hand says why, on its own line or on the one above: / * design: the reason * /
 */
import { globSync, readFileSync } from 'node:fs'

/** Screens still to be moved over to the tokens. This list only gets shorter. */
const PENDING = new Set([
  'src/lib/Chat.svelte',
  'src/lib/ListTile.svelte',
  'src/lib/ModePicker.svelte',
  'src/lib/Segmented.svelte',
  'src/lib/SettingsPicker.svelte',
  'src/lib/Sheet.svelte',
  'src/lib/Volume.svelte',
  'src/screens/End.svelte',
  'src/screens/Home.svelte',
  'src/screens/Lobby.svelte',
  'src/screens/Room.svelte',
])

const COLOUR = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\(/i
const RULES = [
  [/^(?:color|background(?:-color|-image)?|border(?:-\w+)*|outline(?:-color)?|fill|stroke|caret-color)$/, (v) => !COLOUR.test(v) || v.includes('var(--hue)'), 'a colour'],
  [/^font-size$/, (v) => /^(?:var\(--type-[\w-]+\)|inherit|[\d.]+em)$/.test(v), 'a text size'],
  [/^font-weight$/, (v) => /^(?:var\(--w-\w+\)|inherit)$/.test(v), 'a weight'],
  [/^border(?:-\w+)*-radius$/, (v) => v.split(/\s+/).every((x) => /^(?:var\(--r-\w+\)|0|50%|inherit)$/.test(x)), 'a corner'],
  [/^(?:box|text)-shadow$/, (v) => /^(?:var\(--shadow-\w+\)|none)$/.test(v), 'a shadow'],
]

const found = []
const clean = new Set(PENDING)
for (const path of globSync('src/**/*.{svelte,css}').sort()) {
  const file = path.replaceAll('\\', '/')
  const text = readFileSync(path, 'utf8').replaceAll('\r\n', '\n')
  const css = file.endsWith('.css') ? [0, text.length] : [text.indexOf('<style'), text.lastIndexOf('</style>')]
  if (css[0] < 0) continue
  const first = text.slice(0, css[0]).split('\n').length
  const lines = text.slice(...css).split('\n')
  for (const [i, line] of lines.entries()) {
    if (/design:/.test(line) || /design:/.test(lines[i - 1] ?? '')) continue
    // Tokens are where the values live: a custom property never matches these names.
    for (const [, prop, value] of line.matchAll(/(?<![\w-])([a-z][\w-]*)\s*:\s*([^;{}]+?)\s*(?:;|\}|$)/g)) {
      const rule = RULES.find(([name]) => name.test(prop))
      if (!rule || rule[1](value.replace(/\s*!important$/, ''))) continue
      clean.delete(file)
      if (!PENDING.has(file)) found.push(`${file}:${first + i}  ${prop}: ${value}  (${rule[2]} written by hand)`)
    }
  }
}
for (const file of clean) found.push(`${file} is done: take it off PENDING in scripts/design.mjs`)
if (found.length) {
  console.error(`${found.join('\n')}\n\nUse the tokens of src/app.css. See docs/design.md.`)
  process.exit(1)
}
console.log(`Design: no value written by hand${PENDING.size ? `, ${PENDING.size} files still to be moved over` : ''}.`)
