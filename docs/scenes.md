# Scenes

"Que cena é essa?" (`cena`) shows a still, then 2 seconds of the scene, then 4, without sound. The code has no clips in it: they come from a pack each site uploads to its own bucket.

## Make a pack

You need [ffmpeg](https://ffmpeg.org/download.html). Put the videos in `scenes/`, which Git ignores, and describe them in `scenes/list.json`:

```json
[
  {
    "file": "example.mp4",
    "start": "0:02",
    "title": "The right answer",
    "wrong": ["Another film", "One more", "And another"],
    "explanation": "Optional. Shown on the reveal.",
    "aliases": ["Optional. Other names to hide in the chat."]
  }
]
```

- `start` is where the scene begins, in seconds or `minutes:seconds`. It needs 4 seconds after it. The still is its first frame.
- Entries whose video is not there yet are skipped, so the list can be written first.
- A game has 5 or 10 rounds and never repeats a title, so have at least 5 different ones, better 20.
- Avoid titles, captions and logos on the picture.

Then:

```sh
pnpm run scenes             # to the simulated bucket that dev:api uses
pnpm run scenes --remote    # to the real one
```

Each run replaces the list of what can be drawn. Files of scenes you removed stay in the bucket, unused.

## Rights

There is no login: whoever opens the site can play the pack and save what they see. Upload only what you may show to the public. Do not commit clips.

## How the answer stays hidden

Each game gives every file a random address, `/api/scenes/<room>/<token>`. `sceneKey()` in `worker/quiz/index.ts` only serves the clues that are already out, and only during that round. The script strips the metadata from the files.
