// =====================================================================
// mesclagem.js — Decide o que sobe e o que desce na sincronia.
//
// ESTUDO APLICADO: o site é "local-first" — a ficha vive no navegador e
// funciona sem internet. A nuvem é uma CÓPIA sincronizada. Quando os
// dois lados têm a mesma ficha, ganha a versão com `atualizadaEm` mais
// recente ("last write wins"). É simples e suficiente para UMA pessoa
// editando suas fichas; edição simultânea em dois aparelhos pode perder
// a alteração mais antiga (limitação conhecida, anotada no plano).
//
// Função pura: recebe listas, devolve listas. Testada em
// tests/mesclagem.test.js.
// =====================================================================

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const idValidoNaNuvem = (id) => UUID.test(String(id || ''));

const quando = (f) => Date.parse(f?.atualizadaEm || 0) || 0;

/**
 * Completa o que o banco exige antes de enviar. Fichas criadas em
 * versões antigas do site podem não ter as datas — e UMA ficha sem data
 * fazia o banco recusar o pacote inteiro (era o bug da sincronia).
 */
export function prepararParaNuvem(ficha, agora = new Date().toISOString()) {
  const atualizadaEm = ficha.atualizadaEm || ficha.criadaEm || agora;
  return { ...ficha, nome: String(ficha.nome ?? ''), criadaEm: ficha.criadaEm || atualizadaEm, atualizadaEm };
}

/**
 * @param {object[]} locais     fichas do navegador
 * @param {object[]} nuvem      fichas da nuvem (o objeto `dados` de cada linha)
 * @param {string[]} excluidas  ids apagados neste navegador desde a última sincronia
 * @returns {{ baixar: object[], enviar: object[], apagarNaNuvem: string[], ignoradas: object[] }}
 */
export function mesclarFichas(locais, nuvem, excluidas = []) {
  const apagadas = new Set(excluidas);
  const daNuvem = new Map(nuvem.map((f) => [f.id, f]));
  const baixar = [];
  const enviar = [];
  const ignoradas = [];

  for (const local of locais) {
    if (!idValidoNaNuvem(local.id)) { ignoradas.push(local); continue; }
    const remota = daNuvem.get(local.id);
    if (!remota || quando(local) > quando(remota)) enviar.push(local);
    else if (quando(remota) > quando(local)) baixar.push(remota);
    daNuvem.delete(local.id);
  }
  // O que sobrou só existe na nuvem: baixa, a menos que tenha sido apagado aqui
  for (const remota of daNuvem.values()) {
    if (!apagadas.has(remota.id)) baixar.push(remota);
  }
  const apagarNaNuvem = [...apagadas].filter(idValidoNaNuvem);
  return { baixar, enviar, apagarNaNuvem, ignoradas };
}
