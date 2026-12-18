// =====================================================================
// ficha.js — Editor de ficha (página ficha.html?id=...).
//
// ESTUDO APLICADO — como a tela funciona, em 4 ideias:
// 1. ESTADO: existe um único objeto `ficha` na memória. A tela é só um
//    reflexo dele. (É exatamente o que o React fará por nós no Bloco 2.)
// 2. RENDERIZAÇÃO: `renderizar()` monta o HTML a partir de template+ficha.
// 3. DATA-BINDING manual: cada input tem `data-campo="atributos.for"`.
//    Um único ouvinte de eventos no formulário (delegação) atualiza o
//    caminho correspondente no objeto.
// 4. DERIVADOS: valores calculados têm `data-derivado="chave"` (texto) ou
//    `data-valor="caminho"` (cópia de um campo) e são atualizados sozinhos.
//
// v2: rolagem por botão, ⓘ, treino ○●★, seções recolhíveis, compacto.
// v3: recolher = "versão mini" (atributos/resistências viram caixinhas,
//     perícias viram etiquetas, combate vira uma linha de status);
//     barra de vida com Dano/Cura; ataques físicos ⚔ x mágicos ✦;
//     textos num caderno com abas; Grimório em cards (grimorio.js).
// v4: Guia de apoio (guia.js) ligada às camadas SRD → temática →
//     campanha (catalogo.js); classe define se a seção de magias aparece.
// =====================================================================

import { obterTemplate, TEMPLATES } from './templates.js';
import {
  obterFicha, salvarFicha, exportarFicha, removerFicha, duplicarFicha, criarFicha,
} from './armazenamento.js';
import {
  modificador, comSinal, bonusProficiencia, valorPericia, passiva, gerarAtributo4d6, limitar,
  aplicarDano, aplicarCura, faixaVida, ataqueMagico, extrairDado,
} from './regras.js';
import { criarHistorico } from './dados-ui.js';
import { descricao } from './descricoes.js';
import { criarGrimorio } from './grimorio.js';
import { criarGuia } from './guia.js';
import { resolverCatalogo } from './catalogo.js';
import { PACOTE_DO_TEMPLATE, CAMPO_CLASSE } from './temas/pacotes.js';
import { listarCampanhas, obterCampanha } from './campanha.js';

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------------------------------------------------------------
// Carregamento
// ---------------------------------------------------------------------
const params = new URLSearchParams(location.search);
let ficha = params.get('id') ? obterFicha(params.get('id')) : null;

if (!ficha) {
  // Sem id (ou id inexistente): cria uma ficha nova do template pedido.
  const pedido = params.get('novo') || TEMPLATES[0].id;
  const nova = criarFicha(pedido);
  // Ficha criada a partir da página da campanha já nasce vinculada a ela.
  if (params.get('campanha') && obterCampanha(params.get('campanha'))) nova.campanhaId = params.get('campanha');
  ficha = salvarFicha(nova);
  history.replaceState(null, '', `?id=${ficha.id}`);
}
const tpl = obterTemplate(ficha.templateId);
document.body.dataset.tema = tpl.tema;

const app = $('#ficha');
const registrar = criarHistorico($('#historico'));

// ---------------------------------------------------------------------
// Preferências de visualização (não fazem parte da ficha em si)
// ---------------------------------------------------------------------
const CHAVE_UI = 'forja-d20.ui.v1';
const prefs = (() => {
  const padrao = { compacto: false, recolhidas: {}, aba: {} };
  try { return { ...padrao, ...JSON.parse(localStorage.getItem(CHAVE_UI) || '{}') }; }
  catch { return padrao; }
})();
prefs.aba ||= {};
const recolhidas = new Set(prefs.recolhidas[tpl.id] || []);
function salvarPrefs() {
  prefs.recolhidas[tpl.id] = [...recolhidas];
  localStorage.setItem(CHAVE_UI, JSON.stringify(prefs));
}

// ---------------------------------------------------------------------
// Utilitários de caminho: "atributos.for" → ficha.atributos.for
// ---------------------------------------------------------------------
function ler(caminho) {
  return caminho.split('.').reduce((o, k) => (o == null ? o : o[k]), ficha);
}
function escrever(caminho, valor) {
  const partes = caminho.split('.');
  const ultimo = partes.pop();
  const alvo = partes.reduce((o, k) => o[k], ficha);
  alvo[ultimo] = valor;
}
const idDe = (caminho) => `c-${caminho.replace(/\./g, '-')}`;

// ---------------------------------------------------------------------
// Grimório (só nas temáticas com `grimorio: true`)
// ---------------------------------------------------------------------
const grimorio = tpl.grimorio
  ? criarGrimorio({
    obterFicha: () => ficha,
    gaveta: $('#grimorio'),
    aoMudar: () => { atualizarDerivados(); agendarSalvamento(); },
    rolar: (expr, rotulo) => mostrarRolagem(registrar(expr, `${ficha.nome || 'Personagem'}: ${rotulo}`), rotulo),
  })
  : null;

// ---------------------------------------------------------------------
// Catálogo (SRD → temática → campanha) e Guia de apoio
// ---------------------------------------------------------------------
const campoClasse = CAMPO_CLASSE[tpl.id] || tpl.identidade[0].id;
let catalogo;
function recalcularCatalogo() {
  catalogo = resolverCatalogo({ pacoteId: PACOTE_DO_TEMPLATE[tpl.id] || 'fantasia', campanha: obterCampanha(ficha.campanhaId) });
}
recalcularCatalogo();
const classeDaFicha = () => catalogo.classes.find((c) => c.id === ficha.classeId) || null;
/** A seção de magias só aparece para classes que conjuram (ou sem classe escolhida). */
const mostraMagias = () => !!grimorio && (!classeDaFicha() || !!classeDaFicha().conjuracao);

const guia = criarGuia({
  obterFicha: () => ficha,
  tpl,
  gaveta: $('#guia'),
  obterCatalogo: () => catalogo,
  listarCampanhas,
  campoClasse,
  descricao: (chave) => descricao(tpl, chave),
  avisar: (msg) => avisoSimples(msg),
  aoMudar: ({ redesenhar = false, catalogo: trocouCampanha = false } = {}) => {
    if (trocouCampanha) recalcularCatalogo();
    if (redesenhar) renderizar(); else atualizarDerivados();
    agendarSalvamento();
  },
});

// ---------------------------------------------------------------------
// Cálculos derivados (tudo que a ficha calcula sozinha)
// ---------------------------------------------------------------------
function valorDaPericia(p) {
  return valorPericia({
    valorAtributo: ficha.atributos[p.attr],
    nivel: ficha.nivel,
    proficiente: ficha.proficiencias.includes(p.id),
    especialista: ficha.especialidades.includes(p.id),
  });
}

function calcularDerivados() {
  const d = {};
  const pb = bonusProficiencia(ficha.nivel);
  d.pb = comSinal(pb);
  for (const a of tpl.atributos) {
    const m = modificador(ficha.atributos[a.id]);
    d[`mod-${a.id}`] = comSinal(m);
    d[`save-${a.id}`] = comSinal(m + (ficha.salvaguardas.includes(a.id) ? pb : 0));
  }
  for (const p of tpl.pericias) d[`pericia-${p.id}`] = comSinal(valorDaPericia(p));
  d.iniciativa = comSinal(modificador(ficha.atributos.des));
  const pp = tpl.pericias.find((p) => p.id === tpl.percepcaoId);
  d.passiva = pp ? passiva(valorDaPericia(pp)) : '—';
  if (tpl.calcular) for (const c of tpl.calcular(ficha)) d[`calc-${c.id}`] = c;
  if (grimorio) {
    const r = grimorio.resumo();
    d['gr-cd'] = r.cd;
    d['gr-ataque'] = comSinal(r.ataque);
    d['gr-total'] = r.total === 1 ? '1 magia' : `${r.total} magias`;
  }
  return d;
}

