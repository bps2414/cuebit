# Design

One game, three places to play it: a phone in the hand, a desktop, and a TV seen from the sofa. Whoever knows one screen should know them all.

## Principles

1. **The phone is the base.** Desktop and TV change the values of the tokens and the arrangement, never the parts.
2. **One anatomy for every category.** Music and the quizzes are the same screen, `Play.svelte`. Only the clue changes.
3. **The thing to recognise and the answers come first.** Everything else is quieter.
4. **Nothing moves under a finger.** What will arrive later (a hint, an emoji, the next picture) already has its place.
5. **Nothing floats over the content.** What has to stay within reach goes in the `Dock`, which takes its own space. What does float is a message that passes, and the chat of a desktop over the result.
6. **The background is the category.** Its colour comes from `topics.ts` and drifts a little each round, by the number of the round. Never from the song or the film: that would be a clue. Outside a round it comes from the category or from the covers of the playlists.
7. **The background is never cut.** What sits on it uses `--well` and `--lift`, which let its colour through. A solid bar of another colour splits the screen in two.

## Tokens

They live in `src/app.css`, named by what they are for. `scripts/design.mjs`, part of `pnpm run check`, points out values written by hand. An exception says why in a comment: `/* design: the reason */`, or `/* design off: the reason */` and `/* design on */` around a whole stretch. The names of the modes, each in its own style, are one.

| Tokens | What for |
|---|---|
| `--ink`, `--text`, `--soft`, `--line` | The dark, what is read, what supports it, thin separations |
| `--right`, `--wrong` | Only right and wrong, always with an icon too: colour alone does not reach everybody |
| `--well`, `--well-on` | Sunk into the background: answers, side panels |
| `--lift`, `--lift-on` | Raised from it: secondary buttons |
| `--panel`, `--veil`, `--scrim` | Dialogs, the shade behind words over a cover, what a dialog darkens |
| `--type-note` to `--type-hero` | note, support, body, lead (subtitles), ask (the question), gain (points won), clock, hero (the answer, the winner) |
| `--w-text`, `--w-strong`, `--w-bold`, `--w-black` | Reading, emphasis, names and headings, numbers and heroes |
| `--space-1` to `--space-6`, `--pad` | Gaps, and the margin of the screen |
| `--r-s`, `--r-m`, `--r-l`, `--r-full` | Pictures, what is pressed, what holds others, pills |
| `--shadow-text`, `--shadow-float` | Words over pictures, what floats |
| `--quick`, `--show`, `--ease` | The answer to a tap, something arriving |
| `--touch` | 44 px, the least a thumb needs |
| `--z-*` | The order of the layers |

White (`--text`) as a background means one thing: chosen, right, or the main action.

Sizes are in `rem`. That is what makes the TV work.

## Components

| Component | When |
|---|---|
| `Play` | Any round, from the count before it to its reveal. `Round` and `Quiz` only tell it what to show |
| `Intro` | Before a round: what the mode is about, or just which round comes |
| `GameHeader` | The top of a game: way out, round, lives, points, chat, sound |
| `Stage` | The light behind a round, and the cover on the reveal |
| `Clock` | The question and the time to answer it. The bar has marks where the value drops |
| `Choices`, `Choice` | The answers. `Choices` arranges them by the width it gets; without `onpick`, a `Choice` only shows itself |
| `Hints`, `Scene` | Clues of the quizzes |
| `Countdown` | How long until a screen goes on by itself. Every screen that does has one |
| `Outcome` | How it went for whoever holds the device |
| `Board` | The scoreboard, with who got it right |
| `Hits` | The same in two lines, for a phone with more than four players |
| `Crowd` | Who already answered |
| `Dock` | What to do next, at the bottom of a phone. It draws the background again, in the same place, so it hides what scrolls behind without showing an edge. `--dock-shade` darkens it where the screen is darker |
| `Backdrop`, `Light` | The background of everything outside a round, and the drawing of it that the `Dock` shares |
| `Gate` | A screen with one thing to say or to ask: joining, a closed room, no connection |
| `Desk` | Home and lobby on a desktop: what to choose on the left, what is being put together on the right |
| `Shelf`, `ListTile`, `AddList` | The playlists, and the way to bring another |
| `ModePicker`, `SettingsPicker`, `Segmented` | The category and the mode, the settings, and one choice among a few |
| `Chat`, `ChatButton`, `Reactions` | The chat, its way in from the top bar or the `Dock`, and the emojis |
| `Sheet` | A dialog. Comes from the bottom on a phone |
| `Who`, `FitTitle`, `Icon`, `Badge`, `Volume` | A player, a title that fills its line, and the small parts |

