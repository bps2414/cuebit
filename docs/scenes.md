# Films and series

"Que cena é essa?" (`cena`) is the one mode for both: films and series are drawn together. A round has three stages, worth 1000, 700 and 400 points, made of either

- **three pictures** of the same film or series, or
- **one video**, without sound: its first 2 seconds, then 3, then 4. The reveal goes on from where the round stopped, up to second 15, and waits for the scene to end.

The code has no pictures or clips in it. They come from a pack each site uploads to its own bucket.

## Make a pack

You need [ffmpeg](https://ffmpeg.org/download.html). Describe the scenes in `scenes/list.json`, which Git ignores:

```json
[
  {
    "title": "A series",
    "imdb": "tt0000001",
    "episodes": ["1x4", "3x2", "2x7"],
    "wrong": ["Another one", "One more", "And another"],
    "aliases": ["Optional. Other names to hide in the chat."]
  },
  { "title": "A film", "imdb": "tt0000002", "wrong": ["…", "…", "…"] },
  { "title": "From a video", "file": "example.mp4", "start": "0:02", "wrong": ["…", "…", "…"], "explanation": "Optional. Shown on the reveal." }
]
```

| Entry | Where it comes from |
|---|---|
| `imdb` and `episodes` | the picture of each episode on [TVmaze](https://www.tvmaze.com/api), no key. Put the hardest first |
| `imdb` alone | the film's first three pictures without writing on [TMDB](https://developer.themoviedb.org/docs/faq). `pictures` may name three others by their `file_path` |
| `file` | your video in `scenes/`. `start` is where the scene begins. It needs 4 seconds after it, better 8 to 15, so that the reveal has something left to show. It wins over the pictures when both are there |

For films, ask for a free key in your TMDB account settings, under API, and put it in `.env`, which Git ignores too: `TMDB_KEY=...`. Entries that lack a key or a video are skipped, so the list can be written first.

A game has 5 or 10 rounds and never repeats a title, so have at least 10 different ones. When there are enough videos for the whole game it uses only them; until then, pictures are mixed in. Avoid titles and logos on the picture. Then:

```sh
pnpm run scenes             # to the simulated bucket that dev:api uses
pnpm run scenes --remote    # to the real one
```

Pictures are downloaded once and kept in `scenes/.stills`; choosing others in the list brings the new ones. Each run replaces the list of what can be drawn. Files of scenes you removed stay in the bucket, unused.

## Rights

There is no login: whoever opens the site can play the pack and save what they see. Upload only what you may show to the public, and do not commit it.

An API giving you a picture does not give you the rights to it. TVmaze asks for a link back. TMDB is free for non-commercial use, asks for its notice and logo, does not allow changed versions, and limits keeping its content to 6 months. A picture whose file carries the title inside is refused, since it goes out unchanged: name another in `pictures`. The home screen has the notice and the links, under "Créditos das imagens"; the TMDB logo is still to be added before a pack with films goes public.

## How the answer stays hidden

Each game gives every file a random address, `/api/scenes/<room>/<token>`. `sceneKey()` in `worker/quiz/index.ts` only serves the stages that are already out, and only during that round.
