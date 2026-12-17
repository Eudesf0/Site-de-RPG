// =====================================================================
// grimorio.js — O Grimório: magias em CARDS, numa gaveta lateral que
// abre por cima da ficha (dá para consultar sem sair dela).
//
// ESTUDO APLICADO: este módulo não sabe salvar nem rolar dados. Ele
// RECEBE essas capacidades de quem o cria (ficha.js) — isso se chama
// "injeção de dependência". Assim o grimório fica independente e,
// no futuro, pode ser aberto também ao lado do mapa de batalha.
//
// Dados guardados em ficha.grimorio:
//   { atributo: 'int', espacos: { 1: { max, usados } … }, magias: [ … ] }
// =====================================================================

import { cdMagia, ataqueMagico, comSinal, modificador, bonusProficiencia, extrairDado } from './regras.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const ESCOLAS = ['Abjuração', 'Adivinhação', 'Conjuração', 'Encantamento', 'Evocação', 'Ilusão', 'Necromancia', 'Transmutação'];
const ATRIBUTOS_CONJ = [
  { id: 'int', nome: 'Inteligência', dica: 'Mago' },
  { id: 'sab', nome: 'Sabedoria', dica: 'Clérigo, Druida, Patrulheiro' },
  { id: 'car', nome: 'Carisma', dica: 'Bardo, Bruxo, Feiticeiro, Paladino' },
];
const ATRIB_RESIST = { for: 'FOR', des: 'DES', con: 'CON', int: 'INT', sab: 'SAB', car: 'CAR' };
const nomeNivel = (n) => (Number(n) === 0 ? 'Truque' : `${n}º nível`);

const novaMagia = (nivel = 1) => ({
  id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
  nome: '', nivel, escola: 'Evocação', tempo: '1 ação', alcance: '', componentes: 'V, S', duracao: 'Instantânea',
  concentracao: false, ritual: false, efeito: 'nenhum', resistAttr: 'des', dano: '', descricao: '', preparada: true,
});

/**
 * Cria o grimório.
 * @param {object} o
 * @param {() => object} o.obterFicha  devolve a ficha atual
 * @param {HTMLElement} o.gaveta       elemento <aside> da gaveta
 * @param {() => void} o.aoMudar       chamado após qualquer alteração (salvar + recalcular)
 * @param {(expr: string, rotulo: string) => void} o.rolar
 */
