// Testes das camadas SRD → temática → campanha e da progressão.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../js/srd/classes.js';
import { ITENS, GENERICOS } from '../js/srd/equipamento.js';
import { XP_POR_NIVEL, nivelPorXp, xpParaProximo, espacosDeMagia, pvSugerido, distribuirConjunto } from '../js/srd/progressao.js';
import { PACOTES } from '../js/temas/pacotes.js';
import { resolverCatalogo, opcoesDePericia, itensDaOpcao } from '../js/catalogo.js';
import { TEMPLATES } from '../js/templates.js';

test('XP e nível seguem a tabela do SRD', () => {
  assert.equal(XP_POR_NIVEL.length, 20);
  assert.equal(nivelPorXp(0), 1);
  assert.equal(nivelPorXp(299), 1);
  assert.equal(nivelPorXp(300), 2);
  assert.equal(nivelPorXp(6500), 5);
  assert.equal(nivelPorXp(999999), 20);
  assert.equal(xpParaProximo(1), 300);
  assert.equal(xpParaProximo(20), null);
});

test('espaços de magia: completo, meio-conjurador e pacto', () => {
  assert.deepEqual(espacosDeMagia('completo', 1), { 1: 2 });
  assert.deepEqual(espacosDeMagia('completo', 5), { 1: 4, 2: 3, 3: 2 });
  assert.deepEqual(espacosDeMagia('meio', 1), {});
  assert.deepEqual(espacosDeMagia('meio', 2), { 1: 2 });
  assert.deepEqual(espacosDeMagia('meio', 5), { 1: 4, 2: 2 });
  assert.deepEqual(espacosDeMagia('pacto', 1), { 1: 1 });
  assert.deepEqual(espacosDeMagia('pacto', 11), { 5: 3 });
});

test('PV sugeridos: máximo no 1º nível, média depois', () => {
  assert.equal(pvSugerido(10, 1, 2), 12);   // guerreiro CON 14
  assert.equal(pvSugerido(6, 3, 1), 6 + 1 + 2 * (4 + 1)); // mago 3º nível
});

test('conjunto padrão prioriza os atributos da classe', () => {
  const r = distribuirConjunto(['int', 'con']);
  assert.equal(r.int, 15);
  assert.equal(r.con, 14);
  assert.equal(Object.keys(r).length, 6);
});

test('classes do SRD: dados completos e referências válidas', () => {
  assert.equal(CLASSES.length, 12);
  const ids = new Set(ITENS.map((i) => i.id).concat(Object.keys(GENERICOS)));
  const pericias = TEMPLATES[0].pericias.map((p) => p.id);
  for (const c of CLASSES) {
    assert.ok([6, 8, 10, 12].includes(c.dadoVida), c.id);
    assert.equal(c.salvaguardas.length, 2, c.id);
    if (c.pericias.opcoes !== 'todas') for (const p of c.pericias.opcoes) assert.ok(pericias.includes(p), `${c.id}: ${p}`);
    for (const escolha of c.equipamento) for (const opcao of escolha) for (const ref of opcao) {
      const id = Array.isArray(ref) ? ref[0] : ref;
      assert.ok(ids.has(id), `${c.id}: item ${id}`);
    }
    assert.ok(c.caracteristicas.every(([n]) => n >= 1 && n <= 20), c.id);
  }
});

test('pacotes só sobrescrevem ids que existem e mapeiam perícias da ficha', () => {
  const classes = new Set(CLASSES.map((c) => c.id));
  const itens = new Set(ITENS.map((i) => i.id));
  const fichaDe = { noir80: 'investigacao-80s', cyber: 'neon-2099' };
  for (const p of Object.values(PACOTES)) {
    for (const id of Object.keys(p.classes)) assert.ok(classes.has(id), `${p.id}: classe ${id}`);
    for (const id of Object.keys(p.itens)) assert.ok(itens.has(id), `${p.id}: item ${id}`);
    if (fichaDe[p.id]) {
      const daFicha = TEMPLATES.find((t) => t.id === fichaDe[p.id]).pericias.map((x) => x.id);
      for (const [srd, alvo] of Object.entries(p.pericias)) assert.ok(daFicha.includes(alvo), `${p.id}: ${srd}→${alvo}`);
    }
  }
});

