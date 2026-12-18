// =====================================================================
// campanhas.js — Página do MESTRE (campanhas.html).
//
// O mestre cria uma campanha, escolhe a temática da mesa e ajusta a
// camada de cima do catálogo:
//   • libera ou bloqueia classes para a criação de personagem;
//   • sobrescreve nomes e descrições de classes e itens;
//   • cria ITENS PRÓPRIOS vinculados a um item base do SRD (o item novo
//     herda dano, CA e propriedades — só o nome e a história mudam).
// Tudo é salvo sozinho (debounce) e pode ser exportado para os jogadores.
// =====================================================================

import { PACOTES } from './temas/pacotes.js';
import { CLASSES } from './srd/classes.js';
import { ITENS } from './srd/equipamento.js';
import { resolverCatalogo } from './catalogo.js';
import {
  criarCampanha, listarCampanhas, obterCampanha, salvarCampanha, removerCampanha, exportarCampanha, importarCampanha,
} from './campanha.js';
import { listarFichas } from './armazenamento.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TEMPLATE_DO_PACOTE = { fantasia: 'fantasia-5e', noir80: 'investigacao-80s', cyber: 'neon-2099' };
const TEMA_CSS = { fantasia: 'fantasia', noir80: 'oitentista', cyber: 'cyberpunk' };
const GRUPOS_ITENS = [
  ['Armas', (i) => i.tipo === 'arma'],
  ['Armaduras e escudo', (i) => i.tipo === 'armadura'],
  ['Focos, ferramentas e munição', (i) => ['foco', 'ferramenta', 'municao', 'item'].includes(i.tipo)],
  ['Pacotes', (i) => i.tipo === 'pacote'],
];

const params = new URLSearchParams(location.search);
let campanha = params.get('id') ? obterCampanha(params.get('id')) : null;

// ---------------------------------------------------------------------
// Lista de campanhas
// ---------------------------------------------------------------------
function renderLista() {
  const lista = listarCampanhas();
  const fichas = listarFichas();
  $('#lista-campanhas').innerHTML = lista.length ? lista.map((c) => {
    const vinculadas = fichas.filter((f) => f.campanhaId === c.id).length;
    const nOv = Object.keys(c.overrides.classes).length + Object.keys(c.overrides.itens).length;
    return `
    <article class="cartao cartao-ficha arco${c.id === campanha?.id ? ' selecionada' : ''}" data-tema="${TEMA_CSS[c.pacote]}">
      <div class="selo">${esc(PACOTES[c.pacote]?.nome || c.pacote)}</div>
      <h3><a href="?id=${c.id}">${esc(c.nome)}</a></h3>
      <p>${c.classesLiberadas.length ? `${c.classesLiberadas.length} classes liberadas` : 'Todas as classes'} · ${nOv} ajuste(s) · ${c.itensCustom.length} item(ns) próprio(s)</p>
      <p class="pequeno">${vinculadas} ficha(s) neste navegador</p>
      <div class="acoes">
        <a class="botao" href="?id=${c.id}">Editar</a>
        <a class="botao-sec" href="ficha.html?novo=${TEMPLATE_DO_PACOTE[c.pacote]}&campanha=${c.id}">+ Ficha</a>
      </div>
    </article>`;
  }).join('') : '<p class="vazio">Nenhuma campanha ainda. Crie a primeira acima — ou importe o arquivo que o mestre mandou.</p>';
}

// ---------------------------------------------------------------------
// Editor da campanha selecionada
// ---------------------------------------------------------------------
function linhaClasse(c, cat) {
  const tema = cat.classes.find((x) => x.id === c.id);
  const ov = campanha.overrides.classes[c.id] || {};
  const liberada = !campanha.classesLiberadas.length || campanha.classesLiberadas.includes(c.id);
  const nomeTema = PACOTES[campanha.pacote].classes[c.id]?.nome || c.nome;
  return `
  <tr>
    <td><input type="checkbox" data-libera="${c.id}" ${liberada ? 'checked' : ''} aria-label="Liberar ${esc(tema.nome)}"></td>
    <th scope="row">${esc(c.nome)}<small>d${c.dadoVida}${c.conjuracao ? ' · conjura' : ''}</small></th>
    <td><input data-ov="classes.${c.id}.nome" value="${esc(ov.nome)}" placeholder="${esc(nomeTema)}" aria-label="Nome de ${esc(c.nome)} na campanha"></td>
    <td><input data-ov="classes.${c.id}.resumo" value="${esc(ov.resumo)}" placeholder="${esc(PACOTES[campanha.pacote].classes[c.id]?.resumo || c.resumo)}" aria-label="Resumo de ${esc(c.nome)} na campanha"></td>
  </tr>`;
}