/** Ataque mágico atual (usado quando o ataque ✦ não tem bônus escrito). */
const ataqueMagicoAtual = () => ataqueMagico(ficha.atributos[ficha.grimorio?.atributo || 'int'], ficha.nivel);

function atualizarVida() {
  const pv = ficha.recursos.pv;
  if (!pv) return;
  const temp = Number(ficha.recursos.pvTemp?.atual) || 0;
  const atual = Number(pv.atual) || 0;
  const max = Number(pv.max) || 0;
  const escala = Math.max(max, atual + temp, 1);
  const faixa = faixaVida(atual, max);
  const texto = `${atual} / ${max}${temp ? `  +${temp} temp.` : ''}`;
  for (const barra of $$('.vida-barra', app)) {
    barra.dataset.faixa = faixa;
    $('.vida-preench', barra).style.width = `${(limitar(atual, 0, escala) / escala) * 100}%`;
    const t = $('.vida-temp', barra);
    if (t) t.style.width = `${(temp / escala) * 100}%`;
    $('.vida-texto', barra).textContent = texto;
  }
}

function atualizarDerivados() {
  const d = calcularDerivados();
  for (const el of $$('[data-derivado]', app)) {
    const v = d[el.dataset.derivado];
    if (v === undefined) continue;
    if (typeof v === 'object') {
      $('.calc-valor', el).textContent = v.valor;
      $('.calc-nota', el).textContent = v.nota || '';
      el.classList.toggle('alerta', !!v.alerta);
      const barra = $('.barra-preenchida', el);
      if (barra) barra.style.width = `${limitar(v.barra, 0, 1) * 100}%`;
    } else {
      el.textContent = v;
    }
  }
  // Cópias de valores de campos (usadas nas versões "mini")
  for (const el of $$('[data-valor]', app)) el.textContent = ler(el.dataset.valor) ?? '';
  // Resistências com proficiência ficam destacadas na versão mini
  for (const el of $$('[data-save-mini]', app)) el.classList.toggle('proficiente', ficha.salvaguardas.includes(el.dataset.saveMini));
  // Barras de recursos simples
  for (const r of tpl.recursos) {
    const el = $(`[data-barra="${r.id}"]`, app);
    if (!el) continue;
    const { atual, max } = ficha.recursos[r.id];
    el.style.width = `${max > 0 ? limitar(atual / max, 0, 1) * 100 : 0}%`;
  }
  atualizarVida();
  atualizarEtiquetas(d);
  document.title = `${ficha.nome || 'Ficha sem nome'} · A Toca do Queijo`;
}

/** Etiquetas (chips) das versões mini: identidade, perícias, ataques, recursos. */
function atualizarEtiquetas(d) {
  const chip = (t, classe = '') => `<span class="chip ${classe}">${esc(t)}</span>`;
  const ident = $('[data-chips="identidade"]', app);
  if (ident) {
    const itens = tpl.identidade.map((c) => ficha.identidade[c.id]).filter(Boolean);
    ident.innerHTML = chip(`Nível ${ficha.nivel}`, 'chip-forte') + itens.map((t) => chip(t)).join('')
      + (ficha.jogador ? chip(`Jogador(a): ${ficha.jogador}`, 'chip-suave') : '');
  }
  const per = $('[data-chips="pericias"]', app);
  if (per) {
    const treinadas = tpl.pericias.filter((p) => ficha.proficiencias.includes(p.id));
    per.innerHTML = treinadas.length
      ? treinadas.map((p) => chip(`${ficha.especialidades.includes(p.id) ? '★ ' : ''}${p.nome} ${d[`pericia-${p.id}`]}`, ficha.especialidades.includes(p.id) ? 'chip-destaque' : '')).join('')
      : '<span class="mini-vazio">Nenhuma perícia treinada — abra para marcar.</span>';
  }
  const atq = $('[data-chips="ataques"]', app);
  if (atq) {
    const lista = ficha.tabelas.ataques || [];
    atq.innerHTML = lista.length
      ? lista.map((a) => chip(`${a.tipo === 'magico' ? '✦' : '⚔'} ${a.nome || 'Sem nome'} ${textoAcerto(a)}`, a.tipo === 'magico' ? 'chip-magico' : '')).join('')
      : '<span class="mini-vazio">Nenhum ataque.</span>';
  }
  const rec = $('[data-chips="recursos"]', app);
  if (rec) {
    rec.innerHTML = tpl.recursos.filter((r) => r.id !== 'pv' && r.id !== 'pvTemp')
      .map((r) => chip(`${r.label} ${ficha.recursos[r.id].atual}${r.semMax ? '' : `/${ficha.recursos[r.id].max}`}`)).join('');
  }
  for (const el of $$('[data-contador]', app)) {
    const n = (ficha.tabelas[el.dataset.contador] || []).length;
    el.textContent = n;
    el.hidden = n === 0;
  }
  for (const aba of $$('[data-aba-texto]', app)) aba.classList.toggle('tem-texto', !!(ficha.textos[aba.dataset.abaTexto] || '').trim());
}

function textoAcerto(a) {
  if (a.bonus !== undefined && String(a.bonus).trim() !== '') return String(a.bonus).trim();
  return a.tipo === 'magico' && tpl.grimorio ? comSinal(ataqueMagicoAtual()) : '';
}

