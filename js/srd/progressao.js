// =====================================================================
// srd/progressao.js — CAMADA BASE: tabelas de progressão do SRD 5.1.
//
// ESTUDO APLICADO: esta pasta (js/srd/) é a "camada imutável". Ela
// guarda só a MECÂNICA pura do System Reference Document 5.1, liberado
// pela Wizards of the Coast sob a licença Creative Commons CC-BY-4.0.
// Nada aqui é editado pelo mestre: temáticas e campanhas apenas
// SOBRESCREVEM nomes e descrições numa camada de cima (js/campanha.js).
// Os textos são resumos em português escritos para este site.
// =====================================================================

/** XP mínima para estar em cada nível (índice 0 = nível 1). */
export const XP_POR_NIVEL = [
  0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000,
  85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000,
];

/** Nível correspondente a uma quantidade de XP. */
export function nivelPorXp(xp) {
  const v = Math.max(0, Number(xp) || 0);
  let nivel = 1;
  for (let i = 0; i < XP_POR_NIVEL.length; i++) if (v >= XP_POR_NIVEL[i]) nivel = i + 1;
  return nivel;
}

/** XP que falta para o próximo nível (null no nível 20). */
export function xpParaProximo(nivel) {
  const n = Math.min(20, Math.max(1, Number(nivel) || 1));
  return n >= 20 ? null : XP_POR_NIVEL[n];
}

/**
 * Espaços de magia de um conjurador COMPLETO (Bardo, Clérigo, Druida,
 * Feiticeiro, Mago), por nível de personagem. Cada linha lista os espaços
 * do 1º ao 9º círculo.
 */
const ESPACOS_COMPLETO = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2],
  [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

/** Magia de pacto do Bruxo: [quantidade de espaços, círculo de todos eles]. */
const PACTO = [
  [1, 1], [2, 1], [2, 2], [2, 2], [2, 3], [2, 3], [2, 4], [2, 4], [2, 5], [2, 5],
  [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [4, 5], [4, 5], [4, 5], [4, 5],
];

/**
 * Espaços de magia por tipo de conjuração.
 * Devolve um objeto { 1: n, 2: n, … } só com os círculos que existem.
 *   'completo' → tabela inteira
 *   'meio'     → Paladino/Patrulheiro: começa no 2º nível e avança na
 *                metade do ritmo (nível 2 = coluna do nível 1 completo)
 *   'pacto'    → Bruxo: poucos espaços, todos do mesmo círculo
 */
export function espacosDeMagia(tipo, nivel) {
  const n = Math.min(20, Math.max(1, Number(nivel) || 1));
  let linha = [];
  if (tipo === 'completo') linha = ESPACOS_COMPLETO[n - 1];
  else if (tipo === 'meio') linha = n < 2 ? [] : ESPACOS_COMPLETO[Math.ceil(n / 2) - 1];
  else if (tipo === 'pacto') {
    const [qtd, circulo] = PACTO[n - 1];
    return { [circulo]: qtd };
  }
  return Object.fromEntries(linha.map((q, i) => [i + 1, q]));
}

/** Pontos de vida sugeridos: máximo do dado no 1º nível, média depois. */
export function pvSugerido(dadoVida, nivel, modCon) {
  const n = Math.min(20, Math.max(1, Number(nivel) || 1));
  const media = dadoVida / 2 + 1;
  return Math.max(1, dadoVida + modCon + (n - 1) * (media + modCon));
}

/** Conjunto padrão de atributos (alternativa a rolar 4d6). */
export const CONJUNTO_PADRAO = [15, 14, 13, 12, 10, 8];

/**
 * Distribui o conjunto padrão priorizando os atributos indicados.
 * @param {string[]} prioridade ex.: ['int', 'con', 'des']
 */
export function distribuirConjunto(prioridade, ordemGeral = ['con', 'des', 'sab', 'for', 'car', 'int']) {
  const ordem = [...new Set([...prioridade, ...ordemGeral])];
  return Object.fromEntries(ordem.map((attr, i) => [attr, CONJUNTO_PADRAO[i]]));
}
