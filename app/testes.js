// Os testes que a bandeja de dados oferece a partir da ficha: atributos, salvaguardas e perícias.
// Mesmas regras da ficha (js/regras.js): sem treino = só o atributo; treinada = +proficiência; especialista = +2×.
import { modificador, bonusProficiencia } from '../js/regras.js';

function parcelas(attr, valorAtributo, nivel, treino) {
  const partes = [{ rotulo: attr.abrev, valor: modificador(valorAtributo) }];
  const pb = bonusProficiencia(nivel);
  if (treino === 'treinada') partes.push({ rotulo: 'prof.', valor: pb });
  if (treino === 'especialista') partes.push({ rotulo: 'prof.×2', valor: pb * 2 });
  return partes;
}

function teste(id, titulo, attr, dados, treino) {
  const partes = parcelas(attr, dados.atributos?.[attr.id], dados.nivel, treino);
  return { id, titulo, abrev: attr.abrev, treino, partes, bonus: partes.reduce((s, p) => s + p.valor, 0) };
}

/** Monta a lista de testes de uma ficha (dados) com o modelo da temática (template). */
export function testesDaFicha(dados = {}, template) {
  const atributos = template.atributos;
  const porId = Object.fromEntries(atributos.map((a) => [a.id, a]));
  const salvas = new Set(dados.salvaguardas || []);
  const treinadas = new Set(dados.proficiencias || []);
  const especiais = new Set(dados.especialidades || []);
  return {
    atributos: atributos.map((a) => teste(`atr-${a.id}`, `Teste de ${a.nome}`, a, dados, 'nenhum')),
    salvaguardas: atributos.map((a) => teste(`salva-${a.id}`, `Salvaguarda de ${a.nome}`, a, dados, salvas.has(a.id) ? 'treinada' : 'nenhum')),
    pericias: (template.pericias || []).filter((p) => porId[p.attr]).map((p) => {
      const treino = !treinadas.has(p.id) ? 'nenhum' : especiais.has(p.id) ? 'especialista' : 'treinada';
      return teste(p.id, p.nome, porId[p.attr], dados, treino);
    }),
  };
}

/** "1d20+5", "1d20-1" ou "1d20": o que vai para a função rolar do banco. */
export const expressaoDoTeste = (bonus) => (bonus > 0 ? `1d20+${bonus}` : bonus < 0 ? `1d20${bonus}` : '1d20');

/** "DES +3 · prof. +2", para mostrar de onde veio o bônus. */
export const contaDoTeste = (partes) => partes.map((p) => `${p.rotulo} ${p.valor < 0 ? '−' : '+'}${Math.abs(p.valor)}`).join(' · ');