// ---------------------------------------------------------------------
// Salvamento automático (com "debounce": espera o usuário parar de digitar)
// ---------------------------------------------------------------------
let timer;
function agendarSalvamento() {
  const status = $('#status-salvo');
  status.textContent = 'Salvando…';
  status.dataset.estado = 'salvando';
  clearTimeout(timer);
  timer = setTimeout(() => {
    salvarFicha(ficha);
    status.textContent = `✓ Salvo às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    status.dataset.estado = 'salvo';
  }, 400);
  // A guia acompanha a ficha em tempo real (só redesenha se estiver aberta)
  guia.atualizar();
}

// ---------------------------------------------------------------------
// Pedaços de HTML reutilizáveis
// ---------------------------------------------------------------------
const ICONE_D20 = '<svg class="icone-d20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 7v10l-9 5-9-5V7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 2 7.5 14h9L12 2M3 7l4.5 7M21 7l-4.5 7M7.5 14 12 22l4.5-8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>';

/** Botão ⓘ: abre um balão com a explicação da `chave`. */
function botaoInfo(chave, titulo) {
  if (!descricao(tpl, chave)) return '';
  return `<button type="button" class="info" data-info="${chave}" data-titulo="${esc(titulo)}" aria-label="O que é ${esc(titulo)}?" aria-expanded="false">i</button>`;
}

/** Botão de rolagem com o bônus atual dentro. */
function botaoRolar(tipo, id, derivado, rotulo, extraClasse = '') {
  return `<button type="button" class="rolar ${extraClasse}" data-rolar="${tipo}" ${id ? `data-id="${id}"` : ''} aria-label="Rolar ${esc(rotulo)}">
    ${ICONE_D20}<span data-derivado="${derivado}"></span></button>`;
}

const input = (caminho, { tipo = 'text', classe = '', attrs = '', exemplo = '' } = {}) =>
  `<input id="${idDe(caminho)}" type="${tipo}" class="${classe}" data-campo="${caminho}" value="${esc(ler(caminho))}"${exemplo ? ` placeholder="${esc(exemplo)}"` : ''} ${attrs}>`;

/** Campo com rótulo de UMA linha + ⓘ, sempre alinhado com os vizinhos. */
function campo(caminho, label, chaveInfo, opts = {}) {
  return `
  <div class="campo">
    <div class="campo-topo">
      <label for="${idDe(caminho)}">${esc(label)}</label>
      ${chaveInfo ? botaoInfo(chaveInfo, label) : ''}
    </div>
    ${input(caminho, opts)}
  </div>`;
}

/**
 * Seção recolhível. Quando recolhida, mostra a versão `mini` (se houver)
 * em vez de sumir — recolher é DIMINUIR, não esconder.
 */
/** Botão 📘 que abre a Guia já na aba certa para aquela seção. */
const botaoGuia = (aba, titulo) =>
  `<button type="button" class="botao-guia" data-acao="abrir-guia" data-aba="${aba}" aria-label="Guia de apoio: ${esc(titulo)}" title="Guia de apoio">📘<span>Guia</span></button>`;

function secao(id, titulo, corpo, { info = '', classe = '', mini = '', contador = '', guia: abaGuia = '' } = {}) {
  const fechada = recolhidas.has(id);
  return `
  <section class="cartao secao ${classe}${fechada ? ' recolhida' : ''}${mini ? ' tem-mini' : ''}" data-secao="${id}">
    <header class="secao-topo">
      <h2><button type="button" class="secao-alternar" data-acao="alternar" aria-expanded="${!fechada}" aria-controls="corpo-${id}">
        <span class="chevron" aria-hidden="true"></span>${esc(titulo)}</button></h2>
      ${info ? botaoInfo(info, titulo) : ''}
      ${contador ? `<span class="contador" data-contador="${contador}" hidden></span>` : ''}
      ${abaGuia ? botaoGuia(abaGuia, titulo) : ''}
    </header>
    ${mini ? `<div class="secao-mini">${mini}</div>` : ''}
    <div class="secao-corpo" id="corpo-${id}">${corpo}</div>
  </section>`;
}

// ---------------------------------------------------------------------
// 5) Identidade: nome sempre visível; detalhes recolhem para etiquetas
// ---------------------------------------------------------------------
function htmlCabecalho() {
  const fechada = recolhidas.has('identidade');
  return `
  <section class="cartao secao cabecalho-ficha${fechada ? ' recolhida' : ''} tem-mini" data-secao="identidade">
    <div class="cabecalho-linha">
      <span class="selo-template">${esc(tpl.nome)} <small>${esc(tpl.selo)}</small></span>
      <button type="button" class="secao-alternar detalhes-alternar" data-acao="alternar" aria-expanded="${!fechada}" aria-controls="corpo-identidade">
        <span class="chevron" aria-hidden="true"></span><span class="detalhes-texto">Detalhes</span></button>
      ${botaoGuia('classe', 'Classe e criação')}
    </div>
    <label class="visualmente-oculto" for="${idDe('nome')}">Nome do personagem</label>
    ${input('nome', { classe: 'campo-nome', exemplo: 'Nome do personagem', attrs: 'autocomplete="off"' })}
    <div class="secao-mini"><div class="chips" data-chips="identidade"></div></div>
    <div class="secao-corpo" id="corpo-identidade">
      <div class="grade-campos">
        ${tpl.identidade.map((c) => campo(`identidade.${c.id}`, c.label, `campo.${c.id}`, { exemplo: c.exemplo })).join('')}
        <p class="dica-guia">${classeDaFicha()
    ? `Classe base (SRD): <b>${esc(classeDaFicha().nomeSrd)}</b> · d${classeDaFicha().dadoVida}`
    : 'Ainda sem classe definida.'} <button type="button" class="botao-link" data-acao="abrir-guia" data-aba="classe">${classeDaFicha() ? 'Ver na guia' : 'Escolher na guia'}</button>
    · <button type="button" class="botao-link" data-acao="abrir-guia" data-aba="pessoal">O que pôr aqui?</button></p>
        ${campo('nivel', 'Nível', 'campo.nivel', { tipo: 'number', attrs: 'min="1" max="20" inputmode="numeric"' })}
        ${campo('xp', 'Experiência', 'campo.xp', { tipo: 'number', attrs: 'min="0" inputmode="numeric"' })}
        ${campo('jogador', 'Jogador(a)', 'campo.jogador')}
      </div>
    </div>
  </section>`;
}

// ---------------------------------------------------------------------
// 1) Atributos — recolhido: 6 caixinhas (sem rolar), sempre visíveis
// ---------------------------------------------------------------------
function miniCaixas(itens) {
  return `<div class="mini-grade">${itens.join('')}</div>`;
}

function htmlAtributos() {
  const corpo = `
    <div class="grade-atributos">
      ${tpl.atributos.map((a) => `
        <div class="atributo">
          <div class="atributo-topo">
            <span class="atributo-abrev">${esc(a.abrev)}</span>
            ${botaoInfo(`attr.${a.id}`, a.nome)}
          </div>
          <span class="atributo-nome">${esc(a.sub || a.nome)}</span>
          <div class="atributo-mod" data-derivado="mod-${a.id}" aria-label="Modificador"></div>
          ${input(`atributos.${a.id}`, { tipo: 'number', classe: 'atributo-valor', attrs: `min="1" max="30" inputmode="numeric" aria-label="Valor de ${esc(a.nome)}"` })}
          <button type="button" class="rolar rolar-bloco" data-rolar="atributo" data-id="${a.id}" aria-label="Rolar teste de ${esc(a.nome)}">${ICONE_D20} Rolar</button>
        </div>`).join('')}
    </div>
    <div class="linha-stats">
      <div class="stat">
        <div class="stat-topo"><span>Proficiência</span>${botaoInfo('stat.pb', 'Bônus de Proficiência')}</div>
        <strong data-derivado="pb"></strong>
      </div>
      <div class="stat">
        <div class="stat-topo"><span>Iniciativa</span>${botaoInfo('stat.iniciativa', 'Iniciativa')}</div>
        ${botaoRolar('iniciativa', '', 'iniciativa', 'Iniciativa', 'rolar-stat')}
      </div>
      <div class="stat">
        <div class="stat-topo"><span>Perc. Passiva</span>${botaoInfo('stat.passiva', 'Percepção Passiva')}</div>
        <strong data-derivado="passiva"></strong>
      </div>
    </div>
    <div class="acoes-secao">
      <button type="button" class="botao-sec botao-pequeno" data-acao="rolar-atributos">${ICONE_D20} Gerar atributos (4d6)</button>
    </div>`;
  const mini = `${miniCaixas(tpl.atributos.map((a) => `
      <div class="mini-caixa">
        <span class="mini-rotulo">${esc(a.abrev)}</span>
        <strong data-derivado="mod-${a.id}"></strong>
        <small data-valor="atributos.${a.id}"></small>
      </div>`))}
    <p class="mini-linha">Prof. <b data-derivado="pb"></b> · Iniciativa <b data-derivado="iniciativa"></b> · Perc. passiva <b data-derivado="passiva"></b></p>`;
  return secao('atributos', 'Atributos', corpo, { info: 'secao.atributos', mini, guia: 'atributos' });
}

const SIMBOLO_PROF = ['○', '●', '★'];
const NOME_PROF = ['Sem treino', 'Treinada', 'Especialista'];

function nivelProf(id) {
  if (!ficha.proficiencias.includes(id)) return 0;
  return ficha.especialidades.includes(id) ? 2 : 1;
}

// ---------------------------------------------------------------------
// 2) Resistências — mesmo formato de caixas dos atributos
// ---------------------------------------------------------------------
function htmlSalvaguardas() {
  const corpo = `
    <div class="grade-saves">
      ${tpl.atributos.map((a) => {
        const n = ficha.salvaguardas.includes(a.id) ? 1 : 0;
        return `
        <div class="save-caixa">
          <div class="save-topo">
            <span class="atributo-abrev">${esc(a.abrev)}</span>
            <button type="button" class="prof prof-pequeno" data-prof="save" data-id="${a.id}" data-nivel="${n}" data-nome="${esc(a.nome)}"
              aria-label="${esc(a.nome)}: ${n ? 'com proficiência' : 'sem proficiência'}. Tocar para alternar.">${SIMBOLO_PROF[n]}</button>
          </div>
          ${botaoRolar('save', a.id, `save-${a.id}`, `resistência de ${a.nome}`, 'rolar-save')}
        </div>`;
      }).join('')}
    </div>
    <p class="legenda-prof"><span><b>○</b> sem proficiência</span><span><b class="nivel-1">●</b> com proficiência (+ bônus)</span></p>`;
  const mini = miniCaixas(tpl.atributos.map((a) => `
      <div class="mini-caixa" data-save-mini="${a.id}">
        <span class="mini-rotulo">${esc(a.abrev)}</span>
        <strong data-derivado="save-${a.id}"></strong>
      </div>`));
  return secao('salvaguardas', 'Testes de Resistência', corpo, { info: 'secao.salvaguardas', mini, guia: 'resistencias' });
}

function htmlPericias() {
  const abrev = Object.fromEntries(tpl.atributos.map((a) => [a.id, a.abrev]));
  const corpo = `
    <p class="legenda-prof" aria-hidden="true">
      <span><b>○</b> sem treino</span><span><b class="nivel-1">●</b> treinada</span><span><b class="nivel-2">★</b> especialista</span>
    </p>
    <ul class="lista-pericias">
      ${tpl.pericias.map((p) => {
        const n = nivelProf(p.id);
        return `
        <li>
          <button type="button" class="prof" data-prof="pericia" data-id="${p.id}" data-nivel="${n}"
            aria-label="${esc(p.nome)}: ${NOME_PROF[n]}. Tocar para mudar.">${SIMBOLO_PROF[n]}</button>
          <span class="pericia-nome">${esc(p.nome)} <small>${abrev[p.attr]}</small></span>
          ${botaoInfo(`pericia.${p.id}`, p.nome)}
          ${botaoRolar('pericia', p.id, `pericia-${p.id}`, p.nome)}
        </li>`;
      }).join('')}
    </ul>`;
  const mini = '<div class="chips" data-chips="pericias"></div>';
  return secao('pericias', 'Perícias', corpo, { info: 'secao.pericias', mini, guia: 'pericias' });
}

// ---------------------------------------------------------------------
// 4) Combate — escudo da CA, barra de vida com Dano/Cura, caixinhas
// ---------------------------------------------------------------------
const ESCUDO = '<svg class="escudo-svg" viewBox="0 0 64 72" aria-hidden="true"><path d="M32 3 59 12v20c0 18-12 30-27 37C17 62 5 50 5 32V12z" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>';

function barraVida(tamanho = '') {
  return `<div class="vida-barra ${tamanho}" data-faixa="saudavel" role="img" aria-label="Pontos de vida">
    <div class="vida-preench"></div>${ficha.recursos.pvTemp ? '<div class="vida-temp"></div>' : ''}
    <span class="vida-texto"></span></div>`;
}

function htmlRecurso(r) {
  if (r.pips) {
    const { atual, max } = ficha.recursos[r.id];
    return `
      <div class="recurso recurso-${r.cor}">
        <div class="recurso-topo"><span class="recurso-nome">${esc(r.label)}</span>${botaoInfo(`recurso.${r.id}`, r.label)}
          <span class="recurso-num"><span data-valor="recursos.${r.id}.atual"></span> de ${max}</span></div>
        <div class="pips-recurso" role="group" aria-label="${esc(r.label)}">
          ${Array.from({ length: max }, (_, i) => `<button type="button" class="pip-caixa${i < atual ? ' marcada' : ''}" data-pip="${r.id}" data-i="${i}" aria-label="${esc(r.label)} ${i + 1}"></button>`).join('')}
        </div>
      </div>`;
  }
  return `
    <div class="recurso recurso-${r.cor}">
      <div class="recurso-topo"><span class="recurso-nome">${esc(r.label)}</span>${botaoInfo(`recurso.${r.id}`, r.label)}</div>
      <div class="recurso-controles">
        <button type="button" class="botao-mini" data-ajuste="${r.id}" data-delta="-1" aria-label="Diminuir ${esc(r.label)}">−</button>
        ${input(`recursos.${r.id}.atual`, { tipo: 'number', classe: 'recurso-atual', attrs: `inputmode="numeric" aria-label="${esc(r.label)} atual"` })}
        ${r.semMax ? '' : `<span class="barra-sep">de</span>${input(`recursos.${r.id}.max`, { tipo: 'number', classe: 'recurso-max', attrs: `inputmode="numeric" aria-label="${esc(r.label)} máximo"` })}`}
        <button type="button" class="botao-mini" data-ajuste="${r.id}" data-delta="1" aria-label="Aumentar ${esc(r.label)}">+</button>
      </div>
      ${r.semMax ? '' : `<div class="barra"><div class="barra-preenchida" data-barra="${r.id}"></div></div>`}
    </div>`;
}

// Modo do campo Dano/Cura: qual dos dois o Enter aplica
let modoVida = 'dano';
function definirModoVida(modo) {
  modoVida = modo;
  const campo = $('#vida-qtd', app);
  if (!campo) return;
  campo.placeholder = modo === 'cura' ? 'Curar…' : 'Dano…';
  campo.setAttribute('aria-label', `Quantidade de ${modo}`);
  campo.closest('.vida-acoes').dataset.modo = modo;
  for (const b of $$('[data-acao="dano"], [data-acao="cura"]', app)) b.setAttribute('aria-pressed', String(b.dataset.acao === modo));
}

function htmlCombate() {
  const outros = tpl.combate.filter((c) => c.id !== 'ca');
  const ca = tpl.combate.find((c) => c.id === 'ca');
  const temTemp = !!ficha.recursos.pvTemp;
  const corpo = `
    <div class="combate-topo">
      ${ca ? `<div class="escudo-ca">
        ${ESCUDO}
        <label for="${idDe('combate.ca')}" class="escudo-rotulo">CA</label>
        ${input('combate.ca', { tipo: 'number', classe: 'escudo-input', attrs: 'inputmode="numeric"' })}
        <span class="escudo-info">${botaoInfo('campo.ca', ca.label)}</span>
      </div>` : ''}
      <div class="grade-campos">${outros.map((c) => campo(`combate.${c.id}`, c.label, `campo.${c.id}`, { tipo: c.tipo || 'text' })).join('')}</div>
    </div>
    <div class="vida">
      <div class="recurso-topo"><span class="recurso-nome">Pontos de Vida</span>${botaoInfo('stat.vida', 'Pontos de Vida')}</div>
      ${barraVida()}
      <div class="vida-acoes" data-modo="${modoVida}">
        <input type="number" class="vida-qtd" id="vida-qtd" min="0" inputmode="numeric" enterkeyhint="done" placeholder="${modoVida === 'cura' ? 'Curar…' : 'Dano…'}" aria-label="Quantidade de ${modoVida}">
        <button type="button" class="botao vida-dano" data-acao="dano" aria-pressed="${modoVida === 'dano'}">Dano</button>
        <button type="button" class="botao-sec vida-cura" data-acao="cura" aria-pressed="${modoVida === 'cura'}">Cura</button>
      </div>
      <div class="vida-ajuste">
        <label>Atual ${input('recursos.pv.atual', { tipo: 'number', attrs: 'inputmode="numeric"' })}</label>
        <label>Máximo ${input('recursos.pv.max', { tipo: 'number', attrs: 'inputmode="numeric"' })}</label>
        ${temTemp ? `<label>Temporários ${input('recursos.pvTemp.atual', { tipo: 'number', attrs: 'inputmode="numeric" min="0"' })}</label>` : ''}
      </div>
    </div>
    ${tpl.recursos.filter((r) => r.id !== 'pv' && r.id !== 'pvTemp').map(htmlRecurso).join('')}`;
  const mini = `
    <div class="combate-mini">
      ${ca ? `<span class="escudo-mini">${ESCUDO}<b data-valor="combate.ca"></b></span>` : ''}
      ${barraVida('vida-barra-mini')}
    </div>
    <p class="mini-linha">${outros.map((c) => `${esc(c.label)} <b data-valor="combate.${c.id}"></b>`).join(' · ')}</p>
    <div class="chips" data-chips="recursos"></div>`;
  return secao('combate', 'Combate & Recursos', corpo, { mini, guia: 'nivel' });
}

function htmlModuloExtra() {
  if (!tpl.extras && !tpl.calcular) return '';
  const calc = tpl.calcular ? tpl.calcular(ficha) : [];
  const corpo = `
    <div class="grade-campos">
      ${(tpl.extras || []).map((c) => campo(`extras.${c.id}`, c.label, `extra.${c.id}`, {
        tipo: 'number',
        attrs: `inputmode="numeric" ${c.min != null ? `min="${c.min}"` : ''} ${c.max != null ? `max="${c.max}"` : ''}`,
      })).join('')}
    </div>
    <div class="grade-calc">
      ${calc.map((c) => `
        <div class="calc" data-derivado="calc-${c.id}">
          <span class="calc-label">${esc(c.label)}</span>
          <strong class="calc-valor"></strong>
          ${c.barra !== undefined ? '<div class="barra"><div class="barra-preenchida"></div></div>' : ''}
          <small class="calc-nota"></small>
        </div>`).join('')}
    </div>
    <p class="nota-regra">Faixas de Humanidade: 70+ <em>Estável</em> · 40–69 <em>Dissociação</em> · 20–39 <em>Crise</em> ·
    abaixo de 20 <em>Ciberpsicose</em> (o mestre assume o controle em momentos de estresse).
    Vício: a cada dia sem a dose, teste de CON contra a CD acima.</p>`;
  return secao('cyber', 'Cromo & Rede Neural', corpo, { info: 'secao.cyber', classe: 'modulo-cyber' });
}

// ---------------------------------------------------------------------
// 3) Ataques: físico ⚔ x mágico ✦, com rolagem de acerto e dano
// ---------------------------------------------------------------------
const ESTILOS = [
  { id: 'marcial', icone: '⚔', nome: 'Marcial' },
  { id: 'magico', icone: '✦', nome: 'Mágico' },
  { id: 'hibrido', icone: '⚔✦', nome: 'Híbrido' },
];

function htmlAtaques(tb) {
  const linhas = (ficha.tabelas[tb.id] || []).map((l, i) => ({ l, i }));
  // A preferência de estilo decide qual tipo aparece primeiro
  const primeiro = ficha.estilo === 'magico' ? 'magico' : 'fisico';
  linhas.sort((a, b) => ((a.l.tipo || 'fisico') === primeiro ? 0 : 1) - ((b.l.tipo || 'fisico') === primeiro ? 0 : 1) || a.i - b.i);
  const auto = tpl.grimorio ? comSinal(ataqueMagicoAtual()) : '';
  const linha = ({ l, i }) => {
    const tipo = l.tipo === 'magico' ? 'magico' : 'fisico';
    const base = `tabelas.${tb.id}.${i}`;
    return `
    <div class="ataque ataque-${tipo}">
      <button type="button" class="tipo-ataque" data-acao="tipo-ataque" data-linha="${i}"
        title="${tipo === 'magico' ? 'Mágico — tocar para mudar para físico' : 'Físico — tocar para mudar para mágico'}"
        aria-label="Tipo: ${tipo === 'magico' ? 'mágico' : 'físico'}. Tocar para alternar.">${tipo === 'magico' ? '✦' : '⚔'}</button>
      ${input(`${base}.nome`, { classe: 'ataque-nome', exemplo: tipo === 'magico' ? 'Raio de Fogo' : 'Espada longa', attrs: 'aria-label="Nome do ataque"' })}
      ${input(`${base}.bonus`, { classe: 'ataque-bonus', exemplo: tipo === 'magico' && auto ? auto : '+5', attrs: 'aria-label="Bônus de acerto"' })}
      ${input(`${base}.dano`, { classe: 'ataque-dano', exemplo: tipo === 'magico' ? '1d10 fogo' : '1d8+3 cortante', attrs: 'aria-label="Dano e tipo"' })}
      <div class="ataque-acoes">
        <button type="button" class="rolar" data-rolar="ataque" data-linha="${i}" aria-label="Rolar acerto">${ICONE_D20} Acerto</button>
        <button type="button" class="rolar rolar-dano" data-rolar="dano" data-linha="${i}" aria-label="Rolar dano">${ICONE_D20} Dano</button>
        <button type="button" class="botao-mini perigo" data-acao="del-linha" data-tabela="${tb.id}" data-linha="${i}" aria-label="Remover ataque">×</button>
      </div>
    </div>`;
  };
  const corpo = `
    <div class="estilo-combate">
      <span class="estilo-rotulo">Estilo de combate ${botaoInfo('campo.estilo', 'Estilo de combate')}</span>
      <div class="segmentado" role="group" aria-label="Estilo de combate">
        ${ESTILOS.map((e) => `<button type="button" data-estilo="${e.id}" aria-pressed="${ficha.estilo === e.id}">${e.icone} ${e.nome}</button>`).join('')}
      </div>
    </div>
    ${linhas.length === 0 ? `<div class="tabela-vazia"><p>${esc(tb.vazio)}</p></div>` : `<div class="lista-ataques">${linhas.map(linha).join('')}</div>`}
    <div class="ataque-adicionar">
      ${(ficha.estilo === 'magico'
        ? ['magico', 'fisico'] : ['fisico', 'magico']).map((t) => (t === 'magico'
        ? '<button type="button" class="botao-adicionar adicionar-magico" data-acao="add-ataque" data-tipo="magico">✦ Novo ataque mágico</button>'
        : '<button type="button" class="botao-adicionar" data-acao="add-ataque" data-tipo="fisico">⚔ Novo ataque físico</button>')).join('')}
    </div>`;
  return secao(`tabela-${tb.id}`, tb.titulo, corpo, { info: `tabela.${tb.id}`, contador: tb.id, mini: '<div class="chips" data-chips="ataques"></div>' });
}

function htmlTabela(tb) {
  if (tb.especial === 'ataques') return htmlAtaques(tb);
  const linhas = ficha.tabelas[tb.id] || [];
  const nomeItem = tb.item || 'item';
  const celula = (c, i, valor) => {
    const caminho = `tabelas.${tb.id}.${i}.${c.id}`;
    if (c.opcoes) {
      return `<select data-campo="${caminho}" aria-label="${esc(c.label)}">
        <option value="">—</option>
        ${c.opcoes.map((o) => `<option ${o === valor ? 'selected' : ''}>${esc(o)}</option>`).join('')}
      </select>`;
    }
    return input(caminho, { tipo: c.tipo || 'text', exemplo: i === 0 ? c.exemplo : '', attrs: `aria-label="${esc(c.label)}"` });
  };
  const adicionar = `<button type="button" class="botao-adicionar" data-acao="add-linha" data-tabela="${tb.id}">+ Adicionar ${esc(nomeItem)}</button>`;
  const corpo = linhas.length === 0
    ? `<div class="tabela-vazia"><p>${esc(tb.vazio || 'Nada anotado ainda.')}</p>${adicionar}</div>`
    : `
    <div class="tabela-rolagem">
      <table class="tabela">
        <colgroup>${tb.colunas.map((c) => `<col style="${c.largura ? `width:${c.largura}` : ''}">`).join('')}<col style="width:2.75rem"></colgroup>
        <thead><tr>${tb.colunas.map((c) => `<th scope="col">${esc(c.label)}</th>`).join('')}<th><span class="visualmente-oculto">Remover</span></th></tr></thead>
        <tbody>
          ${linhas.map((l, i) => `
            <tr>
              ${tb.colunas.map((c) => `<td>${celula(c, i, l[c.id])}</td>`).join('')}
              <td><button type="button" class="botao-mini perigo" data-acao="del-linha" data-tabela="${tb.id}" data-linha="${i}" aria-label="Remover ${esc(nomeItem)} ${i + 1}">×</button></td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
    ${adicionar}`;
  return secao(`tabela-${tb.id}`, tb.titulo, corpo, { info: `tabela.${tb.id}`, contador: tb.id, guia: tb.id === 'inventario' ? 'equipamento' : '' });
}

// ---------------------------------------------------------------------
// Grimório: cartão de resumo na ficha + botão que abre a gaveta
// ---------------------------------------------------------------------
function htmlGrimorioResumo() {
  if (!mostraMagias()) return '';
  const corpo = `
    <div class="grimorio-resumo">
      <div class="stat"><div class="stat-topo"><span>CD de magia</span></div><strong data-derivado="gr-cd"></strong></div>
      <div class="stat"><div class="stat-topo"><span>Ataque mágico</span></div><strong data-derivado="gr-ataque"></strong></div>
      <div class="stat"><div class="stat-topo"><span>Grimório</span></div><strong data-derivado="gr-total"></strong></div>
    </div>
    <button type="button" class="botao botao-grimorio" data-acao="abrir-grimorio">📖 Abrir grimório</button>`;
  const mini = `<p class="mini-linha">CD <b data-derivado="gr-cd"></b> · Ataque <b data-derivado="gr-ataque"></b> · <b data-derivado="gr-total"></b>
    <button type="button" class="botao-sec botao-pequeno" data-acao="abrir-grimorio">📖 Abrir</button></p>`;
  return secao('grimorio', 'Magias', corpo, { info: 'secao.grimorio', mini, classe: 'secao-grimorio', guia: 'classe' });
}

// ---------------------------------------------------------------------
// 3) Textos: um caderno com abas (em vez de várias caixas soltas)
// ---------------------------------------------------------------------
function htmlTextos() {
  const textos = tpl.textos.filter((t) => !t.grimorio);
  if (!textos.length) return '';
  const ativa = textos.some((t) => t.id === prefs.aba[tpl.id]) ? prefs.aba[tpl.id] : textos[0].id;
  const corpo = `
    <div class="abas" role="tablist" aria-label="Anotações">
      ${textos.map((t) => `<button type="button" role="tab" class="aba" id="aba-${t.id}" data-aba-texto="${t.id}"
        aria-selected="${t.id === ativa}" aria-controls="painel-${t.id}" tabindex="${t.id === ativa ? 0 : -1}">${esc(t.label)}</button>`).join('')}
    </div>
    ${textos.map((t) => `
      <div class="painel-aba" role="tabpanel" id="painel-${t.id}" aria-labelledby="aba-${t.id}" ${t.id === ativa ? '' : 'hidden'}>
        <p class="painel-ajuda">${esc(descricao(tpl, `texto.${t.id}`))}</p>
        <textarea id="${idDe(`textos.${t.id}`)}" data-campo="textos.${t.id}" rows="7" aria-label="${esc(t.label)}">${esc(ficha.textos[t.id])}</textarea>
      </div>`).join('')}`;
  return secao('anotacoes', 'Anotações', corpo, { info: 'secao.anotacoes' });
}

function renderizar() {
  app.innerHTML = `
    ${htmlCabecalho()}
    <div class="colunas-ficha">
      <div class="coluna">${htmlAtributos()}${htmlSalvaguardas()}${htmlPericias()}</div>
      <div class="coluna">${htmlCombate()}${htmlModuloExtra()}${htmlGrimorioResumo()}${tpl.tabelas.map(htmlTabela).join('')}${htmlTextos()}</div>
    </div>`;
  atualizarDerivados();
  atualizarBotaoRecolher();
}

// ---------------------------------------------------------------------
// Balão de informação (ⓘ)
// ---------------------------------------------------------------------
const balao = $('#balao-info');
let botaoInfoAberto = null;

function abrirInfo(botao) {
  if (botaoInfoAberto === botao) return fecharInfo();
  fecharInfo();
  balao.querySelector('.balao-titulo').textContent = botao.dataset.titulo;
  balao.querySelector('.balao-texto').textContent = descricao(tpl, botao.dataset.info);
  balao.hidden = false;
  botao.setAttribute('aria-expanded', 'true');
  botaoInfoAberto = botao;
  const r = botao.getBoundingClientRect();
  const larg = balao.offsetWidth;
  const left = limitar(r.left + r.width / 2 - larg / 2, 8, window.innerWidth - larg - 8);
  let top = r.bottom + 8;
  if (top + balao.offsetHeight > window.innerHeight - 8) top = Math.max(8, r.top - balao.offsetHeight - 8);
  balao.style.left = `${left}px`;
  balao.style.top = `${top}px`;
}
function fecharInfo() {
  balao.hidden = true;
  botaoInfoAberto?.setAttribute('aria-expanded', 'false');
  botaoInfoAberto = null;
}
document.addEventListener('click', (e) => {
  if (botaoInfoAberto && !e.target.closest('.info') && !e.target.closest('#balao-info')) fecharInfo();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharInfo(); });
window.addEventListener('scroll', fecharInfo, { passive: true });
window.addEventListener('resize', fecharInfo);

// ---------------------------------------------------------------------
// Aviso de rolagem (aparece por cima de tudo — essencial no celular)
// ---------------------------------------------------------------------
const aviso = $('#aviso-rolagem');
let timerAviso;
function mostrarRolagem(r, rotulo) {
  if (!r) return;
  const d20 = r.rolagens.length === 1 && /^1?d20/.test(r.expressao);
  aviso.className = `aviso-rolagem visivel${d20 && r.rolagens[0] === 20 ? ' critico' : ''}${d20 && r.rolagens[0] === 1 ? ' falha' : ''}`;
  aviso.innerHTML = `
    <span class="aviso-rotulo">${esc(rotulo)}</span>
    <strong class="aviso-total">${r.total}</strong>
    <span class="aviso-detalhe">${esc(r.expressao)} → [${r.rolagens.join(', ')}]${r.modificador ? ` ${comSinal(r.modificador)}` : ''}
    ${d20 && r.rolagens[0] === 20 ? ' · CRÍTICO!' : ''}${d20 && r.rolagens[0] === 1 ? ' · Falha crítica' : ''}</span>`;
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => aviso.classList.remove('visivel'), 4000);
}
aviso.addEventListener('click', () => aviso.classList.remove('visivel'));

/** Aviso curto sem dado (ex.: "Mago aplicado à ficha"). */
function avisoSimples(msg) {
  aviso.className = 'aviso-rolagem visivel aviso-info';
  aviso.innerHTML = `<span class="aviso-detalhe">✓ ${esc(msg)}</span>`;
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => aviso.classList.remove('visivel'), 3000);
}

const rolarCom = (expr, rotulo) => mostrarRolagem(registrar(expr, `${ficha.nome || 'Personagem'}: ${rotulo}`), rotulo);

// ---------------------------------------------------------------------
// Eventos (delegação: um ouvinte no contêiner trata todos os campos)
// ---------------------------------------------------------------------
app.addEventListener('input', (e) => {
  const el = e.target;
  if (!el.dataset.campo || el.tagName === 'SELECT') return;
  const numerico = el.type === 'number';
  let v = numerico ? (el.value === '' ? 0 : Number(el.value)) : el.value;
  if (el.dataset.campo === 'nivel') v = limitar(v, 1, 20);
  escrever(el.dataset.campo, v);
  atualizarDerivados();
  agendarSalvamento();
});

app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.campo && el.tagName === 'SELECT') {
    escrever(el.dataset.campo, el.value);
    atualizarDerivados();
    agendarSalvamento();
  }
});

