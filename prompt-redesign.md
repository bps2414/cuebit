# Redesign do Cuebit: um padrão só para celular, desktop e TV

O Cuebit é um jogo de adivinhação (música, filmes e séries, jogos, anime, conhecimento geral), solo ou em sala com até 12 pessoas. É feito em Svelte 5 + Vite, sem biblioteca de UI, com um Worker da Cloudflare atrás. As telas foram criadas em momentos diferentes e hoje parecem de jogos diferentes. Quero que você crie o padrão de design do projeto e refaça todas as telas em cima dele.

**Resultado esperado:** quem joga uma rodada de música e depois uma de filmes sente que está no mesmo jogo, no celular, no desktop ou na TV. E quem criar a próxima tela tem uma regra escrita para seguir, em vez de inventar outra.

Prioridade: celular primeiro, TV em seguida, desktop sem perder nada do que já faz.

## Antes de editar qualquer coisa

Confira se o repositório tem as duas partes abaixo. Até 01/01/2027 cada uma estava só de um lado: o modo TV foi publicado em produção sem ir para o Git, e Conhecimento geral estava no `main` sem ter sido publicado.

- **Modo TV:** `grep -rn tvAudio src worker shared` precisa ter resultado.
- **Conhecimento geral:** `geral` precisa existir em `shared/modes.ts`.

Se faltar alguma, pare e me avise. Não recrie o modo TV a partir do site publicado: o código original mexe em Lobby, Room, SettingsPicker, Icon e no Worker, e refazer essas telas sem ele criaria um conflito enorme.

Depois leia `CONTRIBUTING.md`, `docs/architecture.md`, `src/app.css`, tudo em `src/screens/` e os componentes de `src/lib/`. Rode o projeto e olhe cada tela funcionando antes de decidir o visual.

## O que está divergindo

Medi e joguei as versões atuais. Use isto como ponto de partida e confirme no código.

### A causa

`src/app.css` só tem variáveis de cor, uma curva de animação e um espaçamento. O resto é escrito à mão em cada componente: 41 declarações diferentes de `font-size`, 17 pesos de fonte, 17 raios em px, 8 sombras, 34 valores de `gap`, 23 pretos e 15 brancos translúcidos. Os cortes de largura também variam (540, 700, 720, 1023/1024 e 1200 px).

### A pior divergência: `Round.svelte` (música) e `Quiz.svelte` (o resto)

São a mesma tela, pergunta, tempo, opções e revelação, desenhada duas vezes:

| | Música | Filmes, jogos, anime, geral |
|---|---|---|
| Sair | ícone X; em sala abre um diálogo | seta ‹; sai direto, e "Lobby" é um link sublinhado no topo |
| Topo | "1 de 5" e "0" | categoria, rodada, nome do modo e "0 pts" |
| Tempo | número enorme e barra branca | número pequeno dentro de uma faixa escura, barra na cor da categoria |
| Posição no celular | conteúdo embaixo, perto do polegar, à esquerda | conteúdo no alto, centralizado, metade de baixo vazia |
| Opções | fundo escuro, sem borda | fundo claro, com borda e letra A–D |
| Teclado | números 1–4 visíveis, atalhos explicados, Enter avança | mostra A–D mas responde a 1–4, não explica nada, Enter não avança |
| Depois de responder | a opção fica marcada em branco | as opções somem e viram uma frase |
| Revelação | título gigante, pontos grandes, botão "Próxima" | título pequeno, pontos em texto comum, botão "Próxima rodada" |
| Placar na revelação | lista com acerto, ganho e total | nomes em linha, só com o ganho |
| Chat no celular | ícone no topo | botão flutuante |
| Chat no desktop | coluna lateral com placar | botão flutuante, sem placar |
| Cor de fundo | muda a cada rodada | fixa por categoria |

### Nas outras telas

- **Fim de jogo:** no celular o botão flutuante do chat cobre o conteúdo. "As músicas" usa ✓ e ✕; "As respostas" usa "+0 pts". Não há cabeçalho como nas outras telas.
- **Início e sala no desktop:** as configurações da partida ficam na coluna da direita no início e na coluna principal na sala. Nas categorias sem playlist, mais de metade da tela fica vazia.
- **Sala no desktop (versão publicada):** o código quebra em duas linhas ("HCD / N").
- **Seletor de modo:** em categoria de modo único, o nome aparece duas vezes seguidas (três no desktop).
- **Chat, diálogo e painéis:** três fundos opacos quase iguais e raios diferentes.
- **Contador de mensagens:** o mesmo selo é escrito três vezes, em Lobby, Room e Round.

