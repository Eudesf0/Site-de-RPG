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
  assert.deepEqual(lerRota(`?c=${ID}`), { tela: 'campanha', campanhaId: ID, aba: '', canal: '' }, 'sem aba: cada papel tem a sua inicial');
  assert.deepEqual(lerRota(`?c=${ID}&aba=regras`), { tela: 'campanha', campanhaId: ID, aba: 'regras', canal: '' });
  assert.equal(lerRota(`?id=${ID}&aba=hack`).aba, '', 'endereço antigo e aba inválida');
  assert.deepEqual(lerRota('?convite=abc123def0'), { tela: 'convite', codigo: 'abc123def0' });
  assert.deepEqual(lerRota('?c=<script>'), { tela: 'lista' });
  assert.deepEqual(lerRota('?convite=a b'), { tela: 'lista' });
  assert.equal(endereco({ tela: 'campanha', campanhaId: ID, aba: 'sala', canal: 'x' }), `?c=${ID}&aba=sala&canal=x`);
  assert.equal(endereco({ tela: 'campanha', campanhaId: ID, aba: '' }), `?c=${ID}`);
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
  for (const a of ['sala', 'mesa', 'personagens', 'sessoes', 'npcs', 'regras', 'oficina', 'historico']) assert.ok(ABAS.includes(a), a);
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

test('pacto: lê com padrão, sabe quando falta aceitar e aplica só o que é permitido', async () => {
  const { lerPacto, pactoVazio, pactoPendente, aplicarEdicaoDoMestre, fichasDoJogador } = await import('../app/logica.js');
  assert.deepEqual(lerPacto(null), { atributos: false, vida: false, itens: false, acordos: '' });
  assert.equal(pactoVazio({ vida: false, acordos: '  ' }), true);
  assert.equal(pactoVazio({ acordos: 'Roubos valem' }), false);
  assert.equal(pactoPendente({ papel: 'jogador', pacto_aceito: 1 }, { pacto_versao: 2 }), true);
  assert.equal(pactoPendente({ papel: 'jogador', pacto_aceito: 2 }, { pacto_versao: 2 }), false);
  assert.equal(pactoPendente({ papel: 'mestre', pacto_aceito: 0 }, { pacto_versao: 2 }), false);
  assert.equal(pactoPendente({ papel: 'jogador' }, {}), false, 'banco sem a 005');

  const ficha = { nome: 'Rita', atributos: { for: 16 }, recursos: { pv: { atual: 28, max: 28 }, pvTemp: { atual: 0 } },
    tabelas: { inventario: [{ item: 'Espada', qtd: 1 }], ataques: [] }, atualizadaEm: 'antes' };
  const mud = { atributos: { for: 20 }, pv: { atual: 11 }, inventario: [] };
  const so_vida = aplicarEdicaoDoMestre(ficha, mud, { vida: true }, 'agora');
  assert.equal(so_vida.recursos.pv.atual, 11);
  assert.equal(so_vida.atributos.for, 16, 'atributo não muda sem permissão');
  assert.equal(so_vida.tabelas.inventario.length, 1, 'item não muda sem permissão');
  assert.equal(so_vida.atualizadaEm, 'agora');
  assert.equal(ficha.recursos.pv.atual, 28, 'não mexe no original');
  const tudo = aplicarEdicaoDoMestre(ficha, mud, { vida: true, itens: true, atributos: true });
  assert.equal(tudo.atributos.for, 20);
  assert.deepEqual(tudo.tabelas.inventario, []);
  assert.equal(aplicarEdicaoDoMestre(ficha, { pv: { atual: 28, max: 28 } }, { vida: true }), null, 'nada mudou');
  assert.equal(aplicarEdicaoDoMestre(ficha, { pv: { atual: 99, max: 30 } }, { vida: true }).recursos.pv.atual, 30, 'PV não passa do máximo');

  const lista = fichasDoJogador([{ id: 'a', dono_id: 'j' }, { id: 'b', dono_id: 'j' }, { id: 'c', dono_id: 'x' }], { usuario_id: 'j', ficha_id: 'b' });
  assert.deepEqual(lista.map((f) => f.id), ['b', 'a'], 'ativa primeiro, sem as de outros');
});

