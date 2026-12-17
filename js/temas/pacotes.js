// =====================================================================
// temas/pacotes.js — CAMADA 2: pacotes de temática ("reskins").
//
// ESTUDO APLICADO: um pacote NÃO cria regra nova. Ele só troca NOMES e
// DESCRIÇÕES dos ids da camada base (SRD). O "Taco de beisebol" continua
// sendo a `clava-grande` por baixo: 1d8 de concussão, duas mãos.
// Isso se chama sobrescrita (override) por camadas:
//
//   SRD 5.1 (base, imutável)  →  pacote da temática  →  campanha do mestre
//
// Quem vem por último ganha. Os nomes de classe e itens daqui são
// criações próprias da Toca do Queijo.
// =====================================================================

export const PACOTES = {
  fantasia: {
    id: 'fantasia',
    nome: 'D&D Fantasia (SRD 5.1)',
    descricao: 'Os nomes originais do SRD 5.1: espadas, magia e masmorras.',
    termos: { magia: 'Magia', magias: 'Magias', conjuracao: 'Conjuração', espacos: 'Espaços de magia', moeda: 'po', subclasse: 'Subclasse' },
    pericias: {},   // as perícias da ficha de fantasia já são as do SRD
    classes: {},
    itens: {},
  },

  noir80: {
    id: 'noir80',
    nome: 'Investigação / Noir anos 80',
    descricao: 'Delegacias, jornais, fitas VHS e coisas que não deveriam existir.',
    termos: { magia: 'Ritual', magias: 'Rituais', conjuracao: 'Ocultismo', espacos: 'Fôlego ritual', moeda: 'US$', subclasse: 'Especialidade' },
    // Perícia do SRD → perícia da ficha "Arquivo 1985"
    pericias: {
      acrobacia: 'atletismo', arcanismo: 'ocultismo', atletismo: 'atletismo', atuacao: 'enganacao',
      enganacao: 'enganacao', furtividade: 'furtividade', historia: 'arquivos', intimidacao: 'interrogatorio',
      intuicao: 'intuicao', investigacao: 'investigacao', lidarAnimais: 'vigilancia', medicina: 'primeirosSocorros',
      natureza: 'forense', percepcao: 'percepcao', persuasao: 'persuasao', prestidigitacao: 'arrombamento',
      religiao: 'ocultismo', sobrevivencia: 'contatos',
    },
    classes: {
      barbaro: { nome: 'Brigão de Rua', resumo: 'Pavio curto e punhos pesados: quando explode, nada o segura.' },
      bardo: { nome: 'Repórter', resumo: 'Microfone, bloquinho e lábia: inspira aliados e sabe de tudo um pouco.' },
      bruxo: { nome: 'Marcado', resumo: 'Algo do outro lado fez um acordo com você. E cobra.' },
      clerigo: { nome: 'Padre Exorcista', resumo: 'Fé, água benta e coragem para entrar onde ninguém entra.' },
      druida: { nome: 'Raizeiro', resumo: 'Ervas, patuás e uma ligação antiga com a mata e os bichos.' },
      feiticeiro: { nome: 'Médium', resumo: 'Nasceu com o dom — ou a maldição — de ouvir o além.' },
      guerreiro: { nome: 'Veterano de Guerra', resumo: 'Voltou do front com treino, cicatrizes e reflexos.' },
      ladino: { nome: 'Detetive Particular', resumo: 'Fechaduras, campanas e um olho treinado para mentiras.' },
      mago: { nome: 'Ocultista', resumo: 'Estudou os livros proibidos e aprendeu a usar o que leu.' },
      monge: { nome: 'Artista Marcial', resumo: 'Disciplina de academia, mãos rápidas e mente fria.' },
      paladino: { nome: 'Policial Juramentado', resumo: 'Distintivo, juramento e uma fé que protege os parceiros.' },
      patrulheiro: { nome: 'Caçador de Recompensas', resumo: 'Rastreia gente (e coisas) pelas estradas e becos.' },
    },
    itens: {
      adaga: { nome: 'Canivete' }, azagaia: { nome: 'Faca de caça' }, bordao: { nome: 'Bengala' },
      clava: { nome: 'Cassetete' }, 'clava-grande': { nome: 'Taco de beisebol' }, foice: { nome: 'Foice de jardim' },
      lanca: { nome: 'Arpão de pesca' }, maca: { nome: 'Soco-inglês pesado' }, machadinha: { nome: 'Machadinha' },
      'martelo-leve': { nome: 'Martelo de carpinteiro' }, 'besta-leve': { nome: 'Revólver .38' },
      'arco-curto': { nome: 'Pistola 9 mm' }, dardo: { nome: 'Faca de arremesso' }, funda: { nome: 'Estilingue' },
      cimitarra: { nome: 'Facão' }, 'espada-curta': { nome: 'Faca de combate' }, 'espada-longa': { nome: 'Machete' },
      'espada-grande': { nome: 'Motosserra' }, rapieira: { nome: 'Bengala-espada' }, 'machado-batalha': { nome: 'Machado de incêndio' },
      'machado-grande': { nome: 'Machado de lenhador' }, 'martelo-guerra': { nome: 'Marreta' },
      'arco-longo': { nome: 'Rifle de caça' }, 'besta-mao': { nome: 'Pistola de bolso .22' },
      couro: { nome: 'Jaqueta de couro' }, 'couro-batido': { nome: 'Jaqueta reforçada' }, 'gibao-peles': { nome: 'Sobretudo grosso' },
      brunea: { nome: 'Colete à prova de balas' }, 'cota-malha': { nome: 'Equipamento tático (SWAT)' }, escudo: { nome: 'Escudo antimotim' },
      'foco-arcano': { nome: 'Amuleto antigo', descricao: 'Objeto que canaliza os rituais.' },
      'bolsa-componentes': { nome: 'Maleta de sais e velas', descricao: 'Tudo que um ritual comum precisa.' },
      'simbolo-sagrado': { nome: 'Crucifixo' }, 'foco-druidico': { nome: 'Patuá' },
      'livro-magias': { nome: 'Caderno proibido', descricao: 'Onde o ocultista anota os rituais.' },
      'ferramentas-ladrao': { nome: 'Kit de arrombamento' }, instrumento: { nome: 'Gravador de fita' },
      'kit-herbalismo': { nome: 'Maleta de primeiros socorros' }, flechas: { nome: 'Balas de rifle' }, virotes: { nome: 'Balas .38' },
      'pacote-aventureiro': { nome: 'Kit de campana', conteudo: 'mochila, saco de dormir, garrafa térmica, lanterna, pilhas, 10 refeições enlatadas, cantil e corda' },
      'pacote-masmorra': { nome: 'Kit de exploração', conteudo: 'mochila, pé de cabra, martelo, lanterna, pilhas, fita isolante, 10 refeições enlatadas, cantil e corda' },
      'pacote-estudioso': { nome: 'Kit de arquivista', conteudo: 'pasta, bloco de notas, canetas, lupa, crachá de biblioteca e câmera Polaroid' },
      'pacote-sacerdote': { nome: 'Kit paroquial', conteudo: 'bolsa, velas, água benta, terço, incenso, batina e bíblia' },
      'pacote-diplomata': { nome: 'Kit executivo', conteudo: 'pasta 007, terno, cartões de visita, agenda, caneta-tinteiro e perfume' },
      'pacote-artista': { nome: 'Kit de palco', conteudo: 'mochila, figurinos, maquiagem, fitas cassete e walkman' },
      'pacote-assaltante': { nome: 'Kit de assaltante', conteudo: 'mochila, pé de cabra, lanterna, luvas, máscara de esqui, fita isolante e rádio comunicador' },
    },
  },

  cyber: {
    id: 'cyber',
    nome: 'Moderno / Cyberpunk',
    descricao: 'Neon, implantes, corporações e a Rede.',
    termos: { magia: 'Programa', magias: 'Programas', conjuracao: 'Execução', espacos: 'Memória (RAM)', moeda: '¢', subclasse: 'Especialização' },
    pericias: {
      acrobacia: 'acrobacia', arcanismo: 'hacking', atletismo: 'atletismo', atuacao: 'labiaDeRua',
      enganacao: 'enganacao', furtividade: 'furtividade', historia: 'corporacoes', intimidacao: 'intimidacao',
      intuicao: 'intuicao', investigacao: 'investigacao', lidarAnimais: 'pilotagem', medicina: 'cibermedicina',
      natureza: 'tecnologia', percepcao: 'percepcao', persuasao: 'persuasao', prestidigitacao: 'tecnologia',
      religiao: 'corporacoes', sobrevivencia: 'sobrevivenciaUrbana',
    },
    classes: {
      barbaro: { nome: 'Brutamontes Cromado', resumo: 'Músculos sintéticos e um coquetel de estimulantes em fúria.' },
      bardo: { nome: 'Ídolo do Neon', resumo: 'Música, transmissão ao vivo e multidões na palma da mão.' },
      bruxo: { nome: 'Pactuante de IA', resumo: 'Uma inteligência artificial te dá poder. Em troca de quê?' },
      clerigo: { nome: 'Médico de Rua', resumo: 'Clínica clandestina, injetores e fé na própria ética.' },
      druida: { nome: 'Bio-hacker', resumo: 'Edita genes, cultiva organismos e se transforma.' },
      feiticeiro: { nome: 'Psiônico', resumo: 'Uma mutação no cérebro que a corporação quer de volta.' },
      guerreiro: { nome: 'Mercenário', resumo: 'Profissional de combate: contrato pago, alvo neutralizado.' },
      ladino: { nome: 'Ladrão de Dados', resumo: 'Entra, copia, sai. Ninguém percebe — até ser tarde.' },
      mago: { nome: 'Mergulhador de Rede', resumo: 'Programador de elite que mergulha na Rede e executa programas.' },
      monge: { nome: 'Ronin', resumo: 'Lutador sem dono, reflexos turbinados e código próprio.' },
      paladino: { nome: 'Executor', resumo: 'Agente da lei com protocolo próprio e blindagem pesada.' },
      patrulheiro: { nome: 'Rastreador', resumo: 'Caça alvos pelas zonas mortas fora da cidade.' },
    },
    itens: {
      adaga: { nome: 'Lâmina retrátil' }, azagaia: { nome: 'Lâmina de arremesso' }, bordao: { nome: 'Bastão de choque' },
      clava: { nome: 'Cassetete' }, 'clava-grande': { nome: 'Tubo de aço' }, foice: { nome: 'Faca vibratória' },
      lanca: { nome: 'Lança telescópica' }, maca: { nome: 'Soco pneumático' }, machadinha: { nome: 'Cutelo' },
      'martelo-leve': { nome: 'Chave inglesa' }, 'besta-leve': { nome: 'Pistola pesada' },
      'arco-curto': { nome: 'Submetralhadora compacta' }, dardo: { nome: 'Dardo tóxico' }, funda: { nome: 'Pistola de pregos' },
      cimitarra: { nome: 'Wakizashi' }, 'espada-curta': { nome: 'Faca de combate' }, 'espada-longa': { nome: 'Katana' },
      'espada-grande': { nome: 'Lâmina monomolecular' }, rapieira: { nome: 'Florete de fibra' }, 'machado-batalha': { nome: 'Machado térmico' },
      'machado-grande': { nome: 'Serra industrial' }, 'martelo-guerra': { nome: 'Martelo hidráulico' },
      'arco-longo': { nome: 'Rifle de precisão' }, 'besta-mao': { nome: 'Pistola de bolso' },
      couro: { nome: 'Jaqueta sintética' }, 'couro-batido': { nome: 'Jaqueta blindada' }, 'gibao-peles': { nome: 'Sobretudo de kevlar' },
      brunea: { nome: 'Colete balístico' }, 'cota-malha': { nome: 'Exoarmadura leve' }, escudo: { nome: 'Escudo balístico' },
      'foco-arcano': { nome: 'Deck de rede', descricao: 'Computador de pulso que executa programas.' },
      'bolsa-componentes': { nome: 'Kit de chips', descricao: 'Chips e cabos para rodar programas comuns.' },
      'simbolo-sagrado': { nome: 'Injetor médico' }, 'foco-druidico': { nome: 'Bio-kit' },
      'livro-magias': { nome: 'Biblioteca de programas', descricao: 'Onde o mergulhador guarda o código que conhece.' },
      'ferramentas-ladrao': { nome: 'Kit de invasão eletrônica' }, instrumento: { nome: 'Guitarra elétrica' },
      'kit-herbalismo': { nome: 'Kit de químicos' }, flechas: { nome: 'Munição de rifle' }, virotes: { nome: 'Munição de pistola' },
      'pacote-aventureiro': { nome: 'Kit de sobrevivência urbana', conteudo: 'mochila, saco térmico, lanterna, baterias, 10 rações sintéticas, filtro de água e cabo de escalada' },
      'pacote-masmorra': { nome: 'Kit de infiltração', conteudo: 'mochila, pé de cabra, cortador, lanterna, fita, 10 rações sintéticas, filtro de água e cabo' },
      'pacote-estudioso': { nome: 'Kit de dados', conteudo: 'tablet, drives, cabos, fone com microfone e óculos de leitura' },
      'pacote-sacerdote': { nome: 'Kit de clínica', conteudo: 'maleta, curativos, analgésicos, estimulantes e luvas' },
      'pacote-diplomata': { nome: 'Kit corporativo', conteudo: 'terno inteligente, credencial falsa, agenda digital e perfume' },
      'pacote-artista': { nome: 'Kit de palco', conteudo: 'mochila, figurinos holográficos, drone de câmera e fones' },
      'pacote-assaltante': { nome: 'Kit de assalto', conteudo: 'mochila, cortador térmico, lanterna, luvas, máscara, abafador de sinal e comunicador' },
    },
  },
};

/** Temática padrão de cada modelo de ficha. */
export const PACOTE_DO_TEMPLATE = {
  'fantasia-5e': 'fantasia',
  'investigacao-80s': 'noir80',
  'neon-2099': 'cyber',
};

/** Campo de identidade onde cada modelo guarda a "classe". */
export const CAMPO_CLASSE = {
  'fantasia-5e': 'classe',
  'investigacao-80s': 'ocupacao',
  'neon-2099': 'papel',
};
