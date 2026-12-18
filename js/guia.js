// =====================================================================
// guia.js — A GUIA DE APOIO: uma gaveta de consulta que acompanha a
// criação da ficha em tempo real e mostra só o que vale para as escolhas
// do jogador (classe, nível, atributos, campanha).
//
// ESTUDO APLICADO:
// • Igual ao grimório, a guia recebe de fora tudo o que precisa
//   (injeção de dependência): ler a ficha, o catálogo resolvido, avisar
//   que algo mudou. Ela nunca lê localStorage sozinha.
// • "Tempo real": a ficha chama `guia.atualizar()` depois de cada
//   alteração; se a gaveta estiver aberta, a aba atual é redesenhada.
// • O catálogo já vem com as 3 camadas aplicadas (SRD → temática →
//   campanha). A guia só exibe — quem decide os nomes é o catálogo.
// =====================================================================

import { modificador, comSinal, bonusProficiencia, limitar } from './regras.js';
import { XP_POR_NIVEL, nivelPorXp, xpParaProximo, espacosDeMagia, pvSugerido, distribuirConjunto, CONJUNTO_PADRAO } from './srd/progressao.js';
import { PROPRIEDADES } from './srd/equipamento.js';
import { opcoesDePericia, itensDaOpcao } from './catalogo.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SIGLA = { for: 'FOR', des: 'DES', con: 'CON', int: 'INT', sab: 'SAB', car: 'CAR' };
const TIPO_CONJ = { completo: 'Completa', meio: 'Meio-conjurador (a partir do 2º nível)', pacto: 'Magia de pacto (volta em descanso curto)' };
const LETRAS = ['a', 'b', 'c', 'd'];

export const ABAS_GUIA = [
  { id: 'classe', nome: 'Classe' },
  { id: 'atributos', nome: 'Atributos' },
  { id: 'resistencias', nome: 'Resistências' },
  { id: 'pericias', nome: 'Perícias' },
  { id: 'nivel', nome: 'Nível & XP' },
  { id: 'equipamento', nome: 'Equipamento' },
  { id: 'pessoal', nome: 'Pessoal' },
];

/**
 * @param {object} o
 * @param {() => object} o.obterFicha
 * @param {object} o.tpl                 modelo da ficha (templates.js)
 * @param {HTMLElement} o.gaveta
 * @param {() => object} o.obterCatalogo catálogo resolvido (catalogo.js)
 * @param {() => object[]} o.listarCampanhas
 * @param {string} o.campoClasse         id do campo de identidade da classe
 * @param {(opts?: {redesenhar?: boolean}) => void} o.aoMudar
 * @param {(msg: string) => void} o.avisar
 * @param {(chave: string) => string} o.descricao
 */
