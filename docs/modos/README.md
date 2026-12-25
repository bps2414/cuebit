# Como escolher uma partida no Cuebit

Proposta para discussão. Hoje só Música é jogável. A primeira mudança a validar é se alguém consegue começar o modo de sempre sem percorrer vinte nomes e descobrir um diferente sem perder sua seleção.

## O que jogar

| Categoria | Primeiro teste | Segundo destaque |
| --- | --- | --- |
| [Séries](series.md) | Elenco cruzado | Raio-X de temporadas |
| [Filmes](filmes.md) | Que filme é esse? | Da cena ao cartaz |
| [Jogos](jogos.md) | Minimapa | Controle às cegas |
| [Anime](anime.md) | Lei do poder | Intruso dimensional |

## Um caminho curto para jogar

1. **Escolher o assunto.** Mostrar Música, Séries, Filmes, Jogos e Anime à medida que estiverem disponíveis. Abrir Música na primeira visita e lembrar a última categoria jogada no aparelho. Manter entrar por código e voltar à sala acessíveis antes das escolhas.
2. **Escolher a brincadeira.** Mostrar dois destaques com uma frase que explique a ação. Se o último minijogo jogado estiver fora da dupla, mostrar um atalho “Jogar de novo”. Abrir “Explorar modos” no mesmo lugar, com todos os nomes agrupados por ação. Selecionar um modo recolhe a lista e mantém seu nome e regra visíveis.
3. **Começar.** Oferecer “Jogar sozinho” e “Criar sala”. Cada minijogo novo funciona das duas formas. Só Música pede playlist. Para as outras categorias, já deixar uma seleção geral de obras pronta. Mostrar ajustes avançados sob demanda.

No celular, a descrição aparece ao tocar e a ação principal continua ao alcance do polegar. No computador, usar a lateral atual para o resumo. Foco de teclado, toque e mouse dão acesso à mesma explicação. Preservar tipografia, contraste e controles do Cuebit. A identificação de cada categoria usa nome, ícone e uma cor de apoio.

**Sortear** escolhe outro minijogo válido da categoria, inclusive entre os menos expostos. Na tela inicial, sortear apenas os compatíveis com solo. Na sala, incluir os exclusivos dela. Se houver só uma opção viável, desativar o sorteio e explicar o motivo. Sortear muda a seleção, sem iniciar uma partida.

**Depois da partida**, manter “Jogar de novo” em primeiro lugar e oferecer uma sugestão específica abaixo. Quem terminou Clássico pode ver “Reconhece a mesma playlist só pelas capas?”. Quem acertou pelos frames pode experimentar Da cena ao cartaz. Alternar entre os modos compatíveis ainda pouco explorados no aparelho. Em sala, aceitar a sugestão apenas muda a proposta no lobby e pede nova confirmação. Validar se o grupo escolhe espontaneamente uma segunda brincadeira, sem cadastro nem rastreamento central.

## Música continua a um toque

Clássico e Quem canta? são destaques editoriais provisórios pela facilidade de explicar. Não há ranking de uso no código consultado. Preservar os 20 modos, seus identificadores e as preferências salvas. Em “Explorar modos”, cada um aparece em um grupo.

| O que quero fazer | Modos |
| --- | --- |
| Reconhecer a faixa | Clássico, Quem canta?, Qual é a capa?, Qual é a letra?, Sem opções |
| Testar o ouvido | Duas de uma vez, Fora de foco, Versão TikTok, Relâmpago, Ao contrário, Pesadelo |
| Correr riscos | Guarda ou arrisca, Tudo ou nada, Sobrevivência, Caos |
| Jogar com a galera | Juntos, Duelo de gostos, Assalto, Sabotagem, Primeiro leva |

O último grupo recebe o aviso “Só em sala” antes do toque. Selecioná-lo mantém “Criar sala” disponível. Trocar de categoria preserva a seleção de playlists para a volta. Uma escolha feita no lobby vale para a sala e limpa as confirmações de pronto, sem substituir as preferências pessoais dos convidados.

## Regras comuns às quatro novidades

