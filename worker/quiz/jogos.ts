import type { Question } from '../../shared/quiz.ts'
import { capas, mapas } from './jogos-art.ts'

type Jogos = [string, string, string, string]
type Trio = [string, string, string]
type Acao = [botao: string, pista: string]

// The dealer shuffles the options and remaps both answers.
function etapas(prompt: string) {
  return (options: Jogos, texts: Trio, explanation: string, images?: Trio): Question => ({
    kind: 'steps', prompt, options, correct: [0], explanation,
    clues: texts.map((text, i) => images ? { text, svg: images[i] } : { text }),
  })
}

function explorar(prompt: string) {
  return (options: Jogos, choices: [Acao, Acao, Acao], explanation: string): Question => ({
    kind: 'explore', prompt, options, correct: [0], explanation,
    actions: choices.map(([action]) => action),
    clues: choices.map(([, text]) => ({ text })),
  })
}

function manual(extra: Jogos, options: Trio, falsa: 0 | 1 | 2, explanation: string): Question {
  return {
    kind: 'manual', prompt: 'Qual regra é falsa e de qual jogo é o manual?',
    options, extra, correct: [falsa, 0], explanation, clues: [],
  }
}

const mapa = etapas('Mapa de pistas · Qual é o jogo?')
const capa = etapas('Que jogo inspirou esta capa autoral?')
const voltar = etapas('De qual jogo são estes últimos segundos?')
const controle = explorar('Aperte um botão. Que jogo você está jogando?')
const visitar = explorar('Escolha um destino. Em qual jogo você está?')
const mochila = explorar('Abra um bolso. De qual jogo vieram os itens?')
const turno = explorar('Investigue o turno. Em qual jogo você trabalha?')

