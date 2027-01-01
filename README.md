# Cuebit

[Português](README.pt-BR.md)

A guessing game made of the things you like. You get a small piece of something and say what it is, alone or in a live room where everybody brings their own taste.

Music is the first kind of media: paste a YouTube or Spotify playlist, hear a clip, name the song. Films and series have a mode where the scene shows up bit by bit and another told only in emojis. Video games have theirs, starting from a detail, and so does anime, with three scenes from the hardest to the easiest. General knowledge has questions with two hints along the way. The rooms, rules, points and hints are there for other media to use too.

**Play it: <https://cuebit.pages.dev>** (the interface is in Portuguese for now)

## Media

| | Status |
|---|---|
| Music | playable |
| Films and series | playable, with [your own pack of scenes](docs/scenes.md) |
| Video games | playable, with the same pack |
| Anime | playable, with the same pack |
| General knowledge | playable, with 120 questions in Portuguese |
| Pictures and whatever else you can guess from a piece | open to ideas |

Want to add one? [docs/adding-media.md](docs/adding-media.md) shows where each part goes.

## What it has

- 25 modes: classic, bank or risk it, co-op, two songs at once, backwards, muffled, covers only, type the name, sabotage, survival and more.
- Rooms of up to 12 people with a 4-letter code or a QR code, and no accounts. Everybody gets the clip at the same moment, or only the host's device plays it.
- Its own layouts for phones and for desktop, where the whole game can be played from the keyboard.
- Weak phones are detected and get a lighter screen, which leaves the processor to the clip.

## Run it

You need Node 24 and pnpm. No keys and no accounts.

```sh
pnpm install
pnpm run types                       # Worker types, once
pnpm run dev:api                     # API on port 8787
pnpm run dev:web                     # in another terminal: the site, proxied to the API
```

Before sending a change, run `pnpm run check`.

## Put your own online

The site runs on Cloudflare Pages and the API on a Worker with Durable Objects, both within the free plan. Pages names are unique, so change `name` in `pages/wrangler.jsonc` and use it below.

```sh
pnpm exec wrangler login
pnpm exec wrangler pages project create <name> --production-branch main --force   # once; without --force wrangler makes a Worker instead
pnpm exec wrangler r2 bucket create cuebit-scenes   # once, for the scenes from films, series, games and anime
pnpm run deploy
```

If your login has more than one Cloudflare account, put `CLOUDFLARE_ACCOUNT_ID=...` in a `.env` file, both here and in `pages/`.

## Change it

| I want to | Start at |
|---|---|
| add another kind of media | [docs/adding-media.md](docs/adding-media.md) |
| choose the scenes from films, series, games and anime | [docs/scenes.md](docs/scenes.md) |
| add or tune a mode | `shared/modes.ts` |
| add or fix a general knowledge question | `worker/quiz/questions.ts` |
| read playlists from another site | `worker/sources/` |
| change the playlists on the home screen | `shared/featured.ts` |
| understand how it works | [docs/architecture.md](docs/architecture.md) |
| send a change | [CONTRIBUTING.md](CONTRIBUTING.md) |

## Where the content comes from

For music, playlists are read through unofficial, keyless paths: YouTube Music's internal API and Spotify's embed page (up to 100 songs). The clips are the public 30-second previews from Deezer, streamed from Deezer and never stored. Any of these can change without notice. This project is not affiliated with YouTube, Spotify or Deezer.

## License

[MIT](LICENSE)