### No tempo das telas

- A revelação já dura 4, 7 ou 12 segundos (`pause`, padrão 7) e a música continua tocando nesse tempo. Só que **nenhuma tela mostra quanto falta**: o servidor manda `answer.until` e a interface não usa. A próxima rodada chega de surpresa.
- Em sala, quem criou pode tocar em "Próxima" no primeiro instante e cortar a revelação de todo mundo.
- Quando o último jogador concorda, a partida começa na hora, sem aviso.
- O fim de jogo fica parado até alguém agir, e a TV também.

### Na TV

A rota é `/tv/CÓDIGO`. Ela mostra a partida, as pessoas jogam pelo celular. A estrutura funciona, mas o desenho é um terceiro estilo:

- A pergunta é pequena e sobra muito espaço vazio em volta. A tela não aproveita o tamanho que tem.
- O tempo é só um "13s", sem barra, e os pontos que a resposta vale no momento não aparecem.
- "Tela cheia" e "Sair da TV" disputam o topo com a partida o tempo todo, e seus ícones têm tamanho fixo em px: ficam minúsculos em 1920 × 1080.
- No fim, o nome de quem venceu aparece menor do que o código da sala no início. Falta o momento de comemoração.
- Pelo código publicado, a TV desenha o texto das pistas no tamanho dos emojis quando a pista não tem imagem. Com Conhecimento geral, as dicas sairiam gigantes. Confirme e trate.

## Direção

Evolua a identidade que já existe, não troque por outra. O que faz o Cuebit ser o Cuebit e deve continuar:

- a fonte Archivo Variable, com largura e peso extremos nos títulos (`FitTitle`);
- fundo escuro tomado por cor, e a capa do álbum ocupando a tela na revelação;
- ação principal em pílula branca;
- uma cor por categoria (`src/lib/topics.ts`);
- os nomes dos modos de música escritos do jeito que cada modo se joga (`ModePicker.svelte`).

O melhor de cada lado já existe: a hierarquia forte e a zona do polegar vêm da música; o contexto no topo e os pontos em jogo vêm do quiz. Junte os dois. Evite o visual genérico de painel: grade de cartões iguais, borda em tudo, brilho e degradê sem função.

## O que entregar

### 1. A regra de design

- **`docs/design.md`**, em inglês como os outros guias técnicos. Curto e prático: princípios, tokens com o papel de cada um, componentes e quando usar, anatomia de cada tela, regras de celular, desktop e TV, textos da interface, e uma lista de verificação para tela nova. Explique o porquê das regras que não forem óbvias.
- **Tokens em `src/app.css`**, com nome pelo papel e não pelo valor: texto, espaço, raio, superfície, sombra, movimento, camadas (`z-index`) e cor. Poucos: cerca de 8 tamanhos de texto, 4 pesos, 4 raios, 3 superfícies e 2 sombras. Se precisar de mais, justifique no guia.
- **Os mesmos papéis nos três contextos.** Celular é a base; desktop e TV só mudam os valores dos tokens e a disposição. A TV não deve ter uma escala própria paralela.
- **`CLAUDE.md`** na raiz, com poucas linhas, mandando ler `docs/design.md` antes de mexer em tela. Acrescente o mesmo aviso no `CONTRIBUTING.md`.
- **Uma verificação automática** em `scripts/`, sem dependência nova e chamada pelo `pnpm run check`, que acuse cor, tamanho de fonte, peso, raio e sombra escritos à mão fora dos tokens. Permita exceções com um comentário que diga o motivo (os nomes dos modos são uma).

### 2. Componentes compartilhados

Extraia o que se repete e use em todas as telas. No mínimo: cabeçalho da partida, tempo, opção de resposta, contagem até a próxima tela, resultado da rodada, placar, quem já respondeu, barra de ação fixa, painel/diálogo, botão e contador do chat. `Round` e `Quiz` devem usar as mesmas peças; o que muda entre eles é a pista (som, capa, letra, cena, emojis, texto com dicas). Compartilhe com a TV o que fizer sentido, sem levar para lá botões que ninguém vai tocar.

### 3. Todas as telas

