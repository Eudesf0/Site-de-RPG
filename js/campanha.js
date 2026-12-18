// =====================================================================
// campanha.js — ESPELHO local das campanhas da nuvem.
//
// ESTUDO APLICADO / REALIDADE TÉCNICA: a campanha "de verdade" mora no
// banco (Supabase, tabela campanhas), e só o MESTRE consegue mudá-la — a
// regra está no próprio banco (RLS), não na tela. Este arquivo guarda no
// navegador uma CÓPIA DE LEITURA, para a Guia da ficha mostrar os nomes e
// itens da campanha mesmo sem internet. A cópia é refeita a cada
// sincronia; mexer nela não muda nada para ninguém.
//
// Campanhas antigas (de antes da nuvem, criadas só neste aparelho) ficam
// marcadas sem `daNuvem` até o mestre levá-las para a nuvem.
//
// Formato (o mesmo que o catálogo usa):
// { id, nome, pacote: 'fantasia'|'noir80'|'cyber', descricao, mestre,
//   classesLiberadas: [ids], overrides: { classes: {}, itens: {} },
//   itensCustom: [ { id, nome, baseId, descricao } ], daNuvem, papel,
//   criadaEm, atualizadaEm }
// =====================================================================

const CHAVE = 'toca.campanhas.v1';

/** Só a parte de "regras" (o que vai no campo config da nuvem). */
export function configDaCampanha(c = {}) {
  return {
    classesLiberadas: Array.isArray(c.classesLiberadas) ? c.classesLiberadas : [],
    overrides: { classes: { ...(c.overrides?.classes || {}) }, itens: { ...(c.overrides?.itens || {}) } },
    itensCustom: Array.isArray(c.itensCustom) ? c.itensCustom : [],
  };
}

/** Linha da nuvem → formato local. `papel`: o meu papel nela (mestre | jogador). */
export function campanhaParaLocal(nuvem, { mestre = '', papel = '' } = {}) {
  return {
    id: nuvem.id, formato: 1, tipo: 'campanha-toca', nome: nuvem.nome, pacote: nuvem.pacote,
    descricao: nuvem.descricao || '', mestre, papel, ...configDaCampanha(nuvem.config || {}),
    daNuvem: true, criadaEm: nuvem.criada_em || '', atualizadaEm: nuvem.atualizada_em || '',
  };
}

function normalizar(c) {
  return {
    descricao: '', mestre: '', ...c, ...configDaCampanha(c),
    criadaEm: c.criadaEm || '', atualizadaEm: c.atualizadaEm || '',
  };
}

function lerTodas() {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE) || '[]');
    return Array.isArray(bruto) ? bruto.filter((c) => c?.id).map(normalizar) : [];
  } catch { return []; }
}
const gravar = (lista) => localStorage.setItem(CHAVE, JSON.stringify(lista));

export const listarCampanhas = () => lerTodas().sort((a, b) => String(b.atualizadaEm).localeCompare(String(a.atualizadaEm)));
export const obterCampanha = (id) => (id ? lerTodas().find((c) => c.id === id) || null : null);

/** Campanhas de antes da nuvem (só neste aparelho), esperando ir para a nuvem. */
export const campanhasAntigas = () => listarCampanhas().filter((c) => !c.daNuvem);

/** Atualiza (ou cria) a cópia de UMA campanha da nuvem. */
export function espelharCampanha(local) {
  const lista = lerTodas();
  const i = lista.findIndex((x) => x.id === local.id);
  if (i >= 0) lista[i] = normalizar(local); else lista.push(normalizar(local));
  gravar(lista);
}

/**
 * Refaz o espelho com a lista COMPLETA da nuvem: atualiza as que vieram e
 * apaga as cópias de campanhas das quais a pessoa saiu (ou que foram
 * apagadas). As antigas, só do aparelho, ficam intocadas.
 */
export function espelharTodas(locais) {
  const novas = new Map(locais.map((c) => [c.id, normalizar(c)]));
  const antigas = lerTodas().filter((c) => !c.daNuvem && !novas.has(c.id));
  gravar([...antigas, ...novas.values()]);
}

export function removerCampanha(id) {
  gravar(lerTodas().filter((c) => c.id !== id));
}
