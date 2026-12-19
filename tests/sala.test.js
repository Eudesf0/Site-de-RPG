import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  lerRota, endereco, nomeDoMembro, ordenarMembros, rotuloDoCanal, ordenarCanais,
  juntarMensagens, resumoDaFicha, configDaCampanha, campanhaParaLocal, linkDeConvite,
} from '../app/logica.js';

const ID = '11111111-0000-4000-8000-000000000000';
const mestra = { usuario_id: 'm', papel: 'mestre', personagem_nome: '', perfis: { apelido: 'mestra' } };
const rita = { usuario_id: 'j1', papel: 'jogador', personagem_nome: 'Rita Valente', perfis: { apelido: 'joao' } };
const semFicha = { usuario_id: 'j2', papel: 'jogador', personagem_nome: '', perfis: { apelido: 'ana' } };

test('rota: lista, sala, convite e lixo', () => {
  assert.deepEqual(lerRota(''), { tela: 'lista' });
  assert.deepEqual(lerRota(`?c=${ID}`), { tela: 'campanha', campanhaId: ID, aba: 'sala', canal: '' });
  assert.deepEqual(lerRota(`?c=${ID}&aba=regras`), { tela: 'campanha', campanhaId: ID, aba: 'regras', canal: '' });
  assert.equal(lerRota(`?id=${ID}&aba=hack`).aba, 'sala', 'endereço antigo e aba inválida');
  assert.deepEqual(lerRota('?convite=abc123def0'), { tela: 'convite', codigo: 'abc123def0' });
  assert.deepEqual(lerRota('?c=<script>'), { tela: 'lista' });
  assert.deepEqual(lerRota('?convite=a b'), { tela: 'lista' });
  assert.equal(endereco({ tela: 'campanha', campanhaId: ID, aba: 'sala', canal: 'x' }), `?c=${ID}&canal=x`);
  assert.equal(endereco({ tela: 'campanha', campanhaId: ID, aba: 'regras' }), `?c=${ID}&aba=regras`);
  assert.equal(linkDeConvite('https://a.io', '/Site-de-RPG/campanhas.html', 'abc'), 'https://a.io/Site-de-RPG/campanhas.html?convite=abc');
});

test('membro: personagem em destaque e apelido embaixo', () => {
  assert.deepEqual(nomeDoMembro(rita), { principal: 'Rita Valente', secundario: 'joao' });
  assert.deepEqual(nomeDoMembro(semFicha), { principal: 'ana', secundario: 'sem personagem' });
  assert.deepEqual(nomeDoMembro(mestra), { principal: 'mestra', secundario: 'mestre' });
  assert.deepEqual(ordenarMembros([semFicha, rita, mestra]).map((m) => m.usuario_id), ['m', 'j2', 'j1']);
});

test('canais: cada um vê o nome certo e a ordem certa', () => {
  const membros = [mestra, rita, semFicha];
  const canais = [
    { id: 1, tipo: 'privado', dono_id: 'j1' }, { id: 2, tipo: 'mesa', dono_id: 'j2' },
    { id: 3, tipo: 'voz', dono_id: null }, { id: 4, tipo: 'mesa', dono_id: 'j1' }, { id: 5, tipo: 'geral', dono_id: null },
  ];
  assert.equal(rotuloDoCanal(canais[3], membros, 'j1').nome, 'Minha mesa');
  assert.equal(rotuloDoCanal(canais[3], membros, 'm').nome, 'Mesa · Rita Valente');
  assert.equal(rotuloDoCanal(canais[0], membros, 'j1').nome, 'Privado com o mestre');
  // Mestra: geral, voz, depois por jogador (ana, Rita), mesa antes do privado
  assert.deepEqual(ordenarCanais(canais, membros, 'm').map((c) => c.id), [5, 3, 2, 4, 1]);
  // Jogador: os próprios logo depois de geral e voz
  assert.deepEqual(ordenarCanais([canais[0], canais[3], canais[2], canais[4]], membros, 'j1').map((c) => c.id), [5, 3, 4, 1]);
});

test('mensagens: junta sem repetir e em ordem', () => {
  const r = juntarMensagens([{ id: 2, texto: 'b' }, { id: 1, texto: 'a' }], [{ id: 3 }, { id: 2, texto: 'b2' }]);
  assert.deepEqual(r.map((m) => m.id), [1, 2, 3]);
  assert.equal(r[1].texto, 'b2');
});