// Setas do teclado entre as abas (padrão de acessibilidade de "tabs")
app.addEventListener('keydown', (e) => {
  const aba = e.target.closest('[role="tab"]');
  if (!aba || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const abas = $$('[role="tab"]', aba.parentElement);
  const prox = abas[(abas.indexOf(aba) + (e.key === 'ArrowRight' ? 1 : -1) + abas.length) % abas.length];
  prox.click(); prox.focus();
});

function alternarLista(nome, id, ligar) {
  const s = new Set(ficha[nome]);
  ligar ? s.add(id) : s.delete(id);
  ficha[nome] = [...s];
}

function rolarDaFicha(el) {
  const tipo = el.dataset.rolar;
  const id = el.dataset.id;
  const d = calcularDerivados();
  if (tipo === 'ataque' || tipo === 'dano') {
    const a = ficha.tabelas.ataques[Number(el.dataset.linha)];
    const nome = a.nome || 'Ataque';
    if (tipo === 'ataque') {
      const b = Number(String(textoAcerto(a)).replace(/[^\d-]/g, '')) || 0;
      return rolarCom(`1d20${b ? comSinal(b) : ''}`, `${nome}: acerto`);
    }
    const dado = extrairDado(a.dano);
    if (!dado) return alert('Escreva o dano com dados, por exemplo: 1d8+3 cortante.');
    return rolarCom(dado, `${nome}: dano`);
  }
  let mod = 0;
  let rotulo = '';
  if (tipo === 'atributo') {
    mod = modificador(ficha.atributos[id]);
    rotulo = `Teste de ${tpl.atributos.find((a) => a.id === id).nome}`;
  } else if (tipo === 'save') {
    mod = Number(d[`save-${id}`]);
    rotulo = `Resistência de ${tpl.atributos.find((a) => a.id === id).nome}`;
  } else if (tipo === 'pericia') {
    mod = Number(d[`pericia-${id}`]);
    rotulo = tpl.pericias.find((p) => p.id === id).nome;
  } else if (tipo === 'iniciativa') {
    mod = modificador(ficha.atributos.des);
    rotulo = 'Iniciativa';
  }
  rolarCom(`1d20${mod ? comSinal(mod) : ''}`, rotulo);
}

function sincronizarCampo(caminho) {
  const el = $(`[data-campo="${caminho}"]`, app);
  if (el) el.value = ler(caminho);
}

app.addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el) return;

  if (el.dataset.info) { abrirInfo(el); return; }
  if (el.dataset.rolar) { rolarDaFicha(el); return; }

  // Botão de treino: ○ → ● → ★ → ○ (perícias) | ○ ↔ ● (resistências)
  if (el.dataset.prof) {
    const id = el.dataset.id;
    let n;
    if (el.dataset.prof === 'save') {
      n = ficha.salvaguardas.includes(id) ? 0 : 1;
      alternarLista('salvaguardas', id, n === 1);
      el.setAttribute('aria-label', `${el.dataset.nome}: ${n ? 'com proficiência' : 'sem proficiência'}. Tocar para alternar.`);
    } else {
      n = (nivelProf(id) + 1) % 3;
      alternarLista('proficiencias', id, n >= 1);
      alternarLista('especialidades', id, n === 2);
      el.setAttribute('aria-label', `${tpl.pericias.find((p) => p.id === id).nome}: ${NOME_PROF[n]}. Tocar para mudar.`);
    }
    el.dataset.nivel = n;
    el.textContent = SIMBOLO_PROF[n];
    atualizarDerivados();
    agendarSalvamento();
    return;
  }

  // Caixinhas (Estresse): tocar numa marcada desmarca dali pra frente
  if (el.dataset.pip) {
    const r = ficha.recursos[el.dataset.pip];
    const i = Number(el.dataset.i);
    r.atual = i < r.atual ? i : i + 1;
    $$(`[data-pip="${el.dataset.pip}"]`, app).forEach((b, j) => b.classList.toggle('marcada', j < r.atual));
    atualizarDerivados();
    agendarSalvamento();
    return;
  }

  // +/- em recursos
  if (el.dataset.ajuste) {
    const r = ficha.recursos[el.dataset.ajuste];
    r.atual = Number(r.atual || 0) + Number(el.dataset.delta);
    sincronizarCampo(`recursos.${el.dataset.ajuste}.atual`);
    atualizarDerivados();
    agendarSalvamento();
    return;
  }

  // Estilo de combate
  if (el.dataset.estilo) {
    ficha.estilo = el.dataset.estilo;
    renderizar();
    agendarSalvamento();
    return;
  }

  const acao = el.dataset.acao;
  if (acao === 'alternar') {
    const sec = el.closest('.secao');
    const id = sec.dataset.secao;
    const fechar = !sec.classList.contains('recolhida');
    sec.classList.toggle('recolhida', fechar);
    el.setAttribute('aria-expanded', String(!fechar));
    fechar ? recolhidas.add(id) : recolhidas.delete(id);
    salvarPrefs();
    atualizarBotaoRecolher();
  } else if (acao === 'dano' || acao === 'cura') {
    // O botão tocado vira o "modo" do campo: Enter aplica ESTE modo.
    // (Antes o Enter sempre aplicava Dano: tocar em Cura com o campo
    // vazio, digitar e dar Enter acabava tirando vida.)
    definirModoVida(acao);
    const qtd = Number($('#vida-qtd', app).value);
    if (!(qtd > 0)) { $('#vida-qtd', app).focus(); return; }
    const pv = ficha.recursos.pv;
    if (acao === 'dano') {
      const r = aplicarDano({ atual: pv.atual, temp: ficha.recursos.pvTemp?.atual || 0 }, qtd);
      pv.atual = r.atual;
      if (ficha.recursos.pvTemp) ficha.recursos.pvTemp.atual = r.temp;
    } else {
      pv.atual = aplicarCura(pv, qtd);
    }
    $('#vida-qtd', app).value = '';
    sincronizarCampo('recursos.pv.atual');
    sincronizarCampo('recursos.pvTemp.atual');
    const barra = $('.vida-barra', app);
    barra.classList.remove('anim-dano', 'anim-cura');
    void barra.offsetWidth; // reinicia a animação
    barra.classList.add(acao === 'dano' ? 'anim-dano' : 'anim-cura');
    atualizarDerivados();
    agendarSalvamento();
  } else if (acao === 'tipo-ataque') {
    const a = ficha.tabelas.ataques[Number(el.dataset.linha)];
    a.tipo = a.tipo === 'magico' ? 'fisico' : 'magico';
    renderizar();
    agendarSalvamento();
  } else if (acao === 'add-ataque') {
    ficha.tabelas.ataques.push({ tipo: el.dataset.tipo });
    renderizar();
    agendarSalvamento();
    $(`[data-campo="tabelas.ataques.${ficha.tabelas.ataques.length - 1}.nome"]`, app)?.focus();
  } else if (acao === 'add-linha') {
    const tabela = el.dataset.tabela;
    ficha.tabelas[tabela].push({});
    renderizar();
    agendarSalvamento();
    const n = ficha.tabelas[tabela].length - 1;
    $$(`[data-campo^="tabelas.${tabela}.${n}."]`, app)[0]?.focus();
  } else if (acao === 'del-linha') {
    ficha.tabelas[el.dataset.tabela].splice(Number(el.dataset.linha), 1);
    renderizar();
    agendarSalvamento();
  } else if (acao === 'rolar-atributos') {
    if (!confirm('Substituir os seis atributos por novas rolagens de 4d6 (descartando o menor dado)?')) return;
    for (const a of tpl.atributos) ficha.atributos[a.id] = gerarAtributo4d6();
    renderizar();
    agendarSalvamento();
  } else if (acao === 'abrir-grimorio') {
    grimorio?.abrir();
  } else if (acao === 'abrir-guia') {
    if (grimorio?.estaAberto()) grimorio.fechar();
    guia.abrir(el.dataset.aba);
  } else if (el.dataset.abaTexto) {
    for (const aba of $$('[role="tab"]', el.parentElement)) {
      const sel = aba === el;
      aba.setAttribute('aria-selected', String(sel));
      aba.tabIndex = sel ? 0 : -1;
      $(`#painel-${aba.dataset.abaTexto}`, app).hidden = !sel;
    }
    prefs.aba[tpl.id] = el.dataset.abaTexto;
    salvarPrefs();
  }
});

