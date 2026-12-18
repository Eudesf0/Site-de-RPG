// =====================================================================
// dados-ui.js — Bandeja de dados reutilizável (histórico de rolagens).
// Usada na página da ficha (o rolador avulso saiu: os dados ficam na ficha).
// =====================================================================

import { rolar, comSinal } from './regras.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Liga uma lista <ol> como histórico. Retorna a função `registrar`,
 * que rola a expressão e mostra o resultado no topo do histórico.
 */
export function criarHistorico(lista, { limite = 30 } = {}) {
  return function registrar(expressao, rotulo = '') {
    let r;
    try {
      r = rolar(expressao);
    } catch (e) {
      alert(e.message);
      return null;
    }
    const d20 = /^1?d20/.test(r.expressao) && r.rolagens.length === 1;
    const critico = d20 && r.rolagens[0] === 20;
    const falha = d20 && r.rolagens[0] === 1;
    const li = document.createElement('li');
    li.className = `rolagem${critico ? ' critico' : ''}${falha ? ' falha' : ''}`;
    const detalhe = `[${r.rolagens.join(', ')}]${r.modificador ? ` ${comSinal(r.modificador)}` : ''}`;
    li.innerHTML = `
      <span class="rolagem-rotulo">${esc(rotulo || r.expressao)}</span>
      <span class="rolagem-detalhe">${esc(r.expressao)} → ${esc(detalhe)}</span>
      <strong class="rolagem-total">${r.total}</strong>
      ${critico ? '<em>CRÍTICO!</em>' : ''}${falha ? '<em>Falha crítica</em>' : ''}`;
    lista.prepend(li);
    while (lista.children.length > limite) lista.lastElementChild.remove();
    return r;
  };
}
