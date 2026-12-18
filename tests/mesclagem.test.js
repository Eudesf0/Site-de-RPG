import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mesclarFichas, idValidoNaNuvem, prepararParaNuvem } from '../js/mesclagem.js';

test('ficha antiga sem datas ganha datas antes de subir (bug da sincronia)', () => {
  const agora = '2026-12-18T12:00:00.000Z';
  const r = prepararParaNuvem({ id: 'x', templateId: 'fantasia-5e' }, agora);
  assert.equal(r.criadaEm, agora);
  assert.equal(r.atualizadaEm, agora);
  assert.equal(r.nome, '');
  const s = prepararParaNuvem({ id: 'y', criadaEm: '2026-01-01T00:00:00Z' }, agora);
  assert.equal(s.atualizadaEm, '2026-01-01T00:00:00Z');
});

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';
const f = (id, data) => ({ id, atualizadaEm: data });

test('versão mais nova ganha, nos dois sentidos', () => {
  const r = mesclarFichas(
    [f(A, '2026-12-18T10:00:00Z'), f(B, '2026-12-18T09:00:00Z')],
    [f(A, '2026-12-18T09:00:00Z'), f(B, '2026-12-18T10:00:00Z')],
  );
  assert.deepEqual(r.enviar.map((x) => x.id), [A]);
  assert.deepEqual(r.baixar.map((x) => x.id), [B]);
});

test('iguais não sobem nem descem', () => {
  const r = mesclarFichas([f(A, '2026-12-18T10:00:00Z')], [f(A, '2026-12-18T10:00:00Z')]);
  assert.equal(r.enviar.length + r.baixar.length, 0);
});

test('só local sobe; só na nuvem desce, a menos que tenha sido apagada aqui', () => {
  const r = mesclarFichas([f(A, '2026-12-18T10:00:00Z')], [f(B, '2026-12-18T10:00:00Z'), f(C, '2026-12-18T10:00:00Z')], [C]);
  assert.deepEqual(r.enviar.map((x) => x.id), [A]);
  assert.deepEqual(r.baixar.map((x) => x.id), [B]);
  assert.deepEqual(r.apagarNaNuvem, [C]);
});

test('ids antigos que não são UUID ficam só no navegador', () => {
  const r = mesclarFichas([f('id-123-abc', '2026-12-18T10:00:00Z')], []);
  assert.equal(r.ignoradas.length, 1);
  assert.equal(r.enviar.length, 0);
  assert.equal(idValidoNaNuvem(A), true);
  assert.equal(idValidoNaNuvem('x'), false);
});
