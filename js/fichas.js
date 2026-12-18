// =====================================================================
// fichas.js — Página "Minhas Fichas": lista, cria a partir de template,
// duplica, exclui e importa fichas.
// =====================================================================

import { TEMPLATES, obterTemplate } from './templates.js';
import { listarFichas, duplicarFicha, removerFicha, importarFicha } from './armazenamento.js';
import { obterCampanha } from './campanha.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function renderTemplates() {
  $('#templates').innerHTML = TEMPLATES.map((t) => `
    <article class="cartao cartao-template arco" data-tema="${t.tema}">
      <div class="selo">${esc(t.selo)}</div>
      <h3>${esc(t.nome)}</h3>
      <p>${esc(t.descricao)}</p>
      <p class="pequeno">${t.pericias.length} perícias · atributos ${t.atributos.map((a) => a.abrev).join(' ')}</p>
      <a class="botao" href="ficha.html?novo=${t.id}">Criar ficha</a>
    </article>`).join('');
}

function renderLista() {
  const fichas = listarFichas();
  $('#contador').textContent = fichas.length;
  if (fichas.length === 0) {
    $('#lista').innerHTML = '<p class="vazio">Você ainda não tem fichas. Escolha um modelo acima para começar.</p>';
    return;
  }
  $('#lista').innerHTML = fichas.map((f) => {
    const t = obterTemplate(f.templateId);
    const sub = Object.values(f.identidade || {}).filter(Boolean).slice(0, 2).join(' · ');
    return `
    <article class="cartao cartao-ficha" data-tema="${t.tema}">
      <div class="selo">${esc(t.nome)}</div>
      <h3><a href="ficha.html?id=${f.id}">${esc(f.nome || 'Sem nome')}</a></h3>
      <p>Nível ${f.nivel}${sub ? ` · ${esc(sub)}` : ''}</p>
      ${f.campanhaId && obterCampanha(f.campanhaId) ? `<p class="pequeno">🎲 Campanha: <a href="campanhas.html?id=${f.campanhaId}">${esc(obterCampanha(f.campanhaId).nome)}</a></p>` : ''}
      <p class="pequeno">Editada em ${new Date(f.atualizadaEm).toLocaleString('pt-BR')}</p>
      <div class="acoes">
        <a class="botao" href="ficha.html?id=${f.id}">Abrir</a>
        <button type="button" class="botao-sec" data-duplicar="${f.id}">Duplicar</button>
        <button type="button" class="botao-sec perigo" data-excluir="${f.id}">Excluir</button>
      </div>
    </article>`;
  }).join('');
}

$('#lista').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.duplicar) { duplicarFicha(b.dataset.duplicar); renderLista(); }
  if (b.dataset.excluir && confirm('Excluir esta ficha para sempre?')) { removerFicha(b.dataset.excluir); renderLista(); }
});

$('#importar').addEventListener('change', async (e) => {
  const arquivo = e.target.files[0];
  if (!arquivo) return;
  try {
    const f = await importarFicha(arquivo);
    location.href = `ficha.html?id=${f.id}`;
  } catch (err) {
    alert(`Não foi possível importar: ${err.message}`);
  }
  e.target.value = '';
});

renderTemplates();
renderLista();

// Nuvem: se a pessoa entrou na conta, sincroniza e redesenha a lista
import('./sincronia.js').then((m) => m.iniciarSincronia({ aoBaixar: renderLista }));
