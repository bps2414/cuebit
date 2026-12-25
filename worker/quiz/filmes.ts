import type { Question } from '../../shared/quiz.ts'
import { focusSvg, frameSvg, posterSvg, sceneSvg } from './filmes-art.ts'

export const filmes = {
  frames: [
    {
      kind: 'steps',
      prompt: 'Que filme é esse?',
      clues: [
        {
          text: 'Um tapete geométrico em laranja, vinho e marrom com um detalhe circular vermelho.',
          svg: frameSvg('f01', 1),
        },
        {
          text: 'O corredor simétrico de um hotel antigo, iluminado por arandelas douradas.',
          svg: frameSvg('f01', 2),
        },
        {
          text: 'Ao fundo do corredor deserto, uma nevasca isola o grande hotel nas montanhas.',
          svg: frameSvg('f01', 3),
        },
      ],
      options: ['O Iluminado', 'O Grande Hotel Budapeste', 'Psicose', 'Ilha do Medo'],
      correct: [0],
      explanation:
        'O Iluminado (The Shining, 1980): o tapete hexagonal do Hotel Overlook e o isolamento na neve nas montanhas marcam o terror de Stanley Kubrick.',
      aliases: ['The Shining'],
    },
    {
      kind: 'steps',
      prompt: 'Que filme é esse?',
      clues: [
        {
          text: 'Um copo de água sobre um painel escuro, com ondas concêntricas vibrando na superfície.',
          svg: frameSvg('f02', 1),
        },
        {
          text: 'Chuva pesada sobre folhas tropicais e cabos de contenção com luzes de alerta vermelhas.',
          svg: frameSvg('f02', 2),
        },
        {
          text: 'Um portal colossal iluminado por tochas se abre na selva chuvosa de uma ilha remota.',
          svg: frameSvg('f02', 3),
        },
      ],
      options: ['King Kong', 'Jurassic Park: O Parque dos Dinossauros', 'Jumanji', 'Avatar'],
      correct: [1],
      explanation:
        'Jurassic Park: O Parque dos Dinossauros (1993): as vibrações no copo de água, as cercas eletrificadas sob tempestade e o grande portal de tochas definem a ilha.',
      aliases: ['Jurassic Park', 'Parque dos Dinossauros'],
    },
    {
      kind: 'steps',
      prompt: 'Que filme é esse?',
      clues: [
        {
          text: 'Um relógio de pulso analógico sobre madeira empoeirada, com o ponteiro vibrando em compasso irregular.',
          svg: frameSvg('f03', 1),
        },
        {
          text: 'Uma estante cheia de livros banhada por poeira dourada que parece se abrir para linhas luminosas.',
          svg: frameSvg('f03', 2),
        },
        {
          text: 'No espaço profundo, uma pequena nave circular orbita um anel de luz curvado ao redor de um abismo negro.',
          svg: frameSvg('f03', 3),
        },
      ],
      options: ['Gravidade', 'Perdido em Marte', 'Interestelar', '2001: Uma Odisseia no Espaço'],
      correct: [2],
      explanation:
        'Interestelar (Interstellar, 2014): o relógio deixado na estante e o disco luminoso ao redor do buraco negro Gargantua ligam a trama no espaço e no tempo.',
      aliases: ['Interstellar'],
    },
    {
      kind: 'steps',
      prompt: 'Que filme é esse?',
      clues: [
        {
          text: 'Um pequeno pião metálico gira sem parar sobre uma mesa de madeira escura.',
          svg: frameSvg('f04', 1),
        },
        {
          text: 'Uma rua europeia onde o calçamento distante começa a se erguer no ar.',
          svg: frameSvg('f04', 2),
        },
        {
          text: 'A cidade inteira se dobra sobre si mesma no céu, desafiando a gravidade.',
          svg: frameSvg('f04', 3),
        },
      ],
      options: ['Matrix', 'Doutor Estranho', 'Tenet', 'A Origem'],
      correct: [3],
      explanation:
        'A Origem (Inception, 2010): o totem giratório e a rua parisiense dobrada sobre o horizonte simbolizam a arquitetura dos sonhos.',
      aliases: ['Inception'],
    },
    {
      kind: 'steps',
      prompt: 'Que filme é esse?',
      clues: [
        {
          text: 'Um barril amarelo arrastado por uma corda tensa sobre ondas azul-escuras.',
          svg: frameSvg('f05', 1),
        },
        {
          text: 'A popa de um barco pesqueiro inclina no mar agitado ao entardecer, cercada por boias.',
          svg: frameSvg('f05', 2),
        },
        {
          text: 'Sob a superfície tranquila perto da costa ao pôr do sol, uma silhueta imensa sobe das profundezas.',
          svg: frameSvg('f05', 3),
        },
      ],
      options: ['Tubarão', 'As Aventuras de Pi', 'Mar em Fúria', 'Náufrago'],
      correct: [0],
      explanation:
        'Tubarão (Jaws, 1975): os barris amarelos usados para rastrear o predador e a ameaça submersa abaixo do barco marcaram o suspense de Steven Spielberg.',
      aliases: ['Jaws'],
    },
    {
      kind: 'steps',
      prompt: 'Que filme é esse?',
      clues: [
        {
          text: 'Duas trilhas paralelas de fogo queimam no asfalto molhado no meio da noite.',
          svg: frameSvg('f06', 1),
        },
        {
          text: 'Um esportivo prateado de linhas angulosas dispara pela avenida sob um cabo elétrico esticado.',
          svg: frameSvg('f06', 2),
        },
        {
          text: 'Um relâmpago atinge a torre do relógio no centro da praça enquanto a descarga desce pelo cabo na tempestade.',
          svg: frameSvg('f06', 3),
        },
      ],
      options: ['Blade Runner: O Caçador de Androides', 'De Volta para o Futuro', 'Drive', 'E.T.: O Extraterrestre'],
      correct: [1],
      explanation:
        'De Volta para o Futuro (Back to the Future, 1985): os rastros em chamas, o carro esportivo prateado e o raio na torre do relógio garantem o retorno no tempo.',
      aliases: ['Back to the Future'],
    },
    {
      kind: 'steps',
      prompt: 'Que filme é esse?',
      clues: [
        {
          text: 'Uma pedra ornamental de paisagem sobre um parapeito simples, cercada por caixas dobradas.',
          svg: frameSvg('f07', 1),
        },
        {
          text: 'Uma janela semienterrada no nível da rua observa a calçada alagada sob chuva torrencial.',
          svg: frameSvg('f07', 2),
        },
        {
          text: 'No alto da colina, uma mansão minimalista de vidro contrasta com a longa escadaria que desce para vielas inundadas.',
          svg: frameSvg('f07', 3),
        },
      ],
      options: ['Oldboy', 'Corra!', 'Parasita', 'Memórias de um Assassino'],
      correct: [2],
      explanation:
        'Parasita (Gisaengchung, 2019): a pedra da sorte, a janela do porão semienterrado e a descida de escadas sob temporal retratam a desigualdade no filme de Bong Joon-ho.',
      aliases: ['Parasite', 'Gisaengchung'],
    },
    {
      kind: 'steps',
      prompt: 'Que filme é esse?',
      clues: [
        {
          text: 'Um refletor de estúdio caído e rachado no meio-fio de uma rua ensolarada.',
          svg: frameSvg('f08', 1),
        },
        {
          text: 'Um pequeno veleiro branco avança sobre o mar calmo em direção a um céu perfeito demais.',
          svg: frameSvg('f08', 2),
        },
        {
          text: 'Uma câmera vigia a cidade litorânea. A vida de um morador vai ao ar o dia inteiro.',
          svg: frameSvg('f08', 3),
        },
      ],
      options: ['Brilho Eterno de uma Mente sem Lembranças', 'Ela', 'O Terminal', 'O Show de Truman'],
      correct: [3],
      explanation:
        'Em O Show de Truman (1998), as câmeras transmitem a rotina de Truman na cidade costeira de Seahaven.',
      aliases: ['The Truman Show', 'Truman Show'],
    },
    {
      kind: 'steps',
      prompt: 'Que filme é esse?',
      clues: [
        {
          text: 'Uma caixa de correio colorida com marcas de tinta em frente a um jardim simples.',
          svg: frameSvg('f09', 1),
        },
        {
          text: 'Uma casinha de madeira colorida resiste cercada por guindastes e prédios cinzentos em construção.',
          svg: frameSvg('f09', 2),
        },
        {
          text: 'A casa inteira flutua carregada por uma nuvem de balões coloridos rumo a um platô cercado por cachoeiras.',
          svg: frameSvg('f09', 3),
        },
      ],
      options: ['Up: Altas Aventuras', 'Divertida Mente', 'O Castelo Animado', 'Soul'],
      correct: [0],
      explanation:
        'Up: Altas Aventuras (Up, 2009): a caixa de correio pintada pelo casal e a casa içada por milhares de balões rumo ao Paraíso das Cachoeiras são a marca do longa.',
      aliases: ['Up', 'Altas Aventuras'],
    },
    {
      kind: 'steps',
      prompt: 'Que filme é esse?',
      clues: [
        {
          text: 'Uma rosa vermelha presa na lapela escura de um traje de gala sob luz âmbar.',
          svg: frameSvg('f10', 1),
        },
        {
          text: 'Um escritório de madeira escura onde persianas filtram feixes finos de sol sobre uma escrivaninha imponente.',
          svg: frameSvg('f10', 2),
        },
        {
          text: 'Da penumbra solene do escritório, vislumbra-se no jardim iluminado uma grande festa familiar ao ar livre.',
          svg: frameSvg('f10', 3),
        },
      ],
      options: ['Os Bons Companheiros', 'O Poderoso Chefão', 'Scarface', 'O Irlandês'],
      correct: [1],
      explanation:
        'O Poderoso Chefão (The Godfather, 1972): o contraste entre a festa de casamento ao sol e o escritório escuro das audiências com a rosa na lapela abre o clássico.',
      aliases: ['The Godfather', 'Poderoso Chefão'],
    },
  ],

  cartaz: [
    {
      kind: 'fixed',
      prompt: 'Qual desses cartazes pertence a este filme?',
      clues: [
        {
          text: 'A proa de um grande transatlântico avança por águas geladas sob uma noite estrelada.',
          svg: sceneSvg('c01'),
        },
      ],
      images: [posterSvg('pd01'), posterSvg('pd02'), posterSvg('pt01'), posterSvg('pd03')],
      options: [
        'Barco solitário em mar espelhado de estrelas e reflexo alaranjado',
        'Ilha isolada com palmeira e uma bola branca na areia',
        'Proa de grande navio sob um pingente azul brilhante',
        'Silhuetas em luz verde-esmeralda cercadas por bolhas submersas',
      ],
      correct: [2],
      explanation:
        'Titanic (1997): a proa do transatlântico na cena se une ao pingente azul Coração do Oceano no cartaz certo. As outras artes remetem a As Aventuras de Pi, Náufrago e A Forma da Água.',
      aliases: ['Titanic'],
    },
    {
      kind: 'fixed',
      prompt: 'Qual desses cartazes pertence a este filme?',
      clues: [
        {
          text: 'Em uma sala escura sob luz esverdeada, duas cápsulas coloridas repousam diante de poltronas gastas.',
          svg: sceneSvg('c02'),
        },
      ],
      images: [posterSvg('pt02'), posterSvg('pd04'), posterSvg('pd05'), posterSvg('pd06')],
      options: [
        'Chuva vertical de sinais verdes com reflexos vermelho e azul',
        'Horizonte alaranjado de poeira com monólito colossal e feixe ciano',
        'Grade negra em perspectiva cortada por rastros ciano e laranja',
        'Corredor envidraçado branco com prismas geométricos no centro',
      ],
      correct: [0],
      explanation:
        'Matrix (1999): as cápsulas vermelha e azul da cena reaparecem no cartaz junto da cascata verde de código. Os demais cartazes representam Blade Runner 2049, Tron: O Legado e Ex Machina.',
      aliases: ['Matrix', 'The Matrix'],
    },
    {
      kind: 'fixed',
      prompt: 'Qual desses cartazes pertence a este filme?',
      clues: [
        {
          text: 'Uma estrada de tijolos amarelos serpenteia por um campo de papoulas rumo a uma cidade verde distante.',
          svg: sceneSvg('c03'),
        },
      ],
      images: [posterSvg('pd07'), posterSvg('pt03'), posterSvg('pd08'), posterSvg('pd09')],
      options: [
        'Arco de pedra coberto de musgo com uma chave dourada no centro',
        'Estrada dourada em direção a torres verdes com sapatos rubi',
        'Chão quadriculado em violeta com cartas flutuantes e relógio de bolso',
        'Floresta nevada de pinheiros iluminada por um poste antigo',
      ],
      correct: [1],
      explanation:
        'O Mágico de Oz (1939): o caminho dourado até a Cidade das Esmeraldas liga a cena aos sapatos rubi do cartaz correto. Os outros cartazes evocam O Labirinto do Fauno, Alice no País das Maravilhas e As Crônicas de Nárnia.',
      aliases: ['O Mágico de Oz', 'The Wizard of Oz'],
    },
    {
      kind: 'fixed',
      prompt: 'Qual desses cartazes pertence a este filme?',
      clues: [
        {
          text: 'Uma estrada árida avança rumo a uma muralha gigantesca de areia alaranjada cortada por raios.',
          svg: sceneSvg('c04'),
        },
      ],
      images: [posterSvg('pd10'), posterSvg('pd11'), posterSvg('pd12'), posterSvg('pt04')],
      options: [
        'Dunas douradas sob um eclipse colossal e um brilho azul na crista',
        'Caravana diminuta projetando sombras longas sob sol branco',
        'Planície avermelhada com domo branco iluminado sob céu rosado',
        'Tempestade laranja sob céu azul intenso com volante metálico',
      ],
      correct: [3],
      explanation:
        'Mad Max: Estrada da Fúria (2015): a paleta de areia laranja e céu turquesa e o volante metálico ligam o cartaz à tempestade na estrada. As demais capas remetem a Duna, Lawrence da Arábia e Perdido em Marte.',
      aliases: ['Mad Max', 'Estrada da Fúria', 'Mad Max: Fury Road'],
    },
    {
      kind: 'fixed',
      prompt: 'Qual desses cartazes pertence a este filme?',
      clues: [
        {
          text: 'Uma viela de terra banhada por sol dourado intenso, com uma câmera fotográfica analógica apoiada no muro.',
          svg: sceneSvg('c05'),
        },
      ],
      images: [posterSvg('pd13'), posterSvg('pt05'), posterSvg('pd14'), posterSvg('pd15')],
      options: [
        'Relógio de estação sobre trilhos e um envelope dobrado',
        'Visor de câmera analógica enquadrando telhados e fios sob luz dourada',
        'Feixe de projetor lançando tiras de película em uma noite escura',
        'Facho de holofote cortando a neblina sobre silhuetas urbanas noturnas',
      ],
      correct: [1],
      explanation:
        'Cidade de Deus (2002): a câmera 35mm da cena vira o visor que enquadra os telhados banhados de luz dourada no cartaz. Os outros cartazes correspondem a Central do Brasil, Cinema Paradiso e Tropa de Elite.',
      aliases: ['Cidade de Deus', 'City of God'],
    },
    {
      kind: 'fixed',
      prompt: 'Qual desses cartazes pertence a este filme?',
      clues: [
        {
          text: 'Uma ponte vermelha iluminada por lanternas atravessa águas calmas até uma grande casa de banhos.',
          svg: sceneSvg('c06'),
        },
      ],
      images: [posterSvg('pt06'), posterSvg('pd07'), posterSvg('pd09'), posterSvg('pd16')],
      options: [
        'Ponte vermelha com lanternas diante de uma construção de vários telhados sobre a água',
        'Arco de pedra coberto de musgo com uma chave antiga suspensa',
        'Poste aceso em meio a uma floresta coberta de neve',
        'Construção mecânica flutuante soltando vapor sobre colinas verdes',
      ],
      correct: [0],
      explanation:
        'A Viagem de Chihiro (2001): a ponte vermelha e a casa de banhos refletida na água conectam a cena ao cartaz. Os demais cartazes representam O Labirinto do Fauno, As Crônicas de Nárnia e O Castelo Animado.',
      aliases: ['A Viagem de Chihiro', 'Spirited Away'],
    },
    {
      kind: 'fixed',
      prompt: 'Qual desses cartazes pertence a este filme?',
      clues: [
        {
          text: 'Um corredor branco curvo e estéril de estação espacial é vigiado por uma lente circular vermelha brilhante.',
          svg: sceneSvg('c07'),
        },
      ],
      images: [posterSvg('pd04'), posterSvg('pd10'), posterSvg('pt07'), posterSvg('pd12')],
      options: [
        'Estruturas colossais em névoa laranja atravessadas por um feixe ciano',
        'Dunas douradas sob um eclipse no céu escuro',
        'Bloco retangular negro diante de um planeta azul com lente vermelha',
        'Planície rochosa avermelhada com um domo branco iluminado',
      ],
      correct: [2],
      explanation:
        '2001: Uma Odisseia no Espaço (1968): a lente vermelha de HAL 9000 e o monólito negro no espaço unem a cena ao cartaz. As outras artes evocam Blade Runner 2049, Duna e Perdido em Marte.',
      aliases: ['2001: Uma Odisseia no Espaço', '2001: A Space Odyssey'],
    },
    {
      kind: 'fixed',
      prompt: 'Qual desses cartazes pertence a este filme?',
      clues: [
        {
          text: 'Um poste clássico e um banco no alto de uma colina ao crepúsculo lilás dominam as luzes da metrópole abaixo.',
          svg: sceneSvg('c08'),
        },
      ],
      images: [posterSvg('pd17'), posterSvg('pd14'), posterSvg('pd18'), posterSvg('pt08')],
      options: [
        'Ponte dourada e torre de relógio refletidas em um rio noturno',
        'Feixe de projetor de cinema iluminando tiras de película',
        'Avenida noturna em neon magenta e ciano com faróis acesos',
        'Poste iluminado sob céu lilás estrelado acima de teclas de piano',
      ],
      correct: [3],
      explanation:
        'La La Land: Cantando Estações (2016): o crepúsculo violeta e o poste da colina reaparecem sobre as teclas de piano no cartaz. Os outros cartazes remetem a Meia-Noite em Paris, Cinema Paradiso e Drive.',
      aliases: ['La La Land', 'La La Land: Cantando Estações'],
    },
    {
      kind: 'fixed',
      prompt: 'Qual desses cartazes pertence a este filme?',
      clues: [
        {
          text: 'Sobre um balcão em verde-esmeralda e vermelho-carmim, uma caixinha metálica guarda bolinhas de gude ao lado de uma sobremesa caramelizada.',
          svg: sceneSvg('c09'),
        },
      ],
      images: [posterSvg('pt09'), posterSvg('pd17'), posterSvg('pd14'), posterSvg('pd16')],
      options: [
        'Carrossel dourado e caixa metálica com bolinhas coloridas em fundo vermelho e verde',
        'Ponte iluminada e relógio refletidos em águas azul-escuras',
        'Projetor antigo lançando um cone dourado de luz na noite',
        'Torre metálica soltando nuvens acima de montes verdes',
      ],
      correct: [0],
      explanation:
        'O Fabuloso Destino de Amélie Poulain (2001): a paleta vermelho-e-verde e a caixa de lembranças com bolinhas de gude amarram a cena ao cartaz. Os demais remetem a Meia-Noite em Paris, Cinema Paradiso e O Castelo Animado.',
      aliases: ['Amélie Poulain', 'O Fabuloso Destino de Amélie Poulain', 'Amélie'],
    },
    {
      kind: 'fixed',
      prompt: 'Qual desses cartazes pertence a este filme?',
      clues: [
        {
          text: 'Um teleférico alpino sobe montanhas nevadas rumo a uma fachada rosa-pastel, acompanhado de uma caixa amarrada com fita azul.',
          svg: sceneSvg('c10'),
        },
      ],
      images: [posterSvg('pd17'), posterSvg('pt10'), posterSvg('pd09'), posterSvg('pd13')],
      options: [
        'Ponte dourada sob lua cheia refletida no rio',
        'Fachada simétrica rosa-pastel acima de uma caixa com laço azul',
        'Poste aceso em bosque coberto de neve',
        'Relógio de estação ferroviária sobre trilhos e carta dobrada',
      ],
      correct: [1],
      explanation:
        'O Grande Hotel Budapeste (2014): a arquitetura simétrica rosa-pastel e a caixa de confeitaria com fita azul ligam cena e cartaz. Os outros evocam Meia-Noite em Paris, As Crônicas de Nárnia e Central do Brasil.',
      aliases: ['O Grande Hotel Budapeste', 'The Grand Budapest Hotel'],
    },
  ],

  focoFilme: [
    {
      kind: 'steps',
      prompt: 'Qual filme inspirou este cartaz?',
      clues: [
        {
          text: 'Blocos de amarelo vivo, vermelho-carmim, creme e preto em moldura retrô.',
          svg: focusSvg('k01', 1),
        },
        {
          text: 'Contornos de uma maleta escura, um feixe dourado e uma taça alta surgem na composição.',
          svg: focusSvg('k01', 2),
        },
        {
          text: 'Uma maleta entreaberta irradia luz dourada ao lado de um milkshake sobre piso quadriculado.',
          svg: focusSvg('k01', 3),
        },
      ],
      options: ['Pulp Fiction: Tempo de Violência', 'Cães de Aluguel', 'Kill Bill: Volume 1', 'Taxi Driver'],
      correct: [0],
      explanation:
        'Pulp Fiction: Tempo de Violência (1994): o visual de revista barata em amarelo e vermelho, a maleta brilhante e o milkshake de lanchonete são marcas do clássico de Quentin Tarantino.',
      aliases: ['Pulp Fiction'],
    },
    {
      kind: 'steps',
      prompt: 'Qual filme inspirou este cartaz?',
      clues: [
        {
          text: 'Um grande círculo claro suspenso em azul-meia-noite acima de uma faixa escura.',
          svg: focusSvg('k02', 1),
        },
        {
          text: 'A silhueta de uma bicicleta cruza o disco luminoso sobre copas pontiagudas.',
          svg: focusSvg('k02', 2),
        },
        {
          text: 'Uma bicicleta com cestinha dianteira atravessa a lua cheia acima de uma floresta de pinheiros.',
          svg: focusSvg('k02', 3),
        },
      ],
      options: ['Contatos Imediatos do Terceiro Grau', 'E.T.: O Extraterrestre', 'Super 8', 'O Gigante de Ferro'],
      correct: [1],
      explanation:
        'E.T.: O Extraterrestre (1982): o voo de bicicleta com cestinha diante da lua cheia sobre os pinheiros é uma das imagens mais reconhecíveis do cinema.',
      aliases: ['E.T.', 'ET'],
    },
    {
      kind: 'steps',
      prompt: 'Qual filme inspirou este cartaz?',
      clues: [
        {
          text: 'Céu noturno escuro sobre horizonte ferrugem, com um pequeno ponto verde vibrante no centro.',
          svg: focusSvg('k03', 1),
        },
        {
          text: 'Pilhas geométricas sobem nas laterais enquanto uma forma de bota sustenta um traço verde.',
          svg: focusSvg('k03', 2),
        },
        {
          text: 'Entre torres de sucata sob a Terra distante no espaço, uma bota velha abriga uma muda verde brilhante.',
          svg: focusSvg('k03', 3),
        },
      ],
      options: ['Perdido em Marte', 'Robôs', 'Wall-E', 'A Chegada'],
      correct: [2],
      explanation:
        'Wall-E (2008): o planeta coberto por torres de lixo compactado e a pequena planta guardada dentro de uma bota velha resumem a jornada da animação.',
      aliases: ['WALL-E', 'WALL·E', 'WALLE'],
    },
    {
      kind: 'steps',
      prompt: 'Qual filme inspirou este cartaz?',
      clues: [
        {
          text: 'Um retângulo claro emoldurado por sombras frias com um losango dourado no centro.',
          svg: focusSvg('k04', 1),
        },
        {
          text: 'Asas simétricas escuras com borda âmbar se abrem sobre o fundo claro.',
          svg: focusSvg('k04', 2),
        },
        {
          text: 'Uma mariposa dourada e negra com marcação pálida no dorso paira diante de grades sombrias.',
          svg: focusSvg('k04', 3),
        },
      ],
      options: ['Seven: Os Sete Crimes Capitais', 'Psicose', 'Zodíaco', 'O Silêncio dos Inocentes'],
      correct: [3],
      explanation:
        'O Silêncio dos Inocentes (The Silence of the Lambs, 1991): a mariposa cabeça-de-morto sobre fundo pálido é o símbolo visual mais famoso do suspense.',
      aliases: ['The Silence of the Lambs'],
    },
    {
      kind: 'steps',
      prompt: 'Qual filme inspirou este cartaz?',
      clues: [
        {
          text: 'Faixa superior cinza-azulada sobre um abismo preto, divididos por um círculo branco.',
          svg: focusSvg('k05', 1),
        },
        {
          text: 'Anéis concêntricos descem na escuridão abaixo do contorno de uma xícara e uma haste inclinada.',
          svg: focusSvg('k05', 2),
        },
        {
          text: 'Uma xícara de porcelana com colher prateada cria ondas hipnóticas rumo ao vazio negro.',
          svg: focusSvg('k05', 3),
        },
      ],
      options: ['Corra!', 'Nós', 'Hereditário', 'Midsommar'],
      correct: [0],
      explanation:
        'Corra! (Get Out, 2017): o tilintar da colher na xícara de chá que dispara a hipnose e a queda no Lugar Afundado marcam o filme de Jordan Peele.',
      aliases: ['Get Out'],
    },
    {
      kind: 'steps',
      prompt: 'Qual filme inspirou este cartaz?',
      clues: [
        {
          text: 'Fundo negro-vulcânico cortado em diagonal por uma faixa laranja e brilho dourado.',
          svg: focusSvg('k06', 1),
        },
        {
          text: 'Um aro dourado inclinado flutua acima da silhueta angular de um pico sombrio.',
          svg: focusSvg('k06', 2),
        },
        {
          text: 'Um anel dourado faiscante paira sobre um vulcão escuro em meio a brasas incandescentes.',
          svg: focusSvg('k06', 3),
        },
      ],
      options: ['O Hobbit: Uma Jornada Inesperada', 'O Senhor dos Anéis: A Sociedade do Anel', 'Coração Valente', 'Gladiador'],
      correct: [1],
      explanation:
        'O Senhor dos Anéis: A Sociedade do Anel (2001): o Um Anel reluzindo em fogo sobre a Montanha da Perdição abre a trilogia épica.',
      aliases: ['The Lord of the Rings', 'A Sociedade do Anel', 'Senhor dos Anéis'],
    },
    {
      kind: 'steps',
      prompt: 'Qual filme inspirou este cartaz?',
      clues: [
        {
          text: 'Grande névoa cinza-azulada sobre uma faixa verde-oliva, com um oval escuro flutuando no meio.',
          svg: focusSvg('k07', 1),
        },
        {
          text: 'Um anel de tinta negra surge no alto acima de uma nave vertical pairando sobre colinas.',
          svg: focusSvg('k07', 2),
        },
        {
          text: 'Uma concha negra colossal flutua imóvel na neblina sob um símbolo circular de tinta escura.',
          svg: focusSvg('k07', 3),
        },
      ],
      options: ['Interestelar', 'Contato', 'A Chegada', 'Aniquilação'],
      correct: [2],
      explanation:
        'A Chegada (Arrival, 2016): a nave vertical envolta em névoa e os logogramas circulares de tinta representam a língua alienígena do filme de Denis Villeneuve.',
      aliases: ['Arrival'],
    },
    {
      kind: 'steps',
      prompt: 'Qual filme inspirou este cartaz?',
      clues: [
        {
          text: 'Um bloco retangular rosa-chiclete destacado no centro de um fundo cinza-carvão.',
          svg: focusSvg('k08', 1),
        },
        {
          text: 'O bloco rosa inclina-se em perspectiva diante da silhueta escura de arranha-céus.',
          svg: focusSvg('k08', 2),
        },
        {
          text: 'Uma barra de sabonete rosa cercada de bolhas flutua diante de torres comerciais iluminadas à noite.',
          svg: focusSvg('k08', 3),
        },
      ],
      options: ['Trainspotting: Sem Limites', 'Psicopata Americano', 'Laranja Mecânica', 'Clube da Luta'],
      correct: [3],
      explanation:
        'Clube da Luta (Fight Club, 1999): a icônica barra de sabonete rosa e o horizonte de prédios financeiros sintetizam a sátira de David Fincher.',
      aliases: ['Fight Club'],
    },
    {
      kind: 'steps',
      prompt: 'Qual filme inspirou este cartaz?',
      clues: [
        {
          text: 'Degradê de azul-turquesa iluminado a azul profundo, cortado por uma faixa laranja-coral.',
          svg: focusSvg('k09', 1),
        },
        {
          text: 'Feixes de sol descem pela água ao redor de um contorno retangular amarelo sobre um recife.',
          svg: focusSvg('k09', 2),
        },
        {
          text: 'Uma máscara de mergulho amarela solta bolhas acima de uma anêmona alaranjada sob raios de sol no mar.',
          svg: focusSvg('k09', 3),
        },
      ],
      options: ['Procurando Nemo', 'Luca', 'Moana: Um Mar de Aventuras', 'A Pequena Sereia'],
      correct: [0],
      explanation:
        'Procurando Nemo (Finding Nemo, 2003): a máscara de mergulho perdida no recife de anêmonas traz o endereço em Sydney que guia a busca pelo oceano.',
      aliases: ['Finding Nemo'],
    },
    {
      kind: 'steps',
      prompt: 'Qual filme inspirou este cartaz?',
      clues: [
        {
          text: 'Um clarão incandescente de laranja e branco-dourado explode em meio ao preto denso.',
          svg: focusSvg('k10', 1),
        },
        {
          text: 'A silhueta escura de um chapéu de aba larga surge contra a bola de fogo no fundo.',
          svg: focusSvg('k10', 2),
        },
        {
          text: 'Uma nuvem incandescente de teste no deserto ergue-se atrás de uma torre metálica e da silhueta de um chapéu.',
          svg: focusSvg('k10', 3),
        },
      ],
      options: ['Dunkirk', 'Oppenheimer', 'O Jogo da Imitação', 'A Teoria de Tudo'],
      correct: [1],
      explanation:
        'Oppenheimer (2023): a silhueta do chapéu de J. Robert Oppenheimer diante do clarão do teste Trinity no deserto define o pôster do longa de Christopher Nolan.',
    },
  ],

  montagem: [
    {
      kind: 'steps',
      prompt: 'Qual é o filme?',
      clues: [
        { text: 'Final dos anos 1990 · Brasil' },
        { text: 'Objeto-chave: cartas escritas à mão para passageiros que não sabem ler nem escrever.' },
        {
          text: 'Uma ex-professora ranzinza atravessa o país ao lado de um menino que perdeu a mãe para tentar encontrar o pai dele no sertão.',
        },
      ],
      options: ['Central do Brasil', 'O Auto da Compadecida', 'Que Horas Ela Volta?', 'Cidade de Deus'],
      correct: [0],
      explanation:
        'Central do Brasil (1998), de Walter Salles: Dora (Fernanda Montenegro) escreve cartas na estação ferroviária e parte numa viagem transformadora com Josué.',
      aliases: ['Central Station'],
    },
    {
      kind: 'steps',
      prompt: 'Qual é o filme?',
      clues: [
        { text: 'Meados dos anos 1990 · Estados Unidos (ambientado a partir de 1947)' },
        { text: 'Objeto-chave: um pequeno martelo de geólogo escondido dentro de um livro e um pôster na parede.' },
        {
          text: 'Um banqueiro condenado por um crime que jura não ter cometido constrói uma amizade duradoura na prisão enquanto planeja algo em silêncio por décadas.',
        },
      ],
      options: ['À Espera de um Milagre', 'Um Sonho de Liberdade', 'Fuga de Alcatraz', 'Papillon'],
      correct: [1],
      explanation:
        'Um Sonho de Liberdade (The Shawshank Redemption, 1994): Andy Dufresne usa o martelo de geólogo por quase vinte anos até a fuga por trás do pôster.',
      aliases: ['The Shawshank Redemption', 'Shawshank Redemption'],
    },
    {
      kind: 'steps',
      prompt: 'Qual é o filme?',
      clues: [
        { text: 'Início dos anos 2000 · Estados Unidos' },
        { text: 'Objeto-chave: fitas cassete gravadas em uma clínica clandestina e um saco cheio de objetos de um namoro.' },
        {
          text: 'Ao descobrir que a ex-namorada apagou as memórias do relacionamento, um homem contrata o mesmo procedimento, mas se arrepende no meio da noite.',
        },
      ],
      options: ['Ela', '500 Dias com Ela', 'Brilho Eterno de uma Mente sem Lembranças', 'Antes do Amanhecer'],
      correct: [2],
      explanation:
        'Brilho Eterno de uma Mente sem Lembranças (2004): Joel tenta esconder Clementine dentro das próprias recordações enquanto a clínica Lacuna apaga sua mente.',
      aliases: ['Eternal Sunshine of the Spotless Mind', 'Brilho Eterno'],
    },
    {
      kind: 'steps',
      prompt: 'Qual é o filme?',
      clues: [
        { text: 'Virada dos anos 2000 · Brasil (ambientado no sertão nordestino)' },
        { text: 'Objeto-chave: uma gaita que promete ressuscitar mortos e o testamento de uma cachorra enterrada em latim.' },
        {
          text: 'Dois amigos pobres sobrevivem na base da esperteza até encararem um cangaceiro temido e um julgamento decisivo no além.',
        },
      ],
      options: ['Lisbela e o Prisioneiro', 'Bacurau', 'O Pagador de Promessas', 'O Auto da Compadecida'],
      correct: [3],
      explanation:
        'Em O Auto da Compadecida (2000), João Grilo e Chicó inventam planos para sobreviver no sertão da Paraíba.',
      aliases: ["A Dog's Will"],
    },
    {
      kind: 'steps',
      prompt: 'Qual é o filme?',
      clues: [
        { text: 'Década de 2010 · Estados Unidos' },
        { text: 'Objeto-chave: baquetas manchadas de sangue, partituras perdidas e um balde cheio de gelo.' },
        {
          text: 'Um jovem baterista de jazz de um conservatório renomado entra em guerra psicológica com um maestro obsessivo por precisão.',
        },
      ],
      options: ['Whiplash: Em Busca da Perfeição', 'Cisne Negro', 'O Som do Silêncio', 'La La Land: Cantando Estações'],
      correct: [0],
      explanation:
        'Whiplash: Em Busca da Perfeição (2014): o embate entre o baterista Andrew Neiman e o maestro Terence Fletcher leva o jovem ao limite físico e emocional.',
      aliases: ['Whiplash'],
    },
    {
      kind: 'steps',
      prompt: 'Qual é o filme?',
      clues: [
        { text: 'Final dos anos 1990 · Itália (ambientado na Segunda Guerra Mundial)' },
        { text: 'Objeto-chave: um tanque de guerra prometido como prêmio final de uma gincana de mil pontos.' },
        {
          text: 'Levado com o filho pequeno para um campo de concentração, um pai usa humor e fantasia para convencer o garoto de que tudo não passa de um jogo.',
        },
      ],
      options: ['O Pianista', 'A Vida é Bela', 'A Lista de Schindler', 'O Menino do Pijama Listrado'],
      correct: [1],
      explanation:
        'A Vida é Bela (La vita è bella, 1997): Guido inventa as regras de uma grande competição valendo um tanque de verdade para proteger a inocência do filho Giosuè.',
      aliases: ['La vita è bella', 'Life Is Beautiful'],
    },
    {
      kind: 'steps',
      prompt: 'Qual é o filme?',
      clues: [
        { text: 'Década de 2020 · Estados Unidos' },
        { text: 'Objeto-chave: olhinhos de plástico colados em objetos e um pão redondo coberto com tudo o que existe.' },
        {
          text: 'Enquanto tenta fechar as contas da lavanderia da família diante da Receita, uma imigrante precisa acessar versões paralelas de si mesma para salvar sua filha.',
        },
      ],
      options: [
        'Doutor Estranho no Multiverso da Loucura',
        'Homem-Aranha no Aranhaverso',
        'Tudo em Todo o Lugar ao Mesmo Tempo',
        'Matrix',
      ],
      correct: [2],
      explanation:
        'Tudo em Todo o Lugar ao Mesmo Tempo (2022): Evelyn atravessa o multiverso entre o bagel niilista e os olhinhos de plástico gentis de Waymond.',
      aliases: ['Everything Everywhere All at Once', 'EEAAO'],
    },
    {
      kind: 'steps',
      prompt: 'Qual é o filme?',
      clues: [
        { text: 'Final dos anos 1990 · Estados Unidos' },
        { text: 'Objeto-chave: uma maçaneta vermelha que nunca cede e uma fita de áudio antiga de um paciente.' },
        {
          text: 'Um psicólogo infantil abalado por um trauma tenta ajudar um menino assustado que afirma enxergar pessoas já falecidas.',
        },
      ],
      options: ['Os Outros', 'Ilha do Medo', 'Sinais', 'O Sexto Sentido'],
      correct: [3],
      explanation:
        'Em O Sexto Sentido (1999), o vermelho acompanha os momentos em que o mundo sobrenatural se aproxima.',
      aliases: ['The Sixth Sense'],
    },
    {
      kind: 'steps',
      prompt: 'Qual é o filme?',
      clues: [
        { text: 'Década de 2020 · Brasil (ambientado no Rio de Janeiro dos anos 1970)' },
        { text: 'Objeto-chave: filmes caseiros em super-8 e um atestado oficial esperado por décadas.' },
        {
          text: 'Após o marido ex-deputado ser levado por agentes da ditadura militar, uma mãe de cinco filhos se reinventa como advogada e luta pela verdade.',
        },
      ],
      options: ['Ainda Estou Aqui', 'O Que É Isso, Companheiro?', 'Marighella', 'Bacurau'],
      correct: [0],
      explanation:
        'Ainda Estou Aqui (2024), de Walter Salles: a história real de Eunice Paiva após o desaparecimento de Rubens Paiva venceu o Oscar de Melhor Filme Internacional.',
      aliases: ["I'm Still Here"],
    },
    {
      kind: 'steps',
      prompt: 'Qual é o filme?',
      clues: [
        { text: 'Meados dos anos 1990 · Estados Unidos' },
        { text: 'Objeto-chave: uma pena branca levada pelo vento e uma caixa de bombons no ponto de ônibus.' },
        {
          text: 'Um homem simples do Alabama atravessa décadas da história americana — do tênis de mesa à Guerra do Vietnã — sem nunca esquecer o amor de infância.',
        },
      ],
      options: [
        'O Curioso Caso de Benjamin Button',
        'Forrest Gump: O Contador de Histórias',
        'A Vida Secreta de Walter Mitty',
        'Náufrago',
      ],
      correct: [1],
      explanation:
        'Forrest Gump: O Contador de Histórias (1994): a pena que abre e fecha o filme e a caixa de chocolates no banco de Savannah conduzem as memórias do protagonista.',
      aliases: ['Forrest Gump'],
    },
  ],

  emojis: [
    {
      kind: 'fixed',
      prompt: 'Que filme é representado por estes emojis?',
      clues: [
        { text: '🐀 👨‍🍳 🗼 🍲' },
        { text: 'rato, chef de cozinha, Torre Eiffel, ensopado' },
      ],
      options: ['Ratatouille', 'O Menu', 'Luca', 'Julie & Julia'],
      correct: [0],
      explanation:
        'Em Ratatouille (2007), um rato apaixonado por gastronomia sonha em cozinhar em Paris.',
    },
    {
      kind: 'fixed',
      prompt: 'Que filme é representado por estes emojis?',
      clues: [
        { text: '🏛️ ⚔️ 🐅 🌾' },
        { text: 'arena romana, espadas cruzadas, tigre, campo de trigo' },
      ],
      options: ['Tróia', 'Gladiador', '300', 'Ben-Hur'],
      correct: [1],
      explanation:
        'Gladiador (Gladiator, 2000): o general Maximus passa a mão pelos campos de trigo e enfrenta tigres na arena do Coliseu de Roma.',
      aliases: ['Gladiator'],
    },
    {
      kind: 'fixed',
      prompt: 'Que filme é representado por estes emojis?',
      clues: [
        { text: '🎸 💀 🌼 🌉' },
        { text: 'violão, caveira, flor alaranjada, ponte' },
      ],
      options: ['Encanto', 'Soul', 'Viva: A Vida é uma Festa', 'Divertida Mente'],
      correct: [2],
      explanation:
        'Viva: A Vida é uma Festa (Coco, 2017): Miguel atravessa a ponte de pétalas de cempasúchil rumo à Terra dos Mortos com seu violão.',
      aliases: ['Coco', 'Viva'],
    },
    {
      kind: 'fixed',
      prompt: 'Que filme é representado por estes emojis?',
      clues: [
        { text: '🦁 🌅 🐗 👑' },
        { text: 'leão, nascer do sol, javali, coroa' },
      ],
      options: ['Tarzan', 'Irmão Urso', 'Mogli: O Menino Lobo', 'O Rei Leão'],
      correct: [3],
      explanation:
        'O Rei Leão (The Lion King, 1994): do nascer do sol na savana à amizade com o javali Pumba, Simba amadurece para assumir o trono.',
      aliases: ['The Lion King'],
    },
    {
      kind: 'fixed',
      prompt: 'Que filme é representado por estes emojis?',
      clues: [
        { text: '🤠 🚀 🦖 🛏️' },
        { text: 'chapéu de caubói, foguete, dinossauro, cama' },
      ],
      options: ['Toy Story', 'Monstros S.A.', 'Os Incríveis', 'Carros'],
      correct: [0],
      explanation:
        'Toy Story (1995): Woody (caubói), Buzz Lightyear (patrulheiro espacial) e Rex (dinossauro) ganham vida no quarto de Andy.',
    },
    {
      kind: 'fixed',
      prompt: 'Que filme é representado por estes emojis?',
      clues: [
        { text: '🚗 🧽 🖌️ 🥋' },
        { text: 'carro, esponja, pincel, quimono de artes marciais' },
      ],
      options: ['O Tigre e o Dragão', 'Karatê Kid: A Hora da Verdade', 'Kung Fu Panda', 'Clube da Luta'],
      correct: [1],
      explanation:
        'Karatê Kid: A Hora da Verdade (1984): encerar carros e pintar cercas escondem os movimentos defensivos ensinados pelo Sr. Miyagi a Daniel.',
      aliases: ['The Karate Kid', 'Karatê Kid'],
    },
    {
      kind: 'fixed',
      prompt: 'Que filme é representado por estes emojis?',
      clues: [
        { text: '🦉 ✉️ 🚂 ⚡' },
        { text: 'coruja, carta, trem a vapor, raio' },
      ],
      options: ['A Bússola de Ouro', 'As Crônicas de Nárnia', 'Harry Potter e a Pedra Filosofal', 'O Mágico de Oz'],
      correct: [2],
      explanation:
        'Harry Potter e a Pedra Filosofal (2001): a cicatriz em forma de raio, as cartas entregues por corujas e o expresso a vapor levam o protagonista à escola de magia.',
      aliases: ['Harry Potter'],
    },
    {
      kind: 'fixed',
      prompt: 'Que filme é representado por estes emojis?',
      clues: [
        { text: '🎰 🐅 👶 🦷' },
        { text: 'cassino, tigre, bebê, dente' },
      ],
      options: ['Onze Homens e um Segredo', 'Superbad: É Hoje', 'Projeto X', 'Se Beber, Não Case!'],
      correct: [3],
      explanation:
        'Se Beber, Não Case! (The Hangover, 2009): após uma despedida de solteiro em Las Vegas, os amigos acordam com um tigre no banheiro, um bebê no armário e um dente a menos.',
      aliases: ['The Hangover', 'Se Beber Não Case'],
    },
    {
      kind: 'fixed',
      prompt: 'Que filme é representado por estes emojis?',
      clues: [
        { text: '📦 ✈️ 🏝️ 🏐' },
        { text: 'caixa de encomenda, avião, ilha deserta, bola de vôlei' },
      ],
      options: ['Náufrago', 'As Aventuras de Pi', 'A Praia', 'Perdido em Marte'],
      correct: [0],
      explanation:
        'Náufrago (Cast Away, 2000): após a queda de um avião de cargas, Chuck sobrevive anos em uma ilha deserta tendo a bola de vôlei Wilson como companhia.',
      aliases: ['Cast Away'],
    },
    {
      kind: 'fixed',
      prompt: 'Que filme é representado por estes emojis?',
      clues: [
        { text: '🚚 🧠 🟡 😢 😡' },
        { text: 'caminhão de mudança, cérebro, esfera amarela, lágrima, raiva' },
      ],
      options: ['Soul', 'Divertida Mente', 'Elementos', 'Up: Altas Aventuras'],
      correct: [1],
      explanation:
        'Divertida Mente (Inside Out, 2015): a mudança de Riley para São Francisco coloca Alegria, Tristeza, Raiva e as demais emoções em crise no centro de controle.',
      aliases: ['Inside Out'],
    },
  ],

  estreia: [
    {
      kind: 'order',
      prompt: 'Ordene os filmes do mais antigo ao mais recente.',
      clues: [{ text: 'Três marcos da ficção científica nos cinemas.' }],
      options: ['Matrix', 'A Chegada', 'Blade Runner: O Caçador de Androides'],
      correct: [2, 0, 1],
      explanation:
        'Ordem cronológica: Blade Runner: O Caçador de Androides (1982), Matrix (1999) e A Chegada (2016).',
    },
    {
      kind: 'order',
      prompt: 'Ordene os filmes do mais antigo ao mais recente.',
      clues: [{ text: 'Três animações inesquecíveis da Pixar.' }],
      options: ['Divertida Mente', 'Toy Story', 'Procurando Nemo'],
      correct: [1, 2, 0],
      explanation:
        'Ordem cronológica: Toy Story (1995), Procurando Nemo (2003) e Divertida Mente (2015).',
    },
    {
      kind: 'order',
      prompt: 'Ordene os filmes do mais antigo ao mais recente.',
      clues: [{ text: 'Três sucessos marcantes do cinema brasileiro.' }],
      options: ['Tropa de Elite', 'Bacurau', 'Central do Brasil'],
      correct: [2, 0, 1],
      explanation:
        'Ordem cronológica: Central do Brasil (1998), Tropa de Elite (2007) e Bacurau (2019).',
    },
    {
      kind: 'order',
      prompt: 'Ordene os filmes do mais antigo ao mais recente.',
      clues: [{ text: 'Três clássicos do suspense e do terror.' }],
      options: ['O Exorcista', 'Psicose', 'O Silêncio dos Inocentes'],
      correct: [1, 0, 2],
      explanation:
        'Ordem cronológica: Psicose (1960), O Exorcista (1973) e O Silêncio dos Inocentes (1991).',
    },
    {
      kind: 'order',
      prompt: 'Ordene os filmes do mais antigo ao mais recente.',
      clues: [{ text: 'Três vencedores do Oscar de Melhor Filme.' }],
      options: ['Parasita', 'O Poderoso Chefão', 'Gladiador'],
      correct: [1, 2, 0],
      explanation:
        'Ordem cronológica: O Poderoso Chefão (1972), Gladiador (2000) e Parasita (2019).',
    },
    {
      kind: 'order',
      prompt: 'Ordene os filmes do mais antigo ao mais recente.',
      clues: [{ text: 'Três grandes aventuras que marcaram gerações.' }],
      options: [
        'Jurassic Park: O Parque dos Dinossauros',
        'Os Caçadores da Arca Perdida',
        'Piratas do Caribe: A Maldição do Pérola Negra',
      ],
      correct: [1, 0, 2],
      explanation:
        'Ordem cronológica: Os Caçadores da Arca Perdida (1981), Jurassic Park: O Parque dos Dinossauros (1993) e Piratas do Caribe: A Maldição do Pérola Negra (2003).',
    },
    {
      kind: 'order',
      prompt: 'Ordene os filmes do mais antigo ao mais recente.',
      clues: [{ text: 'Três filmes de super-heróis que mudaram o gênero.' }],
      options: ['Homem-Aranha no Aranhaverso', 'Superman: O Filme', 'Batman: O Cavaleiro das Trevas'],
      correct: [1, 2, 0],
      explanation:
        'Ordem cronológica: Superman: O Filme (1978), Batman: O Cavaleiro das Trevas (2008) e Homem-Aranha no Aranhaverso (2018).',
    },
    {
      kind: 'order',
      prompt: 'Ordene os filmes do mais antigo ao mais recente.',
      clues: [{ text: 'Três animações que atravessaram décadas.' }],
      options: ['Shrek', 'Frozen: Uma Aventura Congelante', 'Bambi'],
      correct: [2, 0, 1],
      explanation:
        'Ordem cronológica: Bambi (1942), Shrek (2001) e Frozen: Uma Aventura Congelante (2013).',
    },
    {
      kind: 'order',
      prompt: 'Ordene os filmes do mais antigo ao mais recente.',
      clues: [{ text: 'Três mundos de fantasia nos cinemas.' }],
      options: ['Avatar', 'O Mágico de Oz', 'Harry Potter e a Pedra Filosofal'],
      correct: [1, 2, 0],
      explanation:
        'Ordem cronológica: O Mágico de Oz (1939), Harry Potter e a Pedra Filosofal (2001) e Avatar (2009).',
    },
    {
      kind: 'order',
      prompt: 'Ordene os filmes do mais antigo ao mais recente.',
      clues: [{ text: 'Três dramas inesquecíveis de épocas distintas.' }],
      options: ['A Rede Social', 'Sociedade dos Poetas Mortos', 'Forrest Gump: O Contador de Histórias'],
      correct: [1, 2, 0],
      explanation:
        'Ordem cronológica: Sociedade dos Poetas Mortos (1989), Forrest Gump: O Contador de Histórias (1994) e A Rede Social (2010).',
    },
  ],

  direcao: [
    {
      kind: 'steps',
      prompt: 'Quem dirigiu estes três filmes?',
      clues: [
        { text: 'Insônia (2002)' },
        { text: 'O Grande Truque (2006)' },
        { text: 'Interestelar (2014)' },
      ],
      options: ['Christopher Nolan', 'Denis Villeneuve', 'David Fincher', 'Ridley Scott'],
      correct: [0],
      explanation:
        'Christopher Nolan dirigiu solo os três longas, indo do suspense psicológico de Insônia às estruturas temporais de O Grande Truque e Interestelar.',
    },
    {
      kind: 'steps',
      prompt: 'Quem dirigiu estes três filmes?',
      clues: [
        { text: 'Encurralado (1971)' },
        { text: 'Prenda-me se For Capaz (2002)' },
        { text: 'Jurassic Park: O Parque dos Dinossauros (1993)' },
      ],
      options: ['Robert Zemeckis', 'Steven Spielberg', 'George Lucas', 'James Cameron'],
      correct: [1],
      explanation:
        'Steven Spielberg começou a chamar atenção com o suspense rodoviário Encurralado (Duel) antes de assinar sucessos como Jurassic Park e Prenda-me se For Capaz.',
    },
    {
      kind: 'steps',
      prompt: 'Quem dirigiu estes três filmes?',
      clues: [
        { text: 'Jackie Brown (1997)' },
        { text: 'Bastardos Inglórios (2009)' },
        { text: 'Pulp Fiction: Tempo de Violência (1994)' },
      ],
      options: ['Martin Scorsese', 'Guy Ritchie', 'Quentin Tarantino', 'Robert Rodriguez'],
      correct: [2],
      explanation:
        'Quentin Tarantino dirigiu os três filmes, marcados por diálogos longos, estrutura em capítulos e referências ao cinema de gênero.',
    },
    {
      kind: 'steps',
      prompt: 'Quem dirigiu estes três filmes?',
      clues: [
        { text: 'Depois de Horas (1985)' },
        { text: 'Os Infiltrados (2006)' },
        { text: 'Os Bons Companheiros (1990)' },
      ],
      options: ['Francis Ford Coppola', 'Brian De Palma', 'Michael Mann', 'Martin Scorsese'],
      correct: [3],
      explanation:
        'Martin Scorsese alterna a comédia noturna de Depois de Horas com retratos clássicos do crime como Os Bons Companheiros e Os Infiltrados.',
    },
    {
      kind: 'steps',
      prompt: 'Quem dirigiu estes três filmes?',
      clues: [
        { text: 'Porco Rosso: O Último Herói Romântico (1992)' },
        { text: 'O Castelo Animado (2004)' },
        { text: 'A Viagem de Chihiro (2001)' },
      ],
      options: ['Hayao Miyazaki', 'Makoto Shinkai', 'Satoshi Kon', 'Isao Takahata'],
      correct: [0],
      explanation:
        'Hayao Miyazaki dirigiu solo os três clássicos do Studio Ghibli, unindo aviação, fantasia e amadurecimento.',
    },
    {
      kind: 'steps',
      prompt: 'Quem dirigiu estes três filmes?',
      clues: [
        { text: 'Abril Despedaçado (2001)' },
        { text: 'Diários de Motocicleta (2004)' },
        { text: 'Central do Brasil (1998)' },
      ],
      options: ['José Padilha', 'Walter Salles', 'Kleber Mendonça Filho', 'Fernando Meirelles'],
      correct: [1],
      explanation:
        'Walter Salles dirigiu solo os três longas, conhecidos pelas jornadas de estrada e retratos íntimos da América Latina.',
    },
    {
      kind: 'steps',
      prompt: 'Quem dirigiu estes três filmes?',
      clues: [
        { text: 'Mother: A Busca pela Verdade (2009)' },
        { text: 'O Hospedeiro (2006)' },
        { text: 'Parasita (2019)' },
      ],
      options: ['Park Chan-wook', 'Akira Kurosawa', 'Bong Joon-ho', 'Hirokazu Kore-eda'],
      correct: [2],
      explanation:
        'Bong Joon-ho mistura suspense, crítica social e humor ácido em obras como O Hospedeiro, Mother e o vencedor do Oscar Parasita.',
    },
    {
      kind: 'steps',
      prompt: 'Quem dirigiu estes três filmes?',
      clues: [
        { text: 'Lady Bird: A Hora de Voar (2017)' },
        { text: 'Adoráveis Mulheres (2019)' },
        { text: 'Barbie (2023)' },
      ],
      options: ['Sofia Coppola', 'Chloé Zhao', 'Celine Song', 'Greta Gerwig'],
      correct: [3],
      explanation:
        'Greta Gerwig estreou na direção solo com Lady Bird, adaptou Adoráveis Mulheres e levou Barbie ao topo das bilheterias mundiais.',
    },
    {
      kind: 'steps',
      prompt: 'Quem dirigiu estes três filmes?',
      clues: [
        { text: 'O Segredo do Abismo (1989)' },
        { text: 'O Exterminador do Futuro 2: O Julgamento Final (1991)' },
        { text: 'Titanic (1997)' },
      ],
      options: ['James Cameron', 'Ridley Scott', 'Peter Jackson', 'George Miller'],
      correct: [0],
      explanation:
        'James Cameron combinou inovação técnica, grandes produções marítimas e ficção científica nos três títulos.',
    },
    {
      kind: 'steps',
      prompt: 'Quem dirigiu estes três filmes?',
      clues: [
        { text: 'Zodíaco (2007)' },
        { text: 'A Rede Social (2010)' },
        { text: 'Clube da Luta (1999)' },
      ],
      options: ['Denis Villeneuve', 'David Fincher', 'Darren Aronofsky', 'Paul Thomas Anderson'],
      correct: [1],
      explanation:
        'David Fincher imprimiu precisão obsessiva e clima sombrio em investigações e dramas modernos como Zodíaco, A Rede Social e Clube da Luta.',
    },
  ],
} satisfies Record<string, Question[]>
