// =====================================================================
// srd/equipamento.js — CAMADA BASE: armas, armaduras e pacotes (SRD 5.1).
//
// Cada item tem um `id` estável. É por esse id que as temáticas e o
// mestre "vinculam" seus itens próprios: o Taco de Beisebol dos anos 80
// é, por baixo dos panos, a `clava-grande` (1d8 de concussão).
// Custos em peças de ouro (po) — as temáticas trocam a moeda.
// =====================================================================

/** Propriedades de arma (resumo). */
export const PROPRIEDADES = {
  acuidade: 'Acuidade: use FOR ou DES no ataque e no dano.',
  leve: 'Leve: boa para lutar com duas armas.',
  pesada: 'Pesada: criaturas pequenas têm desvantagem.',
  arremesso: 'Arremesso: pode ser arremessada.',
  versatil: 'Versátil: causa mais dano usada com as duas mãos.',
  duasMaos: 'Duas mãos: exige as duas mãos para atacar.',
  alcance: 'Alcance: ataca a 3 m em vez de 1,5 m.',
  municao: 'Munição: precisa de flechas/virotes/balas.',
  recarga: 'Recarga: só um disparo por ação.',
  distancia: 'Distância: ataque à distância (usa DES).',
};

const arma = (id, nome, categoria, dano, tipoDano, propriedades = [], extra = {}) =>
  ({ id, nome, tipo: 'arma', categoria, dano, tipoDano, propriedades, ...extra });
const armadura = (id, nome, categoria, ca, extra = {}) => ({ id, nome, tipo: 'armadura', categoria, ca, ...extra });
const pacote = (id, nome, conteudo) => ({ id, nome, tipo: 'pacote', conteudo });
const item = (id, nome, tipo = 'item', extra = {}) => ({ id, nome, tipo, ...extra });