- O piloto de cada categoria explica a ação antes de iniciar o primeiro relógio. Partidas de 5 ou 10 rodadas, 15 segundos por rodada e quatro alternativas, salvo variações indicadas na ficha. Uma confirmação por jogador. A sala de 2 a 12 pessoas revela quando todos responderem ou o prazo acabar.
- **Pista fixa.** Acerto vale 1.000. **Três pistas.** A primeira abre no início, as demais em 5 e 10 segundos. Acertar vale 1.000, 700 ou 400 conforme a etapa do servidor. Erro ou tempo esgotado vale zero. Empates dividem a posição. Não somar bônus de velocidade ou sequência a essa escala.
- **Exploração livre.** Quando a pessoa escolhe o que investigar, usar 20 segundos e a mesma escala de 1.000, 700 e 400 pelo número de pistas distintas que ela abriu. Mostrar o próximo valor antes da escolha. Reabrir uma pista é grátis. Guardar o caminho por jogador no servidor. Ninguém paga pela investigação de outra pessoa.
- As pistas públicas são iguais para todos. Desativar a ajuda extra de Música, sem consumir as dicas de quem joga. Na revelação, destacar a resposta e uma frase explicando o detalhe decisivo. Manter os palpites alheios ocultos até lá.
- Preparar todas as rodadas antes de começar. Para cada pergunta, comprovar uma única solução entre as alternativas, com nomes distintos em português. Remover remakes ambíguos ou distinguir por ano. Rejeitar pistas que citem a resposta ou uma tradução dela. Evitar repetir a obra-alvo na mesma partida.
- Se não houver dez rodadas válidas, oferecer cinco explicitamente. Abaixo de cinco, explicar a indisponibilidade e sugerir outro minijogo. Nunca preencher lacunas com repetições ou trocar de modo silenciosamente.

## Encaixe na base atual

| Parte | Mudança planejada | Como conferir depois |
| --- | --- | --- |
| [Seletor](../../src/lib/ModePicker.svelte) e [modos](../../shared/modes.ts) | Separar categoria, forma de responder e regra de pontos. Derivar a categoria do identificador do modo. Manter o catálogo musical existente. | Uma preferência antiga continua abrindo o mesmo modo. Um identificador desconhecido resulta em Clássico. |
| [Início](../../src/screens/Home.svelte), [lobby](../../src/screens/Lobby.svelte) e [ajustes](../../src/lib/SettingsPicker.svelte) | Condicionar playlists, capas, áudio e dificuldade musical à categoria. Usar “rodadas” no lugar de “músicas” quando aplicável. | Entrar por código sem ter playlist, trocar de categoria e confirmar de novo. |
| [Mensagens](../../shared/types.ts) e [sala](../../worker/room.ts) | Validar o modo em `cleanSettings`. Em `build`, separar o sorteio de perguntas da busca de faixas. Manter as fases da sala e diferenciar rodadas musicais e de pistas por tipo explícito. | Sala antiga continua musical. A partida de pistas inicia mesmo com a lista de playlists vazia. |
| [Sincronização](../../src/lib/game.svelte.ts) e [rodada](../../src/screens/Round.svelte) | Para texto, confirmar prontidão ao montar o conteúdo. Para imagem autorizada, aguardar carregamento. Parar o áudio anterior. Mostrar só a etapa enviada pela sala. | Nenhuma espera por decodificação musical em texto. Reconexão recupera relógio, pistas abertas e palpite confirmado. |
| [Resultado](../../src/screens/End.svelte) e chat da sala | Histórico de perguntas com título e explicação próprios. Adaptar a censura do chat a todas as opções e seus nomes alternativos. | Não exigir artista, capa ou link musical. Uma mensagem censurada não denuncia qual opção está certa. |

O servidor guarda gabarito, pistas futuras, fontes e equivalências. Em cada transição, envia só o necessário para desenhar o estado atual. Não distribuir o banco de respostas no aplicativo. Evitar nomes reveladores em URLs, textos alternativos, metadados e pré-carregamento. Usar o relógio da sala para pontuar e recompor a etapa após reconexão.

Os quatro pilotos usam uma resposta simples. Adiar a seleção de pares, ordenação e associação até validar esse fluxo. Nessas variações, enviar a seleção completa em uma confirmação. A sala valida quantidade, índices distintos e prazo antes de calcular acertos parciais. Reenviar a mesma confirmação nunca soma pontos duas vezes.

## De onde vêm as perguntas

