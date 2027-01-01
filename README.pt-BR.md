# Cuebit

[English](README.md)

Um jogo de adivinhar feito das coisas que você curte. Você recebe um pedaço de alguma coisa e diz o que é, sozinho ou numa sala ao vivo em que cada um traz o próprio gosto.

Música é a primeira mídia: cole uma playlist do YouTube ou do Spotify, ouça um trecho e diga qual é. Filmes e séries têm um modo próprio, em que a cena aparece aos poucos, e outro contado só com emojis. Jogos também têm o deles, começando por um detalhe, e animes também, com três cenas da mais difícil pra mais fácil. Conhecimento geral tem perguntas com duas dicas pelo caminho. As salas, regras, pontos e dicas estão aí pra outras mídias usarem também.

**Jogue: <https://cuebit.pages.dev>**

## Mídias

| | Situação |
|---|---|
| Música | dá pra jogar |
| Filmes e séries | dá pra jogar, com o [seu pacote de cenas](docs/scenes.md) |
| Jogos | dá pra jogar, com o mesmo pacote |
| Anime | dá pra jogar, com o mesmo pacote |
| Conhecimento geral | dá pra jogar, com 120 perguntas |
| Imagens e o que mais der pra adivinhar por um pedaço | aberto a ideias |

Quer adicionar uma? O [docs/adding-media.md](docs/adding-media.md) (em inglês) mostra onde entra cada parte.

## O que tem

- 25 modos: clássico, guarda ou arrisca, juntos, duas de uma vez, ao contrário, abafado, só capas, sem opções, sabotagem, sobrevivência e mais.
- Salas de até 12 pessoas por código de 4 letras ou QR code, sem conta. O trecho chega junto pra todo mundo, ou toca só no aparelho de quem criou.
- Layout próprio pra celular e pra computador, onde dá pra jogar tudo pelo teclado.
- Celular fraco é detectado e recebe uma tela mais leve, que deixa o processador pro trecho.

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
pnpm exec wrangler r2 bucket create cuebit-scenes   # uma vez, pras cenas de filmes, séries, jogos e animes
pnpm run deploy
```

Se o seu login tem mais de uma conta na Cloudflare, coloque `CLOUDFLARE_ACCOUNT_ID=...` num arquivo `.env`, aqui e em `pages/`.

## Mexer

| Quero | Comece por |
|---|---|
| adicionar outra mídia | [docs/adding-media.md](docs/adding-media.md) (em inglês) |
| escolher as cenas de filmes, séries, jogos e animes | [docs/scenes.md](docs/scenes.md) (em inglês) |
| criar ou ajustar um modo | `shared/modes.ts` |
| adicionar ou corrigir uma pergunta de conhecimento geral | `worker/quiz/questions.ts` |
| ler playlists de outro site | `worker/sources/` |
| trocar as playlists da tela inicial | `shared/featured.ts` |
| entender como funciona | [docs/architecture.md](docs/architecture.md) (em inglês) |
| mandar uma mudança | [CONTRIBUTING.md](CONTRIBUTING.md) (em inglês) |

## De onde vem o conteúdo

Na música, as playlists são lidas por caminhos não oficiais e sem chave: a API interna do YouTube Music e a página de embed do Spotify (até 100 músicas). Os trechos são as prévias públicas de 30 segundos do Deezer, tocadas direto de lá e nunca guardadas. Qualquer um deles pode mudar sem aviso. Este projeto não tem ligação com YouTube, Spotify ou Deezer.

## Licença

[MIT](LICENSE)
