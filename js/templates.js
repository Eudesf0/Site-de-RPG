// =====================================================================
// templates.js — Os "modelos" de ficha.
//
// ESTUDO APLICADO: a ficha NÃO é desenhada à mão em HTML três vezes.
// Cada temática é só um OBJETO DE DADOS descrevendo o que a ficha tem
// (atributos, perícias, campos, tabelas). O arquivo ficha.js lê esse
// objeto e monta a tela. Para criar uma 4ª temática, basta copiar um
// bloco abaixo e alterar — sem tocar no código da tela.
//
// O esqueleto é sempre o da 5ª edição (SRD 5.1, licença CC-BY-4.0):
// 6 atributos, modificador, proficiência, perícias ligadas a atributos.
// O que muda por temática: nomes das perícias, campos e módulos extras.
// =====================================================================

import {
  humanidadeAtual, estadoHumanidade, cdAbstinencia,
  integridadeNeuralMax, slotsDePrograma, comSinal, modificador,
} from './regras.js';

/** Os seis atributos clássicos. `sub` é o apelido temático opcional. */
const atributos = (subs = {}) => [
  { id: 'for', nome: 'Força', abrev: 'FOR', sub: subs.for },
  { id: 'des', nome: 'Destreza', abrev: 'DES', sub: subs.des },
  { id: 'con', nome: 'Constituição', abrev: 'CON', sub: subs.con },
  { id: 'int', nome: 'Inteligência', abrev: 'INT', sub: subs.int },
  { id: 'sab', nome: 'Sabedoria', abrev: 'SAB', sub: subs.sab },
  { id: 'car', nome: 'Carisma', abrev: 'CAR', sub: subs.car },
];

/** Campos de combate comuns às três temáticas. */
const combateBase = [
  { id: 'ca', label: 'Classe de Armadura', tipo: 'number', padrao: 10 },
  { id: 'deslocamento', label: 'Deslocamento', tipo: 'text', padrao: '9 m' },
  { id: 'dadoVida', label: 'Dados de Vida', tipo: 'text', padrao: '1d8' },
];