Início, entrada na sala (e seus estados: fechada, sem conexão, solo, carregando), sala de espera, rodada, revelação, fim de jogo, chat e TV em todas as fases.

**Celular (base: 360 × 640 e 390 × 844)**
- A rodada inteira cabe sem rolar: pergunta, pista, tempo e todas as opções. Vale para 360 × 640 com imagem e quatro opções. Modos com seis opções podem compactar.
- Ações principais na metade de baixo, alvos de toque de pelo menos 44 px, respeito às áreas seguras do aparelho.
- Nada flutuando por cima do conteúdo. Nada pula de lugar quando chega uma dica, um emoji ou uma resposta.

**TV (1920 × 1080, 1280 × 720 e 960 × 540)**
- Feita para ser lida a 3 metros. Pergunta, tempo e opções dominam; o placar apoia.
- Mantenha a margem de segurança nas bordas. Não dependa de rolagem nem de toque. O que for clicável funciona com controle remoto e tem foco bem visível.
- Controles discretos enquanto a partida corre.
- Funciona com 1 e com 12 jogadores, e continua aceitando tela em pé.
- Revelação e fim de jogo são os momentos de espetáculo da sala: trate como tal.

**Desktop (a partir de 1024 px)**
- Mantém layout próprio e o jogo inteiro pelo teclado, agora igual em todas as categorias, com os atalhos visíveis. A marca na opção deve ser a tecla que responde.
- Placar e chat na lateral em todas as categorias quando for sala.
- Preencha bem a tela nas categorias sem playlist.

### 4. Tempo em cada tela

Toda tela que passa sozinha precisa durar o bastante para a sala inteira entender o que aconteceu, e mostrar quanto falta. Depois de uma rodada, as pessoas precisam conseguir, nesta ordem: ver qual era a resposta, ouvir a continuação da música (ou ver a cena continuar) e ver quem acertou e quem errou.

| Tela | Tempo | Quem pode adiantar |
|---|---|---|
| Lobby, quando todos concordam | contagem de 3 s, cancelada se alguém tocar em "Mudei de ideia" ou mudar algo; se alguém sair, recomeça com quem ficou | ninguém |
| Lobby, antes disso | sem limite: a partida não começa sem o acordo de todos | não se aplica |
| Antes da primeira rodada | 4 s para ler o modo, em todas as categorias, contando a partir de tudo carregado | ninguém |
| Carregando | os limites que já existem no servidor | não se aplica |
| Pergunta | o tempo já configurado; continua acabando antes se todos responderem | não se aplica |
| Revelação | 7, 10 ou 15 s, padrão 10 | em sala, quem criou, só depois de 5 s; no solo, a qualquer momento |
| Fim de jogo em sala | 60 s e a sala volta ao lobby | qualquer pessoa, depois de 5 s |
| Fim de jogo solo, início e entrada na sala | sem limite | não se aplica |

Como isso funciona:

- **O servidor manda no tempo.** O mínimo de 5 s vale lá também, não só no botão desabilitado. Mande no `Snapshot` o que a tela precisar para contar. Todos os aparelhos e a TV mostram a mesma contagem, inclusive quem reconecta no meio.
- **A contagem aparece em toda tela com limite**, sempre no mesmo lugar e com a mesma peça, mais discreta que o tempo da pergunta para ninguém confundir as duas. Diga o que vem: "Próxima em 6", "Resultado em 6", "Voltando pra sala em 40". Use uma animação CSS, sem trabalho por quadro.
- **A revelação é montada em ordem:** resposta e som primeiro, depois quem acertou e quem errou, depois o placar. Tudo legível em até 2 s, para sobrar tempo de ver. Com `prefers-reduced-motion`, tudo aparece junto.
- **Quem acertou e quem errou aparece em todas as categorias**, no celular, no desktop e na TV, com ícone além da cor e cabendo 12 jogadores.
- **O som da revelação dura até a próxima rodada** e sai com um fade curto, sem corte seco. O trecho do Deezer tem 30 s: `go()` em `worker/room.ts` já reserva a pausa ao escolher o começo. Mantenha essa conta com os tempos novos e, quando a pergunta for longa e não sobrar trecho, recomece do início dele.
- **Preserve os tempos extras que já existem:** 2 s a mais na Sabotagem e no Guarda ou arrisca em sala, e o necessário para a cena terminar quando ela for maior que a pausa.
- **No fim de jogo, ninguém é interrompido.** Quando os 60 s acabam, a TV e a sala voltam ao lobby, mas quem está lendo as respostas no próprio aparelho continua nelas até tocar em "Voltar pra sala". A revisão do último resultado já existe em `Room.svelte`.
- **Aparelhos com a configuração antiga salva** (pausa de 4 ou 12 s) devem cair no padrão novo, no aparelho e no servidor, sem deixar o seletor vazio.