export function criarGrimorio({ obterFicha, gaveta, aoMudar, rolar }) {
  let filtro = 'todas';
  let busca = '';
  const editando = new Set();

  const g = () => obterFicha().grimorio;
  const valorConj = () => obterFicha().atributos[g().atributo] ?? 10;
  const cd = () => cdMagia(valorConj(), obterFicha().nivel);
  const ataque = () => ataqueMagico(valorConj(), obterFicha().nivel);

  function espaco(n) {
    const e = g().espacos[n] || { max: 0, usados: 0 };
    g().espacos[n] = e;
    return e;
  }

  // ---------------- HTML ----------------
  function htmlEspacos() {
    return `
    <div class="gr-espacos">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
        const e = espaco(n);
        return `
        <div class="gr-espaco${e.max > 0 ? '' : ' vazio'}">
          <span class="gr-espaco-nivel">${n}º</span>
          <input type="number" min="0" max="9" inputmode="numeric" value="${e.max}" data-espaco-max="${n}" aria-label="Espaços de ${n}º nível">
          <span class="gr-pips">${Array.from({ length: e.max }, (_, i) => `<button type="button" class="pip${i < e.usados ? ' gasto' : ''}" data-espaco-pip="${n}" data-i="${i}" aria-label="Espaço ${i + 1} de ${n}º nível${i < e.usados ? ' (gasto)' : ''}"></button>`).join('')}</span>
        </div>`;
      }).join('')}
      <button type="button" class="botao-sec botao-pequeno" data-gr="descanso">Descanso longo (recupera tudo)</button>
    </div>`;
  }

  function linhaEfeito(m) {
    if (m.efeito === 'ataque') return `<span class="gr-efeito">🎯 Ataque mágico <b>${comSinal(ataque())}</b></span>`;
    if (m.efeito === 'resistencia') return `<span class="gr-efeito">🛡 Resistência de ${ATRIB_RESIST[m.resistAttr] || 'DES'} · <b>CD ${cd()}</b></span>`;
    return '';
  }

  function cardVer(m, i) {
    const dado = extrairDado(m.dano);
    const nivelOk = Number(m.nivel) === 0 || espaco(m.nivel).max - espaco(m.nivel).usados > 0;
    return `
    <article class="gr-card" data-escola="${esc(m.escola)}">
      <header class="gr-card-topo">
        <span class="gr-nivel">${nomeNivel(m.nivel)}</span>
        <span class="gr-escola">${esc(m.escola)}</span>
        ${m.concentracao ? '<span class="gr-tag" title="Concentração">C</span>' : ''}${m.ritual ? '<span class="gr-tag" title="Ritual">R</span>' : ''}
      </header>
      <h4 class="gr-nome">${esc(m.nome || 'Magia sem nome')}</h4>
      <dl class="gr-meta">
        <div><dt>Tempo</dt><dd>${esc(m.tempo || '—')}</dd></div>
        <div><dt>Alcance</dt><dd>${esc(m.alcance || '—')}</dd></div>
        <div><dt>Componentes</dt><dd>${esc(m.componentes || '—')}</dd></div>
        <div><dt>Duração</dt><dd>${esc(m.duracao || '—')}</dd></div>
      </dl>
      ${linhaEfeito(m)}${m.dano ? `<span class="gr-efeito">💥 ${esc(m.dano)}</span>` : ''}
      ${m.descricao ? `<p class="gr-desc">${esc(m.descricao)}</p>` : ''}
      <div class="gr-acoes">
        ${m.efeito === 'ataque' ? `<button type="button" class="rolar" data-gr="rolar-ataque" data-i="${i}">Ataque ${comSinal(ataque())}</button>` : ''}
        ${dado ? `<button type="button" class="rolar" data-gr="rolar-dano" data-i="${i}">Dano ${esc(dado)}</button>` : ''}
        ${Number(m.nivel) > 0 ? `<button type="button" class="botao-sec botao-pequeno" data-gr="conjurar" data-i="${i}" ${nivelOk ? '' : 'disabled title="Sem espaços deste nível"'}>Conjurar</button>` : ''}
        <span class="gr-acoes-fim">
          <button type="button" class="botao-mini" data-gr="editar" data-i="${i}" aria-label="Editar ${esc(m.nome)}">✎</button>
          <button type="button" class="botao-mini perigo" data-gr="remover" data-i="${i}" aria-label="Remover ${esc(m.nome)}">×</button>
        </span>
      </div>
    </article>`;
  }

  function cardEditar(m, i) {
    const campo = (k, label, extra = '') => `<label class="gr-campo"><span>${label}</span><input data-gm="${k}" data-i="${i}" value="${esc(m[k])}" ${extra}></label>`;
    return `
    <article class="gr-card editando" data-escola="${esc(m.escola)}">
      <div class="gr-form">
        ${campo('nome', 'Nome', 'placeholder="Bola de Fogo"')}
        <label class="gr-campo"><span>Nível</span>
          <select data-gm="nivel" data-i="${i}">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<option value="${n}" ${Number(m.nivel) === n ? 'selected' : ''}>${nomeNivel(n)}</option>`).join('')}</select></label>
        <label class="gr-campo"><span>Escola</span>
          <select data-gm="escola" data-i="${i}">${ESCOLAS.map((e) => `<option ${e === m.escola ? 'selected' : ''}>${e}</option>`).join('')}</select></label>
        ${campo('tempo', 'Tempo de conjuração')}
        ${campo('alcance', 'Alcance', 'placeholder="45 m"')}
        ${campo('componentes', 'Componentes')}
        ${campo('duracao', 'Duração')}
        <label class="gr-campo"><span>Efeito</span>
          <select data-gm="efeito" data-i="${i}">
            <option value="nenhum" ${m.efeito === 'nenhum' ? 'selected' : ''}>Sem rolagem</option>
            <option value="ataque" ${m.efeito === 'ataque' ? 'selected' : ''}>Ataque mágico</option>
            <option value="resistencia" ${m.efeito === 'resistencia' ? 'selected' : ''}>Teste de resistência do alvo</option>
          </select></label>
        ${m.efeito === 'resistencia' ? `<label class="gr-campo"><span>Resistência de</span>
          <select data-gm="resistAttr" data-i="${i}">${Object.entries(ATRIB_RESIST).map(([k, v]) => `<option value="${k}" ${m.resistAttr === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>` : ''}
        ${campo('dano', 'Dano / cura', 'placeholder="8d6 fogo"')}
        <label class="gr-check"><input type="checkbox" data-gm="concentracao" data-i="${i}" ${m.concentracao ? 'checked' : ''}> Concentração</label>
        <label class="gr-check"><input type="checkbox" data-gm="ritual" data-i="${i}" ${m.ritual ? 'checked' : ''}> Ritual</label>
        <label class="gr-campo gr-largo"><span>Descrição</span><textarea data-gm="descricao" data-i="${i}" rows="4">${esc(m.descricao)}</textarea></label>
      </div>
      <div class="gr-acoes"><button type="button" class="botao" data-gr="pronto" data-i="${i}">Pronto</button></div>
    </article>`;
  }

  function htmlCards() {
    const lista = g().magias
      .map((m, i) => ({ m, i }))
      .filter(({ m }) => filtro === 'todas' || String(m.nivel) === filtro)
      .filter(({ m }) => !busca || `${m.nome} ${m.escola} ${m.descricao}`.toLowerCase().includes(busca))
      .sort((a, b) => a.m.nivel - b.m.nivel || a.m.nome.localeCompare(b.m.nome));
    if (g().magias.length === 0) {
      return `<div class="tabela-vazia"><p>Seu grimório está vazio.</p><button type="button" class="botao-adicionar" data-gr="nova">+ Adicionar primeira magia</button></div>`;
    }
    if (lista.length === 0) return '<p class="vazio">Nenhuma magia neste filtro.</p>';
    return `<div class="gr-cards">${lista.map(({ m, i }) => (editando.has(m.id) ? cardEditar(m, i) : cardVer(m, i))).join('')}</div>`;
  }

  function htmlFiltros() {
    const niveis = [...new Set(g().magias.map((m) => Number(m.nivel)))].sort((a, b) => a - b);
    if (niveis.length < 2) return '';
    const b = (v, t) => `<button type="button" class="gr-filtro" data-gr="filtro" data-v="${v}" aria-pressed="${filtro === v}">${t}</button>`;
    return `<div class="gr-filtros" role="group" aria-label="Filtrar por nível">${b('todas', 'Todas')}${niveis.map((n) => b(String(n), n === 0 ? 'Truques' : `${n}º`)).join('')}</div>`;
  }

  function renderizar() {
    const f = obterFicha();
    gaveta.innerHTML = `
      <div class="gaveta-topo">
        <h2>📖 Grimório${f.nome ? ` de ${esc(f.nome)}` : ''}</h2>
        <button type="button" class="botao-mini" data-gr="fechar" aria-label="Fechar grimório">×</button>
      </div>
      <div class="gaveta-corpo">
        <div class="gr-conj">
          <label class="gr-campo"><span>Atributo de conjuração</span>
            <select data-gr-attr>${ATRIBUTOS_CONJ.map((a) => `<option value="${a.id}" ${g().atributo === a.id ? 'selected' : ''}>${a.nome} (${a.dica})</option>`).join('')}</select>
          </label>
          <div class="gr-stat"><span>CD de magia</span><strong>${cd()}</strong><small>8 + ${bonusProficiencia(f.nivel)} prof. ${comSinal(modificador(valorConj()))} mod.</small></div>
          <div class="gr-stat"><span>Ataque mágico</span><button type="button" class="rolar" data-gr="rolar-ataque-livre">${comSinal(ataque())}</button></div>
        </div>
        <h3 class="gr-sub">Espaços de magia <small>(toque para gastar)</small></h3>
        ${htmlEspacos()}
        <div class="gr-barra">
          <h3 class="gr-sub">Magias <small>(${g().magias.length})</small></h3>
          <input type="search" class="gr-busca" placeholder="Buscar magia…" value="${esc(busca)}" data-gr-busca aria-label="Buscar magia">
          <button type="button" class="botao botao-pequeno" data-gr="nova">+ Nova magia</button>
        </div>
        ${htmlFiltros()}
        <div data-gr-cards>${htmlCards()}</div>
        <h3 class="gr-sub">Anotações do grimório</h3>
        <textarea class="gr-notas" data-gr-notas rows="4" placeholder="Regras da sua classe, lembretes, componentes…" aria-label="Anotações do grimório">${esc(f.textos?.magias)}</textarea>
      </div>`;
  }

  const atualizarCards = () => {
    const alvo = gaveta.querySelector('[data-gr-cards]');
    if (alvo) alvo.innerHTML = htmlCards();
  };

  // ---------------- Eventos ----------------
  gaveta.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = Number(b.dataset.i);
    const m = g().magias[i];
    if (b.dataset.espacoPip) {
      const es = espaco(b.dataset.espacoPip);
      const idx = Number(b.dataset.i);
      es.usados = idx < es.usados ? idx : idx + 1; // toca num gasto: devolve; num livre: gasta até ele
      aoMudar(); renderizar(); return;
    }
    switch (b.dataset.gr) {
      case 'fechar': fechar(); break;
      case 'nova': {
        const nova = novaMagia(filtro !== 'todas' ? Number(filtro) : 1);
        g().magias.push(nova); editando.add(nova.id); aoMudar(); renderizar();
        gaveta.querySelector(`[data-gm="nome"][data-i="${g().magias.length - 1}"]`)?.focus();
        break;
      }
      case 'editar': editando.add(m.id); atualizarCards(); break;
      case 'pronto': editando.delete(m.id); renderizar(); break;
      case 'remover':
        if (confirm(`Remover "${m.nome || 'magia sem nome'}" do grimório?`)) { g().magias.splice(i, 1); aoMudar(); renderizar(); }
        break;
      case 'filtro': filtro = b.dataset.v; renderizar(); break;
      case 'rolar-ataque': rolar(`1d20${comSinal(ataque())}`, `${m.nome}: ataque mágico`); break;
      case 'rolar-ataque-livre': rolar(`1d20${comSinal(ataque())}`, 'Ataque mágico'); break;
      case 'rolar-dano': rolar(extrairDado(m.dano), `${m.nome}: ${m.dano}`); break;
      case 'conjurar': {
        const es = espaco(m.nivel);
        if (es.usados >= es.max) { alert(`Sem espaços de ${m.nivel}º nível disponíveis.`); break; }
        es.usados += 1; aoMudar(); renderizar();
        break;
      }
      case 'descanso':
        for (const n of Object.keys(g().espacos)) g().espacos[n].usados = 0;
        aoMudar(); renderizar(); break;
      default: break;
    }
  });

  gaveta.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.grBusca !== undefined) { busca = el.value.trim().toLowerCase(); atualizarCards(); return; }
    if (el.dataset.grNotas !== undefined) { obterFicha().textos.magias = el.value; aoMudar(); return; }
    if (el.dataset.gm && el.tagName !== 'SELECT' && el.type !== 'checkbox') {
      g().magias[Number(el.dataset.i)][el.dataset.gm] = el.value; aoMudar();
    }
  });

  gaveta.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.grAttr !== undefined) { g().atributo = el.value; aoMudar(); renderizar(); return; }
    if (el.dataset.espacoMax) {
      const es = espaco(el.dataset.espacoMax);
      es.max = Math.max(0, Math.min(9, Number(el.value) || 0));
      es.usados = Math.min(es.usados, es.max);
      aoMudar(); renderizar(); return;
    }
    if (el.dataset.gm) {
      const m = g().magias[Number(el.dataset.i)];
      if (el.type === 'checkbox') m[el.dataset.gm] = el.checked;
      else if (el.tagName === 'SELECT') {
        m[el.dataset.gm] = el.dataset.gm === 'nivel' ? Number(el.value) : el.value;
        if (el.dataset.gm === 'efeito' || el.dataset.gm === 'escola') atualizarCards();
      }
      aoMudar();
    }
  });

  // ---------------- Abrir / fechar ----------------
  let focoAnterior = null;
  function abrir() {
    focoAnterior = document.activeElement;
    renderizar();
    gaveta.hidden = false;
    requestAnimationFrame(() => gaveta.classList.add('aberta'));
    document.body.classList.add('grimorio-aberto');
    gaveta.querySelector('[data-gr="fechar"]').focus();
  }
  function fechar() {
    gaveta.classList.remove('aberta');
    document.body.classList.remove('grimorio-aberto');
    setTimeout(() => { gaveta.hidden = true; }, 250);
    focoAnterior?.focus?.();
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !gaveta.hidden) fechar(); });

  return {
    abrir, fechar,
    estaAberto: () => !gaveta.hidden,
    resumo: () => ({ cd: cd(), ataque: ataque(), total: g().magias.length, atributo: g().atributo }),
    atualizar: () => { if (!gaveta.hidden) renderizar(); },
  };
}