export const TEMPLATES = [
  // -------------------------------------------------------------------
  {
    id: 'fantasia-5e',
    nome: 'Fantasia Clássica',
    selo: '5e',
    tema: 'fantasia',
    descricao: 'A ficha tradicional da 5ª edição: espadas, magia e masmorras.',
    atributos: atributos(),
    pericias: [
      { id: 'acrobacia', nome: 'Acrobacia', attr: 'des' },
      { id: 'arcanismo', nome: 'Arcanismo', attr: 'int' },
      { id: 'atletismo', nome: 'Atletismo', attr: 'for' },
      { id: 'atuacao', nome: 'Atuação', attr: 'car' },
      { id: 'enganacao', nome: 'Enganação', attr: 'car' },
      { id: 'furtividade', nome: 'Furtividade', attr: 'des' },
      { id: 'historia', nome: 'História', attr: 'int' },
      { id: 'intimidacao', nome: 'Intimidação', attr: 'car' },
      { id: 'intuicao', nome: 'Intuição', attr: 'sab' },
      { id: 'investigacao', nome: 'Investigação', attr: 'int' },
      { id: 'lidarAnimais', nome: 'Lidar com Animais', attr: 'sab' },
      { id: 'medicina', nome: 'Medicina', attr: 'sab' },
      { id: 'natureza', nome: 'Natureza', attr: 'int' },
      { id: 'percepcao', nome: 'Percepção', attr: 'sab' },
      { id: 'persuasao', nome: 'Persuasão', attr: 'car' },
      { id: 'prestidigitacao', nome: 'Prestidigitação', attr: 'des' },
      { id: 'religiao', nome: 'Religião', attr: 'int' },
      { id: 'sobrevivencia', nome: 'Sobrevivência', attr: 'sab' },
    ],
    percepcaoId: 'percepcao',
    grimorio: true,   // ativa o Grimório (cards de magia) nesta temática
    identidade: [
      { id: 'classe', label: 'Classe', exemplo: 'Guerreiro…' },
      { id: 'raca', label: 'Raça', exemplo: 'Humano…' },
      { id: 'antecedente', label: 'Antecedente', exemplo: 'Soldado…' },
      { id: 'alinhamento', label: 'Alinhamento', exemplo: 'Caótico e Bom' },
    ],
    combate: combateBase,
    recursos: [
      { id: 'pv', label: 'Pontos de Vida', max: 10, cor: 'vida' },
      { id: 'pvTemp', label: 'PV Temporários', max: 0, cor: 'escudo', semMax: true },
    ],
    tabelas: [
      {
        id: 'ataques', titulo: 'Ataques', item: 'ataque', vazio: 'Nenhum ataque anotado ainda.', especial: 'ataques',
        colunas: [
          { id: 'nome', label: 'Nome', exemplo: 'Espada longa' },
          { id: 'bonus', label: 'Acerto', largura: '5rem' },
          { id: 'dano', label: 'Dano / Tipo', exemplo: '1d8+3 cortante' },
        ],
      },
      {
        id: 'inventario', titulo: 'Equipamento', item: 'item', vazio: 'Nenhum item na mochila ainda.',
        colunas: [
          { id: 'item', label: 'Item' },
          { id: 'qtd', label: 'Qtd', largura: '4rem', tipo: 'number' },
          { id: 'nota', label: 'Notas' },
        ],
      },
    ],
    textos: [
      { id: 'magias', label: 'Anotações do grimório', grimorio: true },
      { id: 'tracos', label: 'Características & Talentos' },
      { id: 'personalidade', label: 'Personalidade' },
      { id: 'historia', label: 'História' },
    ],
  },

  // -------------------------------------------------------------------
  {
    id: 'investigacao-80s',
    nome: 'Arquivo 1985',
    selo: 'Investigação anos 80',
    tema: 'oitentista',
    descricao:
      'Investigação rotineira nos anos 80: delegacias, jornais, fitas VHS e casos que ninguém quer pegar.',
    atributos: atributos({ sab: 'Instinto', car: 'Lábia' }),
    info: {
      'attr.sab': 'Instinto de rua e percepção: notar o detalhe fora do lugar, sentir que alguém está mentindo, saber quando é hora de sair.',
      'attr.car': 'Lábia e presença: arrancar informação, convencer o delegado, passar a perna num suspeito.',
      'campo.ca': 'Defesa: o número que o inimigo precisa alcançar para acertar você. Base 10 + Destreza, mais colete ou cobertura.',
    },
    pericias: [
      { id: 'atletismo', nome: 'Atletismo', attr: 'for' },
      { id: 'briga', nome: 'Briga de Rua', attr: 'for' },
      { id: 'furtividade', nome: 'Furtividade', attr: 'des' },
      { id: 'arrombamento', nome: 'Arrombamento', attr: 'des' },
      { id: 'direcao', nome: 'Direção', attr: 'des' },
      { id: 'pontaria', nome: 'Pontaria', attr: 'des' },
      { id: 'arquivos', nome: 'Arquivos & Microfilme', attr: 'int' },
      { id: 'burocracia', nome: 'Burocracia & Leis', attr: 'int' },
      { id: 'forense', nome: 'Ciência Forense', attr: 'int' },
      { id: 'eletronica', nome: 'Eletrônica & Rádio', attr: 'int' },
      { id: 'investigacao', nome: 'Investigação', attr: 'int' },
      { id: 'ocultismo', nome: 'Ocultismo', attr: 'int' },
      { id: 'primeirosSocorros', nome: 'Primeiros Socorros', attr: 'sab' },
      { id: 'percepcao', nome: 'Percepção', attr: 'sab' },
      { id: 'intuicao', nome: 'Intuição', attr: 'sab' },
      { id: 'vigilancia', nome: 'Vigilância & Campana', attr: 'sab' },
      { id: 'enganacao', nome: 'Enganação', attr: 'car' },
      { id: 'interrogatorio', nome: 'Interrogatório', attr: 'car' },
      { id: 'persuasao', nome: 'Persuasão', attr: 'car' },
      { id: 'contatos', nome: 'Contatos de Rua', attr: 'car' },
    ],
    percepcaoId: 'percepcao',
    identidade: [
      { id: 'ocupacao', label: 'Ocupação', exemplo: 'Detetive…' },
      { id: 'cidade', label: 'Cidade', exemplo: 'Bairro, cidade' },
      { id: 'credencial', label: 'Credencial', exemplo: 'Distintivo…' },
      { id: 'veiculo', label: 'Veículo', exemplo: 'Sedã 1979…' },
    ],
    combate: [
      ...combateBase.map((c) => (c.id === 'ca' ? { ...c, label: 'Defesa (CA)' } : c)),
    ],
    recursos: [
      { id: 'pv', label: 'Pontos de Vida', max: 10, cor: 'vida' },
      { id: 'sanidade', label: 'Sanidade', max: 10, cor: 'mente' },
      { id: 'estresse', label: 'Estresse', max: 6, inicial: 0, cor: 'alerta', pips: true },
      { id: 'grana', label: 'Grana (US$)', max: 0, cor: 'neutro', semMax: true },
    ],
    tabelas: [
      {
        id: 'pistas', titulo: 'Quadro de Pistas', item: 'pista', vazio: 'Nenhuma pista anotada ainda.',
        colunas: [
          { id: 'pista', label: 'Pista' },
          { id: 'fonte', label: 'Onde achou' },
          { id: 'conclusao', label: 'O que significa?' },
        ],
      },
      {
        id: 'inventario', titulo: 'Equipamento de Época', item: 'item', vazio: 'Nenhum item na mochila ainda.',
        colunas: [
          { id: 'item', label: 'Item', exemplo: 'Polaroid, pager, walkman…' },
          { id: 'qtd', label: 'Qtd', largura: '4rem', tipo: 'number' },
          { id: 'nota', label: 'Notas' },
        ],
      },
    ],
    textos: [
      { id: 'traumas', label: 'Traumas & Manias' },
      { id: 'caso', label: 'Caso Atual' },
      { id: 'historia', label: 'História' },
    ],
  },

  // -------------------------------------------------------------------
  {
    id: 'neon-2099',
    nome: 'Neon 2099',
    selo: 'Cyberpunk',
    tema: 'cyberpunk',
    descricao:
      'Futuro distópico: implantes cobram humanidade, o corpo vicia em cromo e netrunners mergulham na rede neural.',
    atributos: atributos({ des: 'Reflexos', sab: 'Empatia', car: 'Presença' }),
    info: {
      'attr.des': 'Reflexos e agilidade — naturais ou turbinados por implantes. Ataques à distância, Iniciativa, esquiva, pilotagem.',
      'attr.sab': 'Empatia e percepção: o quanto o personagem ainda se conecta com as pessoas. Quem perde Humanidade costuma perder isso junto.',
      'attr.car': 'Presença: estilo, reputação e conversa. Negociar com fixers, intimidar gangues, convencer corporações.',
    },
    pericias: [
      { id: 'atletismo', nome: 'Atletismo', attr: 'for' },
      { id: 'acrobacia', nome: 'Acrobacia', attr: 'des' },
      { id: 'furtividade', nome: 'Furtividade', attr: 'des' },
      { id: 'pilotagem', nome: 'Pilotagem', attr: 'des' },
      { id: 'armasInteligentes', nome: 'Armas Inteligentes', attr: 'des' },
      { id: 'hacking', nome: 'Hacking', attr: 'int' },
      { id: 'tecnologia', nome: 'Tecnologia', attr: 'int' },
      { id: 'cibermedicina', nome: 'Cibermedicina', attr: 'int' },
      { id: 'investigacao', nome: 'Investigação', attr: 'int' },
      { id: 'corporacoes', nome: 'Corporações', attr: 'int' },
      { id: 'percepcao', nome: 'Percepção', attr: 'sab' },
      { id: 'intuicao', nome: 'Intuição', attr: 'sab' },
      { id: 'sobrevivenciaUrbana', nome: 'Sobrevivência Urbana', attr: 'sab' },
      { id: 'primeirosSocorros', nome: 'Primeiros Socorros', attr: 'sab' },
      { id: 'enganacao', nome: 'Enganação', attr: 'car' },
      { id: 'intimidacao', nome: 'Intimidação', attr: 'car' },
      { id: 'persuasao', nome: 'Persuasão', attr: 'car' },
      { id: 'labiaDeRua', nome: 'Lábia de Rua', attr: 'car' },
    ],
    percepcaoId: 'percepcao',
    identidade: [
      { id: 'papel', label: 'Papel', exemplo: 'Netrunner…' },
      { id: 'origem', label: 'Origem', exemplo: 'Gangue, corp…' },
      { id: 'handle', label: 'Codinome', exemplo: 'Seu apelido' },
      { id: 'contato', label: 'Fixer', exemplo: 'Seu intermediário' },
    ],
    combate: combateBase,
    recursos: [
      { id: 'pv', label: 'Pontos de Vida', max: 10, cor: 'vida' },
      { id: 'creditos', label: 'Créditos (¢)', max: 0, cor: 'neutro', semMax: true },
    ],
    tabelas: [
      {
        id: 'implantes', titulo: 'Implantes Cibernéticos', item: 'implante', vazio: 'Corpo 100% orgânico — nenhum implante.',
        colunas: [
          { id: 'nome', label: 'Implante' },
          { id: 'slot', label: 'Local', largura: '8rem', opcoes: ['Neural', 'Ótico', 'Braço', 'Perna', 'Interno', 'Pele', 'Outro'] },
          { id: 'custo', label: 'Custo Hum.', largura: '6rem', tipo: 'number' },
          { id: 'efeito', label: 'Efeito' },
        ],
      },
      {
        id: 'programas', titulo: 'Programas do Deck', item: 'programa', vazio: 'Deck vazio — nenhum programa carregado.',
        colunas: [
          { id: 'nome', label: 'Programa' },
          { id: 'tipo', label: 'Tipo', largura: '8rem', opcoes: ['Ataque', 'Defesa', 'Intrusão', 'Utilitário'] },
          { id: 'efeito', label: 'Efeito' },
        ],
      },
      {
        id: 'inventario', titulo: 'Equipamento', item: 'item', vazio: 'Nenhum item na mochila ainda.',
        colunas: [
          { id: 'item', label: 'Item' },
          { id: 'qtd', label: 'Qtd', largura: '4rem', tipo: 'number' },
          { id: 'nota', label: 'Notas' },
        ],
      },
    ],
    textos: [
      { id: 'vicioDescricao', label: 'Vício e Abstinência' },
      { id: 'historia', label: 'História' },
    ],
    // Campos extras específicos (números editáveis).
    extras: [
      { id: 'vicio', label: 'Vício (0–5)', tipo: 'number', padrao: 0, min: 0, max: 5 },
      { id: 'interface', label: 'Interface (0–10)', tipo: 'number', padrao: 1, min: 0, max: 10 },
      { id: 'integridade', label: 'Integridade atual', tipo: 'number', padrao: 0 },
      { id: 'profundidade', label: 'Camada de mergulho', tipo: 'number', padrao: 0, min: 0, max: 9 },
    ],
    /** Valores calculados exibidos no painel "Cromo & Rede". */
    calcular(f) {
      const hum = humanidadeAtual(f.tabelas.implantes);
      const intNeural = integridadeNeuralMax(f.atributos.int, f.nivel);
      const programas = (f.tabelas.programas || []).length;
      const slots = slotsDePrograma(f.extras.interface);
      return [
        { id: 'humanidade', label: 'Humanidade', valor: `${hum} / 100`, barra: hum / 100, nota: estadoHumanidade(hum) },
        { id: 'abstinencia', label: 'CD contra abstinência (CON)', valor: cdAbstinencia(f.extras.vicio), nota: `Salvaguarda de CON: ${comSinal(modificador(f.atributos.con))}` },
        { id: 'intNeural', label: 'Integridade Neural máx.', valor: intNeural, nota: '6 + 2×mod INT + nível' },
        { id: 'slots', label: 'Programas carregados', valor: `${programas} / ${slots}`, nota: programas > slots ? '⚠ Deck sobrecarregado!' : 'Slots = 2 + Interface', alerta: programas > slots },
        { id: 'hackPassivo', label: 'ICE a vencer (CD base)', valor: 12 + Number(f.extras.profundidade || 0), nota: '12 + camada de mergulho' },
      ];
    },
  },
];

export const obterTemplate = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
