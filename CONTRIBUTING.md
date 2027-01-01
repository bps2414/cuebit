# Contributing

Issues and pull requests are welcome, in English or Portuguese.

1. Fork, create a branch, and get it running as in the [README](README.md#run-it).
2. Make the change. Keep it to one subject.
3. Run `pnpm run check` (design tokens, types of the site and of the Worker) and play a round in the mode you touched, alone and in a room. Two browser profiles are enough for a room.
4. Open the pull request saying what changes for the player.

Things worth knowing:

- Code and comments are in English, text on the screen in Portuguese. Comments say why, not what.
- The server decides everything: clock, points, right answers. Never send the browser something that gives the answer away before the reveal. `snapshot()` in `worker/room.ts` is where that is guarded.
- Phones come first for performance. No work on every animation frame while music plays: use a CSS or Web Animations animation, and check `lite` in `src/lib/device.svelte.ts` before adding blur.
- Before touching a screen, read [docs/design.md](docs/design.md). Colours, text sizes, corners and shadows come from the tokens in `src/app.css`, and what two screens share is a component.
- Desktop layouts start at 1024 px, through `desktop` in the same file.
- For something large, open an issue first so we can agree on the shape.