export const jogos = {
  minimapa: [
    mapa(['League of Legends', 'Brawl Stars', 'Overwatch 2', 'Clash Royale'],
      ['Duas pontas opostas cercam uma área de mata.', 'Três rotas ligam as bases. A do meio corta a mata na diagonal.', 'Torres guardam o caminho até o cristal de cada equipe.'],
      'Em Summoner’s Rift, as três rotas levam ao Nexus inimigo.', mapas.arena),
    mapa(['Among Us', 'Dead Space', 'Starfield', 'No Man’s Sky'],
      ['O casco se afunila à direita.', 'Do setor elétrico, dá para seguir pelos corredores até a proa.', 'Há um reator à esquerda, um botão de reunião no refeitório e navegação à direita.'],
      'Na nave The Skeld, a tripulação pode convocar uma reunião no refeitório.', mapas.nave),
    mapa(['Rocket League', 'EA Sports FC 25', 'eFootball', 'NBA 2K25'],
      ['Uma arena fechada tem cantos arredondados.', 'O trajeto acompanha as paredes e corta o centro da arena.', 'Há dois gols, uma bola gigante e pontos para recarregar o turbo.'],
      'No estádio DFH, os carros coletam turbo pelo campo e sobem pelas paredes.', mapas.campo),
    mapa(['Stardew Valley', 'Animal Crossing: New Horizons', 'The Sims 4', 'Hay Day'],
      ['O vale fica entre as montanhas e a costa.', 'A estrada sai da fazenda e chega à vila. Uma trilha desce até a praia.', 'Ao norte da vila há uma mina. Na praia, dá para pescar no píer.'],
      'A Vila Pelicanos fica entre a fazenda, a praia e o caminho para as minas.', mapas.vale),
    mapa(['Counter-Strike 2', 'Rainbow Six Siege', 'Call of Duty: Warzone', 'Apex Legends'],
      ['Dois pátios ocupam os extremos de uma cidade no deserto.', 'O ataque pode avançar pelo fundo, pelo meio ou pelos túneis.', 'Há portas duplas no meio e dois pontos para plantar a C4.'],
      'Na Dust II, as portas do meio e os túneis para o B são passagens clássicas.', mapas.deserto),
    mapa(['VALORANT', 'Counter-Strike 2', 'Fortnite', 'Overwatch 2'],
      ['Um conjunto de pátios forma um leque.', 'O ataque se divide entre três frentes e pode passar pela garagem.', 'Em qualquer um dos três alvos dá para plantar a Spike.'],
      'Haven tem três pontos de plantio, A, B e C. A garagem dá acesso ao C.', mapas.templo),
    mapa(['Clash Royale', 'Clash of Clans', 'League of Legends', 'Boom Beach'],
      ['Um rio separa dois territórios simétricos.', 'Duas pontes ligam as margens.', 'Cada lado tem duas torres de defesa e uma torre com coroa.'],
      'Na arena clássica, as tropas cruzam as pontes para atacar as torres da coroa.', mapas.rio),
    mapa(['Subway Surfers', 'Temple Run 2', 'Sonic Dash', 'Jetpack Joyride'],
      ['Há três faixas paralelas cheias de obstáculos compridos.', 'O percurso muda de faixa para desviar de veículos.', 'Os trilhos têm moedas e um par de tênis que aumenta o salto.'],
      'Na corrida clássica, os supertênis permitem saltar por cima dos trens.', mapas.trilhos),
    mapa(['Fall Guys', 'Mario Kart 8 Deluxe', 'Rocket League', 'Trackmania'],
      ['A pista se estreita perto da chegada.', 'Várias barreiras atravessam o percurso. Só algumas passagens funcionam.', 'O grupo precisa derrubar portas de verdade e evitar as falsas até a última fileira.'],
      'Na prova Door Dash, a multidão testa as portas até achar as que cedem.', mapas.portas),
    mapa(['Bomberman', 'Pac-Man', 'Snake', 'Donkey Kong'],
      ['Pilares fixos dividem um pequeno labirinto.', 'Corredores retos se cruzam em ângulos de 90 graus.', 'Bombas nos cruzamentos espalham fogo em cruz e abrem caminho entre blocos.'],
      'No Bomberman clássico, os pilares barram as explosões e os blocos frágeis se quebram.', mapas.labirinto),
  ],
  controle: [
    controle(['Rocket League', 'Trackmania', 'Forza Horizon 5', 'Mario Kart 8 Deluxe'], [
      ['Acelerar', 'O carro sobe pela parede da arena.'],
      ['Pular', 'As quatro rodas saem do chão. Um segundo toque pode virar o carro no ar.'],
      ['Usar turbo', 'Com o bico para cima, o carro voa para disputar uma bola.'],
    ], 'O salto e o turbo permitem fazer um gol sem tocar o chão.'),
    controle(['Minecraft', 'Terraria', 'Roblox', 'The Forest'], [
      ['Segurar', 'Um tronco se parte e vira um bloco que cabe no inventário.'],
      ['Montar', 'Quatro tábuas em um quadrado formam uma bancada de trabalho.'],
      ['Agachar', 'Você pode andar até a beirada de um bloco sem cair.'],
    ], 'A bancada feita com quatro tábuas abre uma grade de criação de 3 por 3.'),
    controle(['Super Mario Odyssey', 'Sonic Frontiers', 'Crash Bandicoot 4', 'Astro Bot'], [
      ['Arremessar', 'Seu boné acerta um inimigo e volta para a sua cabeça.'],
      ['Saltar', 'Você pode quicar no próprio boné para alcançar uma plataforma.'],
      ['Capturar', 'Você assume o controle de um dinossauro de bigode.'],
    ], 'Cappy funciona como plataforma e permite controlar até um T. rex.'),
    controle(['Portal 2', 'Half-Life 2', 'BioShock', 'Control'], [
      ['Disparar', 'Um círculo azul se abre numa placa branca.'],
      ['Usar o outro gatilho', 'Surge uma abertura laranja que mostra outra parte da sala.'],
      ['Soltar', 'O cubo cai sobre um botão vermelho e mantém a porta aberta.'],
    ], 'Os dois gatilhos criam passagens conectadas nas câmaras de teste.'),
    controle(['God of War (2018)', 'Dark Souls III', 'Ghost of Tsushima', 'Elden Ring'], [
      ['Mirar', 'O machado arremessado congela uma engrenagem.'],
      ['Chamar', 'O machado atravessa a sala de volta para a sua mão.'],
      ['Dar uma ordem', 'Seu filho atira uma flecha no inimigo.'],
    ], 'Kratos recupera o machado Leviatã à distância e luta ao lado de Atreus.'),
    controle(['Fortnite', 'Free Fire', 'PUBG: Battlegrounds', 'Call of Duty: Warzone'], [
      ['Golpear', 'A picareta arranca material de uma parede.'],
      ['Construir', 'Uma rampa de madeira aparece no meio do tiroteio.'],
      ['Editar', 'Você recorta uma janela na parede que acabou de erguer.'],
    ], 'Na modalidade com construção, as peças podem ser editadas durante o combate.'),
    controle(['The Legend of Zelda: Tears of the Kingdom', 'Genshin Impact', 'Immortals Fenyx Rising', 'Horizon Forbidden West'], [
      ['Juntar', 'Você cola rodas e um volante numa tábua.'],
      ['Atravessar', 'Você sobe pelo teto e sai no andar de cima.'],
      ['Reverter', 'Uma pedra caída refaz o caminho de volta ao céu.'],
    ], 'Ultrahand, Ascend e Recall são habilidades do braço de Link.'),
    controle(['Mortal Kombat 11', 'Street Fighter 6', 'Tekken 8', 'Super Smash Bros. Ultimate'], [
      ['Defender', 'Um botão dedicado bloqueia o golpe, mesmo sem recuar.'],
      ['Combinar gatilhos', 'Com pouca vida, você pode desferir um Fatal Blow.'],
      ['Finalizar', 'Depois da vitória, uma sequência de comandos dispara um Fatality.'],
    ], 'O Fatal Blow pode virar o combate. O Fatality vem depois do golpe decisivo.'),
    controle(['Splatoon 3', 'Overwatch 2', 'Brawl Stars', 'VALORANT'], [
      ['Atirar', 'A munição cobre o chão com a cor da sua equipe.'],
      ['Mergulhar', 'Você nada pela tinta da sua cor e recarrega o tanque.'],
      ['Subir', 'Uma parede pintada pela sua equipe vira uma rota de nado.'],
    ], 'A tinta da equipe serve de caminho, esconderijo e fonte de munição.'),
    controle(['GTA V', 'Mafia: Definitive Edition', 'Watch Dogs 2', 'Cyberpunk 2077'], [
      ['Trocar', 'A câmera sobe sobre a cidade e desce até outro dos três protagonistas.'],
      ['Ativar habilidade', 'Com Franklin ao volante, o tempo desacelera nas curvas.'],
      ['Chamar um táxi', 'Uma ligação para a Downtown Cab Co. pede uma corrida.'],
    ], 'No modo história de Los Santos, você alterna entre Franklin, Michael e Trevor.'),
  ],
  capajogo: [
    capa(['Red Dead Redemption 2', 'GTA V', 'Far Cry 5', 'Days Gone'],
      ['Uma fivela dourada prende uma faixa de couro.', 'Um chapéu de aba larga descansa na cerca.', 'O sol se põe atrás dos paredões do Velho Oeste.'],
      'A arte evoca a vida de fora da lei de Arthur Morgan no faroeste de 2018.', capas.oeste),
    capa(['Subnautica', 'No Man’s Sky', 'Outer Wilds', 'Astroneer'],
      ['O vidro redondo reflete uma luz azul.', 'A escotilha pertence a uma cápsula de fuga.', 'A cápsula flutua sobre um recife de um planeta coberto de água.'],
      'Na aventura original de 2018, a cápsula 5 é seu primeiro abrigo no oceano alienígena.', capas.oceano),
    capa(['Minecraft', 'Terraria', 'Stardew Valley', 'Don’t Starve'],
      ['Quadradinhos verdes se misturam à terra.', 'O gramado é a face de um cubo de terra.', 'Do tronco das árvores às nuvens, tudo segue o corte dos blocos.'],
      'A paisagem de blocos remete ao jogo que chegou à versão 1.0 em 2011.', capas.blocos),
    capa(['Forza Horizon 5', 'Need for Speed Heat', 'Gran Turismo 7', 'The Crew Motorfest'],
      ['Um reflexo rosa corta a lateral metálica.', 'Um esportivo dispara pela estrada.', 'Balões e bandeiras marcam um festival automobilístico no deserto mexicano.'],
      'A edição de 2021 leva o festival de corrida às estradas do México.', capas.festival),
    capa(['Sea of Thieves', 'Raft', 'Subnautica', 'Dredge'],
      ['Uma agulha bicolor aponta o norte.', 'A bússola repousa sobre um mapa marcado com um X.', 'Do convés, dá para ver navios a vela disputando o tesouro.'],
      'No jogo pirata de 2018, tripulações seguem mapas para desenterrar baús.', capas.tesouro),
    capa(['Stray', 'Cyberpunk 2077', 'Watch Dogs: Legion', 'Ghostwire: Tokyo'],
      ['Quatro marcas arredondadas brilham no escuro.', 'Uma pegada de gato aparece num letreiro de neon.', 'O beco da cidade murada está cheio de cabos e letreiros de robôs.'],
      'O gato de rua explora uma cidade povoada por robôs na aventura de 2022.', capas.beco),
    capa(['Guitar Hero III: Legends of Rock', 'Just Dance 2024 Edition', 'Beat Saber', 'osu!'],
      ['Linhas claras atravessam duas peças pretas.', 'São cordas sobre os captadores de uma guitarra.', 'Cinco botões coloridos se alinham diante do palco.'],
      'Na edição de 2007, as cinco cores indicam as casas no controle em forma de guitarra.', capas.palco),
    capa(['Portal 2', 'Half-Life 2', 'Control', 'The Talos Principle'],
      ['Uma peça branca tem juntas de metal.', 'Um cubo repousa na câmara de testes.', 'Duas aberturas ovais, uma azul e outra laranja, ligam as paredes.'],
      'A sequência de 2011 usa passagens conectadas para transportar objetos pelo laboratório.', capas.laboratorio),
    capa(['The Last of Us', 'Days Gone', 'Dying Light', 'State of Decay 2'],
      ['Duas lentes embaçadas refletem a luz.', 'Uma máscara com filtro protege contra os esporos.', 'A vegetação tomou os prédios depois da infecção por fungos.'],
      'No jogo original de 2013, Joel usa máscara para atravessar nuvens de esporos de Cordyceps.', capas.quarentena),
    capa(['Firewatch', 'The Long Dark', 'The Forest', 'Green Hell'],
      ['O sol ilumina janelas lado a lado.', 'Uma cabine com antena se apoia em vigas altas.', 'Da torre no meio dos pinheiros, dá para ver fumaça subindo da floresta.'],
      'Na aventura de 2016, Henry passa o verão numa torre de observação no Wyoming.', capas.vigia),
  ],
  destinos: [
    visitar(['Stardew Valley', 'Animal Crossing: New Horizons', 'Harvest Moon: Back to Nature', 'Hay Day'], [
      ['Mina', 'Quebre pedras até achar uma escada. A cada cinco andares, o elevador ganha uma parada.'],
      ['Fazenda', 'Colha as chirívias que cresceram das sementes deixadas pelo prefeito Lewis.'],
      ['Praia', 'Encontre Willy no píer para ganhar uma vara de bambu.'],
    ], 'Willy e Lewis ajudam o recém-chegado à Vila Pelicanos.'),
    visitar(['GTA: San Andreas', 'GTA V', 'Mafia II', 'Watch Dogs 2'], [
      ['Academia', 'Levante peso para aumentar os músculos de CJ.'],
      ['Bairro', 'Recupere territórios para a gangue da Grove Street.'],
      ['Lanchonete', 'Peça uma refeição no Cluckin’ Bell e acompanhe o ganho de gordura.'],
    ], 'CJ pode mudar o próprio físico e disputar bairros de Los Santos.'),
    visitar(['Hogwarts Legacy', 'Bully', 'The Sims 4', 'Persona 5 Royal'], [
      ['Estufa', 'Cultive mandrágoras para usar em combate.'],
      ['Sala secreta', 'Cuide de animais mágicos nos viveiros da Sala Precisa.'],
      ['Vilarejo', 'Compre uma varinha na loja do Olivaras em Hogsmeade.'],
    ], 'A Sala Precisa funciona como base para preparar poções, cultivar plantas e cuidar dos animais.'),
    visitar(['The Witcher 3: Wild Hunt', 'Skyrim', 'Elden Ring', 'Dragon Age: Inquisition'], [
      ['Taverna', 'Desafie o dono para uma partida de Gwent.'],
      ['Estrada', 'Leia os contratos de monstros no quadro de avisos.'],
      ['Pântano', 'Investigue os rastros das Moiras do Brejo Retorcido.'],
    ], 'Geralt aceita contratos e coleciona cartas de Gwent entre uma viagem e outra.'),
    visitar(['Pokémon GO', 'Pikmin Bloom', 'Monster Hunter Now', 'Clash of Clans'], [
      ['Praça', 'Gire o disco de uma parada para recolher bolas e poções.'],
      ['Ginásio', 'Junte outros treinadores para enfrentar o chefe de uma reide.'],
      ['Parque', 'Caminhe com o celular para chocar ovos nas incubadoras.'],
    ], 'As Poképaradas dão itens e os ginásios recebem reides no mapa do mundo real.'),
    visitar(['Elden Ring', 'Dark Souls III', 'Bloodborne', 'Sekiro: Shadows Die Twice'], [
      ['Ruínas', 'Siga a luz dourada que parte de um local de graça.'],
      ['Campo aberto', 'Assobie para chamar Torrent, a montaria espectral.'],
      ['Refúgio', 'Reforce suas armas com Hewg na Mesa-Redonda.'],
    ], 'Torrent e os locais de graça ajudam na exploração das Terras Intermédias.'),
    visitar(['Animal Crossing: New Horizons', 'Stardew Valley', 'The Sims 4', 'Disney Dreamlight Valley'], [
      ['Aeroporto', 'Use um código Dodo para visitar a ilha de outra pessoa.'],
      ['Museu', 'Leve fósseis para uma coruja identificar.'],
      ['Praia', 'Desenterre moluscos para preparar isca de pesca.'],
    ], 'O aeroporto da Dodo Airlines conecta as ilhas dos jogadores.'),
    visitar(['Hades', 'Dead Cells', 'Hollow Knight', 'Diablo IV'], [
      ['Pátio', 'Teste uma arma infernal no esqueleto que serve de alvo.'],
      ['Quarto', 'Gaste Escuridão no Espelho da Noite.'],
      ['Salão', 'Faça carinho em Cérbero antes de tentar outra fuga.'],
    ], 'Zagreu volta à casa do pai entre as tentativas de escapar do submundo.'),
    visitar(['Minecraft', 'Terraria', 'LEGO Fortnite Odyssey', 'Valheim'], [
      ['Vila', 'Troque esmeraldas com um bibliotecário por livros encantados.'],
      ['Fortaleza', 'Localize a sala com uma moldura que recebe doze olhos.'],
      ['Outra dimensão', 'Negocie barras de ouro com piglins no Nether.'],
    ], 'Os olhos de ender ativam o acesso ao Fim, e os piglins vivem no Nether.'),
    visitar(['Genshin Impact', 'Honkai: Star Rail', 'Tower of Fantasy', 'Wuthering Waves'], [
      ['Cidade do vento', 'Plane sobre os telhados de Mondstadt.'],
      ['Porto', 'Acompanhe o ritual de despedida de Rex Lapis em Liyue.'],
      ['Santuário', 'Ofereça selos Electro à Cerejeira Sagrada de Inazuma.'],
    ], 'Mondstadt, Liyue e Inazuma ficam no continente de Teyvat.'),
  ],
  mochila: [
    mochila(['Resident Evil 4 (2005)', 'Silent Hill 2', 'The Last of Us', 'Dead Space'], [
      ['Bolso lateral', 'Uma erva amarela aumenta a vida máxima quando combinada com uma verde.'],
      ['Estojo', 'Uma granada de luz elimina parasitas que já saíram da cabeça dos inimigos.'],
      ['Fundo falso', 'Espinélios podem ser vendidos ao mercador por pesetas.'],
    ], 'No original de 2005, Leon vende espinélios e organiza armas e ervas na maleta.'),
    mochila(['Free Fire', 'PUBG: Battlegrounds', 'Apex Legends', 'Fortnite'], [
      ['Bolso de cima', 'Uma granada ergue uma parede de gel para cortar a linha de tiro.'],
      ['Divisória', 'Um cogumelo fornece pontos de energia que podem virar vida.'],
      ['Bolso da frente', 'Um inalador recupera vida e energia enquanto você se move.'],
    ], 'A parede de gel cria cobertura imediata, e o inalador recupera HP e EP.'),
    mochila(['The Last of Us', 'Days Gone', 'Resident Evil 2', 'Left 4 Dead 2'], [
      ['Pano enrolado', 'Um trapo e álcool servem tanto para um curativo quanto para um coquetel molotov.'],
      ['Caixa de metal', 'Lâmina e fita viram uma faca improvisada que também abre portas trancadas.'],
      ['Frasco', 'Suplementos permitem melhorar a capacidade de Joel de ouvir inimigos.'],
    ], 'A mesma faca improvisada pode abrir uma sala ou salvar Joel de um estalador.'),
    mochila(['Terraria', 'Minecraft', 'Starbound', 'Core Keeper'], [
      ['Saco de tecido', 'Uma nuvem dentro de uma garrafa permite dar um segundo salto.'],
      ['Bolsa de couro', 'O espelho mágico leva você de volta ao ponto de renascimento.'],
      ['Caixa de madeira', 'Um boneco vodu do Guia pode ser jogado na lava para chamar a Parede de Carne.'],
    ], 'Sacrificar o Guia no submundo invoca a Parede de Carne.'),
    mochila(['Hollow Knight', 'Ori and the Blind Forest', 'Celeste', 'Cuphead'], [
      ['Estojo', 'Um ferrão é a arma que você leva ao ferreiro para reforçar.'],
      ['Bolso interno', 'Um amuleto de bússola revela sua posição no mapa quando equipado.'],
      ['Envelope', 'Uma pena registra novos caminhos no mapa quando você descansa num banco.'],
    ], 'Em Hallownest, a pena atualiza o mapa e a bússola ocupa um encaixe de amuleto.'),
    mochila(['The Legend of Zelda: Breath of the Wild', 'Skyrim', 'The Witcher 3: Wild Hunt', 'Elden Ring'], [
      ['Bolso de trás', 'Um escudo também serve de prancha para descer encostas.'],
      ['Bolsa de sementes', 'Sementes Korok são trocadas com Hestu por mais espaço para equipamentos.'],
      ['Estojo de viagem', 'Uma pedra Sheikah permite criar bombas remotas redondas ou cúbicas.'],
    ], 'O módulo de bombas da pedra Sheikah oferece os dois formatos.'),
    mochila(['Dark Souls', 'Bloodborne', 'Sekiro: Shadows Die Twice', 'Monster Hunter: World'], [
      ['Porta-frascos', 'O frasco de Estus recupera vida e volta a encher nas fogueiras.'],
      ['Bolso pequeno', 'Uma humanidade pode reverter o estado de vazio na fogueira.'],
      ['Compartimento fundo', 'Um osso do regresso leva você à última fogueira sem perder as almas.'],
    ], 'No primeiro jogo da série, a humanidade permite recuperar a forma humana.'),
    mochila(['Animal Crossing: New Horizons', 'Stardew Valley', 'Hay Day', 'The Sims 4'], [
      ['Bolso comprido', 'Uma vara permite saltar por cima dos rios da ilha.'],
      ['Bolso de rede', 'O estilingue derruba presentes presos a balões.'],
      ['Carteira', 'Um bilhete de milhas Nook paga uma viagem a uma ilha misteriosa.'],
    ], 'A vara ajuda a explorar a própria ilha, e o bilhete permite conhecer outras.'),
    mochila(['Fortnite', 'Free Fire', 'Apex Legends', 'Call of Duty: Warzone'], [
      ['Garrafa', 'Uma minipoção dá 25 de escudo, mas só funciona até chegar a 50.'],
      ['Bolso elástico', 'Uma granada de onda de choque lança você longe sem dano de queda.'],
      ['Compartimento azul', 'Um cartão de reinicialização permite trazer um colega de volta numa van.'],
    ], 'A van de reinicialização usa os cartões dos aliados eliminados.'),
    mochila(['The Witcher 3: Wild Hunt', 'Dragon Age: Inquisition', 'Skyrim', 'Baldur’s Gate 3'], [
      ['Frasco verde', 'A poção Andorinha regenera vitalidade, mas aumenta a toxicidade.'],
      ['Bolso de prata', 'Óleo contra necrófagos aumenta o dano da espada contra afogadores.'],
      ['Estojo de bombas', 'Uma bomba de Samum pode destruir um ninho de monstros.'],
    ], 'Geralt combina poções, óleos e bombas para caçar monstros.'),
  ],
  retrocesso: [
    voltar(['Among Us', 'Fall Guys', 'Keep Talking and Nobody Explodes', 'Overcooked! 2'],
      ['Agora, alguém acaba de ser lançado no espaço.', 'Antes disso, a tripulação votou em quem expulsar.', 'Tudo começou quando alguém reportou um corpo na Elétrica.'],
      'Na nave The Skeld, reportar um corpo abre a discussão que pode levar à ejeção.'),
    voltar(['Counter-Strike 2', 'Overwatch 2', 'Apex Legends', 'Rainbow Six Siege'],
      ['A equipe de defesa acaba de salvar a rodada por um segundo.', 'Um jogador ficou parado por cinco segundos usando um kit.', 'A C4 já estava apitando no ponto B da Inferno.'],
      'Com o kit, um contraterrorista desarma a C4 em cinco segundos.'),
    voltar(['Rocket League', 'EA Sports FC 25', 'Mario Kart 8 Deluxe', 'Forza Horizon 5'],
      ['Uma explosão acaba de lançar todo mundo para longe do gol.', 'Um carro tocou a bola de cabeça para baixo.', 'O atacante subiu pela parede e gastou o turbo para voar.'],
      'O toque aéreo marcou um gol e ativou a explosão na rede.'),
    voltar(['Minecraft', 'Terraria', 'Rust', 'Valheim'],
      ['Acabou de abrir uma cratera ao lado da casa.', 'Um chiado ficou mais alto e uma criatura verde piscou.', 'O jogador estava de costas, organizando itens no baú, quando um creeper se aproximou.'],
      'Ao chegar perto do jogador, o creeper chia antes de explodir.'),
    voltar(['Mario Kart 8 Deluxe', 'Crash Team Racing Nitro-Fueled', 'Forza Horizon 5', 'Team Sonic Racing'],
      ['O líder acaba de perder duas posições na reta final.', 'Uma explosão azul fez o kart rodopiar.', 'Lá atrás, um rival lançou um casco com espinhos que foi atrás do primeiro colocado.'],
      'O casco azul procura quem está na liderança da corrida.'),
    voltar(['League of Legends', 'Dota 2', 'Smite', 'Clash Royale'],
      ['Os minions aliados acabam de ganhar uma aura roxa.', 'O caçador garantiu o último golpe no monstro do rio com Golpear.', 'Os cinco aliados estavam no covil do Barão Na’Shor.'],
      'A Mão do Barão fortalece os minions próximos de quem recebeu o efeito.'),
    voltar(['Tetris', 'Candy Crush Saga', '2048', 'Dr. Mario'],
      ['Quatro linhas somem de uma vez.', 'Uma barra vertical de quatro quadrados encaixou na lateral.', 'A pilha tinha um buraco de uma coluna à espera da peça em I.'],
      'A peça em I na vertical consegue completar quatro linhas de uma só vez.'),
    voltar(['Fall Guys', 'Fortnite', 'Gang Beasts', 'Human: Fall Flat'],
      ['Vários competidores caem do painel de classificação.', 'A última vaga foi preenchida na linha de chegada.', 'Um grupo de jujubas mergulhou pela última porta que cedeu na corrida.'],
      'Na corrida Door Dash, só quem chega a tempo avança para a próxima prova.'),
    voltar(['VALORANT', 'Counter-Strike 2', 'Overwatch 2', 'Rainbow Six Siege'],
      ['A defesa vence a rodada com um jogador ainda vivo do outro lado.', 'Uma agente terminou de desarmar o dispositivo a partir da metade.', 'O colega tinha completado a primeira metade do desarme da Spike antes de cair.'],
      'O desarme da Spike tem um ponto de progresso que outro aliado pode aproveitar.'),
    voltar(['Pac-Man', 'Bomberman', 'Snake', 'Donkey Kong'],
      ['Dois olhos correm de volta para o centro do labirinto.', 'O perseguidor ficou azul e acabou devorado.', 'Segundos antes, o jogador tinha comido uma das pastilhas grandes dos cantos.'],
      'A pastilha especial inverte a perseguição e deixa os fantasmas vulneráveis.'),
  ],
  manual: [
    manual(['Minecraft', 'Terraria', 'Rust', 'Valheim'],
      ['Uma picareta de madeira já permite extrair diamantes.', 'Oito pedregulhos em volta de um espaço vazio formam uma fornalha.', 'Uma cama explode se você tentar dormir no Nether.'], 0,
      'Com uma picareta de madeira, o minério quebra e não rende a gema. Uma de ferro resolve.'),
    manual(['Among Us', 'Dead by Daylight', 'Goose Goose Duck', 'Project Winter'],
      ['Tripulantes fantasmas ainda podem concluir tarefas.', 'Tripulantes fantasmas podem votar nas reuniões.', 'Um impostor pode sabotar o reator da nave The Skeld.'], 1,
      'Tripulantes mortos continuam fazendo tarefas, mas perdem o voto.'),
    manual(['Rocket League', 'EA Sports FC 25', 'Trackmania', 'Mario Kart 8 Deluxe'],
      ['No modo padrão, os carros podem correr pelas paredes.', 'Um gol contra conta para o adversário.', 'No modo padrão, a partida acaba assim que o relógio zera, mesmo com a bola no ar.'], 2,
      'Com o relógio zerado, a jogada continua até a bola tocar o chão ou entrar no gol.'),
    manual(['Stardew Valley', 'Hay Day', 'Animal Crossing: New Horizons', 'The Sims 4'],
      ['Cada estação dura 28 dias.', 'O regador precisa ser reabastecido depois de cada planta.', 'Na Vila Pelicanos, dá para doar artefatos ao museu.'], 1,
      'Mesmo o regador inicial guarda água para várias regas.'),
    manual(['Counter-Strike 2', 'VALORANT', 'Rainbow Six Siege', 'Call of Duty: Warzone'],
      ['Na Dust II, o kit de desarme fica com os terroristas.', 'A C4 pode ser plantada no A ou no B.', 'Sem o kit, desarmar a C4 leva dez segundos.'], 0,
      'O kit é dos contraterroristas e reduz o tempo de desarme de dez para cinco segundos.'),
    manual(['Tetris', '2048', 'Candy Crush Saga', 'Puyo Puyo'],
      ['No modo clássico, uma linha horizontal completa desaparece.', 'Cada peça que cai é formada por quatro quadrados.', 'Completar uma coluna vertical também elimina os blocos.'], 2,
      'Só as linhas horizontais completas são eliminadas.'),
    manual(['Clash Royale', 'Clash of Clans', 'Hearthstone', 'Brawl Stars'],
      ['No duelo clássico, derrubar a Torre do Rei encerra a partida.', 'O deck do duelo clássico tem doze cartas.', 'Você gasta elixir para colocar tropas na arena.'], 1,
      'O deck do duelo clássico leva oito cartas.'),
    manual(['Portal 2', 'Half-Life 2', 'BioShock', 'Control'],
      ['Na campanha solo, dá para manter três passagens da arma abertas ao mesmo tempo.', 'Um cubo pode manter um botão de piso pressionado.', 'O gel de repulsão azul faz você quicar.'], 0,
      'Na campanha solo, a arma mantém só uma abertura azul e uma laranja.'),
    manual(['Pac-Man', 'Snake', 'Bomberman', 'Space Invaders'],
      ['No fliperama original, comer uma pastilha grande pode deixar os fantasmas azuis.', 'Os túneis laterais ligam um lado do labirinto ao outro.', 'Para passar de fase, basta comer os quatro fantasmas.'], 2,
      'A fase termina quando você come todas as pastilhas do labirinto.'),
    manual(['Pokémon GO', 'Pikmin Bloom', 'Monster Hunter Now', 'Clash of Clans'],
      ['Girar o disco de uma parada pode render itens.', 'Ovos em incubadoras só eclodem quando você vence uma reide.', 'É possível escolher uma criatura como companheira de caminhada.'], 1,
      'Os ovos eclodem quando a incubadora registra a distância necessária.'),
  ],
  profissao: [
    turno(['Papers, Please', 'Not Tonight', 'Beholder', 'This Is the Police'], [
      ['Guichê', 'Dois carimbos decidem quem atravessa a fronteira.'],
      ['Fila', 'Uma viajante diz que veio a trabalho, mas o documento indica turismo.'],
      ['Boletim', 'Hoje só entram cidadãos de Arstotzka. Confira a nacionalidade no passaporte.'],
    ], 'O inspetor da fronteira de Arstotzka confere documentos e carimba passaportes.'),
    turno(['Overcooked! 2', 'Cooking Mama', 'PlateUp!', 'Good Pizza, Great Pizza'], [
      ['Bancada', 'Jogue o tomate cru para o colega do outro lado do abismo.'],
      ['Pedidos', 'O relógio corre e vários pratos de sushi precisam sair na ordem certa para manter o combo.'],
      ['Cozinha', 'O balão em que a equipe cozinha despenca e o serviço continua no chão.'],
    ], 'A sequência permite arremessar ingredientes entre cozinheiros até em cozinhas que mudam de lugar.'),
    turno(['Euro Truck Simulator 2', 'Forza Horizon 5', 'SnowRunner', 'Bus Simulator 21'], [
      ['Garagem', 'Contrate motoristas e distribua cavalos mecânicos entre as garagens europeias.'],
      ['Contrato', 'Leve uma carreta de Praga a Berlim sem danificar a carga.'],
      ['Painel', 'A fadiga está alta. Procure uma área de descanso na rodovia.'],
    ], 'Você dirige pelas estradas da Europa e administra uma transportadora.'),
    turno(['PowerWash Simulator', 'House Flipper', 'Viscera Cleanup Detail', 'Lawn Mowing Simulator'], [
      ['Ferramentas', 'Troque o bico do jato para concentrar a pressão.'],
      ['Ordem de serviço', 'Remova toda a sujeira da van antes de devolver as chaves.'],
      ['Inspeção', 'Realce a sujeira restante para achar o último ponto de lama no parquinho.'],
    ], 'A limpeza com água sob pressão começa pela van e chega a áreas como o parquinho.'),
    turno(['Good Pizza, Great Pizza', 'Overcooked! 2', 'Cooking Simulator', 'Papa’s Freezeria'], [
      ['Balcão', 'O cliente quer uma redonda com queijo só de um lado e calabresa do outro.'],
      ['Forno', 'Passe a massa pela esteira duas vezes para atender ao pedido bem passado.'],
      ['Jornal', 'A rede PNN traz as últimas notícias do mundo das pizzarias.'],
    ], 'A Pizza News Network acompanha a rotina da sua pizzaria.'),
    turno(['Farming Simulator 22', 'Hay Day', 'Stardew Valley', 'The Sims 4'], [
      ['Garagem', 'Engate uma semeadora no trator e contrate um ajudante de IA para o campo.'],
      ['Produção', 'Leve o trigo ao moinho e forneça farinha à padaria da sua cadeia de produção.'],
      ['Loja', 'Escolha entre comprar e alugar uma colheitadeira da John Deere.'],
    ], 'O simulador de 2021 combina máquinas agrícolas licenciadas e cadeias de produção.'),
    turno(['Phasmophobia', 'Lethal Company', 'Outlast', 'Dead by Daylight'], [
      ['Furgão', 'Monitores mostram a atividade da casa e a sanidade da equipe.'],
      ['Equipamento', 'Use uma Spirit Box e procure respostas a suas perguntas no rádio.'],
      ['Diário', 'Marque as evidências para identificar o tipo de fantasma antes de ir embora.'],
    ], 'A equipe cruza evidências de atividade paranormal para identificar a assombração.'),
    turno(['Lethal Company', 'Phasmophobia', 'Deep Rock Galactic', 'Among Us'], [
      ['Terminal', 'Digite o nome de uma lua para escolher onde a nave vai pousar.'],
      ['Depósito', 'Leve sucata até o balcão e toque a campainha para vender.'],
      ['Contrato', 'Bata a cota de lucro da empresa antes que o prazo termine.'],
    ], 'A tripulação explora instalações nas luas para vender sucata e cumprir a cota.'),
    turno(['Two Point Hospital', 'Project Hospital', 'Theme Park', 'The Sims 4'], [
      ['Recepção', 'Encaminhe pacientes com lâmpadas no lugar da cabeça para o diagnóstico.'],
      ['Consultório', 'A máquina de tratamento troca a lâmpada por uma cabeça humana.'],
      ['Corredor', 'Treine um zelador para aspirar os fantasmas de pacientes.'],
    ], 'A doença da lâmpada e a captura de fantasmas fazem parte da administração do hospital.'),
    turno(['Death Stranding', 'SnowRunner', 'Metal Gear Solid V', 'Days Gone'], [
      ['Terminal', 'Aceite uma entrega para conectar outro abrigo à rede quiral.'],
      ['Carga', 'Distribua caixas nas costas, nos ombros e nas pernas para manter o equilíbrio.'],
      ['Travessia', 'Deixe uma escada sobre o rio para outros entregadores usarem.'],
    ], 'Sam transporta encomendas a pé e pode compartilhar estruturas com outros jogadores.'),
  ],
} satisfies Record<string, Question[]>