test('resumo da ficha: aguenta ficha vazia e calcula modificadores', () => {
  assert.equal(resumoDaFicha().nome, 'Sem nome');
  const r = resumoDaFicha({ nome: 'Rita', nivel: 3, atributos: { des: 15, for: 8 }, recursos: { pv: { atual: 7, max: 20 } }, combate: { ca: '14' } });
  assert.deepEqual(r.atributos, [{ id: 'for', valor: 8, mod: '-1' }, { id: 'des', valor: 15, mod: '+2' }]);
  assert.deepEqual(r.pv, { atual: 7, max: 20 });
  assert.equal(r.ca, 14);
});

test('campanha local ⇄ nuvem mantém as regras do mestre', () => {
  const local = { id: ID, nome: 'X', classesLiberadas: ['mago'], overrides: { classes: { mago: { nome: 'Hacker' } } }, itensCustom: [{ id: 'i' }], lixo: 1 };
  const cfg = configDaCampanha(local);
  assert.deepEqual(Object.keys(cfg).sort(), ['classesLiberadas', 'itensCustom', 'overrides']);
  const volta = campanhaParaLocal({ id: ID, nome: 'X', pacote: 'cyber', config: cfg }, { mestre: 'mestra', papel: 'jogador' });
  assert.equal(volta.daNuvem, true);
  assert.equal(volta.papel, 'jogador');
  assert.equal(volta.overrides.classes.mago.nome, 'Hacker');
  assert.equal(volta.tipo, 'campanha-toca');
  assert.equal(volta.mestre, 'mestra');
});

test('espelho de campanhas: refaz as da nuvem e preserva as antigas do aparelho', async () => {
  const dados = new Map();
  globalThis.localStorage = { getItem: (k) => dados.get(k) ?? null, setItem: (k, v) => dados.set(k, String(v)), removeItem: (k) => dados.delete(k) };
  const { espelharTodas, espelharCampanha, listarCampanhas, campanhasAntigas, obterCampanha } = await import('../js/campanha.js');
  dados.set('toca.campanhas.v1', JSON.stringify([{ id: 'velha', nome: 'Antiga' }, { id: 'saiu', nome: 'Saí dela', daNuvem: true }]));
  espelharTodas([campanhaParaLocal({ id: ID, nome: 'Nuvem', pacote: 'noir80', config: { itensCustom: [{ id: 'x' }] } }, { papel: 'jogador' })]);
  assert.deepEqual(listarCampanhas().map((c) => c.id).sort(), [ID, 'velha'].sort(), 'apaga a cópia da campanha da qual saí');
  assert.deepEqual(campanhasAntigas().map((c) => c.id), ['velha']);
  espelharCampanha({ ...obterCampanha(ID), nome: 'Renomeada' });
  assert.equal(obterCampanha(ID).nome, 'Renomeada');
  assert.equal(obterCampanha(ID).itensCustom.length, 1);
});

test('divisões da campanha e "atualizada há…"', async () => {
  const { lerRota, haQuanto, mestrePreparando, ABAS } = await import('../app/logica.js');
  assert.deepEqual(ABAS, ['sala', 'mesa', 'personagens', 'sessoes', 'npcs', 'regras']);
  assert.equal(lerRota(`?c=${ID}&aba=personagens`).aba, 'personagens');
  const agora = new Date('2026-12-19T12:00:00Z');
  assert.equal(haQuanto('2026-12-19T11:59:30Z', agora), 'agora mesmo');
  assert.equal(haQuanto('2026-12-19T11:55:00Z', agora), 'há 5 min');
  assert.equal(haQuanto('2026-12-19T09:00:00Z', agora), 'há 3 h');
  assert.equal(haQuanto('2026-12-18T10:00:00Z', agora), 'ontem');
  assert.equal(haQuanto('lixo', agora), '—');
  // o aviso "mestre preparando" some 25 s depois do último sinal
  assert.equal(mestrePreparando({ preparando: true, quando: 1000 }, 20000), true);
  assert.equal(mestrePreparando({ preparando: true, quando: 1000 }, 27000), false);
  assert.equal(mestrePreparando({ preparando: false, quando: 1000 }, 2000), false);
  assert.equal(mestrePreparando(null), false);
});
