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
// =====================================================================

import { obterTemplate, TEMPLATES } from './templates.js';
import {
  obterFicha, salvarFicha, exportarFicha, removerFicha, duplicarFicha, criarFicha,
} from './armazenamento.js';
import {
  modificador, comSinal, bonusProficiencia, valorPericia, passiva, gerarAtributo4d6, limitar,
} from './regras.js';
import { criarHistorico } from './dados-ui.js';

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
  const tpl = params.get('novo') || TEMPLATES[0].id;
  ficha = salvarFicha(criarFicha(tpl));
  history.replaceState(null, '', `?id=${ficha.id}`);
}
const tpl = obterTemplate(ficha.templateId);
document.body.dataset.tema = tpl.tema;

const app = $('#ficha');
const registrar = criarHistorico($('#historico'));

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

// ---------------------------------------------------------------------
// Cálculos derivados (tudo que a ficha calcula sozinha)
// ---------------------------------------------------------------------
function calcularDerivados() {
  const d = {};
  const pb = bonusProficiencia(ficha.nivel);
  d.pb = comSinal(pb);
  for (const a of tpl.atributos) {
    const m = modificador(ficha.atributos[a.id]);
    d[`mod-${a.id}`] = comSinal(m);
    d[`save-${a.id}`] = comSinal(m + (ficha.salvaguardas.includes(a.id) ? pb : 0));
  }
  for (const p of tpl.pericias) {
    d[`pericia-${p.id}`] = comSinal(valorDaPericia(p));
  }
  d.iniciativa = comSinal(modificador(ficha.atributos.des));
  const pp = tpl.pericias.find((p) => p.id === tpl.percepcaoId);
  d.passiva = pp ? passiva(valorDaPericia(pp)) : '—';
  if (tpl.calcular) {
    for (const c of tpl.calcular(ficha)) d[`calc-${c.id}`] = c;
  }
  return d;
}

function valorDaPericia(p) {
  return valorPericia({
    valorAtributo: ficha.atributos[p.attr],
    nivel: ficha.nivel,
    proficiente: ficha.proficiencias.includes(p.id),
    especialista: ficha.especialidades.includes(p.id),
  });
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
    el.style.width = `${max > 0 ? limitar(atual / max, 0, 1) * 100 : 0}%`;
  }
  document.title = `${ficha.nome || 'Ficha sem nome'} · Forja d20`;
}