Ponha essa tabela em `docs/design.md` e atualize as fases em `docs/architecture.md`.

## O que não pode mudar

- Regras, pontos, protocolo e Worker, **com uma exceção: o que a seção "Tempo em cada tela" pede**. O resto é trabalho de interface. Se algum ajuste visual exigir outro dado novo do servidor, me pergunte antes.
- **Nada pode entregar a resposta antes da revelação.** Na rodada de música, nenhuma capa do álbum certo aparece no fundo, nem borrada, e a cor do fundo não pode ter relação com a música.
- Desempenho em celular fraco: sem trabalho por quadro além do pulso que já existe, animação só com `transform` e `opacity`, e nada de desfoque novo sem consultar `lite` em `src/lib/device.svelte.ts`.
- Campos de texto com 16 px ou mais (o iOS dá zoom abaixo disso).
- Créditos de TVmaze, TMDB e IGDB, `prefers-reduced-motion`, rótulos de acessibilidade e regiões `aria-live`. Contraste mínimo AA.
- Tudo do modo TV: entrar por "Sou a TV", abrir pelo lobby, tela cheia, ativar o som e escolher onde ele sai.
- Textos da tela em português, no tom informal atual. Código e comentários em inglês; comentário explica o porquê.
- Nenhuma dependência nova.

## Como trabalhar

1. Crie um branch a partir do `main` atualizado. Faça commits locais por etapa. Não faça push nem deploy.
2. Escreva os tokens, a primeira versão do guia e refaça **uma rodada completa** (pergunta e revelação, já com os tempos novos) de música e de filmes, no celular e na TV.
3. **Pare e me mostre** as capturas de antes e depois, com as decisões principais em poucas linhas. É a hora de eu corrigir o rumo.
4. Depois do meu ok, siga até o fim sem pedir confirmação a cada tela. Pergunte só se algo mudar o comportamento do jogo.
5. No fim, apague o CSS que ficou sem uso e acerte o guia com o que foi realmente construído.

Faça o trabalho você mesmo, em sequência: a coerência entre as telas é o objetivo, e dividir entre agentes atrapalha.

## Como verificar

Rode `pnpm run dev:api` e `pnpm run dev:web` e jogue de verdade, com capturas que você mesmo olha e critica:

- **Tamanhos:** 360 × 640, 390 × 844, 768 × 1024, 1024 × 768, 1440 × 900 e os três da TV.
- **Categorias:** todas, solo e em sala com pelo menos 3 navegadores e uma TV conectada.
- **Modos de música que mudam a tela:** escolher capa, escrever o nome, letra, duas músicas, Fora de foco, apostas, Guarda ou arrisca, vidas, Juntos, Sabotagem e nível difícil (seis opções).
- **Casos extremos:** 12 jogadores, nome de 16 letras, título longo, jogador que caiu ou chegou depois, sala fechada, reconexão, playlist que não carrega, cena que não carrega, chat com muitas mensagens.
- **Tempos:** em sala com TV, a contagem é a mesma em todos os aparelhos; "Próxima" antes de 5 s não funciona, nem mandando a mensagem direto pelo WebSocket; recarregar a página no meio da revelação mostra o tempo certo; cancelar a contagem do lobby funciona; a música segue até o fim da revelação com perguntas de 5, 15 e 45 s.
- **Teclado** do início ao fim no desktop, e foco visível na TV.
- `pnpm run check` e `pnpm run build` sem erros.

O trabalho termina quando:

- música e quiz, lado a lado, têm a mesma anatomia em cada tamanho de tela;
- nenhum valor visual escrito à mão sobra fora dos tokens, salvo exceção comentada;
- em toda tela que passa sozinha dá para ver quanto falta, e ninguém perde a revelação porque outra pessoa pulou;
- nada é cortado, coberto ou quebrado nos tamanhos acima;
- `docs/design.md` descreve o que está no código.

No relatório final, diga o que mudou por tela, o que não conseguiu testar e qualquer decisão que eu deva rever.