Components use `rem`, tokens and container queries, **never a media query about the width**: a TV with 1920 px is not a large desktop. Media queries belong to the screens.

## Time on each screen

Nobody should miss an answer because someone else was in a hurry. The server keeps these times and refuses what comes early.

| Screen | Time | Who can skip it |
|---|---|---|
| Lobby, once everybody is ready | 3 s. Cancelled by "Mudei de ideia" or any change. Starts over when someone leaves | nobody |
| Lobby, before that | no limit | |
| Before the first round | 4 s, once everything has loaded | nobody |
| Question | what the room chose, or until everybody answered | |
| Reveal | 7, 10 or 15 s. 2 s more in Sabotagem and in Guarda ou arrisca in a room, and always enough for the scene to finish | in a room, whoever created it, after 5 s. Alone, at any time |
| End, in a room | 60 s, then the lobby. Whoever is reading the result stays on it | anybody, after 5 s |
| End alone, home, joining | no limit | |

The countdown says what comes next ("Próxima em 6", "Resultado em 6", "Volta pra sala em 40") and is thinner than the time to answer, so nobody takes one for the other. It sits at the bottom, on phones and on the TV.

The reveal comes in order: the answer and the song at once, how it went at 0.4 s, the scoreboard at 0.9 s. Use the class `enter` and `--after`. With reduced motion everything is there from the start.

## Phone

- Checked at 360 × 640 and 390 × 844, and nothing is cut at 320 or on its side. A question never scrolls. A reveal may, behind the `Dock`.
- The question and the answers are anchored to the bottom, near the thumb. The clue takes what is left above them.
- Text fields have at least 16 px, or iOS zooms in.
- `env(safe-area-inset-*)` at the top and at the bottom.

## Desktop

- From 1024 px. Question, picture, bar and answers share the same edges, in one column.
- In a room the scoreboard and the chat are always at the side, whatever the category.
- The whole game works from the keyboard, and the keys are on the screen. The mark on an answer is the key that picks it.

## TV

- `data-screen='tv'` on the root makes one `rem` a fraction of the screen. Everything is drawn as if the TV had 960 × 540 and scaled, so 960 × 540 and 4K look the same. Check the fit once, in 960 × 540.
- While a question is open, only the question, the clue, the answers and who already answered. The scoreboard comes on the reveal.
- The line at the bottom is the one place for what comes next.
- The buttons fade during a game and come back with the mouse, the remote or the keyboard. Turning the sound on never hides.
- It does not scroll. Twelve players fit.

## Words

Informal Portuguese, short, as someone in the room would say it. Say what happens, not how it works. A button says what it does ("Ir agora"), and keeps its name everywhere. No full stop in labels, no capitals for emphasis.

## A new screen

- [ ] Only tokens, and the components above wherever they fit
- [ ] 360 × 640, 390 × 844, 1024 × 768, 1440 × 900 and the TV at 960 × 540
- [ ] One player and twelve, a name with 16 letters, a long title
- [ ] If it goes on by itself, it has a `Countdown` and a row in the table above
- [ ] Keyboard, visible focus, labels for what is only an icon, `aria-live` for what changes alone
- [ ] Nothing that hints at the answer
