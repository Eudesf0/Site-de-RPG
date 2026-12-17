// =====================================================================
// campanha.js — Onde ficam as campanhas criadas pelo MESTRE.
//
// ESTUDO APLICADO / REALIDADE TÉCNICA: assim como as fichas, nesta fase
// a campanha fica no localStorage do navegador do mestre. Para levar a
// campanha aos jogadores, o mestre EXPORTA um arquivo .campanha.json e
// cada jogador IMPORTA no próprio navegador. A "sala" compartilhada em
// tempo real (mapa, momentos, histórico de batalha) precisa de servidor:
// ver docs/CAMPANHAS.md. O formato abaixo já foi pensado para virar a
// tabela CAMPANHAS de um banco de dados sem mudar nada na tela.
//
// Formato:
// {
//   id, nome, pacote: 'fantasia'|'noir80'|'cyber', descricao, mestre,
//   classesLiberadas: [ids]            // vazio = todas liberadas
//   overrides: { classes: { id: { nome, resumo } }, itens: { id: { nome, descricao } } },
//   itensCustom: [ { id, nome, baseId, descricao } ],
//   criadaEm, atualizadaEm
// }
// =====================================================================

const CHAVE = 'toca.campanhas.v1';
const agora = () => new Date().toISOString();
const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : `c-${Date.now()}-${Math.random().toString(16).slice(2)}`);

export function criarCampanha({ nome = 'Nova campanha', pacote = 'fantasia' } = {}) {
  return {
    id: novoId(), formato: 1, tipo: 'campanha-toca', nome, pacote, descricao: '', mestre: '',
    classesLiberadas: [], overrides: { classes: {}, itens: {} }, itensCustom: [],
    criadaEm: agora(), atualizadaEm: agora(),
  };
}

function normalizar(c) {
  const base = criarCampanha();
  return {
    ...base, ...c,
    overrides: { classes: { ...(c.overrides?.classes || {}) }, itens: { ...(c.overrides?.itens || {}) } },
    classesLiberadas: Array.isArray(c.classesLiberadas) ? c.classesLiberadas : [],
    itensCustom: Array.isArray(c.itensCustom) ? c.itensCustom : [],
  };
}

function lerTodas() {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE) || '[]');
    return Array.isArray(bruto) ? bruto.map(normalizar) : [];
  } catch { return []; }
}
const gravar = (lista) => localStorage.setItem(CHAVE, JSON.stringify(lista));

export const listarCampanhas = () => lerTodas().sort((a, b) => b.atualizadaEm.localeCompare(a.atualizadaEm));
export const obterCampanha = (id) => (id ? lerTodas().find((c) => c.id === id) || null : null);

export function salvarCampanha(c) {
  const lista = lerTodas();
  const atual = { ...normalizar(c), atualizadaEm: agora() };
  const i = lista.findIndex((x) => x.id === c.id);
  if (i >= 0) lista[i] = atual; else lista.push(atual);
  gravar(lista);
  return atual;
}

export function removerCampanha(id) {
  gravar(lerTodas().filter((c) => c.id !== id));
}

export function exportarCampanha(c) {
  const blob = new Blob([JSON.stringify(c, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${(c.nome || 'campanha').replace(/[^\w\-À-ú ]+/g, '').trim() || 'campanha'}.campanha.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Importa um arquivo de campanha. Se já existir (mesmo id), atualiza. */
export async function importarCampanha(arquivo) {
  const dados = JSON.parse(await arquivo.text());
  if (dados?.tipo !== 'campanha-toca' || !dados.id) throw new Error('Este arquivo não é uma campanha da Toca do Queijo.');
  return salvarCampanha(dados);
}