export const ITENS = [
  // Armas simples corpo a corpo
  arma('adaga', 'Adaga', 'simples', '1d4', 'perfurante', ['acuidade', 'leve', 'arremesso'], { custo: '2 po' }),
  arma('azagaia', 'Azagaia', 'simples', '1d6', 'perfurante', ['arremesso'], { custo: '5 pp' }),
  arma('bordao', 'Bordão', 'simples', '1d6', 'concussão', ['versatil'], { versatil: '1d8', custo: '2 pp' }),
  arma('clava', 'Clava', 'simples', '1d4', 'concussão', ['leve'], { custo: '1 pp' }),
  arma('clava-grande', 'Clava grande', 'simples', '1d8', 'concussão', ['duasMaos'], { custo: '2 pp' }),
  arma('foice', 'Foice curta', 'simples', '1d4', 'cortante', ['leve'], { custo: '1 po' }),
  arma('lanca', 'Lança', 'simples', '1d6', 'perfurante', ['arremesso', 'versatil'], { versatil: '1d8', custo: '1 po' }),
  arma('maca', 'Maça', 'simples', '1d6', 'concussão', [], { custo: '5 po' }),
  arma('machadinha', 'Machadinha', 'simples', '1d6', 'cortante', ['leve', 'arremesso'], { custo: '5 po' }),
  arma('martelo-leve', 'Martelo leve', 'simples', '1d4', 'concussão', ['leve', 'arremesso'], { custo: '2 po' }),
  // Armas simples à distância
  arma('besta-leve', 'Besta leve', 'simples', '1d8', 'perfurante', ['distancia', 'municao', 'recarga', 'duasMaos'], { custo: '25 po' }),
  arma('arco-curto', 'Arco curto', 'simples', '1d6', 'perfurante', ['distancia', 'municao', 'duasMaos'], { custo: '25 po' }),
  arma('dardo', 'Dardo', 'simples', '1d4', 'perfurante', ['distancia', 'acuidade', 'arremesso'], { custo: '5 pc' }),
  arma('funda', 'Funda', 'simples', '1d4', 'concussão', ['distancia', 'municao'], { custo: '1 pp' }),
  // Armas marciais
  arma('cimitarra', 'Cimitarra', 'marcial', '1d6', 'cortante', ['acuidade', 'leve'], { custo: '25 po' }),
  arma('espada-curta', 'Espada curta', 'marcial', '1d6', 'perfurante', ['acuidade', 'leve'], { custo: '10 po' }),
  arma('espada-longa', 'Espada longa', 'marcial', '1d8', 'cortante', ['versatil'], { versatil: '1d10', custo: '15 po' }),
  arma('espada-grande', 'Espada grande', 'marcial', '2d6', 'cortante', ['pesada', 'duasMaos'], { custo: '50 po' }),
  arma('rapieira', 'Rapieira', 'marcial', '1d8', 'perfurante', ['acuidade'], { custo: '25 po' }),
  arma('machado-batalha', 'Machado de batalha', 'marcial', '1d8', 'cortante', ['versatil'], { versatil: '1d10', custo: '10 po' }),
  arma('machado-grande', 'Machado grande', 'marcial', '1d12', 'cortante', ['pesada', 'duasMaos'], { custo: '30 po' }),
  arma('martelo-guerra', 'Martelo de guerra', 'marcial', '1d8', 'concussão', ['versatil'], { versatil: '1d10', custo: '15 po' }),
  arma('arco-longo', 'Arco longo', 'marcial', '1d8', 'perfurante', ['distancia', 'municao', 'pesada', 'duasMaos'], { custo: '50 po' }),
  arma('besta-mao', 'Besta de mão', 'marcial', '1d6', 'perfurante', ['distancia', 'municao', 'leve', 'recarga'], { custo: '75 po' }),

  // Armaduras
  armadura('couro', 'Armadura de couro', 'leve', '11 + DES', { base: 11, maxDes: null, custo: '10 po' }),
  armadura('couro-batido', 'Couro batido', 'leve', '12 + DES', { base: 12, maxDes: null, custo: '45 po' }),
  armadura('gibao-peles', 'Gibão de peles', 'média', '12 + DES (máx. 2)', { base: 12, maxDes: 2, custo: '10 po' }),
  armadura('brunea', 'Brunea', 'média', '14 + DES (máx. 2)', { base: 14, maxDes: 2, furtividade: true, custo: '50 po' }),
  armadura('cota-malha', 'Cota de malha', 'pesada', '16', { base: 16, maxDes: 0, forca: 13, furtividade: true, custo: '75 po' }),
  armadura('escudo', 'Escudo', 'escudo', '+2', { bonus: 2, custo: '10 po' }),

  // Focos, ferramentas e itens
  item('foco-arcano', 'Foco arcano', 'foco', { descricao: 'Cristal, orbe ou varinha que canaliza magias arcanas.' }),
  item('bolsa-componentes', 'Bolsa de componentes', 'foco', { descricao: 'Bolsinha com os materiais comuns das magias.' }),
  item('simbolo-sagrado', 'Símbolo sagrado', 'foco', { descricao: 'Foco de conjuração de clérigos e paladinos.' }),
  item('foco-druidico', 'Foco druídico', 'foco', { descricao: 'Ramo, totem ou cajado usado por druidas.' }),
  item('livro-magias', 'Livro de magias', 'foco', { descricao: 'Onde o mago registra as magias que conhece.' }),
  item('ferramentas-ladrao', 'Ferramentas de ladrão', 'ferramenta', { descricao: 'Gazuas, limas e espelhinho para abrir fechaduras e desarmar armadilhas.' }),
  item('instrumento', 'Instrumento musical', 'ferramenta', { descricao: 'Alaúde, flauta, tambor… foco de bardo.' }),
  item('kit-herbalismo', 'Kit de herbalismo', 'ferramenta', { descricao: 'Para preparar remédios e poções simples.' }),
  item('flechas', 'Flechas', 'municao'),
  item('virotes', 'Virotes', 'municao'),

  // Pacotes
  pacote('pacote-aventureiro', 'Pacote de aventureiro', 'mochila, saco de dormir, kit de refeição, caixa de fogo, 10 tochas, 10 dias de rações, cantil e 15 m de corda'),
  pacote('pacote-masmorra', 'Pacote de masmorra', 'mochila, pé de cabra, martelo, 10 pítons, 10 tochas, caixa de fogo, 10 dias de rações, cantil e 15 m de corda'),
  pacote('pacote-estudioso', 'Pacote de estudioso', 'mochila, livro de estudo, tinta, pena, 10 folhas de pergaminho, saquinho de areia e faca pequena'),
  pacote('pacote-sacerdote', 'Pacote de sacerdote', 'mochila, cobertor, 10 velas, caixa de fogo, caixa de esmolas, 2 blocos de incenso, incensário, vestes, 2 dias de rações e cantil'),
  pacote('pacote-diplomata', 'Pacote de diplomata', 'baú, 2 estojos de mapas, roupas finas, tinta, pena, lâmpada, 2 frascos de óleo, 5 folhas de papel, perfume, lacre e sabão'),
  pacote('pacote-artista', 'Pacote de artista', 'mochila, saco de dormir, 2 fantasias, 5 velas, 5 dias de rações, cantil e kit de disfarce'),
  pacote('pacote-assaltante', 'Pacote de assaltante', 'mochila, 1000 esferas de metal, 3 m de linha, sino, 5 velas, pé de cabra, martelo, 10 pítons, lanterna, 2 frascos de óleo, 5 dias de rações, caixa de fogo e cantil'),
];

/** Escolhas genéricas ("qualquer arma simples") — resolvidas pelo jogador depois. */
export const GENERICOS = {
  'qualquer-simples': 'Qualquer arma simples',
  'qualquer-simples-cac': 'Qualquer arma simples corpo a corpo',
  'qualquer-marcial': 'Qualquer arma marcial',
  'qualquer-marcial-cac': 'Qualquer arma marcial corpo a corpo',
};
