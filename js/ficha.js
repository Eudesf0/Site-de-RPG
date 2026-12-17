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
// 4. DERIVADOS: valores calculados (modificadores, perícias...) têm
//    `data-derivado="chave"` e são recalculados a cada alteração.
//
// Rodada de usabilidade (v2):
// - Rolar é um BOTÃO explícito (🎲 +3), grande o bastante para o dedo.
// - Treino de perícia é UM botão que alterna ○ → ● → ★.
// - Todo rótulo importante tem um botão ⓘ que explica o que é.
// - Seções podem ser recolhidas (mostram um resumo) e há modo compacto.
// =====================================================================

import { obterTemplate, TEMPLATES } from './templates.js';
import {
  obterFicha, salvarFicha, exportarFicha, removerFicha, duplicarFicha, criarFicha,
} from './armazenamento.js';
import {
  modificador, comSinal, bonusProficiencia, valorPericia, passiva, gerarAtributo4d6, limitar,
  humanidadeAtual,
} from './regras.js';
import { criarHistorico } from './dados-ui.js';
import { descricao } from './descricoes.js';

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
  ficha = salvarFicha(criarFicha(pedido));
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
  try { return { compacto: false, recolhidas: {}, ...JSON.parse(localStorage.getItem(CHAVE_UI) || '{}') }; }
  catch { return { compacto: false, recolhidas: {} }; }
})();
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
  return d;
}

