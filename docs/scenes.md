# Films, series, video games and anime

Films and series have two modes and are drawn together in both. In "Que cena é essa?" (`cena`) you guess from the picture. A round has three stages, worth 1000, 700 and 400 points, made of either

- **three pictures** of the same film or series, or
- **one video**, without sound: its first 2 seconds, then 3, then 4. The reveal goes on from where the round stopped, up to second 15, and waits for the scene to end.

In "Decifre os emojis" (`emojis`) each stage adds emojis to the ones already there, for the same points, and the reveal shows the poster. It only draws entries that have `emojis`.

"Que jogo é esse?" (`jogo`) is the one mode for video games. It has the same stages and points, but shows **one screenshot**: a detail of it, then what is around, then all of it.

"Que anime é esse?" (`anime`) is the one mode for anime. It works like `cena`, with three pictures of the same anime.

All modes share the pack, and each only draws its own entries: a game or an anime never comes up among films and series, not even in the emoji mode. Keep them out of each other's `wrong` too, since nothing checks that.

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
    "emojis": ["🎻", "🖤👧", "🏫✋"],
    "aliases": ["Optional. Other names to hide in the chat."]
  },
  { "title": "A film", "imdb": "tt0000002", "wrong": ["…", "…", "…"] },
  { "title": "An anime", "anime": true, "tvmaze": 1, "episodes": ["1x9", "1x3", "1x5"], "wrong": ["…", "…", "…"] },
  { "title": "A game", "shot": "sc0000", "focus": [62, 40], "wrong": ["…", "…", "…"] },
  { "title": "From a video", "file": "example.mp4", "start": "0:02", "wrong": ["…", "…", "…"], "explanation": "Optional. Shown on the reveal." }
]
```

| Entry | Where it comes from |
|---|---|
| `imdb` and `episodes` | the picture of each episode on [TVmaze](https://www.tvmaze.com/api), no key. Put the hardest first |
| `imdb` alone | the film's first three pictures without writing on [TMDB](https://developer.themoviedb.org/docs/faq). `pictures` may name three others by their `file_path` |
| `anime` | an anime: `true`, with its pictures from `episodes` like a series. Count sequels as one title, so that none is a wrong answer to another |
| `tvmaze` | instead of `imdb`, for what TVmaze lists without an IMDb number: the number in the show's address there |
| `shot` and `focus` | a video game: a screenshot on [IGDB](https://api-docs.igdb.com/), and where its detail is, in percent from the left and from the top. `zoom` is optional: how much of the width the detail takes, 20 if you leave it out |
| `file` | your video in `scenes/`. `start` is where the scene begins. It needs 4 seconds after it, better 8 to 15, so that the reveal has something left to show. It wins over the pictures when both are there |

`emojis` is optional, and only for films and series: what each of the three stages adds, from the hardest to the most obvious. All of them together must rule out the three titles in `wrong`. A phone fits two lines of five. Flags of countries are refused, since Windows does not draw them. The poster comes by itself, with `imdb`, from the same place as the pictures; without one, the reveal shows the last picture.

For films, ask for a free key in your TMDB account settings, under API, and put it in `.env`, which Git ignores too: `TMDB_KEY=...`. Entries that lack a key or a video are skipped, so the list can be written first.

For video games, `pnpm run shots hollow-knight stardew-valley` downloads what IGDB has into `scenes/.shots/<game>/`, to choose from. The names are the last part of the game's address on igdb.com, and the name of each file is its `shot`. Only this step needs keys: register an application of the "confidential" kind at [dev.twitch.tv/console/apps](https://dev.twitch.tv/console/apps), with two-factor authentication on, and put `TWITCH_ID=...` and `TWITCH_SECRET=...` in `.env`. Many screenshots carry the game's logo in a corner; pick one without it.

A match has 5 or 10 rounds and never repeats a title, so have at least 10 different ones for each mode. When there are enough videos for the whole game it uses only them; until then, pictures are mixed in. Avoid titles and logos on the picture. Then:

```sh
pnpm run scenes             # to the simulated bucket that dev:api uses
pnpm run scenes --remote    # to the real one
```

Pictures are downloaded once and kept in `scenes/.stills`; choosing others in the list brings the new ones. Each run replaces the list of what can be drawn. Files of scenes you removed stay in the bucket, unused.

## Rights

There is no login: whoever opens the site can play the pack and save what they see. Upload only what you may show to the public, and do not commit it.

An API giving you a picture does not give you the rights to it. TVmaze asks for a link back. TMDB is free for non-commercial use, asks for its notice and logo, does not allow changed versions, and limits keeping its content to 6 months. A picture whose file carries the title inside is refused, since it goes out unchanged: name another in `pictures`. IGDB is free for non-commercial use and allows keeping copies; the screenshots still belong to the studios. The home screen has the notice and the links, under "Créditos das imagens"; the TMDB logo is still to be added before a pack with films goes public.

## How the answer stays hidden

Each game gives every file a random address, `/api/scenes/<room>/<token>`. `sceneKey()` in `worker/quiz/index.ts` only serves the stages that are already out, and only during that round. Files marked `late`, such as the poster, wait for the reveal.
