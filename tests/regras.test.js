// Testes do motor de regras. Rode com:  npm test   (ou: node --test tests/)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/regras.js';

test('modificador de atributo segue piso((v-10)/2)', () => {
  assert.equal(R.modificador(10), 0);
  assert.equal(R.modificador(11), 0);
  assert.equal(R.modificador(15), 2);
  assert.equal(R.modificador(8), -1);
  assert.equal(R.modificador(9), -1);
  assert.equal(R.modificador(1), -5);
  assert.equal(R.modificador(20), 5);
  assert.equal(R.modificador('abc'), 0);
});

test('bônus de proficiência por nível', () => {
  assert.deepEqual([1, 4, 5, 8, 9, 13, 17, 20].map(R.bonusProficiencia), [2, 2, 3, 3, 4, 5, 6, 6]);
  assert.equal(R.bonusProficiencia(0), 2);
  assert.equal(R.bonusProficiencia(99), 6);
});

test('valor de perícia com proficiência e especialização', () => {
  const base = { valorAtributo: 16, nivel: 5 };
  assert.equal(R.valorPericia({ ...base }), 3);
  assert.equal(R.valorPericia({ ...base, proficiente: true }), 6);
  assert.equal(R.valorPericia({ ...base, proficiente: true, especialista: true }), 9);
  assert.equal(R.valorPericia({ ...base, especialista: true }), 3, 'especialização sem proficiência não conta');
});

test('rolagem de dados com rng previsível', () => {
  const sempreMax = () => 0.9999;
  const sempreMin = () => 0;
  assert.equal(R.rolar('d20', sempreMax).total, 20);
  assert.equal(R.rolar('1d20+5', sempreMin).total, 6);
  const r = R.rolar('2d6-1', sempreMax);
  assert.deepEqual(r.rolagens, [6, 6]);
  assert.equal(r.total, 11);
  assert.throws(() => R.rolar('banana'));
  assert.throws(() => R.rolar('0d6'));
});

test('4d6 descarta o menor', () => {
  const seq = [0, 0.99, 0.99, 0.99]; // 1, 6, 6, 6
  let i = 0;
  assert.equal(R.gerarAtributo4d6(() => seq[i++]), 18);
});

test('humanidade e faixas', () => {
  assert.equal(R.humanidadeAtual([]), 100);
  assert.equal(R.humanidadeAtual([{ custo: 15 }, { custo: '20' }]), 65);
  assert.equal(R.humanidadeAtual([{ custo: 500 }]), 0);
  assert.equal(R.estadoHumanidade(80), 'Estável');
  assert.equal(R.estadoHumanidade(50), 'Dissociação');
  assert.equal(R.estadoHumanidade(25), 'Crise');
  assert.equal(R.estadoHumanidade(5), 'Ciberpsicose');
});

test('regras de netrunner e vício', () => {
  assert.equal(R.cdAbstinencia(0), 10);
  assert.equal(R.cdAbstinencia(3), 16);
  assert.equal(R.cdAbstinencia(9), 20);
  assert.equal(R.integridadeNeuralMax(16, 3), 15);
  assert.equal(R.slotsDePrograma(4), 6);
});

test('dano usa PV temporários primeiro e não passa de 0', () => {
  assert.deepEqual(R.aplicarDano({ atual: 10, temp: 5 }, 3), { atual: 10, temp: 2 });
  assert.deepEqual(R.aplicarDano({ atual: 10, temp: 5 }, 8), { atual: 7, temp: 0 });
  assert.deepEqual(R.aplicarDano({ atual: 4, temp: 0 }, 20), { atual: 0, temp: 0 });
  assert.equal(R.aplicarCura({ atual: 3, max: 10 }, 4), 7);
  assert.equal(R.aplicarCura({ atual: 9, max: 10 }, 4), 10);
  // Bug relatado: curar NUNCA pode reduzir a vida
  assert.equal(R.aplicarCura({ atual: 10, max: 8 }, 3), 10);
  assert.equal(R.aplicarCura({ atual: '5', max: '10' }, '2'), 7);
  assert.equal(R.aplicarCura({ atual: 5, max: 10 }, -4), 5);
  assert.equal(R.faixaVida(10, 10), 'saudavel');
  assert.equal(R.faixaVida(5, 10), 'ferida');
  assert.equal(R.faixaVida(2, 10), 'critica');
  assert.equal(R.faixaVida(0, 10), 'caido');
});

test('CD e ataque de magia; extrair dado do texto de dano', () => {
  assert.equal(R.cdMagia(16, 1), 13);       // 8 + 2 + 3
  assert.equal(R.ataqueMagico(16, 5), 6);   // 3 + 3
  assert.equal(R.extrairDado('1d8+3 cortante'), '1d8+3');
  assert.equal(R.extrairDado('2D6 fogo'), '2d6');
  assert.equal(R.extrairDado('8d6 - 1'), '8d6-1');
  assert.equal(R.extrairDado('veneno'), null);
});