export function criarGuia({ obterFicha, tpl, gaveta, obterCatalogo, listarCampanhas, campoClasse, aoMudar, avisar, descricao }) {
  let aba = 'classe';
  const escolhasEquip = {};   // índice da escolha → índice da opção marcada

  const f = () => obterFicha();
  const classeAtual = () => obterCatalogo().classes.find((c) => c.id === f().classeId) || null;
  const mod = (attr) => modificador(f().atributos[attr]);
  const termos = () => obterCatalogo().termos;

  // ------------------------------------------------------------------
  // Pedacinhos de HTML reutilizados
  // ------------------------------------------------------------------
  const chip = (t, classe = '') => `<span class="chip ${classe}">${esc(t)}</span>`;
  const origem = (o) => (o.origem === 'campanha' ? chip('Campanha', 'chip-campanha')
    : o.origem === 'tema' ? chip('Temática', 'chip-tema') : chip('SRD', 'chip-srd'));
  const srdDe = (o) => (o.nomeSrd && o.nomeSrd !== o.nome ? `<small class="gu-srd">SRD: ${esc(o.nomeSrd)}</small>` : '');
  const vazio = (msg) => `<div class="gu-vazio"><p>${msg}</p><button type="button" class="botao-sec" data-gu-aba="classe">Escolher classe</button></div>`;
  const check = (ok, texto) => `<li class="${ok ? 'ok' : 'pendente'}"><span aria-hidden="true">${ok ? '✓' : '○'}</span><span>${texto}<span class="visualmente-oculto">${ok ? ' (feito)' : ' (pendente)'}</span></span></li>`;

  function descreverItem(it) {
    if (!it) return '';
    if (it.tipo === 'arma') return `${it.dano}${it.versatil ? ` (${it.versatil} com 2 mãos)` : ''} ${it.tipoDano}`;
    if (it.tipo === 'armadura') return `CA ${it.ca}`;
    if (it.tipo === 'pacote') return it.conteudo;
    return it.descricao || '';
  }

  // ------------------------------------------------------------------
  // ABA: Classe (escolha, resumo, checklist, evolução)
  // ------------------------------------------------------------------
  function htmlCampanha() {
    const lista = listarCampanhas();
    const atual = lista.find((c) => c.id === f().campanhaId);
    const cat = obterCatalogo();
    return `
    <div class="gu-campanha">
      <label class="gr-campo">Campanha
        <select data-gu="campanha">
          <option value="">Nenhuma — ficha livre</option>
          ${lista.map((c) => `<option value="${esc(c.id)}" ${c.id === f().campanhaId ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}
        </select>
      </label>
      <p class="gu-nota">${atual
    ? `Temática da mesa: <b>${esc(cat.pacote.nome)}</b>. O mestre ${atual.classesLiberadas.length ? `liberou <b>${atual.classesLiberadas.length}</b> de 12 classes` : 'liberou todas as classes'}.`
    : `Temática: <b>${esc(cat.pacote.nome)}</b>. ${lista.length ? '' : 'Recebeu um convite do mestre? Entre na campanha em <a href="campanhas.html">Campanhas</a> e depois entregue a ficha na sua mesa.'}`}</p>
    </div>`;
  }

  function htmlEvolucao(c) {
    const nivel = f().nivel;
    const linhas = [];
    for (let n = 1; n <= 20; n++) {
      const feats = c.caracteristicas.filter(([lv]) => lv === n);
      const espacos = c.conjuracao ? espacosDeMagia(c.conjuracao.tipo, n) : null;
      const textoEsp = espacos && Object.keys(espacos).length
        ? Object.entries(espacos).map(([k, q]) => `${q}×${k}º`).join(' ') : '';
      if (!feats.length && !textoEsp) continue;
      const estado = n < nivel ? 'obtida' : n === nivel ? 'atual' : n === nivel + 1 ? 'proxima' : 'futura';
      linhas.push(`
        <tr class="gu-nivel-${estado}">
          <th scope="row">${n}º</th>
          <td>${comSinal(bonusProficiencia(n))}</td>
          <td>${feats.map(([, nome, desc]) => `<details><summary>${esc(nome)}</summary><p>${esc(desc)}</p></details>`).join('') || '<span class="gu-suave">—</span>'}</td>
          ${c.conjuracao ? `<td class="gu-esp">${textoEsp || '—'}</td>` : ''}
        </tr>`);
    }
    return `
    <h3 class="gu-sub">Evolução <small>nível atual destacado</small></h3>
    <div class="tabela-rolagem"><table class="gu-tabela">
      <thead><tr><th>Nível</th><th>Prof.</th><th>Características</th>${c.conjuracao ? `<th>${esc(termos().espacos)}</th>` : ''}</tr></thead>
      <tbody>${linhas.join('')}</tbody>
    </table></div>
    <p class="gu-nota">${esc(termos().subclasse)} liberada no SRD: <b>${esc(c.subclasseSrd)}</b>. Outras opções existem nos livros oficiais (não incluídas aqui).</p>`;
  }

  function htmlClasse() {
    const cat = obterCatalogo();
    const c = classeAtual();
    const ficha = f();
    const opcoes = cat.classes.filter((x) => x.liberada || x.id === ficha.classeId);
    let corpo = '';
    if (c) {
      const pb = bonusProficiencia(ficha.nivel);
      const sugerido = pvSugerido(c.dadoVida, ficha.nivel, mod('con'));
      const periciasOk = opcoesDePericia(c, cat, tpl.pericias.map((p) => p.id)).filter((id) => ficha.proficiencias.includes(id)).length;
      const savesOk = c.salvaguardas.every((s) => ficha.salvaguardas.includes(s));
      corpo = `
      <article class="gu-card">
        <header>
          <h3>${esc(c.nome)} ${origem(c)}</h3>
          ${srdDe(c)}
          ${!c.liberada ? '<p class="gu-alerta">Esta classe não está liberada na campanha. Combine com o mestre.</p>' : ''}
        </header>
        <p>${esc(c.resumo)}</p>
        <dl class="gu-fatos">
          <div><dt>Dado de vida</dt><dd>d${c.dadoVida}</dd></div>
          <div><dt>Principais</dt><dd>${c.principais.map((a) => SIGLA[a]).join(' · ')}</dd></div>
          <div><dt>Resistências</dt><dd>${c.salvaguardas.map((a) => SIGLA[a]).join(' · ')}</dd></div>
          <div><dt>${esc(termos().conjuracao)}</dt><dd>${c.conjuracao ? `${TIPO_CONJ[c.conjuracao.tipo]} · ${SIGLA[c.conjuracao.atributo]}` : 'Nenhuma'}</dd></div>
          <div><dt>Armaduras</dt><dd>${esc(c.armaduras)}</dd></div>
          <div><dt>Armas</dt><dd>${esc(c.armas)}</dd></div>
          <div><dt>Ferramentas</dt><dd>${esc(c.ferramentas)}</dd></div>
          <div><dt>Perícias</dt><dd>Escolha ${c.pericias.escolha}</dd></div>
        </dl>
        <h4 class="gu-sub">A ficha já tem?</h4>
        <ul class="gu-checklist">
          ${check(ficha.identidade[campoClasse] === c.nome, `Nome da classe no campo “${esc(tpl.identidade.find((i) => i.id === campoClasse)?.label || 'Classe')}”`)}
          ${check(savesOk, `Resistências de ${c.salvaguardas.map((a) => SIGLA[a]).join(' e ')} marcadas`)}
          ${check(periciasOk >= c.pericias.escolha, `Perícias da classe: ${periciasOk} de ${c.pericias.escolha} <button type="button" class="botao-link" data-gu-aba="pericias">escolher</button>`)}
          ${check(String(ficha.combate.dadoVida || '').includes(`d${c.dadoVida}`), `Dados de vida: ${ficha.nivel}d${c.dadoVida}`)}
          ${check(Number(ficha.recursos.pv?.max) === sugerido, `PV máximos sugeridos: <b>${sugerido}</b> (d${c.dadoVida} cheio no 1º nível + média depois, somando CON ${comSinal(mod('con'))})`)}
          ${c.conjuracao && tpl.grimorio ? check(ficha.grimorio?.atributo === c.conjuracao.atributo, `Atributo de conjuração: ${SIGLA[c.conjuracao.atributo]}`) : ''}
        </ul>
        <button type="button" class="botao gu-aplicar" data-gu="aplicar">Aplicar ${esc(c.nome)} à ficha</button>
        <p class="gu-nota">Aplica nome, resistências, dados de vida, PV máximos (nível ${ficha.nivel})${c.conjuracao && tpl.grimorio ? ` e ${esc(termos().espacos.toLowerCase())}` : ''}. Perícias e equipamento você escolhe nas abas seguintes. Proficiência atual: ${comSinal(pb)}.</p>
      </article>
      ${htmlEvolucao(c)}`;
    } else {
      corpo = '<p class="gu-nota">Escolha uma classe para ver o dado de vida, as proficiências, a evolução e o equipamento inicial. Nada muda na ficha até você tocar em “Aplicar”.</p>';
    }
    return `
      ${htmlCampanha()}
      <label class="gr-campo">Classe
        <select data-gu="classe">
          <option value="">— escolha —</option>
          ${opcoes.map((x) => `<option value="${x.id}" ${x.id === ficha.classeId ? 'selected' : ''}>${esc(x.nome)}${x.nomeSrd !== x.nome ? ` (${esc(x.nomeSrd)})` : ''}</option>`).join('')}
        </select>
      </label>
      ${corpo}`;
  }

  // ------------------------------------------------------------------
  // ABA: Atributos (valores e modificadores ao vivo, principais da classe)
  // ------------------------------------------------------------------
  function htmlAtributos() {
    const c = classeAtual();
    const principais = new Set(c?.principais || []);
    const tabelaMods = [];
    for (let v = 1; v <= 30; v += 2) tabelaMods.push(`<div><span>${v}–${v + 1}</span><b>${comSinal(modificador(v))}</b></div>`);
    return `
      <p class="gu-nota">O <b>modificador</b> é o que entra nas rolagens: (valor − 10) ÷ 2, arredondado para baixo. ${c ? `Para <b>${esc(c.nome)}</b>, os atributos com ★ são os mais importantes.` : 'Escolha uma classe para ver quais atributos ela mais usa.'}</p>
      <div class="gu-atributos">
        ${tpl.atributos.map((a) => `
          <div class="gu-attr${principais.has(a.id) ? ' principal' : ''}">
            <span class="gu-attr-sigla">${principais.has(a.id) ? '★ ' : ''}${a.abrev}</span>
            <strong>${comSinal(mod(a.id))}</strong>
            <small>valor ${esc(f().atributos[a.id])}${a.sub ? ` · ${esc(a.sub)}` : ''}</small>
            <p>${esc(descricao(`attr.${a.id}`))}</p>
          </div>`).join('')}
      </div>
      <h3 class="gu-sub">Como gerar os valores</h3>
      <ul class="gu-lista">
        <li><b>Rolar:</b> 4d6 e descarta o menor, seis vezes (botão “Gerar atributos” na ficha).</li>
        <li><b>Conjunto padrão:</b> ${CONJUNTO_PADRAO.join(', ')} — distribua como quiser.</li>
        <li><b>Compra de pontos:</b> 27 pontos; todos começam em 8, máximo 15 antes de bônus.</li>
      </ul>
      ${c ? `<button type="button" class="botao-sec" data-gu="conjunto">Usar conjunto padrão priorizando ${c.principais.map((a) => SIGLA[a]).join(', ')}</button>` : ''}
      <h3 class="gu-sub">Tabela de modificadores</h3>
      <div class="gu-mods">${tabelaMods.join('')}</div>`;
  }

  // ------------------------------------------------------------------
  // ABA: Resistências
  // ------------------------------------------------------------------
  function htmlResistencias() {
    const c = classeAtual();
    const ficha = f();
    const pb = bonusProficiencia(ficha.nivel);
    return `
      <p class="gu-nota">Resistência (teste de resistência) é a rolagem para <b>escapar</b> de algo: veneno (CON), explosão (DES), controle mental (SAB)… Soma o modificador do atributo e, se for proficiente, a proficiência (${comSinal(pb)}). Cada classe é proficiente em <b>duas</b>.</p>
      ${c ? '' : vazio('Escolha uma classe para saber quais resistências marcar.')}
      <div class="gu-atributos">
        ${tpl.atributos.map((a) => {
    const daClasse = c?.salvaguardas.includes(a.id);
    const marcada = ficha.salvaguardas.includes(a.id);
    return `
          <div class="gu-attr${daClasse ? ' principal' : ''}">
            <span class="gu-attr-sigla">${a.abrev}</span>
            <strong>${comSinal(mod(a.id) + (marcada ? pb : 0))}</strong>
            <small>${marcada ? '● proficiente' : '○ sem proficiência'}</small>
            ${daClasse && !marcada ? '<p class="gu-alerta">A classe dá proficiência aqui.</p>' : ''}
            ${!daClasse && marcada && c ? '<p class="gu-suave">Marcada, mas não vem da classe.</p>' : ''}
          </div>`;
  }).join('')}
      </div>
      ${c ? `<button type="button" class="botao-sec" data-gu="saves">Marcar só ${c.salvaguardas.map((a) => SIGLA[a]).join(' e ')}</button>` : ''}`;
  }

  // ------------------------------------------------------------------
  // ABA: Perícias (escolher direto daqui)
  // ------------------------------------------------------------------
  function htmlPericias() {
    const c = classeAtual();
    const ficha = f();
    if (!c) return `<p class="gu-nota">Perícias são as coisas em que o personagem foi treinado. A classe deixa escolher algumas; o antecedente costuma dar mais duas.</p>${vazio('Escolha uma classe para ver a lista dela.')}`;
    const cat = obterCatalogo();
    const ids = opcoesDePericia(c, cat, tpl.pericias.map((p) => p.id));
    const marcadas = ids.filter((id) => ficha.proficiencias.includes(id)).length;
    const pb = bonusProficiencia(ficha.nivel);
    return `
      <p class="gu-nota"><b>${esc(c.nome)}</b> escolhe <b>${c.pericias.escolha}</b> perícias desta lista. Marque aqui mesmo — a ficha atualiza junto. O antecedente costuma dar mais duas, de fora da lista.</p>
      <p class="gu-contagem${marcadas > c.pericias.escolha ? ' excesso' : marcadas === c.pericias.escolha ? ' completa' : ''}">${marcadas} de ${c.pericias.escolha} escolhidas</p>
      <ul class="gu-pericias">
        ${ids.map((id) => {
    const p = tpl.pericias.find((x) => x.id === id);
    const on = ficha.proficiencias.includes(id);
    return `<li><label class="gu-pericia${on ? ' marcada' : ''}">
            <input type="checkbox" data-gu="pericia" value="${id}" ${on ? 'checked' : ''}>
            <span>${esc(p.nome)} <small>${SIGLA[p.attr]}</small></span>
            <b>${comSinal(mod(p.attr) + (on ? pb : 0))}</b>
          </label></li>`;
  }).join('')}
      </ul>`;
  }

  // ------------------------------------------------------------------
  // ABA: Nível & XP
  // ------------------------------------------------------------------
  function htmlNivel() {
    const ficha = f();
    const xp = Number(ficha.xp) || 0;
    const nivel = ficha.nivel;
    const pelaXp = nivelPorXp(xp);
    const proximo = xpParaProximo(nivel);
    const inicio = XP_POR_NIVEL[nivel - 1];
    const progresso = proximo ? limitar((xp - inicio) / (proximo - inicio), 0, 1) : 1;
    const c = classeAtual();
    return `
      <div class="gu-xp">
        <div class="gu-xp-topo"><span>Nível <b>${nivel}</b></span><span>${xp.toLocaleString('pt-BR')} XP</span>
          <span>${proximo ? `faltam <b>${Math.max(0, proximo - xp).toLocaleString('pt-BR')}</b> para o ${nivel + 1}º` : 'nível máximo'}</span></div>
        <div class="gu-xp-barra"><span style="width:${progresso * 100}%"></span></div>
        ${pelaXp > nivel ? `<button type="button" class="botao" data-gu="subir" data-nivel="${pelaXp}">Subir para o nível ${pelaXp}</button>` : ''}
        ${pelaXp < nivel ? `<p class="gu-alerta">A XP anotada (${xp}) corresponde ao nível ${pelaXp}. Se o mestre usa marcos em vez de XP, ignore.</p>` : ''}
      </div>
      <div class="tabela-rolagem"><table class="gu-tabela gu-tabela-xp">
        <thead><tr><th>Nível</th><th>XP</th><th>Prof.</th>${c ? '<th>Você ganha</th>' : ''}</tr></thead>
        <tbody>${XP_POR_NIVEL.map((x, i) => {
    const n = i + 1;
    const estado = n < nivel ? 'obtida' : n === nivel ? 'atual' : n === nivel + 1 ? 'proxima' : 'futura';
    const ganhos = c ? c.caracteristicas.filter(([lv]) => lv === n).map(([, nome]) => nome).join(', ') : '';
    return `<tr class="gu-nivel-${estado}"><th scope="row">${n}º</th><td>${x.toLocaleString('pt-BR')}</td><td>${comSinal(bonusProficiencia(n))}</td>${c ? `<td>${esc(ganhos) || '<span class="gu-suave">—</span>'}</td>` : ''}</tr>`;
  }).join('')}</tbody>
      </table></div>
      <p class="gu-nota">Ao subir de nível: role o dado de vida (ou use a média) + CON para ganhar PV, e confira as novas características. ${c ? 'Depois toque em “Aplicar” na aba Classe para atualizar PV e espaços.' : ''}</p>`;
  }

  // ------------------------------------------------------------------
  // ABA: Equipamento (inicial da classe + catálogo da temática)
  // ------------------------------------------------------------------
  function htmlEquipamento() {
    const c = classeAtual();
    const cat = obterCatalogo();
    const linhaItem = (it) => `<li><span class="gu-item-nome">${esc(it.nome)} ${origem(it)}</span>${srdDe(it)}<small>${esc(descreverItem(it))}${it.propriedades?.length ? ` · ${it.propriedades.map((p) => PROPRIEDADES[p]?.split(':')[0]).join(', ')}` : ''}</small></li>`;
    const grupos = [
      ['Armas simples', cat.itens.filter((i) => i.tipo === 'arma' && i.categoria === 'simples')],
      ['Armas marciais', cat.itens.filter((i) => i.tipo === 'arma' && i.categoria === 'marcial')],
      ['Armaduras e escudo', cat.itens.filter((i) => i.tipo === 'armadura')],
      ['Itens da campanha', cat.itens.filter((i) => i.personalizado)],
    ].filter(([, l]) => l.length);
    let inicial = '';
    if (c) {
      inicial = `
      <h3 class="gu-sub">Equipamento inicial de ${esc(c.nome)}</h3>
      <div class="gu-escolhas">
        ${c.equipamento.map((escolha, i) => {
    const sel = escolhasEquip[i] ?? 0;
    if (escolha.length === 1) {
      return `<fieldset class="gu-escolha fixo"><legend>Sempre recebe</legend>
              <p>${itensDaOpcao(escolha[0], cat).map((x) => esc(x.nome)).join(' · ')}</p></fieldset>`;
    }
    return `<fieldset class="gu-escolha"><legend>Escolha ${i + 1}</legend>
            ${escolha.map((opcao, j) => `<label class="gu-opcao${sel === j ? ' marcada' : ''}">
              <input type="radio" name="gu-eq-${i}" data-gu="equip" data-escolha="${i}" value="${j}" ${sel === j ? 'checked' : ''}>
              <span>(${LETRAS[j]}) ${itensDaOpcao(opcao, cat).map((x) => `${esc(x.nome)}${x.item ? ` <small>${esc(descreverItem(x.item))}</small>` : ''}`).join(' + ')}</span>
            </label>`).join('')}
          </fieldset>`;
  }).join('')}
      </div>
      <button type="button" class="botao" data-gu="equipar">Adicionar escolhas ao inventário</button>
      <p class="gu-nota">Armas também viram ataques prontos${tpl.tabelas.some((t) => t.id === 'ataques') ? '' : ' (anotados no inventário)'}; armadura e escudo sugerem a CA.</p>`;
    } else {
      inicial = vazio('Escolha uma classe para ver o equipamento inicial dela.');
    }
    return `${inicial}
      <h3 class="gu-sub">Catálogo da temática <small>${esc(cat.pacote.nome)}</small></h3>
      ${grupos.map(([titulo, lista]) => `<details class="gu-catalogo"><summary>${esc(titulo)} <small>(${lista.length})</small></summary><ul class="gu-itens">${lista.map(linhaItem).join('')}</ul></details>`).join('')}`;
  }

  // ------------------------------------------------------------------
  // ABA: Informações pessoais
  // ------------------------------------------------------------------
  function htmlPessoal() {
    const alinhamentos = ['Leal e Bom', 'Neutro e Bom', 'Caótico e Bom', 'Leal e Neutro', 'Neutro', 'Caótico e Neutro', 'Leal e Mau', 'Neutro e Mau', 'Caótico e Mau'];
    return `
      <p class="gu-nota">Quem é o personagem fora dos números. Toque num campo da ficha para preencher; aqui fica a explicação de cada um.</p>
      <dl class="gu-def">
        <div><dt>Nome</dt><dd>${esc(descricao('campo.nome'))}</dd></div>
        ${tpl.identidade.map((c) => `<div><dt>${esc(c.label)}</dt><dd>${esc(descricao(`campo.${c.id}`))}</dd></div>`).join('')}
        <div><dt>Nível</dt><dd>${esc(descricao('campo.nivel'))}</dd></div>
        <div><dt>Experiência</dt><dd>${esc(descricao('campo.xp'))}</dd></div>
      </dl>
      ${tpl.identidade.some((c) => c.id === 'alinhamento') ? `
      <h3 class="gu-sub">Alinhamentos</h3>
      <div class="gu-alinhamentos">${alinhamentos.map((a) => `<button type="button" class="gr-filtro${f().identidade.alinhamento === a ? ' ativo' : ''}" data-gu="alinhamento" data-valor="${a}" aria-pressed="${f().identidade.alinhamento === a}">${a}</button>`).join('')}</div>
      <p class="gu-nota">Leal ↔ Caótico: segue regras ou a própria vontade. Bom ↔ Mau: ajuda os outros ou só a si.</p>` : ''}`;
  }

  const RENDER = {
    classe: htmlClasse, atributos: htmlAtributos, resistencias: htmlResistencias, pericias: htmlPericias,
    nivel: htmlNivel, equipamento: htmlEquipamento, pessoal: htmlPessoal,
  };

  // ------------------------------------------------------------------
  // Montagem da gaveta
  // ------------------------------------------------------------------
  function render() {
    const c = classeAtual();
    gaveta.innerHTML = `
      <div class="gaveta-topo">
        <h2>📘 Guia${c ? ` <small>· ${esc(c.nome)} ${f().nivel}º</small>` : ''}</h2>
        <button type="button" class="botao-mini" data-gu="fechar" aria-label="Fechar guia">×</button>
      </div>
      <div class="abas gu-abas" role="tablist" aria-label="Seções da guia">
        ${ABAS_GUIA.map((a) => `<button type="button" role="tab" class="aba" data-gu-aba="${a.id}" id="gu-aba-${a.id}"
          aria-selected="${a.id === aba}" tabindex="${a.id === aba ? 0 : -1}" aria-controls="gu-painel">${a.nome}</button>`).join('')}
      </div>
      <div class="gaveta-corpo" id="gu-painel" role="tabpanel" aria-labelledby="gu-aba-${aba}">${RENDER[aba]()}</div>`;
  }

  /** Redesenha preservando rolagem e foco (é chamado a cada mudança). */
  function redesenhar() {
    const corpo = gaveta.querySelector('.gaveta-corpo');
    const rolagem = corpo?.scrollTop || 0;
    const foco = document.activeElement;
    const chaveFoco = gaveta.contains(foco)
      ? (foco.dataset.gu ? `[data-gu="${foco.dataset.gu}"]${foco.value && foco.type !== 'select-one' ? `[value="${foco.value}"]` : ''}` : foco.dataset.guAba ? `[data-gu-aba="${foco.dataset.guAba}"]` : null)
      : null;
    render();
    const novo = gaveta.querySelector('.gaveta-corpo');
    if (novo) novo.scrollTop = rolagem;
    if (chaveFoco) gaveta.querySelector(chaveFoco)?.focus();
  }

  // ------------------------------------------------------------------
  // Ações que mexem na ficha
  // ------------------------------------------------------------------
  function aplicarClasse() {
    const c = classeAtual();
    if (!c) return;
    const ficha = f();
    ficha.identidade[campoClasse] = c.nome;
    ficha.salvaguardas = [...c.salvaguardas];
    ficha.combate.dadoVida = `${ficha.nivel}d${c.dadoVida}`;
    const pv = ficha.recursos.pv;
    if (pv) {
      const estavaCheio = Number(pv.atual) >= Number(pv.max);
      pv.max = pvSugerido(c.dadoVida, ficha.nivel, mod('con'));
      if (estavaCheio || Number(pv.atual) > pv.max) pv.atual = pv.max;
    }
    if (c.conjuracao && tpl.grimorio && ficha.grimorio) {
      ficha.grimorio.atributo = c.conjuracao.atributo;
      const esp = espacosDeMagia(c.conjuracao.tipo, ficha.nivel);
      for (let n = 1; n <= 9; n++) {
        const max = esp[n] || 0;
        const atual = ficha.grimorio.espacos[n] || { usados: 0 };
        ficha.grimorio.espacos[n] = { max, usados: Math.min(atual.usados || 0, max) };
      }
    }
    aoMudar({ redesenhar: true });
    avisar(`${c.nome} aplicado à ficha.`);
  }

  /** Bônus de ataque e modificador de dano para uma arma do catálogo. */
  function ataqueDaArma(it) {
    const usaDes = it.propriedades.includes('distancia') || (it.propriedades.includes('acuidade') && mod('des') > mod('for'));
    const m = usaDes ? mod('des') : mod('for');
    return { bonus: comSinal(bonusProficiencia(f().nivel) + m), dano: `${it.dano}${m ? comSinal(m) : ''} ${it.tipoDano}` };
  }

  function equipar() {
    const c = classeAtual();
    if (!c) return;
    const cat = obterCatalogo();
    const ficha = f();
    const inv = ficha.tabelas.inventario || (ficha.tabelas.inventario = []);
    const temAtaques = Array.isArray(ficha.tabelas.ataques);
    let armadura = null; let escudo = false; let nArmas = 0;
    c.equipamento.forEach((escolha, i) => {
      const opcao = escolha[escolhasEquip[i] ?? 0] || escolha[0];
      for (const { item, qtd, nome } of itensDaOpcao(opcao, cat)) {
        const nota = item ? descreverItem(item) : 'escolha com o mestre';
        inv.push({ item: item ? item.nome : nome, qtd, nota: item?.nomeSrd && item.nomeSrd !== item.nome ? `${nota} · SRD: ${item.nomeSrd}` : nota });
        if (item?.tipo === 'arma') {
          nArmas++;
          if (temAtaques) ficha.tabelas.ataques.push({ nome: item.nome, tipo: 'fisico', ...ataqueDaArma(item) });
        }
        if (item?.tipo === 'armadura') { if (item.categoria === 'escudo') escudo = true; else armadura = item; }
      }
    });
    // CA sugerida pela armadura recebida
    let ca = 10 + mod('des');
    if (armadura) ca = armadura.base + (armadura.maxDes === 0 ? 0 : armadura.maxDes ? Math.min(mod('des'), armadura.maxDes) : mod('des'));
    if (escudo) ca += 2;
    if (armadura || escudo) ficha.combate.ca = ca;
    aoMudar({ redesenhar: true });
    avisar(`Equipamento adicionado${nArmas && temAtaques ? ` · ${nArmas} ataque(s) pronto(s)` : ''}${armadura || escudo ? ` · CA ${ca}` : ''}.`);
  }

  // ------------------------------------------------------------------
  // Eventos (delegação, igual à ficha)
  // ------------------------------------------------------------------
  gaveta.addEventListener('click', (e) => {
    const abaBtn = e.target.closest('[data-gu-aba]');
    if (abaBtn) { aba = abaBtn.dataset.guAba; redesenhar(); gaveta.querySelector(`[data-gu-aba="${aba}"][role="tab"]`)?.focus(); return; }
    const el = e.target.closest('button[data-gu]');
    if (!el) return;
    const ficha = f();
    switch (el.dataset.gu) {
      case 'fechar': fechar(); break;
      case 'aplicar': aplicarClasse(); break;
      case 'equipar': equipar(); break;
      case 'subir':
        ficha.nivel = Number(el.dataset.nivel);
        aoMudar({ redesenhar: true });
        avisar(`Nível ${ficha.nivel}! Confira as novas características.`);
        break;
      case 'conjunto': {
        const c = classeAtual();
        if (!confirm('Substituir os seis atributos pelo conjunto padrão (15, 14, 13, 12, 10, 8)?')) return;
        Object.assign(ficha.atributos, distribuirConjunto(c.principais));
        aoMudar({ redesenhar: true });
        break;
      }
      case 'saves':
        ficha.salvaguardas = [...classeAtual().salvaguardas];
        aoMudar({ redesenhar: true });
        break;
      case 'alinhamento':
        ficha.identidade.alinhamento = el.dataset.valor;
        aoMudar({ redesenhar: true });
        break;
      default: break;
    }
  });

  gaveta.addEventListener('change', (e) => {
    const el = e.target;
    const ficha = f();
    switch (el.dataset.gu) {
      case 'classe':
        ficha.classeId = el.value;
        aoMudar({ redesenhar: true });
        break;
      case 'campanha':
        ficha.campanhaId = el.value;
        aoMudar({ redesenhar: true, catalogo: true });
        break;
      case 'pericia': {
        const lista = new Set(ficha.proficiencias);
        if (el.checked) lista.add(el.value); else { lista.delete(el.value); ficha.especialidades = ficha.especialidades.filter((x) => x !== el.value); }
        ficha.proficiencias = [...lista];
        aoMudar({ redesenhar: true });
        break;
      }
      case 'equip':
        escolhasEquip[el.dataset.escolha] = Number(el.value);
        redesenhar();
        break;
      default: break;
    }
  });

  // Setas do teclado entre as abas (padrão ARIA de tablist)
  gaveta.addEventListener('keydown', (e) => {
    if (!e.target.matches('[role="tab"]') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const i = ABAS_GUIA.findIndex((a) => a.id === aba);
    aba = ABAS_GUIA[(i + (e.key === 'ArrowRight' ? 1 : ABAS_GUIA.length - 1)) % ABAS_GUIA.length].id;
    redesenhar();
    gaveta.querySelector(`[data-gu-aba="${aba}"][role="tab"]`)?.focus();
  });

  // ------------------------------------------------------------------
  // Abrir / fechar
  // ------------------------------------------------------------------
  let quemAbriu = null;
  function abrir(novaAba) {
    if (novaAba && RENDER[novaAba]) aba = novaAba;
    quemAbriu = document.activeElement;
    render();
    gaveta.hidden = false;
    requestAnimationFrame(() => gaveta.classList.add('aberta'));
    gaveta.querySelector(`[data-gu-aba="${aba}"][role="tab"]`)?.focus();
  }
  function fechar() {
    gaveta.classList.remove('aberta');
    setTimeout(() => { gaveta.hidden = true; }, 250);
    quemAbriu?.focus?.();
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !gaveta.hidden) fechar(); });

  return {
    abrir,
    fechar,
    estaAberto: () => !gaveta.hidden,
    atualizar: () => { if (!gaveta.hidden) redesenhar(); },
  };
}