test('sessões e rolagens: expressão, detalhe, crítico, estatísticas e sessão padrão do mapa', async () => {
  const L = await import('../app/logica.js');
  assert.equal(L.expressaoValida(' 2D6 + 1d4 - 1 '), '2d6+1d4-1');
  assert.equal(L.expressaoValida('d20'), 'd20');
  assert.equal(L.expressaoValida('1d20; drop'), null);
  assert.equal(L.expressaoValida('101d6'), null);
  assert.equal(L.expressaoValida('1d1'), null);
  const partes = [{ dado: '2d6', faces: 6, sinal: 1, valores: [3, 5] }, { dado: '1d4', faces: 4, sinal: -1, valores: [2] }, { fixo: 3 }];
  assert.equal(L.detalheDaRolagem(partes), '2d6 [3, 5] − 1d4 [2] + 3');
  assert.equal(L.naturalDoD20([{ faces: 20, valores: [20] }, { fixo: 5 }]), 'critico');
  assert.equal(L.naturalDoD20([{ faces: 20, valores: [1] }]), 'falha');
  assert.equal(L.naturalDoD20([{ faces: 20, valores: [1, 20] }]), null, 'vantagem não conta');
  const e = L.estatisticasDeRolagens([
    { total: 25, oficial: true, partes: [{ faces: 20, valores: [20] }] },
    { total: 4, oficial: false, partes: [{ faces: 20, valores: [1] }] },
    { total: 9, oficial: true, partes: [{ faces: 6, valores: [4, 5] }] },
  ]);
  assert.deepEqual(e, { rolagens: 3, oficiais: 2, d20: 2, mediaD20: 10.5, criticos: 1, falhas: 1, maiorTotal: 25 });
  const sess = [{ id: 'a', numero: 1, estado: 'encerrada' }, { id: 'c', numero: 3, estado: 'preparo' }, { id: 'b', numero: 2, estado: 'preparo' }];
  assert.equal(L.sessaoPadraoParaMapa(sess), 'b', 'próxima em preparo');
  assert.equal(L.sessaoPadraoParaMapa([...sess, { id: 'v', numero: 4, estado: 'ao_vivo' }]), 'v', 'a ao vivo primeiro');
  assert.equal(L.tituloDaSessao({ numero: 2, titulo: 'A ponte' }), 'Sessão 2 — A ponte');
});

test('Oficina × Mesa: cada papel vê os seus lugares', async () => {
  const L = await import('../app/logica.js');
  // jogador: 5 lugares; link da Oficina não abre nada dela
  assert.deepEqual(L.LUGARES_DO_JOGADOR.map((a) => a.nome), ['Mesa', 'Conversa', 'Personagem', 'Diário', 'Regras']);
  assert.equal(L.abaDoPapel('', false), 'mesa');
  assert.equal(L.abaDoPapel('npcs', false), 'mesa');
  assert.equal(L.abaDoPapel('fichas', false), 'personagens');
  assert.equal(L.abaDoPapel('sessoes', false), 'sessoes');
  // mestre: Oficina se não há sessão ao vivo, Mesa se há
  assert.equal(L.abaDoPapel('', true, false), 'oficina');
  assert.equal(L.abaDoPapel('', true, true), 'mesa');
  assert.equal(L.abaDoPapel('npcs', true, true), 'npcs');
  assert.equal(L.ABAS_DA_OFICINA.length, 11);
  assert.equal(L.modoDoMestre('mesa'), 'vivo');
  assert.equal(L.modoDoMestre('fichas'), 'vivo');
  assert.equal(L.modoDoMestre('personagens'), 'oficina');
  assert.equal(L.modoDoMestre('dinamicas'), 'oficina');
  // cada tipo da biblioteca tem a sua aba na Oficina
  for (const [tipo, t] of Object.entries(L.TIPOS_DE_CONTEUDO)) {
    assert.ok(L.ABAS_DA_OFICINA.some((a) => a.id === t.aba), tipo);
    assert.equal(L.TIPO_DA_ABA[t.aba], tipo);
  }
});

