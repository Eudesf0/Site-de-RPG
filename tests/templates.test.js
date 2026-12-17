// Garante que toda temática está completa: cada perícia, campo, tabela e
// texto tem descrição no botão ⓘ, e cada perícia aponta para um atributo real.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../js/templates.js';
import { descricao } from '../js/descricoes.js';

for (const t of TEMPLATES) {
  test(`temática "${t.nome}" está completa`, () => {
    const attrs = new Set(t.atributos.map((a) => a.id));
    const faltando = [];
    const checar = (chave) => { if (!descricao(t, chave)) faltando.push(chave); };
    t.atributos.forEach((a) => checar(`attr.${a.id}`));
    t.pericias.forEach((p) => {
      assert.ok(attrs.has(p.attr), `perícia ${p.id} usa atributo inexistente ${p.attr}`);
      checar(`pericia.${p.id}`);
    });
    t.identidade.forEach((c) => checar(`campo.${c.id}`));
    t.combate.forEach((c) => checar(`campo.${c.id}`));
    t.recursos.forEach((r) => checar(`recurso.${r.id}`));
    (t.extras || []).forEach((c) => checar(`extra.${c.id}`));
    t.tabelas.forEach((tb) => checar(`tabela.${tb.id}`));
    t.textos.forEach((tx) => checar(`texto.${tx.id}`));
    assert.deepEqual(faltando, [], 'itens sem texto de ajuda (ⓘ)');
    const ids = t.pericias.map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length, 'perícia repetida');
  });
}