// Enter no campo de quantidade = Dano (o uso mais comum no combate)
app.addEventListener('keydown', (e) => {
  if (e.target.id === 'vida-qtd' && e.key === 'Enter') { e.preventDefault(); $(`[data-acao="${modoVida}"]`, app).click(); }
});

// ---------------------------------------------------------------------
// Barra de ações (topo)
// ---------------------------------------------------------------------
const botaoRecolher = $('#acao-recolher');
function atualizarBotaoRecolher() {
  const todas = $$('.secao', app);
  const tudoFechado = todas.length > 0 && todas.every((s) => s.classList.contains('recolhida'));
  botaoRecolher.textContent = tudoFechado ? 'Expandir tudo' : 'Recolher tudo';
  botaoRecolher.dataset.modo = tudoFechado ? 'expandir' : 'recolher';
}
botaoRecolher.addEventListener('click', () => {
  const fechar = botaoRecolher.dataset.modo === 'recolher';
  for (const s of $$('.secao', app)) {
    s.classList.toggle('recolhida', fechar);
    $('.secao-alternar', s).setAttribute('aria-expanded', String(!fechar));
    fechar ? recolhidas.add(s.dataset.secao) : recolhidas.delete(s.dataset.secao);
  }
  salvarPrefs();
  atualizarBotaoRecolher();
});