// ---------------------------------------------------------------------
// Salvamento automático (com "debounce": espera o usuário parar de digitar)
// ---------------------------------------------------------------------
let timer;
function agendarSalvamento() {
  const status = $('#status-salvo');
  status.textContent = 'Salvando…';
  clearTimeout(timer);
  timer = setTimeout(() => {
    salvarFicha(ficha);
    status.textContent = `Salvo às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  }, 400);
}

// ---------------------------------------------------------------------
// Pedaços de HTML
// ---------------------------------------------------------------------
const input = (caminho, { tipo = 'text', classe = '', attrs = '' } = {}) =>
  `<input type="${tipo}" class="${classe}" data-campo="${caminho}" value="${esc(ler(caminho))}" ${attrs}>`;

const campoRotulado = (caminho, label, opts = {}) => `
  <label class="campo">
    <span>${esc(label)}</span>
    ${input(caminho, opts)}
  </label>`;

function htmlCabecalho() {
  return `
  <section class="cartao cabecalho-ficha">
    <div class="selo-template">${esc(tpl.nome)} <small>${esc(tpl.selo)}</small></div>
    <label class="campo campo-nome">
      <span>Nome do personagem</span>
      ${input('nome', { attrs: 'placeholder="Sem nome" autocomplete="off"' })}
    </label>
    <div class="grade-identidade">
      ${tpl.identidade.map((c) => campoRotulado(`identidade.${c.id}`, c.label)).join('')}
      ${campoRotulado('nivel', 'Nível', { tipo: 'number', attrs: 'min="1" max="20"' })}
      ${campoRotulado('xp', 'Experiência', { tipo: 'number', attrs: 'min="0"' })}
      ${campoRotulado('jogador', 'Jogador(a)')}
    </div>
  </section>`;
}

function htmlAtributos() {
  return `
  <section class="cartao">
    <div class="titulo-secao">
      <h2>Atributos</h2>
      <button type="button" class="botao-sec" data-acao="rolar-atributos" title="Rola 4d6 e descarta o menor, para cada atributo">🎲 Gerar 4d6</button>
    </div>
    <div class="grade-atributos">
      ${tpl.atributos.map((a) => `
        <div class="atributo">
          <button type="button" class="atributo-nome" data-rolar="atributo" data-id="${a.id}" title="Rolar teste de ${esc(a.nome)}">
            ${esc(a.abrev)}${a.sub ? `<small>${esc(a.sub)}</small>` : ''}
          </button>
          <div class="atributo-mod" data-derivado="mod-${a.id}"></div>
          ${input(`atributos.${a.id}`, { tipo: 'number', classe: 'atributo-valor', attrs: `min="1" max="30" aria-label="${esc(a.nome)}"` })}
        </div>`).join('')}
    </div>
    <div class="linha-stats">
      <div class="stat"><span>Bônus de Proficiência</span><strong data-derivado="pb"></strong></div>
      <div class="stat"><span>Iniciativa</span><button type="button" class="stat-rolar" data-rolar="iniciativa"><strong data-derivado="iniciativa"></strong></button></div>
      <div class="stat"><span>Percepção Passiva</span><strong data-derivado="passiva"></strong></div>
    </div>
  </section>`;
}

function htmlSalvaguardas() {
  return `
  <section class="cartao">
    <h2>Testes de Resistência</h2>
    <ul class="lista-pericias">
      ${tpl.atributos.map((a) => `
        <li>
          <input type="checkbox" data-lista="salvaguardas" value="${a.id}" ${ficha.salvaguardas.includes(a.id) ? 'checked' : ''} aria-label="Proficiente em ${esc(a.nome)}">
          <button type="button" class="pericia-nome" data-rolar="save" data-id="${a.id}">${esc(a.nome)}</button>
          <span class="pericia-valor" data-derivado="save-${a.id}"></span>
        </li>`).join('')}
    </ul>
  </section>`;
}

function htmlPericias() {
  const abrev = Object.fromEntries(tpl.atributos.map((a) => [a.id, a.abrev]));
  return `
  <section class="cartao">
    <h2>Perícias <small class="legenda">● treinada &nbsp; ★ especialização</small></h2>
    <ul class="lista-pericias">
      ${tpl.pericias.map((p) => `
        <li>
          <input type="checkbox" data-lista="proficiencias" value="${p.id}" ${ficha.proficiencias.includes(p.id) ? 'checked' : ''} title="Treinada" aria-label="Treinada em ${esc(p.nome)}">
          <input type="checkbox" class="estrela" data-lista="especialidades" value="${p.id}" ${ficha.especialidades.includes(p.id) ? 'checked' : ''} title="Especialização" aria-label="Especialização em ${esc(p.nome)}">
          <button type="button" class="pericia-nome" data-rolar="pericia" data-id="${p.id}">${esc(p.nome)} <small>(${abrev[p.attr]})</small></button>
          <span class="pericia-valor" data-derivado="pericia-${p.id}"></span>
        </li>`).join('')}
    </ul>
  </section>`;
}

function htmlCombate() {
  return `
  <section class="cartao">
    <h2>Combate & Recursos</h2>
    <div class="grade-combate">
      ${tpl.combate.map((c) => campoRotulado(`combate.${c.id}`, c.label, { tipo: c.tipo || 'text' })).join('')}
    </div>
    ${tpl.recursos.map((r) => `
      <div class="recurso recurso-${r.cor}">
        <div class="recurso-topo">
          <span>${esc(r.label)}</span>
          ${r.dica ? `<small class="dica">${esc(r.dica)}</small>` : ''}
        </div>
        <div class="recurso-controles">
          <button type="button" class="botao-mini" data-ajuste="${r.id}" data-delta="-1" aria-label="Diminuir ${esc(r.label)}">−</button>
          ${input(`recursos.${r.id}.atual`, { tipo: 'number', classe: 'recurso-atual', attrs: `aria-label="${esc(r.label)} atual"` })}
          ${r.semMax ? '' : `<span class="barra-sep">/</span>${input(`recursos.${r.id}.max`, { tipo: 'number', classe: 'recurso-max', attrs: `aria-label="${esc(r.label)} máximo"` })}`}
          <button type="button" class="botao-mini" data-ajuste="${r.id}" data-delta="1" aria-label="Aumentar ${esc(r.label)}">+</button>
        </div>
        ${r.semMax ? '' : `<div class="barra"><div class="barra-preenchida" data-barra="${r.id}"></div></div>`}
      </div>`).join('')}
  </section>`;
}

function htmlModuloExtra() {
  if (!tpl.extras && !tpl.calcular) return '';
  const calc = tpl.calcular ? tpl.calcular(ficha) : [];
  return `
  <section class="cartao modulo-cyber">
    <h2>Cromo & Rede Neural</h2>
    <div class="grade-combate">
      ${(tpl.extras || []).map((c) => campoRotulado(`extras.${c.id}`, c.label, {
        tipo: 'number', attrs: `${c.min != null ? `min="${c.min}"` : ''} ${c.max != null ? `max="${c.max}"` : ''}`,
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
    <p class="nota-regra">Regras da casa deste projeto: cada implante reduz a Humanidade pelo seu custo.
    Abaixo de 70 o personagem entra em <em>Dissociação</em>; abaixo de 40, <em>Crise</em>; abaixo de 20, <em>Ciberpsicose</em>
    (o mestre assume o controle em momentos de estresse). Vício: no começo de cada dia sem a dose, teste de CON contra a CD acima.</p>
  </section>`;
}

function htmlTabela(tb) {
  const linhas = ficha.tabelas[tb.id] || [];
  const celula = (c, i, valor) => {
    const caminho = `tabelas.${tb.id}.${i}.${c.id}`;
    if (c.opcoes) {
      return `<select data-campo="${caminho}" aria-label="${esc(c.label)}">
        <option value=""></option>
        ${c.opcoes.map((o) => `<option ${o === valor ? 'selected' : ''}>${esc(o)}</option>`).join('')}
      </select>`;
    }
    return input(caminho, { tipo: c.tipo || 'text', attrs: `aria-label="${esc(c.label)}"` });
  };
  return `
  <section class="cartao">
    <div class="titulo-secao">
      <h2>${esc(tb.titulo)}</h2>
      <button type="button" class="botao-sec" data-acao="add-linha" data-tabela="${tb.id}">+ Adicionar</button>
    </div>
    <div class="tabela-rolagem">
    <table class="tabela">
      <colgroup>${tb.colunas.map((c) => `<col style="${c.largura ? `width:${c.largura}` : ''}">`).join('')}<col style="width:2.5rem"></colgroup>
      <thead><tr>${tb.colunas.map((c) => `<th>${esc(c.label)}</th>`).join('')}<th></th></tr></thead>
      <tbody>
        ${linhas.length === 0 ? `<tr><td colspan="${tb.colunas.length + 1}" class="vazio">Nada aqui ainda.</td></tr>` : ''}
        ${linhas.map((l, i) => `
          <tr>
            ${tb.colunas.map((c) => `<td>${celula(c, i, l[c.id])}</td>`).join('')}
            <td><button type="button" class="botao-mini perigo" data-acao="del-linha" data-tabela="${tb.id}" data-linha="${i}" aria-label="Remover linha">×</button></td>
          </tr>`).join('')}
      </tbody>
    </table>
    </div>
  </section>`;
}

function htmlTextos() {
  return tpl.textos.map((t) => `
  <section class="cartao">
    <h2>${esc(t.label)}</h2>
    <textarea data-campo="textos.${t.id}" rows="5">${esc(ficha.textos[t.id])}</textarea>
  </section>`).join('');
}

function renderizar() {
  app.innerHTML = `
    ${htmlCabecalho()}
    <div class="colunas-ficha">
      <div class="coluna">${htmlAtributos()}${htmlSalvaguardas()}${htmlPericias()}</div>
      <div class="coluna">${htmlCombate()}${htmlModuloExtra()}${tpl.tabelas.map(htmlTabela).join('')}${htmlTextos()}</div>
    </div>`;
  atualizarDerivados();
}

// ---------------------------------------------------------------------
// Eventos (delegação: um ouvinte no contêiner trata todos os campos)
// ---------------------------------------------------------------------
app.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.campo) {
    const numerico = el.type === 'number';
    let v = numerico ? (el.value === '' ? 0 : Number(el.value)) : el.value;
    if (el.dataset.campo === 'nivel') v = limitar(v, 1, 20);
    escrever(el.dataset.campo, v);
    atualizarDerivados();
    agendarSalvamento();
  }
});

app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.campo && el.tagName === 'SELECT') {
    escrever(el.dataset.campo, el.value);
    atualizarDerivados();
    agendarSalvamento();
  }
  if (el.dataset.lista) {
    const lista = new Set(ficha[el.dataset.lista]);
    el.checked ? lista.add(el.value) : lista.delete(el.value);
    ficha[el.dataset.lista] = [...lista];
    atualizarDerivados();
    agendarSalvamento();
  }
});

app.addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el) return;

  // Rolagens a partir da ficha
  if (el.dataset.rolar) {
    const tipo = el.dataset.rolar;
    const id = el.dataset.id;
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
    registrar(`1d20${mod ? comSinal(mod) : ''}`, `${ficha.nome || 'Personagem'}: ${rotulo}`);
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
  if (acao === 'add-linha') {
    ficha.tabelas[el.dataset.tabela].push({});
    renderizar();
    agendarSalvamento();
  } else if (acao === 'del-linha') {
    ficha.tabelas[el.dataset.tabela].splice(Number(el.dataset.linha), 1);
    renderizar();
    agendarSalvamento();
  } else if (acao === 'rolar-atributos') {
    if (!confirm('Substituir os seis atributos por novas rolagens de 4d6?')) return;
    for (const a of tpl.atributos) ficha.atributos[a.id] = gerarAtributo4d6();
    renderizar();
    agendarSalvamento();
  }
});

// ---------------------------------------------------------------------
// Barra de ações (topo)
// ---------------------------------------------------------------------
$('#acao-exportar').addEventListener('click', () => { salvarFicha(ficha); exportarFicha(ficha); });
$('#acao-imprimir').addEventListener('click', () => window.print());
$('#acao-duplicar').addEventListener('click', () => {
  salvarFicha(ficha);
  const copia = duplicarFicha(ficha.id);
  location.href = `ficha.html?id=${copia.id}`;
});
$('#acao-excluir').addEventListener('click', () => {
  if (!confirm(`Excluir "${ficha.nome || 'Sem nome'}" para sempre? (Exporte antes se quiser backup.)`)) return;
  excluida = true;
  clearTimeout(timer);
  removerFicha(ficha.id);
  location.href = 'fichas.html';
});
$('#rolador-livre').addEventListener('submit', (e) => {
  e.preventDefault();
  const campo = $('#expressao-livre');
  if (campo.value.trim()) registrar(campo.value.trim());
});

// Garante que nada se perca se a aba for fechada durante o "debounce".
let excluida = false;
window.addEventListener('beforeunload', () => { if (!excluida) salvarFicha(ficha); });

renderizar();
