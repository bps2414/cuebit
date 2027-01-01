# Adding other media

Cuebit started with music and is meant to hold series, films and more. For a question in words, add it to `worker/quiz/questions.ts`. Everything else comes in three sizes of change, from one file to most of the round. Films, series, video games and anime guessed by the picture already have modes, in [scenes.md](scenes.md); by the sound (theme songs, quotes) they are size 2.

## 1. Another place to get songs from

Apple Music, a text file, a radio chart. One new file:

1. Create `worker/sources/<name>.ts` exporting a `Source` (see `types.ts` next to it): `owns`, `parse` and `fetch`. `spotify.ts` is a short example to copy.
2. List it in `worker/sources/index.ts`, before YouTube.
3. Give its ids a prefix, like `spotify-playlist-…`, using 12 to 60 letters, digits, `-` or `_`.
4. In `shared/types.ts`, teach `listLink` and `songLink` to link back to it.
5. Mention it in the placeholder in `src/lib/AddList.svelte`.

The clip still comes from Deezer, matched by title and artist.

## 2. Other things you hear

Series and film themes, quotes, game soundtracks, anime openings, voices. Many soundtracks are already on Deezer, so try size 1 first. When the audio lives somewhere else, you also need a catalogue, which is what `worker/deezer.ts` is today:

| Function | Must give |
|---|---|
| `match(track)` | an id (`dz`), title, artist and cover, or no hit |
| `freshPreview(id)` | an address the browser can fetch, or null when that item has no clip |

- The file must allow cross-origin requests (CORS), because the browser decodes it.
- `dz` is a number, stored in the `tracks` table in `worker/playlist.ts` and carried by `Track` in `worker/room.ts`. With a second catalogue, store which one it came from beside it.
- `cover` may be a full `https:` address; `coverUrl` passes it through.
- `artist` is whatever groups items: the film, the game, the studio. The draw spreads the game across artists and avoids repeating one in the options, so do not leave it empty.
- Clips are taken to be about 30 seconds long. `go()` in `worker/room.ts` and `syncMusic()` in `src/lib/game.svelte.ts` rely on it.

## 3. Things you see

Posters, game screenshots, logos, short videos. If three stages and four options are enough, start from the scenes mode: `shared/quiz.ts` and `worker/quiz/`. To bring pictures into the music modes instead, read on. The rooms, rules, points, hints and options work as they are. What assumes sound is this:

| Where | What to change |
|---|---|
| `Round` in `worker/room.ts` and `PublicRound` in `shared/types.ts` | add the kind of media, such as `media: 'audio' \| 'image' \| 'video'`, next to `preview` |
| `prepare()` in `worker/room.ts` | get the address of the picture instead of a clip |
| `syncMusic()` in `src/lib/game.svelte.ts` | when it is not audio, preload the picture, send `ready`, and play nothing |
| `src/screens/Round.svelte` | show it in `.stage`, which is where the cover appears on the reveal |
| `Twist` and `twistsFor()` in `shared/modes.ts` | visual versions of the twists: blurred, zoomed in, a few seconds only |
| `MODES` | say which modes make sense for each kind; "backwards" does not for a picture |

Two traps:

- **Do not leak the answer.** Players can open the network tab. An address like `/titanic-1997.jpg` gives it away, so serve the picture through the Worker under a neutral name.
- **Check the rights.** The music here is limited to official public previews. Look for an equivalent, such as an API whose terms allow this use.

A good first pull request is `media: 'image'` with one mode and one small source, before generalising anything.
