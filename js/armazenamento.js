// =====================================================================
// armazenamento.js — Onde as fichas ficam salvas.
//
// ESTUDO APLICADO / REALIDADE TÉCNICA:
// O GitHub Pages só hospeda arquivos estáticos — não existe servidor nem
// banco de dados. Por isso, nesta fase, as fichas ficam no localStorage
// do NAVEGADOR de quem usa o site. Consequências reais:
//   • cada pessoa só vê as próprias fichas, no próprio navegador;
//   • limpar os dados do navegador apaga as fichas (use Exportar!);
//   • não há sincronização entre celular e computador.
// O formato do objeto já imita a tabela PERSONAGENS do plano (atributos
// em JSON), para que a migração para PostgreSQL (Bloco 4) seja direta.
// Todas as funções de acesso passam por aqui: quando o banco chegar,
// só ESTE arquivo muda.
// =====================================================================

import { obterTemplate } from './templates.js';

const CHAVE = 'forja-d20.fichas.v1';
const CHAVE_EXCLUIDAS = 'toca.excluidas.v1';   // ids apagados aqui e ainda não na nuvem

/**
 * Avisa o resto do site que uma ficha mudou. A sincronia com a nuvem
 * (sincronia.js) escuta este evento — assim este arquivo não precisa
 * saber nada sobre Supabase (baixo acoplamento).
 */
const avisar = (tipo, detalhe) => window.dispatchEvent(new CustomEvent(`toca:${tipo}`, { detail: detalhe }));
const VERSAO_FORMATO = 1;

const agora = () => new Date().toISOString();
const novoId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);

/** Cria uma ficha vazia a partir de um template. */
export function criarFicha(templateId) {
  const t = obterTemplate(templateId);
  const campo = (lista = []) => Object.fromEntries(lista.map((c) => [c.id, c.padrao ?? '']));
  return {
    id: novoId(),
    formato: VERSAO_FORMATO,
    templateId: t.id,
    nome: '',
    jogador: '',
    nivel: 1,
    xp: 0,
    atributos: Object.fromEntries(t.atributos.map((a) => [a.id, 10])),
    salvaguardas: [],       // ids de atributos com proficiência
    proficiencias: [],      // ids de perícias treinadas
    especialidades: [],     // ids de perícias com especialização
    identidade: campo(t.identidade),
    combate: campo(t.combate),
    recursos: Object.fromEntries(t.recursos.map((r) => [r.id, { atual: r.inicial ?? r.max, max: r.max }])),
    extras: campo(t.extras),
    tabelas: Object.fromEntries(t.tabelas.map((tb) => [tb.id, []])),
    textos: Object.fromEntries(t.textos.map((tx) => [tx.id, ''])),
    classeId: '',           // id da classe no SRD (a temática só troca o nome)
    campanhaId: '',         // campanha do mestre à qual a ficha pertence ('' = livre)
    estilo: 'marcial',      // preferência de combate: marcial | magico | hibrido
    grimorio: { atributo: 'int', espacos: {}, magias: [] },
    criadaEm: agora(),
    atualizadaEm: agora(),
  };
}

/**
 * Garante que uma ficha antiga/importada tenha todos os campos do
 * template atual (se um template ganhar campos novos, nada quebra).
 */
export function normalizar(ficha) {
  const base = criarFicha(ficha.templateId);
  const mesclado = { ...base, ...ficha };
  for (const k of ['atributos', 'identidade', 'combate', 'recursos', 'extras', 'tabelas', 'textos']) {
    mesclado[k] = { ...base[k], ...(ficha[k] || {}) };
  }
  mesclado.grimorio = { ...base.grimorio, ...(ficha.grimorio || {}) };
  if (!Array.isArray(mesclado.grimorio.magias)) mesclado.grimorio.magias = [];
  for (const k of ['salvaguardas', 'proficiencias', 'especialidades']) {
    mesclado[k] = Array.isArray(ficha[k]) ? ficha[k] : [];
  }
  return mesclado;
}

function lerTodas() {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE) || '[]');
    return Array.isArray(bruto) ? bruto : [];
  } catch {
    return [];
  }
}

function gravarTodas(lista) {
  localStorage.setItem(CHAVE, JSON.stringify(lista));
}

export function listarFichas() {
  return lerTodas().sort((a, b) => (b.atualizadaEm || '').localeCompare(a.atualizadaEm || ''));
}

export function obterFicha(id) {
  const f = lerTodas().find((x) => x.id === id);
  return f ? normalizar(f) : null;
}

export function salvarFicha(ficha) {
  const lista = lerTodas();
  ficha.atualizadaEm = agora();
  const i = lista.findIndex((x) => x.id === ficha.id);
  if (i >= 0) lista[i] = ficha;
  else lista.push(ficha);
  gravarTodas(lista);
  avisar('ficha-salva', ficha);
  return ficha;
}

/** Grava uma ficha que veio da nuvem SEM mudar o carimbo de data. */
export function gravarDaNuvem(ficha) {
  const lista = lerTodas();
  const i = lista.findIndex((x) => x.id === ficha.id);
  const f = normalizar(ficha);
  if (i >= 0) lista[i] = f; else lista.push(f);
  gravarTodas(lista);
}

export function removerFicha(id) {
  gravarTodas(lerTodas().filter((x) => x.id !== id));
  // Lembra da exclusão para apagar também na nuvem na próxima sincronia
  const excl = new Set(fichasExcluidas());
  excl.add(id);
  localStorage.setItem(CHAVE_EXCLUIDAS, JSON.stringify([...excl]));
  avisar('ficha-removida', { id });
}

/**
 * Tira do aparelho cópias de fichas que NÃO são minhas (versões antigas
 * baixavam as fichas dos jogadores para o mestre). Não marca para apagar
 * na nuvem: a ficha continua do jogador.
 */
export function esquecerFichasAlheias(ids) {
  if (!ids?.length) return 0;
  const fora = new Set(ids);
  const lista = lerTodas();
  const ficam = lista.filter((x) => !fora.has(x.id));
  if (ficam.length !== lista.length) gravarTodas(ficam);
  return lista.length - ficam.length;
}

export function fichasExcluidas() {
  try { return JSON.parse(localStorage.getItem(CHAVE_EXCLUIDAS) || '[]'); } catch { return []; }
}
export function esquecerExcluidas(ids) {
  const resto = fichasExcluidas().filter((id) => !ids.includes(id));
  localStorage.setItem(CHAVE_EXCLUIDAS, JSON.stringify(resto));
}

export function duplicarFicha(id) {
  const f = obterFicha(id);
  if (!f) return null;
  const copia = { ...structuredClone(f), id: novoId(), nome: `${f.nome || 'Sem nome'} (cópia)`, criadaEm: agora() };
  return salvarFicha(copia);
}

/** Baixa a ficha como arquivo .json (backup / compartilhar com o mestre). */
export function exportarFicha(ficha) {
  const blob = new Blob([JSON.stringify(ficha, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const nome = (ficha.nome || 'ficha').normalize('NFD').replace(/[^\w-]+/g, '-').toLowerCase();
  a.download = `${nome}.toca.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Lê um arquivo .json exportado e salva como NOVA ficha. */
export async function importarFicha(arquivo) {
  const dados = JSON.parse(await arquivo.text());
  if (!dados || typeof dados !== 'object' || !dados.templateId || !dados.atributos) {
    throw new Error('Arquivo não parece uma ficha da Toca do Queijo.');
  }
  const ficha = normalizar({ ...dados, id: novoId(), criadaEm: agora() });
  return salvarFicha(ficha);
}