/** Texto curto mostrado ao lado do título quando a seção está recolhida. */
function calcularResumos(d) {
  const r = {};
  const vazio = (n, palavra) => (n === 0 ? 'vazio' : `${n} ${palavra}${n > 1 ? 's' : ''}`);
  const ident = tpl.identidade.map((c) => ficha.identidade[c.id]).filter(Boolean);
  r.identidade = [`Nível ${ficha.nivel}`, ...ident].join(' · ');
  r.atributos = tpl.atributos.map((a) => `${a.abrev} ${d[`mod-${a.id}`]}`).join(' · ');
  r.salvaguardas = ficha.salvaguardas.length
    ? tpl.atributos.filter((a) => ficha.salvaguardas.includes(a.id)).map((a) => a.abrev).join(', ')
    : 'nenhuma marcada';
  r.pericias = vazio(ficha.proficiencias.length, 'treinada').replace('vazio', 'nenhuma treinada');
  const pv = ficha.recursos.pv;
  r.combate = `PV ${pv.atual}/${pv.max} · CA ${ficha.combate.ca}`;
  if (tpl.calcular) r.cyber = `Humanidade ${humanidadeAtual(ficha.tabelas.implantes)}`;
  for (const tb of tpl.tabelas) r[`tabela-${tb.id}`] = vazio((ficha.tabelas[tb.id] || []).length, tb.item || 'item');
  for (const t of tpl.textos) {
    const txt = (ficha.textos[t.id] || '').trim().replace(/\s+/g, ' ');
    r[`texto-${t.id}`] = txt ? (txt.length > 70 ? `${txt.slice(0, 70)}…` : txt) : 'vazio';
  }
  return r;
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
  for (const r of tpl.recursos) {
    const el = $(`[data-barra="${r.id}"]`, app);
    if (!el) continue;
    const { atual, max } = ficha.recursos[r.id];
    const frac = max > 0 ? limitar(atual / max, 0, 1) : 0;
    el.style.width = `${frac * 100}%`;
    el.closest('.recurso')?.classList.toggle('critico', r.id === 'pv' && frac <= 0.25);
  }
  const resumos = calcularResumos(d);
  for (const el of $$('[data-resumo]', app)) el.textContent = resumos[el.dataset.resumo] ?? '';
  document.title = `${ficha.nome || 'Ficha sem nome'} · A Toca do Queijo`;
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

/** Seção recolhível com título, ⓘ, resumo e corpo. */
function secao(id, titulo, corpo, { info = '', classe = '' } = {}) {
  const fechada = recolhidas.has(id);
  return `
  <section class="cartao secao ${classe}${fechada ? ' recolhida' : ''}" data-secao="${id}">
    <header class="secao-topo">
      <h2><button type="button" class="secao-alternar" data-acao="alternar" aria-expanded="${!fechada}" aria-controls="corpo-${id}">
        <span class="chevron" aria-hidden="true"></span>${esc(titulo)}</button></h2>
      ${info ? botaoInfo(info, titulo) : ''}
      <span class="secao-resumo" data-resumo="${id}"></span>
    </header>
    <div class="secao-corpo" id="corpo-${id}">${corpo}</div>
  </section>`;
}

// ---------------------------------------------------------------------
// Seções da ficha
// ---------------------------------------------------------------------
function htmlCabecalho() {
  return `
  <div class="cartao cabecalho-ficha">
    <div class="selo-template">${esc(tpl.nome)} <small>${esc(tpl.selo)}</small></div>
    <label class="visualmente-oculto" for="${idDe('nome')}">Nome do personagem</label>
    ${input('nome', { classe: 'campo-nome', exemplo: 'Nome do personagem', attrs: 'autocomplete="off"' })}
  </div>
  ${secao('identidade', 'Identidade', `
    <div class="grade-campos">
      ${tpl.identidade.map((c) => campo(`identidade.${c.id}`, c.label, `campo.${c.id}`, { exemplo: c.exemplo })).join('')}
      ${campo('nivel', 'Nível', 'campo.nivel', { tipo: 'number', attrs: 'min="1" max="20" inputmode="numeric"' })}
      ${campo('xp', 'Experiência', 'campo.xp', { tipo: 'number', attrs: 'min="0" inputmode="numeric"' })}
      ${campo('jogador', 'Jogador(a)', 'campo.jogador')}
    </div>`)}`;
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
  return secao('atributos', 'Atributos', corpo, { info: 'secao.atributos' });
}

const SIMBOLO_PROF = ['○', '●', '★'];
const NOME_PROF = ['Sem treino', 'Treinada', 'Especialista'];

function nivelProf(id) {
  if (!ficha.proficiencias.includes(id)) return 0;
  return ficha.especialidades.includes(id) ? 2 : 1;
}

function htmlSalvaguardas() {
  const corpo = `
    <ul class="lista-pericias">
      ${tpl.atributos.map((a) => {
        const n = ficha.salvaguardas.includes(a.id) ? 1 : 0;
        return `
        <li>
          <button type="button" class="prof" data-prof="save" data-id="${a.id}" data-nivel="${n}"
            aria-label="${esc(a.nome)}: ${n ? 'com proficiência' : 'sem proficiência'}. Tocar para alternar.">${SIMBOLO_PROF[n]}</button>
          <span class="pericia-nome">${esc(a.nome)}</span>
          ${botaoRolar('save', a.id, `save-${a.id}`, `resistência de ${a.nome}`)}
        </li>`;
      }).join('')}
    </ul>`;
  return secao('salvaguardas', 'Testes de Resistência', corpo, { info: 'secao.salvaguardas' });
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
  return secao('pericias', 'Perícias', corpo, { info: 'secao.pericias' });
}

function htmlCombate() {
  const corpo = `
    <div class="grade-campos">
      ${tpl.combate.map((c) => campo(`combate.${c.id}`, c.label, `campo.${c.id}`, { tipo: c.tipo || 'text', attrs: c.tipo === 'number' ? 'inputmode="numeric"' : '' })).join('')}
    </div>
    ${tpl.recursos.map((r) => `
      <div class="recurso recurso-${r.cor}">
        <div class="recurso-topo">
          <span class="recurso-nome">${esc(r.label)}</span>
          ${botaoInfo(`recurso.${r.id}`, r.label)}
        </div>
        <div class="recurso-controles">
          <button type="button" class="botao-mini" data-ajuste="${r.id}" data-delta="-1" aria-label="Diminuir ${esc(r.label)}">−</button>
          ${input(`recursos.${r.id}.atual`, { tipo: 'number', classe: 'recurso-atual', attrs: `inputmode="numeric" aria-label="${esc(r.label)} atual"` })}
          ${r.semMax ? '' : `<span class="barra-sep">de</span>${input(`recursos.${r.id}.max`, { tipo: 'number', classe: 'recurso-max', attrs: `inputmode="numeric" aria-label="${esc(r.label)} máximo"` })}`}
          <button type="button" class="botao-mini" data-ajuste="${r.id}" data-delta="1" aria-label="Aumentar ${esc(r.label)}">+</button>
        </div>
        ${r.semMax ? '' : `<div class="barra"><div class="barra-preenchida" data-barra="${r.id}"></div></div>`}
      </div>`).join('')}`;
  return secao('combate', 'Combate & Recursos', corpo);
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

function htmlTabela(tb) {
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
  return secao(`tabela-${tb.id}`, tb.titulo, corpo, { info: `tabela.${tb.id}` });
}

function htmlTextos() {
  return tpl.textos.map((t) => secao(`texto-${t.id}`, t.label,
    `<textarea id="${idDe(`textos.${t.id}`)}" data-campo="textos.${t.id}" rows="3" aria-label="${esc(t.label)}">${esc(ficha.textos[t.id])}</textarea>`,
    { info: `texto.${t.id}` })).join('');
}

function renderizar() {
  // Preserva o foco ao re-renderizar (ex.: ao adicionar linha de tabela).
  app.innerHTML = `
    ${htmlCabecalho()}
    <div class="colunas-ficha">
      <div class="coluna">${htmlAtributos()}${htmlSalvaguardas()}${htmlPericias()}</div>
      <div class="coluna">${htmlCombate()}${htmlModuloExtra()}${tpl.tabelas.map(htmlTabela).join('')}${htmlTextos()}</div>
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
  // Posiciona abaixo do botão, sem sair da tela.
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
// Aviso de rolagem (aparece por cima de tudo — essencial no celular,
// onde o histórico fica lá embaixo da página)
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

function alternarLista(nome, id, ligar) {
  const s = new Set(ficha[nome]);
  ligar ? s.add(id) : s.delete(id);
  ficha[nome] = [...s];
}

function rolarDaFicha(tipo, id) {
  const d = calcularDerivados();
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
  const r = registrar(`1d20${mod ? comSinal(mod) : ''}`, `${ficha.nome || 'Personagem'}: ${rotulo}`);
  mostrarRolagem(r, rotulo);
}

app.addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el) return;

  if (el.dataset.info) { abrirInfo(el); return; }
  if (el.dataset.rolar) { rolarDaFicha(el.dataset.rolar, el.dataset.id); return; }

  // Botão de treino: ○ → ● → ★ → ○ (perícias) | ○ ↔ ● (resistências)
  if (el.dataset.prof) {
    const id = el.dataset.id;
    let n;
    if (el.dataset.prof === 'save') {
      n = ficha.salvaguardas.includes(id) ? 0 : 1;
      alternarLista('salvaguardas', id, n === 1);
      el.setAttribute('aria-label', `${el.nextElementSibling.textContent}: ${n ? 'com proficiência' : 'sem proficiência'}. Tocar para alternar.`);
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

  // +/- em recursos
  if (el.dataset.ajuste) {
    const r = ficha.recursos[el.dataset.ajuste];
    r.atual = Number(r.atual || 0) + Number(el.dataset.delta);
    $(`[data-campo="recursos.${el.dataset.ajuste}.atual"]`, app).value = r.atual;
    atualizarDerivados();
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
  } else if (acao === 'add-linha') {
    const tabela = el.dataset.tabela;
    ficha.tabelas[tabela].push({});
    renderizar();
    agendarSalvamento();
    const ultima = $$(`[data-campo^="tabelas.${tabela}."]`, app);
    const n = ficha.tabelas[tabela].length - 1;
    ultima.find((x) => x.dataset.campo.startsWith(`tabelas.${tabela}.${n}.`))?.focus();
  } else if (acao === 'del-linha') {
    ficha.tabelas[el.dataset.tabela].splice(Number(el.dataset.linha), 1);
    renderizar();
    agendarSalvamento();
  } else if (acao === 'rolar-atributos') {
    if (!confirm('Substituir os seis atributos por novas rolagens de 4d6 (descartando o menor dado)?')) return;
    for (const a of tpl.atributos) ficha.atributos[a.id] = gerarAtributo4d6();
    renderizar();
    agendarSalvamento();
  }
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
$('#rolador-livre').addEventListener('submit', (e) => {
  e.preventDefault();
  const campoLivre = $('#expressao-livre');
  const v = campoLivre.value.trim();
  if (v) mostrarRolagem(registrar(v), v);
});

// Garante que nada se perca se a aba for fechada durante o "debounce".
window.addEventListener('beforeunload', () => { if (!excluida) salvarFicha(ficha); });

renderizar();