const botaoCompacto = $('#acao-compacto');
function aplicarCompacto() {
  document.body.classList.toggle('compacto', !!prefs.compacto);
  botaoCompacto.setAttribute('aria-pressed', String(!!prefs.compacto));
}
botaoCompacto.addEventListener('click', () => {
  prefs.compacto = !prefs.compacto;
  salvarPrefs();
  aplicarCompacto();
});
aplicarCompacto();

$('#acao-exportar').addEventListener('click', () => { salvarFicha(ficha); exportarFicha(ficha); });
$('#acao-imprimir').addEventListener('click', () => window.print());
$('#acao-duplicar').addEventListener('click', () => {
  salvarFicha(ficha);
  const copia = duplicarFicha(ficha.id);
  location.href = `ficha.html?id=${copia.id}`;
});
let excluida = false;
$('#acao-excluir').addEventListener('click', () => {
  if (!confirm(`Excluir "${ficha.nome || 'Sem nome'}" para sempre? (Exporte antes se quiser backup.)`)) return;
  excluida = true;
  clearTimeout(timer);
  removerFicha(ficha.id);
  location.href = 'fichas.html';
});
$('#acao-guia').addEventListener('click', () => {
  if (grimorio?.estaAberto()) grimorio.fechar();
  guia.abrir();
});

// Histórico de rolagens: dá para ocultar (preferência lembrada)
const layout = $('.layout-ficha');
const botaoHistorico = $('#acao-historico');
function aplicarHistorico() {
  layout.classList.toggle('bandeja-oculta', !!prefs.historicoOculto);
  botaoHistorico.setAttribute('aria-expanded', String(!prefs.historicoOculto));
  botaoHistorico.textContent = prefs.historicoOculto ? '🎲 Mostrar rolagens' : 'Ocultar';
}
botaoHistorico.addEventListener('click', () => {
  prefs.historicoOculto = !prefs.historicoOculto;
  salvarPrefs();
  aplicarHistorico();
});
aplicarHistorico();

$('#rolador-livre').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#expressao-livre').value.trim();
  if (v) mostrarRolagem(registrar(v), v);
});

// Garante que nada se perca se a aba for fechada durante o "debounce".
window.addEventListener('beforeunload', () => { if (!excluida) salvarFicha(ficha); });

renderizar();

// Nuvem: envia as alterações desta ficha (só se houver conta logada)
import('./sincronia.js').then((m) => m.iniciarSincronia());