Começar com um conjunto pequeno de fatos verificados e pistas próprias em PT-BR, revisado antes do deploy. Guardar internamente a obra, ano ou edição, nomes equivalentes, fonte, condições de uso, resposta, distratores e justificativa. Uma API pode ajudar na curadoria. A partida deve continuar se ela cair. Antes de usar imagens ou redistribuir dados, verificar permissões e atribuição para aquele uso.

| Opção na stack atual | Carga, custo e operação | Decisão |
| --- | --- | --- |
| [Módulo privado do Worker](https://developers.cloudflare.com/workers/wrangler/bundling/) | Sem consulta externa por rodada. Atualizações exigem deploy e ocupam [espaço no pacote](https://developers.cloudflare.com/workers/platform/limits/). | Começar aqui com texto. Medir tamanho antes de ampliar. |
| [Workers KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/) | Leitura por pacote, armazenamento e operações sujeitos a cotas. Requer configurar o vínculo e lidar com consistência eventual. | Considerar pacotes versionados se a curadoria passar a ter calendário próprio. |
| [D1](https://developers.cloudflare.com/d1/platform/pricing/) | Consultas por filtros, custo por linhas lidas e escritas e armazenamento. Exige esquema, índices e migrações. | Adiar até a seleção por filtros justificar a manutenção. |

## Como entregar capas, minimapas e cenas

Usar artes próprias, material fornecido com permissão ou acervo cuja licença permita a exibição e as alterações planejadas. Registrar origem, crédito, usos permitidos e validade por item. Conferir separadamente o direito de recortar, ocultar letras ou extrair quadros. Manter no repositório público apenas o que puder ser redistribuído.

Preparar os recortes antes da partida. Para cada etapa, servir um arquivo independente, sem identificação da obra. Um desfoque aplicado só na tela deixaria o original acessível. Descrições para leitores de tela devem transmitir as pistas já abertas. Oferecer versão de baixo consumo e evitar que a cor seja a única forma de distinguir opções.

| Entrega | Carga, custo e operação | Decisão |
| --- | --- | --- |
| Arquivos pequenos [incluídos no Worker](https://developers.cloudflare.com/workers/wrangler/bundling/) | Uma requisição por imagem exibida, sem novo serviço. Cada alteração exige deploy e aumenta o pacote. | Preferir no ensaio de cinco rodadas estáticas, se couber nos limites medidos. |
| Arquivos públicos no [Pages](https://developers.cloudflare.com/pages/platform/limits/) | Deploy simples para recursos comuns. As versões ficam acessíveis fora da rodada. | Reservar para ícones e elementos decorativos. |
| [R2 privado por Worker](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/) | Exige configurar armazenamento e acompanhar [custos por volume e operações](https://developers.cloudflare.com/r2/pricing/). Permite atualizar arquivos separadamente. | Reavaliar para vídeo ou acervo maior, antes de habilitar qualquer serviço. |

Uma sala cheia de dez rodadas com três imagens por pessoa por rodada pode pedir 360 imagens, sem contar reconexões. Medir o peso transferido antes de incluir vídeo. Se a imagem inicial falhar, substituir a pergunta para todos antes do relógio. Se uma etapa falhar durante a disputa, anular a rodada para todos, restaurar o placar e usar uma reserva. Sem reserva, encerrar pelo total realmente jogado.

## Ordem de validação

1. Reorganizar Música. Verificar se alguém encontra Clássico, escolhe um modo menos conhecido, volta para a seleção anterior e entra por código sem ajuda.
2. Validar Elenco cruzado com cinco rodadas, primeiro sozinho, depois em sala. Conferir uma reconexão e uma troca de categoria. É o caminho mais curto para testar as três etapas sem depender de mídia externa.
3. Usar as mesmas etapas em Minimapa e em Que filme é esse?, depois em Lei do poder. Preparar antes uma amostra de mapas e fotogramas com permissão de uso. Se faltarem imagens, adiantar o piloto textual seguinte sem apresentar os modos visuais como prontos.
4. Liberar o segundo destaque de cada categoria depois de avaliar compreensão, variedade e vontade de repetir. Mostrar em “Explorar” apenas o que tiver conteúdo suficiente.
5. Deixar **Misto** para depois dos quatro pilotos. Sortear em ciclos sem repetir categoria até esgotar as habilitadas. Incluir Música apenas com playlist válida e regras de pontos comparáveis. Exibir as categorias participantes antes de começar. Manter o Caos restrito à Música.