function linhaItem(it) {
  const ov = campanha.overrides.itens[it.id] || {};
  const nomeTema = PACOTES[campanha.pacote].itens[it.id]?.nome || it.nome;
  const mec = it.tipo === 'arma' ? `${it.dano} ${it.tipoDano}` : it.tipo === 'armadura' ? `CA ${it.ca}` : '';
  return `
  <tr>
    <th scope="row">${esc(it.nome)}${mec ? `<small>${esc(mec)}</small>` : ''}</th>
    <td><input data-ov="itens.${it.id}.nome" value="${esc(ov.nome)}" placeholder="${esc(nomeTema)}" aria-label="Nome de ${esc(it.nome)} na campanha"></td>
    <td><input data-ov="itens.${it.id}.descricao" value="${esc(ov.descricao)}" placeholder="Descrição (opcional)" aria-label="Descrição de ${esc(it.nome)} na campanha"></td>
  </tr>`;
}

function renderEditor() {
  const area = $('#editor');
  if (!campanha) { area.hidden = true; return; }
  area.hidden = false;
  area.dataset.tema = TEMA_CSS[campanha.pacote];
  const cat = resolverCatalogo({ campanha });
  const opcoesBase = ITENS.filter((i) => i.tipo !== 'pacote')
    .map((i) => `<option value="${i.id}">${esc(cat.porId[i.id].nome)}${cat.porId[i.id].nome !== i.nome ? ` (SRD: ${esc(i.nome)})` : ''}</option>`).join('');
  area.innerHTML = `
    <div class="titulo-secao">
      <h2>✎ ${esc(campanha.nome)}</h2>
      <div class="acoes">
        <a class="botao" href="ficha.html?novo=${TEMPLATE_DO_PACOTE[campanha.pacote]}&campanha=${campanha.id}">+ Criar ficha nesta campanha</a>
        <button type="button" class="botao-sec" data-acao="exportar">Exportar para os jogadores</button>
        <button type="button" class="botao-sec perigo" data-acao="excluir">Excluir</button>
      </div>
    </div>
    <p class="status" id="status-campanha" aria-live="polite">✓ Salvo</p>

    <section class="cartao">
      <h3>Dados da mesa</h3>
      <div class="grade-campos">
        <div class="campo"><label for="c-nome">Nome da campanha</label><input id="c-nome" data-campo="nome" value="${esc(campanha.nome)}"></div>
        <div class="campo"><label for="c-mestre">Mestre</label><input id="c-mestre" data-campo="mestre" value="${esc(campanha.mestre)}" placeholder="Seu nome ou apelido"></div>
        <div class="campo"><label for="c-pacote">Temática</label>
          <select id="c-pacote" data-campo="pacote">${Object.values(PACOTES).map((p) => `<option value="${p.id}" ${p.id === campanha.pacote ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select></div>
      </div>
      <div class="campo"><label for="c-desc">Apresentação para os jogadores</label>
        <textarea id="c-desc" data-campo="descricao" rows="3" placeholder="O mundo, o tom da campanha, o que os personagens precisam saber…">${esc(campanha.descricao)}</textarea></div>
      <p class="pequeno">${esc(PACOTES[campanha.pacote].descricao)} Ao trocar a temática, os nomes padrão mudam; os seus ajustes abaixo continuam valendo.</p>
    </section>

    <section class="cartao">
      <h3>Classes liberadas e nomes</h3>
      <p class="pequeno">Desmarque o que não existe neste mundo. Deixe o campo vazio para usar o nome da temática (em cinza). A mecânica é sempre a do SRD.</p>
      <div class="tabela-rolagem"><table class="tabela tabela-mestre">
        <thead><tr><th>Liberar</th><th>Base (SRD)</th><th>Nome na campanha</th><th>Resumo para o jogador</th></tr></thead>
        <tbody>${CLASSES.map((c) => linhaClasse(c, cat)).join('')}</tbody>
      </table></div>
    </section>

    <section class="cartao">
      <h3>Itens: nomes e descrições</h3>
      ${GRUPOS_ITENS.map(([titulo, filtro]) => {
    const lista = ITENS.filter(filtro);
    return `<details class="gu-catalogo"><summary>${esc(titulo)} <small>(${lista.length})</small></summary>
          <div class="tabela-rolagem"><table class="tabela tabela-mestre">
            <thead><tr><th>Base (SRD)</th><th>Nome na campanha</th><th>Descrição</th></tr></thead>
            <tbody>${lista.map(linhaItem).join('')}</tbody>
          </table></div></details>`;
  }).join('')}
    </section>

    <section class="cartao">
      <h3>Itens próprios da campanha</h3>
      <p class="pequeno">Ex.: “Pistola do Velho Kenji” vinculada à <i>Besta leve</i> herda 1d8 perfurante. Aparece na guia dos jogadores com o selo <b>Campanha</b>.</p>
      ${campanha.itensCustom.length ? `<div class="tabela-rolagem"><table class="tabela tabela-mestre">
        <thead><tr><th>Nome</th><th>Funciona como</th><th>Descrição / história</th><th><span class="visualmente-oculto">Remover</span></th></tr></thead>
        <tbody>${campanha.itensCustom.map((it, i) => `
          <tr>
            <td><input data-custom="${i}.nome" value="${esc(it.nome)}" aria-label="Nome do item próprio"></td>
            <td><select data-custom="${i}.baseId" aria-label="Item base">${opcoesBase.replace(`value="${it.baseId}"`, `value="${it.baseId}" selected`)}</select></td>
            <td><input data-custom="${i}.descricao" value="${esc(it.descricao)}" aria-label="Descrição do item próprio"></td>
            <td><button type="button" class="botao-mini perigo" data-acao="del-custom" data-i="${i}" aria-label="Remover item">×</button></td>
          </tr>`).join('')}</tbody>
      </table></div>` : ''}
      <button type="button" class="botao-adicionar" data-acao="add-custom">+ Novo item próprio</button>
    </section>`;
}

// ---------------------------------------------------------------------
// Salvamento e eventos
// ---------------------------------------------------------------------
let timer;
function salvar({ redesenhar = false } = {}) {
  const st = $('#status-campanha');
  if (st) st.textContent = 'Salvando…';
  clearTimeout(timer);
  timer = setTimeout(() => {
    campanha = salvarCampanha(campanha);
    const s = $('#status-campanha');
    if (s) s.textContent = `✓ Salvo às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    renderLista();
  }, 350);
  if (redesenhar) renderEditor();
}

