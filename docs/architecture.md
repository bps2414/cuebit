# How it works

This describes the game as it is today, with music as its only kind of media. [adding-media.md](adding-media.md) shows which parts change for the others.

```
browser (src/)  --HTTP-->  Pages (pages/)  -->  Worker (worker/index.ts)  -->  Playlist object, one per playlist
       |                                                                    -->  Room object, one per room
       +------------- WebSocket, same way ------------------------------------------^
       +------------- clips and covers, straight from Deezer
```

| Folder | What is in it |
|---|---|
| `shared/` | Types, modes and messages used by both sides |
| `worker/sources/` | Where playlists come from: one file per site |
| `worker/deezer.ts` | The catalogue: finds a clip for a song, refreshes its link, judges typed answers |
| `worker/playlist.ts` | `Playlist`: keeps the tracks of one playlist and their matches |
| `worker/room.ts` | `Room`: rules, clock, points |
| `src/` | The site, in Svelte 5 |
| `pages/` | Puts the site online and passes `/api` on to the Worker |

## From a link to a clip

1. `POST /api/playlists` hands the link to `parseLink`, which asks each source in turn.
2. The `Playlist` object with that id fetches the tracks and saves them. It reads the source again after 6 hours.
3. `match()` looks each track up on Deezer, 24 at a time because the free plan limits outside requests per call. An alarm continues with the rest.
4. Deezer links expire in about 15 minutes, so `freshPreview()` asks for a new one right before each round.

## A game

`build()` draws the whole game at the start. Then each round goes through these phases:

`lobby` → `load` → `play` → `reveal` → `load` … → `end`

- **lobby**: in a room, once everybody is ready the server counts 3 seconds and starts. Any change, or someone who is no longer ready, cancels the count.
- **load**: the server sends the link and waits until everybody has decoded the clip, or 8 seconds. Before the first round there are 4 more seconds to read what the mode is about.
- **play**: `startAt` and `endsAt` are in server time. Each browser works out its offset with a few pings and starts the clip at the right spot, even when it arrives late.
- **reveal**: points are given and the next clip starts loading. It lasts as long as the room chose, and whoever created the room can only cut it short after 5 seconds.
- **end**: a room goes back to the lobby by itself after 60 seconds. Whoever is still reading the result keeps it.

`until` in the `Snapshot` is when the phase ends and `since` is when its countdown began, both in server time, so every screen shows the same one. `since` is 0 when there is nothing to show: a limit for loading, for example. The table of times is in [design.md](design.md#time-on-each-screen).

After each change the server sends everybody a full `Snapshot`, so reconnecting needs nothing special. Rooms are deleted after a day without anyone.

What keeps the screens in step, in `src/lib/game.svelte.ts`:

- snapshots carry a version, and an older one never replaces a newer one;
- taps go through `act()`: the result shows at once, the message is numbered, and the server says in `ack` which ones it dealt with. What was not dealt with is sent again after a reconnection;
- when the time of a phase is over and no news came, the browser asks with `sync`, which also moves the game on if the alarm is late.

Only a close with code 1000 means leaving. Any other is a phone that slept or lost its signal: the seat and the `ready` are kept, and the start of the game waits for them for a minute. Alone, the game stops while the page is hidden.

## Points and draw

`shared/score.ts` has the value of an answer along the round. The phone shows it and the server pays by it. Each answer says when it was given by the player's own clock, and the server accepts up to 1.2 s of difference for a slow connection.

What keeps it fair, for whoever changes it:

- **The order does not count.** Two players with the same right answers, as quick as each other, end level. A streak is shown and praised, never paid.
- **Knowing beats being quick.** The slowest right answer keeps 80% of the value on "Um pouco" and 50% on "Muito".
- **A bet costs what it would add** (`stakeOf`), so it only pays for who is right more than half the time. The score may go below zero, or betting with nothing to lose would be free.
- **A hint halves everything**: the value, the stake and the share of a robbery. It is worth the same as the guess it makes easier.
- **A clue costs only after there was time to use it**: in the quizzes the value drops 1 s after each one (`clueValueAt` in `shared/quiz.ts`).
- **The connection does not decide.** In Primeiro leva the round stays open 0.6 s after the first right answer arrives, and goes to whoever answered first by the clock.
- **Half a pair is worth a quarter.** Knowing one song and guessing the other pays half, on average.

When points change, give the solo records a new key in `updateRecord`, or the old ones can never be beaten.

`picker()` in `worker/room.ts` draws songs nobody in the room has heard, then the half heard the longest ago. Songs are known by title and artist, so the same one in two playlists counts once.

## Modes

A mode in `shared/modes.ts` is a **rule** (how points work, handled in `reveal()` and `pick()` in `worker/room.ts`) plus a **twist** (how the clip sounds and what is asked). A mode that combines existing ones needs only an entry in that file, and optionally a style for its name in `src/lib/ModePicker.svelte`.

## Sound

`src/lib/audio.ts` uses Web Audio, since speed, reversing and muffling need it. What keeps weak phones playing:

- a long output buffer, whose delay is discounted when a clip starts;
- clips are decoded and reversed before the round, and dropped from memory when it is over;
- `revive()` notices an audio clock that froze and replaces the context;
- `lite` turns off blurs and the pulse when the device is slow.

The scene rounds have a soundtrack; the song modes never do. `src/lib/score.ts` has it as notes and renders each piece into a buffer with oscillators, so there is no audio file and no license to look after. A round is six bars of 2.5 seconds: every clue brings in more instruments, which only works while a clue lasts 5 seconds. General knowledge takes 7.5 (`step` in `shared/modes.ts`), and its rounds have nine bars. Any other length needs a change in `round()`. `syncScore()` picks the piece and starts it where the round is by now. Only the host's device plays it, unless someone turns on theirs.
