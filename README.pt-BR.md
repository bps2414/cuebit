# Cuebit

[English](README.md)

Um quiz feito das suas playlists. Cole uma playlist do YouTube ou do Spotify, ouça um trecho e diga qual é a música. Sozinho, ou numa sala em que cada um traz a própria playlist.

**Jogue: <https://cuebit.pages.dev>**

- 19 modos: clássico, guarda ou arrisca, juntos, duas de uma vez, ao contrário, abafado, só capas, sem opções, sabotagem, sobrevivência e mais.
- Salas de até 12 pessoas por código de 4 letras ou QR code, sem conta. O trecho toca junto em todos os aparelhos, ou só no de quem criou.
- Layout próprio pra celular e pra computador, onde dá pra jogar tudo pelo teclado.
- Celular fraco é detectado e recebe uma tela mais leve, que deixa o processador pra música.

## Rodar

Precisa de Node 24 e pnpm. Sem chaves e sem conta.

```sh
pnpm install
pnpm run types                       # tipos do Worker, uma vez
pnpm run dev:api                     # API na porta 8787
pnpm run dev:web                     # em outro terminal: o site, com proxy pra API
```

Antes de mandar uma mudança, rode `pnpm run check`.

## Colocar o seu no ar

O site roda no Cloudflare Pages e a API num Worker com Durable Objects, os dois no plano grátis. Nome no Pages é único: troque o `name` em `pages/wrangler.jsonc` e use ele abaixo.

```sh
pnpm exec wrangler login
pnpm exec wrangler pages project create <nome> --production-branch main --force   # uma vez; sem --force o wrangler cria um Worker
pnpm run deploy
```

Se o seu login tem mais de uma conta na Cloudflare, coloque `CLOUDFLARE_ACCOUNT_ID=...` num arquivo `.env`, aqui e em `pages/`.

## Mexer

| Quero | Comece por |
|---|---|
| trocar as playlists da tela inicial | `shared/featured.ts` |
| criar ou ajustar um modo | `shared/modes.ts` |
| ler playlists de outro site | `worker/sources/` |
| fazer quiz de filme, jogo, imagem ou outra coisa | [docs/adding-media.md](docs/adding-media.md) (em inglês) |
| entender como funciona | [docs/architecture.md](docs/architecture.md) (em inglês) |
| mandar uma mudança | [CONTRIBUTING.md](CONTRIBUTING.md) (em inglês) |

## De onde vem a música

As playlists são lidas por caminhos não oficiais e sem chave: a API interna do YouTube Music e a página de embed do Spotify (até 100 músicas). Os trechos são as prévias públicas de 30 segundos do Deezer, tocadas direto de lá e nunca guardadas. Qualquer um deles pode mudar sem aviso. Este projeto não tem ligação com YouTube, Spotify ou Deezer.

## Licença

[MIT](LICENSE)