function definirOverride(caminho, valor) {
  const [grupo, id, campo] = caminho.split('.');
  const alvo = campanha.overrides[grupo][id] || {};
  if (valor.trim()) alvo[campo] = valor; else delete alvo[campo];
  if (Object.keys(alvo).length) campanha.overrides[grupo][id] = alvo; else delete campanha.overrides[grupo][id];
}

$('#editor').addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.campo && el.tagName !== 'SELECT') { campanha[el.dataset.campo] = el.value; salvar(); }
  else if (el.dataset.ov) { definirOverride(el.dataset.ov, el.value); salvar(); }
  else if (el.dataset.custom && el.tagName !== 'SELECT') {
    const [i, k] = el.dataset.custom.split('.');
    campanha.itensCustom[i][k] = el.value;
    salvar();
  }
});

$('#editor').addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.campo === 'pacote') { campanha.pacote = el.value; salvar({ redesenhar: true }); }
  else if (el.dataset.custom) {
    const [i, k] = el.dataset.custom.split('.');
    campanha.itensCustom[i][k] = el.value;
    salvar();
  } else if (el.dataset.libera) {
    // Lista vazia significa "todas liberadas": ao desmarcar a primeira, começa com todas
    const atual = new Set(campanha.classesLiberadas.length ? campanha.classesLiberadas : CLASSES.map((c) => c.id));
    if (el.checked) atual.add(el.dataset.libera); else atual.delete(el.dataset.libera);
    if (atual.size === 0) { el.checked = true; alert('Deixe pelo menos uma classe liberada.'); return; }
    campanha.classesLiberadas = atual.size === CLASSES.length ? [] : [...atual];
    salvar();
  }
});

$('#editor').addEventListener('click', (e) => {
  const el = e.target.closest('[data-acao]');
  if (!el) return;
  switch (el.dataset.acao) {
    case 'add-custom':
      campanha.itensCustom.push({ id: `c-${Date.now().toString(36)}`, nome: '', baseId: 'adaga', descricao: '' });
      salvar({ redesenhar: true });
      $(`[data-custom="${campanha.itensCustom.length - 1}.nome"]`)?.focus();
      break;
    case 'del-custom':
      campanha.itensCustom.splice(Number(el.dataset.i), 1);
      salvar({ redesenhar: true });
      break;
    case 'exportar':
      clearTimeout(timer);
      campanha = salvarCampanha(campanha);
      exportarCampanha(campanha);
      break;
    case 'excluir':
      if (!confirm(`Excluir a campanha "${campanha.nome}"? As fichas continuam existindo, só perdem o vínculo.`)) return;
      clearTimeout(timer);
      removerCampanha(campanha.id);
      location.href = 'campanhas.html';
      break;
    default: break;
  }
});

$('#form-nova').addEventListener('submit', (e) => {
  e.preventDefault();
  const nova = salvarCampanha(criarCampanha({ nome: $('#nova-nome').value.trim() || 'Nova campanha', pacote: $('#nova-pacote').value }));
  location.href = `?id=${nova.id}`;
});
$('#nova-pacote').innerHTML = Object.values(PACOTES).map((p) => `<option value="${p.id}">${esc(p.nome)}</option>`).join('');

$('#importar-campanha').addEventListener('change', async (e) => {
  const arquivo = e.target.files[0];
  if (!arquivo) return;
  try {
    const c = await importarCampanha(arquivo);
    location.href = `?id=${c.id}`;
  } catch (err) {
    alert(err.message.startsWith('Este arquivo') ? err.message : 'Não consegui ler este arquivo de campanha.');
  }
});

window.addEventListener('beforeunload', () => { if (campanha && timer) salvarCampanha(campanha); });

renderLista();
renderEditor();

// Nuvem: mostra o estado da conta no menu (campanhas online chegam na migração 002)
import('./sincronia.js').then((m) => m.iniciarSincronia());