test('biblioteca, cenas e situação da mesa', async () => {
  const L = await import('../app/logica.js');
  assert.deepEqual(L.limparDados('dinamica', { pericia: ' Prestidigitação ', cd: 'CD 14!', lixo: 'x', recompensa: '' }),
    { pericia: 'Prestidigitação', cd: '14' });
  assert.equal(L.resumoDoConteudo({ tipo: 'dinamica', dados: { pericia: 'Persuasão', cd: '12', recompensa: 'informação' } }),
    'Persuasão CD 12 · Recompensa: informação');
  assert.equal(L.resumoDoConteudo({ tipo: 'npc', dados: { papel: 'Comerciante', atitude: 'desconfiada', segredo: 'x' } }), 'Comerciante · desconfiada');
  assert.equal(L.resumoDoConteudo({ tipo: 'npc' }), '');
  const cenas = [{ id: 'a', ordem: 1 }, { id: 'b', ordem: 2 }, { id: 'c', ordem: 5 }];
  assert.deepEqual(L.trocaDeOrdem(cenas, 'c', -1), [['c', 2], ['b', 5]]);
  assert.deepEqual(L.trocaDeOrdem(cenas, 'a', -1), [], 'a primeira não sobe');
  assert.deepEqual(L.lerMomentos([{ texto: ' Roubo ', feito: 1 }, { texto: '' }, null, 'x']), [{ texto: 'Roubo', feito: true }]);
  const membros = [{ papel: 'mestre' }, { papel: 'jogador', pacto_aceito: 2, ficha_id: 'f' }, { papel: 'jogador', pacto_aceito: 1 }];
  assert.deepEqual(L.situacaoDaMesa(membros, { pacto_versao: 2 }, [{ estado: 'pendente' }, { estado: 'aceito' }]),
    { jogadores: 2, comPersonagem: 1, aceitaram: 1, versao: 2, pedidos: 1 });
  const sess = [{ id: 'e', numero: 1, estado: 'encerrada' }, { id: 'p2', numero: 3, estado: 'preparo' }, { id: 'p1', numero: 2, estado: 'preparo' }];
  assert.equal(L.sessaoParaPreparar(sess).id, 'p1');
  assert.equal(L.sessaoParaPreparar([...sess, { id: 'v', numero: 4, estado: 'ao_vivo' }]).id, 'v');
  assert.equal(L.sessaoParaPreparar([]), null);
});

test('humorDaRolagem: o jerboa reage a toda rolagem', async () => {
  const L = await import('../app/logica.js');
  assert.equal(L.humorDaRolagem([{ faces: 20, valores: [20] }]), 'critico');
  assert.equal(L.humorDaRolagem([{ faces: 20, valores: [1] }, { fixo: 9 }]), 'falha');
  assert.equal(L.humorDaRolagem([{ faces: 20, valores: [15] }]), 'alto');
  assert.equal(L.humorDaRolagem([{ faces: 20, valores: [5] }]), 'baixo');
  assert.equal(L.humorDaRolagem([{ faces: 20, valores: [10] }]), 'medio');
  assert.equal(L.humorDaRolagem([{ faces: 6, valores: [6, 6] }]), 'medio', 'dano não tem humor');
  assert.equal(L.humorDaRolagem([{ faces: 20, valores: [1, 20] }]), 'medio', 'vantagem não conta');
});

test('testesDaFicha: sem treino só o atributo, treinada +prof., especialista +2× prof.', async () => {
  const { testesDaFicha, expressaoDoTeste, contaDoTeste } = await import('../app/testes.js');
  const { obterTemplate } = await import('../js/templates.js');
  const dados = { nivel: 5, atributos: { for: 8, des: 16, con: 12, int: 14, sab: 12, car: 10 },
    salvaguardas: ['des'], proficiencias: ['furtividade', 'percepcao'], especialidades: ['furtividade'] };
  const t = testesDaFicha(dados, obterTemplate('fantasia-5e'));
  const pericia = (id) => t.pericias.find((p) => p.id === id);
  assert.equal(t.pericias.length, 18, 'todas as perícias, treinadas ou não');
  assert.equal(pericia('atletismo').bonus, -1);
  assert.equal(pericia('atletismo').treino, 'nenhum');
  assert.equal(pericia('percepcao').bonus, 1 + 3, 'SAB +1 e proficiência +3 no nível 5');
  assert.equal(pericia('furtividade').bonus, 3 + 6);
  assert.equal(contaDoTeste(pericia('furtividade').partes), 'DES +3 · prof.×2 +6');
  assert.equal(t.salvaguardas.find((s) => s.id === 'salva-des').bonus, 6);
  assert.equal(t.salvaguardas.find((s) => s.id === 'salva-for').bonus, -1);
  assert.equal(expressaoDoTeste(9), '1d20+9');
  assert.equal(expressaoDoTeste(-1), '1d20-1');
  assert.equal(expressaoDoTeste(0), '1d20');
});