test('camadas: temática troca o nome, mecânica continua do SRD', () => {
  const cat = resolverCatalogo({ pacoteId: 'noir80' });
  const taco = cat.porId['clava-grande'];
  assert.equal(taco.nome, 'Taco de beisebol');
  assert.equal(taco.nomeSrd, 'Clava grande');
  assert.equal(taco.dano, '1d8');
  assert.equal(taco.origem, 'tema');
  assert.equal(cat.classes.find((c) => c.id === 'mago').nome, 'Ocultista');
  assert.equal(cat.pericia('arcanismo'), 'ocultismo');
  // A base não foi alterada (imutabilidade)
  assert.equal(ITENS.find((i) => i.id === 'clava-grande').nome, 'Clava grande');
});

test('camadas: a campanha do mestre ganha da temática', () => {
  const campanha = {
    pacote: 'cyber',
    classesLiberadas: ['mago', 'ladino'],
    overrides: { classes: { mago: { nome: 'Netmante' } }, itens: { 'espada-longa': { nome: 'Katana da Família Oda' } } },
    itensCustom: [{ id: 'c1', nome: 'Pistola do Velho Kenji', baseId: 'besta-leve', descricao: 'Herança.' }],
  };
  const cat = resolverCatalogo({ pacoteId: 'fantasia', campanha });
  assert.equal(cat.pacote.id, 'cyber');               // a campanha escolhe a temática
  const mago = cat.classes.find((c) => c.id === 'mago');
  assert.equal(mago.nome, 'Netmante');
  assert.equal(mago.origem, 'campanha');
  assert.equal(mago.liberada, true);
  assert.equal(cat.classes.find((c) => c.id === 'guerreiro').liberada, false);
  assert.equal(cat.porId['espada-longa'].nome, 'Katana da Família Oda');
  const kenji = cat.porId.c1;
  assert.equal(kenji.dano, '1d8');                    // herdou a mecânica da besta leve
  assert.equal(kenji.nomeSrd, 'Besta leve');
  assert.equal(kenji.origem, 'campanha');
});

test('override vazio não apaga o nome', () => {
  const cat = resolverCatalogo({ campanha: { pacote: 'fantasia', overrides: { classes: { mago: { nome: '  ' } } } } });
  assert.equal(cat.classes.find((c) => c.id === 'mago').nome, 'Mago');
});

test('perícias da classe traduzidas para a temática, sem repetir', () => {
  const cat = resolverCatalogo({ pacoteId: 'noir80' });
  const clerigo = CLASSES.find((c) => c.id === 'clerigo');
  const daFicha = TEMPLATES.find((t) => t.id === 'investigacao-80s').pericias.map((p) => p.id);
  const ops = opcoesDePericia(clerigo, cat, daFicha);
  assert.ok(ops.includes('ocultismo'));
  assert.equal(new Set(ops).size, ops.length);
  const bardo = CLASSES.find((c) => c.id === 'bardo');
  assert.equal(opcoesDePericia(bardo, cat, daFicha).length, daFicha.length);
});

test('itens de uma opção de equipamento com quantidade', () => {
  const cat = resolverCatalogo({ pacoteId: 'fantasia' });
  const r = itensDaOpcao(['pacote-aventureiro', ['azagaia', 4]], cat);
  assert.equal(r[1].qtd, 4);
  assert.equal(cat.nomeRef(['azagaia', 4]), '4× Azagaia');
  assert.equal(cat.nomeRef('qualquer-simples'), 'Qualquer arma simples');
});
