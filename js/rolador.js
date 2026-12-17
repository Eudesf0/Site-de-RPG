// rolador.js — Página de dados: botões rápidos + expressão livre.
import { criarHistorico } from './dados-ui.js';

const registrar = criarHistorico(document.querySelector('#historico'), { limite: 50 });

document.querySelector('#dados-rapidos').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-dado]');
  if (b) registrar(b.dataset.dado);
});
document.querySelector('#rolador-livre').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = document.querySelector('#expressao-livre').value.trim();
  if (v) registrar(v);
});
