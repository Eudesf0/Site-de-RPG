// =====================================================================
// catalogo.js — Junta as 3 camadas num catálogo pronto para a tela.
//
//   1. BASE      js/srd/*          mecânica pura do SRD 5.1 (imutável)
//   2. TEMÁTICA  js/temas/pacotes  troca nomes/descrições (reskin)
//   3. CAMPANHA  objeto do mestre  sobrescreve de novo, libera/bloqueia
//                                  classes e cria itens vinculados
//
// ESTUDO APLICADO: `resolverCatalogo` é uma FUNÇÃO PURA — recebe dados e
// devolve dados, sem ler localStorage nem mexer na tela. Por isso dá para
// testá-la com node:test (tests/catalogo.test.js) e, no futuro, rodar a
// mesma função no servidor da "sala" de campanha.
// Nenhuma camada altera o objeto da camada de baixo: sempre criamos
// cópias com { ...base, ...override } (imutabilidade).
// =====================================================================

import { CLASSES } from './srd/classes.js';
import { ITENS, GENERICOS } from './srd/equipamento.js';
import { PACOTES } from './temas/pacotes.js';

/** Só copia campos de texto que o mestre pode sobrescrever (nunca a mecânica). */
const CAMPOS_LIVRES = ['nome', 'resumo', 'descricao', 'conteudo'];
function sobrescrever(base, ...camadas) {
  const r = { ...base, nomeSrd: base.nome, origem: 'srd' };
  camadas.forEach((c, i) => {
    if (!c) return;
    let mudou = false;
    for (const k of CAMPOS_LIVRES) {
      if (typeof c[k] === 'string' && c[k].trim()) { r[k] = c[k].trim(); mudou = true; }
    }
    if (mudou) r.origem = i === 0 ? 'tema' : 'campanha';
  });
  return r;
}

/**
 * @param {object} o
 * @param {string} o.pacoteId   'fantasia' | 'noir80' | 'cyber'
 * @param {object} [o.campanha] objeto de campanha (ver campanha.js)
 */
export function resolverCatalogo({ pacoteId = 'fantasia', campanha = null } = {}) {
  const pacote = PACOTES[campanha?.pacote || pacoteId] || PACOTES.fantasia;
  const ov = campanha?.overrides || {};
  const liberadas = campanha?.classesLiberadas?.length ? new Set(campanha.classesLiberadas) : null;

  const classes = CLASSES.map((c) => ({
    ...sobrescrever(c, pacote.classes[c.id], ov.classes?.[c.id]),
    liberada: !liberadas || liberadas.has(c.id),
  }));

  const itens = ITENS.map((it) => sobrescrever(it, pacote.itens[it.id], ov.itens?.[it.id]));
  const porId = Object.fromEntries(itens.map((it) => [it.id, it]));

  // Itens próprios do mestre: herdam a MECÂNICA do item base vinculado.
  for (const custom of campanha?.itensCustom || []) {
    const base = porId[custom.baseId];
    const novo = {
      ...(base || { tipo: 'item' }),
      id: custom.id,
      nome: custom.nome || base?.nome || 'Item sem nome',
      descricao: custom.descricao || base?.descricao || '',
      baseId: custom.baseId || null,
      nomeSrd: base?.nomeSrd || null,
      origem: 'campanha',
      personalizado: true,
    };
    itens.push(novo);
    porId[novo.id] = novo;
  }

  return {
    pacote,
    termos: { ...pacote.termos, ...(campanha?.termos || {}) },
    classes,
    itens,
    porId,
    /** Converte o id de uma perícia do SRD no id usado pela ficha da temática. */
    pericia: (idSrd) => pacote.pericias[idSrd] || idSrd,
    /** Nome legível de uma referência de equipamento ('id' ou ['id', qtd]). */
    nomeRef(ref) {
      const [id, qtd] = Array.isArray(ref) ? ref : [ref, 1];
      const nome = porId[id]?.nome || GENERICOS[id] || id;
      return qtd > 1 ? `${qtd}× ${nome}` : nome;
    },
  };
}

/**
 * Lista de perícias que a classe deixa escolher, já traduzida para a
 * temática e sem repetições (duas perícias do SRD podem virar uma só).
 */
export function opcoesDePericia(classe, catalogo, todasDaFicha) {
  const ids = classe.pericias.opcoes === 'todas'
    ? todasDaFicha
    : classe.pericias.opcoes.map((id) => catalogo.pericia(id));
  return [...new Set(ids)].filter((id) => todasDaFicha.includes(id));
}

/** Itens (com quantidade) de uma opção de equipamento inicial. */
export function itensDaOpcao(opcao, catalogo) {
  return opcao.map((ref) => {
    const [id, qtd] = Array.isArray(ref) ? ref : [ref, 1];
    return { id, qtd, item: catalogo.porId[id] || null, nome: catalogo.nomeRef(id) };
  });
}
