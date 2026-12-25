# Filmes

[Escolha de modos e regras comuns](README.md)

O primeiro contato é com uma imagem. A pessoa pode arriscar pelo cenário, esperar o enquadramento abrir ou reconhecer a cena em movimento. A tela de revelação funciona como o fim de uma sessão, com cartaz autorizado quando disponível, título brasileiro, título original, ano e o detalhe que resolveu a rodada.

## Destaques

### Que filme é esse?

**“Um frame basta?”** A mesma cena ganha contexto em três etapas. As quatro opções aparecem desde o início. Cada rodada usa um filme diferente e um dos dois formatos abaixo, indicado antes da contagem.

| Etapa | Por fotogramas, no piloto | Por cena curta, depois |
| --- | --- | --- |
| 1.000 pontos | Detalhe de um objeto no quadro | Um quadro congelado |
| 700 pontos | Recorte mais aberto, com parte do cenário | Dois segundos de movimento, sem som |
| 400 pontos | Fotograma inteiro, ainda sem título | Um plano maior de até quatro segundos, sem som |

Exemplo com um curta fictício. Uma etiqueta de bagagem marca 03h17 → a mala está em uma esteira coberta de areia → o saguão fica no meio de um deserto. Escolher entre *Terminal de Areia*, *Última Conexão*, *O Farol* e *Voo de Inverno*. A resposta é *Terminal de Areia*. A revelação destaca a areia que já aparecia no segundo recorte.

Escolher cenas do início do filme. Excluir legendas, cartelas, marcas que entreguem o título e reviravoltas. Começar com ambientes distintos e depois aproximar gênero e década. Nos vídeos, oferecer uma sequência equivalente de quadros para quem reduz movimento. Se um aparelho não puder reproduzir o formato, escolher a versão estática para a sala inteira antes da contagem.

### Da cena ao cartaz

**“Qual dessas quatro capas pertence a este filme?”** Manter um fotograma no alto e quatro cartazes abaixo, em grade de dois por dois. Cada cartaz vem de um filme diferente e não mostra o título. A pessoa pode ampliar uma opção antes de confirmar. Uma escolha, 20 segundos e 1.000 pontos.

Na rodada de *Terminal de Areia*, as quatro artes têm pistas de viagem. Uma usa a mesma etiqueta de bagagem vista em cena. Na revelação, unir o detalhe do frame ao da capa e mostrar o nome de cada filme. Evitar que só o cartaz correto coincida em proporção, idioma ou qualidade com a imagem da pergunta.

## Explorar modos

| Minijogo | Ação e exemplo | Regra |
| --- | --- | --- |
| **Cartaz em foco** | Identificar o filme por um cartaz que começa em grandes blocos de cor, ganha contornos e termina com a composição inteira sem letras. | Três pistas. Entregar só a versão atual. |
| **Montagem** | Juntar três cortes de texto autoral. Primeiro época e país, depois um objeto importante, por fim a premissa em uma linha. Marcar o filme. | Três pistas. Alternativa para estrear sem imagens. |
| **Cinema em emojis** | Decifrar uma sequência de símbolos. Para o curta fictício, mala, avião, deserto e ampulheta. Oferecer nomes dos símbolos para leitura assistida. | Pista fixa. Descartar combinações que sirvam para duas opções. |
| **Ordem de estreia** | Colocar três filmes do mais antigo ao mais recente, tocando em ordem ou usando o teclado. Permitir desfazer antes da confirmação. | 20 segundos. 300 por par na ordem certa e mais 100 pela sequência perfeita. Excluir anos iguais. |
| **Na cadeira de direção** | Identificar quem dirigiu três filmes exibidos um a um. Começar por uma obra menos conhecida e fechar com uma assinatura reconhecível. | Três pistas, quatro nomes. Excluir codireções ambíguas. |

## Catálogo e operação

| Origem | Custo, carga e cobertura | Decisão |
| --- | --- | --- |
| [Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing) e acervo autorizado | Dados estruturados CC0. Conferir ano e título brasileiro. A curadoria das imagens é separada e representa o maior trabalho. | Começar com um pacote pequeno de metadados no Worker e material próprio ou com autorização documentada. |
| [TMDB](https://developer.themoviedb.org/docs/image-basics) | Tem imagens e localização. A [modalidade gratuita](https://developer.themoviedb.org/docs/faq) exige finalidade não comercial e atribuição. Integração requer credencial e controle de chamadas. | Avaliar se houver demanda por catálogo maior. A presença de um pôster na API não comprova permissão para recortá-lo ou redistribuí-lo. |
| [IMDb Non-Commercial Datasets](https://developer.imdb.com/non-commercial-datasets/) | Arquivos para uso pessoal e não comercial. Títulos por região exigem cruzar tabelas e filtrar fora do Worker. | Descartar para o piloto. Há custo de manutenção e ainda seria necessário obter os fotogramas. |

## Primeiro teste

Selecionar cinco curtas ou filmes com fotogramas autorizados, um por rodada, e três recortes por título. Se faltar material, testar Montagem separadamente. Não usar pôsteres como substituto silencioso de uma cena.

- Confirmar que o detalhe inicial é legível no celular e o quadro final resolve a dúvida entre alternativas próximas.
- Validar cinco rodadas em solo e sala. Um retorno aos 11 segundos recebe o terceiro quadro e o mesmo prazo dos demais.
- Só liberar Da cena ao cartaz com quatro opções equivalentes por pergunta. Para cenas em movimento, exigir permissão para os trechos, versões leves prontas e teste de sincronização com 12 pessoas.
