# Refrão

Quiz de música com playlists públicas do YouTube e do Spotify, sozinho ou em sala ao vivo. No ar em <https://refrao.xbryangamerjbb18.workers.dev>.

- `worker/`: API e WebSocket. `Playlist` (um Durable Object por playlist) guarda as faixas e a prévia correspondente no Deezer; `Room` (um por sala) manda no relógio, nas regras e nos pontos.
- `shared/modes.ts`: os modos. Cada um combina uma regra (`rule`) com um jeito de tocar e responder (`twist`).
- `shared/featured.ts`: playlists prontas da tela inicial. Para trocar, edite o id e o nome e publique.
- `src/`: cliente em Svelte 5.

```sh
pnpm install
pnpm run types     # tipos do Worker, uma vez
pnpm run build && pnpm run dev:api   # API na 8787
pnpm run dev:web   # site com proxy para a API
pnpm run check
pnpm run deploy
```

A leitura das playlists usa caminhos não oficiais, sem chave: a API interna do YouTube Music (`worker/youtube.ts`) e a página de embed do Spotify (`worker/spotify.ts`, até 100 faixas). Se um deles mudar, o conserto fica no arquivo correspondente.
