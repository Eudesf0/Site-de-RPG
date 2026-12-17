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
    identidade: [
      { id: 'classe', label: 'Classe' },
      { id: 'raca', label: 'Raça / Espécie' },
      { id: 'antecedente', label: 'Antecedente' },
      { id: 'alinhamento', label: 'Alinhamento' },
    ],
    combate: combateBase,
    recursos: [
      { id: 'pv', label: 'Pontos de Vida', max: 10, cor: 'vida' },
      { id: 'pvTemp', label: 'PV Temporários', max: 0, cor: 'escudo', semMax: true },
    ],
    tabelas: [
      {
        id: 'ataques', titulo: 'Ataques & Magias de Ataque',
        colunas: [
          { id: 'nome', label: 'Nome' },
          { id: 'bonus', label: 'Bônus', largura: '5rem' },
          { id: 'dano', label: 'Dano / Tipo' },
        ],
      },
      {
        id: 'inventario', titulo: 'Equipamento',
        colunas: [
          { id: 'item', label: 'Item' },
          { id: 'qtd', label: 'Qtd', largura: '4rem', tipo: 'number' },
          { id: 'nota', label: 'Notas' },
        ],
      },
    ],
    textos: [
      { id: 'magias', label: 'Magias & Espaços de Magia' },
      { id: 'tracos', label: 'Características & Talentos' },
      { id: 'personalidade', label: 'Personalidade, Ideais, Vínculos, Defeitos' },
      { id: 'historia', label: 'História do Personagem' },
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
    pericias: [
      { id: 'atletismo', nome: 'Atletismo', attr: 'for' },
      { id: 'briga', nome: 'Briga de Rua', attr: 'for' },
      { id: 'furtividade', nome: 'Furtividade', attr: 'des' },
      { id: 'arrombamento', nome: 'Arrombamento', attr: 'des' },
      { id: 'direcao', nome: 'Direção (perseguição)', attr: 'des' },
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
      { id: 'ocupacao', label: 'Ocupação (detetive, repórter...)' },
      { id: 'cidade', label: 'Cidade / Distrito' },
      { id: 'credencial', label: 'Credencial / Distintivo' },
      { id: 'veiculo', label: 'Veículo' },
    ],
    combate: [
      ...combateBase.map((c) => (c.id === 'ca' ? { ...c, label: 'Defesa (CA)' } : c)),
    ],
    recursos: [
      { id: 'pv', label: 'Pontos de Vida', max: 10, cor: 'vida' },
      { id: 'estresse', label: 'Estresse', max: 6, cor: 'alerta', dica: 'Ao lotar: teste de SAB CD 12 ou ganha um Trauma.' },
      { id: 'grana', label: 'Grana (US$)', max: 0, cor: 'neutro', semMax: true },
    ],
    tabelas: [
      {
        id: 'pistas', titulo: 'Quadro de Pistas',
        colunas: [
          { id: 'pista', label: 'Pista' },
          { id: 'fonte', label: 'Onde achou' },
          { id: 'conclusao', label: 'O que significa?' },
        ],
      },
      {
        id: 'inventario', titulo: 'Equipamento de Época',
        colunas: [
          { id: 'item', label: 'Item (Polaroid, pager, walkman...)' },
          { id: 'qtd', label: 'Qtd', largura: '4rem', tipo: 'number' },
          { id: 'nota', label: 'Notas' },
        ],
      },
    ],
    textos: [
      { id: 'traumas', label: 'Traumas & Manias' },
      { id: 'caso', label: 'Caso Atual (anotações)' },
      { id: 'historia', label: 'História do Personagem' },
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
    pericias: [
      { id: 'atletismo', nome: 'Atletismo', attr: 'for' },
      { id: 'acrobacia', nome: 'Acrobacia', attr: 'des' },
      { id: 'furtividade', nome: 'Furtividade', attr: 'des' },
      { id: 'pilotagem', nome: 'Pilotagem (veículos/drones)', attr: 'des' },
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
      { id: 'papel', label: 'Papel (netrunner, mercenário...)' },
      { id: 'origem', label: 'Origem / Gangue / Corp' },
      { id: 'handle', label: 'Codinome na rede' },
      { id: 'contato', label: 'Fixer / Contato' },
    ],
    combate: combateBase,
    recursos: [
      { id: 'pv', label: 'Pontos de Vida', max: 10, cor: 'vida' },
      { id: 'creditos', label: 'Créditos (¢)', max: 0, cor: 'neutro', semMax: true },
    ],
    tabelas: [
      {
        id: 'implantes', titulo: 'Implantes Cibernéticos',
        colunas: [
          { id: 'nome', label: 'Implante' },
          { id: 'slot', label: 'Local', largura: '8rem', opcoes: ['Neural', 'Ótico', 'Braço', 'Perna', 'Interno', 'Pele', 'Outro'] },
          { id: 'custo', label: 'Custo Hum.', largura: '6rem', tipo: 'number' },
          { id: 'efeito', label: 'Efeito' },
        ],
      },
      {
        id: 'programas', titulo: 'Programas do Deck (Netrunner)',
        colunas: [
          { id: 'nome', label: 'Programa' },
          { id: 'tipo', label: 'Tipo', largura: '8rem', opcoes: ['Ataque', 'Defesa', 'Intrusão', 'Utilitário'] },
          { id: 'efeito', label: 'Efeito' },
        ],
      },
      {
        id: 'inventario', titulo: 'Equipamento',
        colunas: [
          { id: 'item', label: 'Item' },
          { id: 'qtd', label: 'Qtd', largura: '4rem', tipo: 'number' },
          { id: 'nota', label: 'Notas' },
        ],
      },
    ],
    textos: [
      { id: 'vicioDescricao', label: 'Vício: do que você depende e como a abstinência aparece' },
      { id: 'historia', label: 'História do Personagem' },
    ],
    // Campos extras específicos (números editáveis).
    extras: [
      { id: 'vicio', label: 'Nível de Vício Cibernético (0–5)', tipo: 'number', padrao: 0, min: 0, max: 5 },
      { id: 'interface', label: 'Rating da Interface Neural (0–10)', tipo: 'number', padrao: 1, min: 0, max: 10 },
      { id: 'integridade', label: 'Integridade Neural atual', tipo: 'number', padrao: 0 },
      { id: 'profundidade', label: 'Profundidade de mergulho (camada)', tipo: 'number', padrao: 0, min: 0, max: 9 },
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
