// =====================================================================
// conta.js — Página "Conta" (conta.html).
//
// Formas de entrar (a sessão fica guardada no aparelho: entra uma vez e
// continua logado até clicar em "Sair"):
//   • E-mail + senha  → o jeito do dia a dia;
//   • Criar conta     → e-mail + senha (confirma o e-mail UMA vez);
//   • Link por e-mail → sem senha (o "link mágico");
//   • GitHub          → um clique (o botão só aparece se o mestre do
//                       projeto ativar o GitHub no painel do Supabase).
// Logado: abas Meu perfil (apelido, dados, fichas, campanhas) e
// Configurações (senha, sincronia, sair).
// =====================================================================

import {
  entrarComEmail, entrarComSenha, criarConta, recuperarSenha, definirSenha, entrarComGitHub, formasDeLogin,
  sair, usuarioAtual, obterPerfil, salvarPerfil, aoMudarConta, listarFichasNuvem, listarCampanhasNuvem,
} from './nuvem.js';
import { lembrarApelido } from './menu.js';
import { iniciarSincronia, sincronizarAgora } from './sincronia.js';
import { listarFichas } from './armazenamento.js';

const $ = (s) => document.querySelector(s);
const area = $('#area-conta');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** Executa uma ação de formulário mostrando "aguarde" e o erro em português. */
async function comBotao(botao, msgEl, acao) {
  botao.disabled = true;
  msgEl.textContent = 'Aguarde…';
  msgEl.dataset.tipo = '';
  try {
    await acao();
  } catch (err) {
    msgEl.textContent = err.message;
    msgEl.dataset.tipo = 'erro';
  } finally {
    botao.disabled = false;
  }
}

// ---------------------------------------------------------------------
// Visitante: abas Entrar / Criar conta / Link por e-mail
// ---------------------------------------------------------------------
const ABAS = [
  { id: 'entrar', nome: 'Entrar' },
  { id: 'criar', nome: 'Criar conta' },
  { id: 'link', nome: 'Link por e-mail' },
];

async function telaVisitante(aba = 'entrar', aviso = '') {
  const formas = await formasDeLogin();
  const campoEmail = `<div class="campo"><label for="email">E-mail</label>
    <input id="email" type="email" required autocomplete="email" inputmode="email" placeholder="voce@exemplo.com" value="${esc(sessionStorage.getItem('toca.email') || '')}"></div>`;
  const corpo = {
    entrar: `
      <form id="form-acao" data-acao="entrar">
        ${campoEmail}
        <div class="campo"><label for="senha">Senha</label>
          <input id="senha" type="password" required autocomplete="current-password" minlength="6"></div>
        <button class="botao" type="submit">Entrar</button>
        <button class="botao-link" type="button" id="esqueci">Esqueci a senha / minha conta foi criada pelo link</button>
      </form>`,
    criar: `
      <form id="form-acao" data-acao="criar">
        ${campoEmail}
        <div class="campo"><label for="senha">Crie uma senha</label>
          <input id="senha" type="password" required autocomplete="new-password" minlength="8" placeholder="Pelo menos 8 caracteres"></div>
        <button class="botao" type="submit">Criar conta</button>
        <p class="pequeno">Mandamos um e-mail de confirmação <b>só desta vez</b>. Depois é só e-mail e senha.</p>
      </form>`,
    link: `
      <form id="form-acao" data-acao="link">
        ${campoEmail}
        <button class="botao" type="submit">Enviar link de acesso</button>
        <p class="pequeno">Sem senha: chega um link no e-mail; toque nele <b>neste aparelho</b>.</p>
      </form>`,
  }[aba];

  area.innerHTML = `
    <section class="cartao form-conta">
      ${formas.github ? `<button type="button" class="botao botao-github" id="github">
        <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
        Entrar com GitHub</button>
        <p class="ou"><span>ou</span></p>` : ''}
      <div class="abas" role="tablist" aria-label="Forma de entrar">
        ${ABAS.map((a) => `<button type="button" role="tab" class="aba" data-aba-conta="${a.id}" aria-selected="${a.id === aba}" tabindex="${a.id === aba ? 0 : -1}">${a.nome}</button>`).join('')}
      </div>
      <div role="tabpanel">${corpo}</div>
      <p class="status" id="msg-conta" aria-live="polite" data-tipo="${aviso ? 'erro' : ''}">${esc(aviso)}</p>
    </section>`;

  for (const b of area.querySelectorAll('[data-aba-conta]')) b.addEventListener('click', () => telaVisitante(b.dataset.abaConta));
  $('#github')?.addEventListener('click', (e) => comBotao(e.currentTarget, $('#msg-conta'), entrarComGitHub));
  $('#esqueci')?.addEventListener('click', (e) => {
    const email = $('#email').value.trim();
    if (!email) { $('#msg-conta').textContent = 'Digite seu e-mail acima e toque de novo.'; $('#email').focus(); return; }
    comBotao(e.currentTarget, $('#msg-conta'), async () => {
      await recuperarSenha(email);
      $('#msg-conta').textContent = `📬 Mandamos um link para ${email}. Abra neste aparelho para criar a senha nova.`;
    });
  });

  $('#form-acao').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = $('#email').value.trim();
    sessionStorage.setItem('toca.email', email);
    const senha = $('#senha')?.value || '';
    const msg = $('#msg-conta');
    comBotao(e.submitter, msg, async () => {
      if (e.target.dataset.acao === 'entrar') {
        await entrarComSenha(email, senha);
        await mostrarLogado();
      } else if (e.target.dataset.acao === 'criar') {
        const r = await criarConta(email, senha);
        if (r.confirmar) msg.textContent = `📬 Conta criada! Abra o e-mail de confirmação que mandamos para ${email} (só desta vez).`;
        else await mostrarLogado();
      } else {
        await entrarComEmail(email);
        msg.textContent = `📬 Link enviado para ${email}. Abra o e-mail neste aparelho e toque em “Magic Link”.`;
      }
    });
  });
}

// ---------------------------------------------------------------------
// Logado: duas abas (endereço conta.html#perfil e conta.html#configuracoes)
//   • Meu perfil: apelido, meus dados, minhas fichas e campanhas;
//   • Configurações: senha, sincronia das fichas, sair.
// ---------------------------------------------------------------------
const ABAS_LOGADO = { perfil: '👤 Meu perfil', configuracoes: '⚙ Configurações' };
const abaDoEndereco = () => (location.hash.slice(1) in ABAS_LOGADO ? location.hash.slice(1) : 'perfil');
const TEMA_CSS = { fantasia: 'fantasia', noir80: 'oitentista', cyber: 'cyberpunk' };
const PROVEDOR = { email: 'e-mail', github: 'GitHub' };
const dataCurta = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) : '—');

async function telaLogado(u, { recuperando = false } = {}) {
  let perfil = null;
  let erroPerfil = '';
  try { perfil = await obterPerfil(); } catch (e) { erroPerfil = e.message; }
  const temSenha = !!u.app_metadata?.providers?.includes('email') && !!u.user_metadata?.tem_senha;
  const aba = recuperando ? 'configuracoes' : abaDoEndereco();
  const apelido = perfil?.apelido || '';
  const fichas = listarFichas().sort((a, b) => String(b.atualizadaEm).localeCompare(String(a.atualizadaEm)));

  area.innerHTML = `
    <div class="abas-pagina" role="tablist" aria-label="Minha conta">
      ${Object.entries(ABAS_LOGADO).map(([id, nome]) => `<button role="tab" id="aba-${id}" aria-controls="painel-${id}" aria-selected="${id === aba}" data-aba="${id}">${nome}</button>`).join('')}
    </div>

    <div role="tabpanel" id="painel-perfil" aria-labelledby="aba-perfil" ${aba === 'perfil' ? '' : 'hidden'}>
      ${erroPerfil ? `<p class="aviso">${esc(erroPerfil)}</p>` : ''}
      <div class="grade-2">
        <section class="cartao form-conta">
          <div class="perfil-topo">
            <span class="perfil-avatar" aria-hidden="true">${esc((apelido || u.email || '?').slice(0, 1).toUpperCase())}</span>
            <div><h2 id="nome-perfil">${esc(apelido || 'Sem apelido')}</h2><span class="pequeno">É assim que os outros te veem nas campanhas.</span></div>
          </div>
          <form id="form-perfil">
            <div class="campo"><label for="apelido">Apelido na mesa</label>
              <input id="apelido" maxlength="40" value="${esc(apelido)}" placeholder="Como os outros vão te ver"></div>
            <button class="botao" type="submit" ${perfil ? '' : 'disabled'}>Salvar apelido</button>
            <span class="status" id="msg-perfil" aria-live="polite"></span>
          </form>
          <h3 class="gu-sub">Meus dados</h3>
          <dl class="dados-conta">
            <dt>E-mail</dt><dd>${esc(u.email)}</dd>
            <dt>Conta criada em</dt><dd>${dataCurta(u.created_at)}</dd>
            <dt>Entra com</dt><dd>${esc((u.app_metadata?.providers || ['email']).map((p) => PROVEDOR[p] || p).join(' e '))}${temSenha ? ' (com senha)' : ''}</dd>
          </dl>
          <p class="pequeno">O papel de <b>mestre</b> ou <b>jogador</b> não fica no perfil: ele é definido em cada campanha.</p>
        </section>
        <div>
          <section class="cartao">
            <div class="titulo-secao"><h2>📜 Minhas fichas <small class="pequeno">(${fichas.length})</small></h2><a class="botao-sec botao-pequeno" href="fichas.html">Ver todas</a></div>
            ${fichas.length ? `<ul class="lista-perfil">${fichas.slice(0, 5).map((f) => `
              <li><a href="ficha.html?id=${esc(f.id)}">${esc(f.nome || 'Sem nome')}</a><small>nível ${esc(f.nivel || 1)}</small></li>`).join('')}</ul>`
    : '<p class="vazio">Nenhuma ficha ainda. <a href="fichas.html">Criar a primeira</a>.</p>'}
          </section>
          <section class="cartao">
            <div class="titulo-secao"><h2>🎲 Minhas campanhas</h2><a class="botao-sec botao-pequeno" href="campanhas.html">Ver todas</a></div>
            <div id="minhas-campanhas"><p class="carregando">Carregando…</p></div>
          </section>
        </div>
      </div>
    </div>

    <div role="tabpanel" id="painel-configuracoes" aria-labelledby="aba-configuracoes" ${aba === 'configuracoes' ? '' : 'hidden'}>
      ${recuperando ? '<p class="aviso">🔑 Você entrou pelo link de recuperação. Crie sua senha nova abaixo.</p>' : ''}
      <div class="grade-2">
        <section class="cartao form-conta">
          <form id="form-senha" class="form-conta">
            <h2 class="subtitulo">🔑 ${temSenha && !recuperando ? 'Trocar senha' : 'Definir uma senha'}</h2>
            <p class="pequeno">Com senha, nos outros aparelhos você entra com e-mail + senha, sem esperar link.</p>
            <div class="campo"><label for="nova-senha">Nova senha</label>
              <input id="nova-senha" type="password" minlength="8" required autocomplete="new-password" placeholder="Pelo menos 8 caracteres"></div>
            <button class="botao-sec" type="submit">Salvar senha</button>
            <span class="status" id="msg-senha" aria-live="polite"></span>
          </form>
          <h3 class="gu-sub">Sessão</h3>
          <p class="pequeno">Conectado como <strong>${esc(u.email)}</strong>. Neste aparelho você continua logado(a) até tocar em “Sair”.</p>
          <button type="button" class="botao-sec perigo" id="sair">Sair desta conta</button>
        </section>
        <section class="cartao form-conta">
          <h2 class="subtitulo">☁ Fichas na nuvem</h2>
          <div class="placar-nuvem">
            <div><strong id="n-local">${fichas.length}</strong><span>neste aparelho</span></div>
            <div><strong id="n-nuvem">…</strong><span>na nuvem</span></div>
          </div>
          <button type="button" class="botao" id="sincronizar">Sincronizar agora</button>
          <p class="status" id="msg-sinc" aria-live="polite"></p>
          <ul class="falhas-sinc" id="falhas-sinc" hidden></ul>
          <p class="pequeno">As fichas funcionam sem internet. Logado(a), cada alteração sobe sozinha em 2 segundos e,
          ao abrir o site em outro aparelho, as versões mais novas descem. Se a mesma ficha for editada em dois aparelhos
          ao mesmo tempo, vale a alteração mais recente.</p>
        </section>
      </div>
    </div>`;

  // Abas: trocam o painel e o endereço (#perfil / #configuracoes), sem recarregar
  const mostrarAba = (id) => {
    for (const b of area.querySelectorAll('[role="tab"]')) b.setAttribute('aria-selected', String(b.dataset.aba === id));
    for (const k of Object.keys(ABAS_LOGADO)) $(`#painel-${k}`).hidden = k !== id;
    if (location.hash !== `#${id}`) history.replaceState(null, '', `#${id}`);
  };
  area.querySelector('[role="tablist"]').addEventListener('click', (e) => {
    const b = e.target.closest('[role="tab"]');
    if (b) mostrarAba(b.dataset.aba);
  });
  window.onhashchange = () => mostrarAba(abaDoEndereco());   // o menu do topo leva a #perfil ou #configuracoes

  const mostrarCampanhas = async () => {
    const alvo = $('#minhas-campanhas');
    try {
      const lista = await listarCampanhasNuvem();
      alvo.innerHTML = lista.length ? `<ul class="lista-perfil">${lista.slice(0, 6).map((c) => {
        const eu = c.membros?.find((m) => m.usuario_id === u.id);
        const papel = eu?.papel === 'mestre' ? '👑 mestre' : `jogador${eu?.personagem_nome ? ` · ${esc(eu.personagem_nome)}` : ''}`;
        return `<li data-tema="${TEMA_CSS[c.pacote] || ''}"><a href="campanhas.html?c=${esc(c.id)}">${esc(c.nome)}</a><small>${papel}</small></li>`;
      }).join('')}</ul>` : '<p class="vazio">Nenhuma ainda. <a href="campanhas.html">Criar ou entrar com código</a>.</p>';
    } catch (e) { alvo.innerHTML = `<p class="pequeno">${esc(e.message)}</p>`; }
  };

  const atualizarPlacar = async () => {
    $('#n-local').textContent = listarFichas().length;
    try { $('#n-nuvem').textContent = (await listarFichasNuvem((await usuarioAtual())?.id)).length; } catch { $('#n-nuvem').textContent = '?'; }
  };
  const sincronizar = async () => {
    const msg = $('#msg-sinc');
    const lista = $('#falhas-sinc');
    await comBotao($('#sincronizar'), msg, async () => {
      const r = await sincronizarAgora();
      msg.textContent = `✓ ${hora()}: ${r.enviadas} enviada(s), ${r.baixadas} recebida(s)${r.ignoradas ? ` · ${r.ignoradas} muito antiga(s) ficam só aqui` : ''}.`;
      lista.hidden = !r.falhas.length;
      lista.innerHTML = r.falhas.map((f) => `<li><b>${esc(f.nome)}</b>: ${esc(f.erro)}</li>`).join('');
      if (r.falhas.length) { msg.dataset.tipo = 'erro'; msg.textContent += ` ${r.falhas.length} não subiram:`; }
    });
    await atualizarPlacar();
  };

  $('#form-perfil').addEventListener('submit', (e) => {
    e.preventDefault();
    comBotao(e.submitter, $('#msg-perfil'), async () => {
      const novo = $('#apelido').value.trim();
      await salvarPerfil({ apelido: novo });
      $('#msg-perfil').textContent = '✓ Salvo';
      $('#nome-perfil').textContent = novo || 'Sem apelido';
      lembrarApelido(novo);
    });
  });
  $('#form-senha').addEventListener('submit', (e) => {
    e.preventDefault();
    comBotao(e.submitter, $('#msg-senha'), async () => {
      await definirSenha($('#nova-senha').value);
      $('#nova-senha').value = '';
      $('#msg-senha').textContent = '✓ Senha salva. Nos outros aparelhos, use “Entrar” com e-mail e senha.';
    });
  });
  $('#sincronizar').addEventListener('click', sincronizar);
  $('#sair').addEventListener('click', async () => {
    if (!confirm('Sair da conta? As fichas continuam neste aparelho.')) return;
    await sair();
    location.href = 'conta.html';
  });
  if (recuperando) $('#nova-senha').focus();
  // Assim que entra, já sincroniza; depois mostra as campanhas (a sincronia atualiza a cópia delas)
  await sincronizar();
  await mostrarCampanhas();
}

let recuperando = false;
async function mostrarLogado() {
  const u = await usuarioAtual();
  if (u) await telaLogado(u, { recuperando });
}

async function iniciar() {
  recuperando = /type=recovery/.test(location.hash);
  try {
    aoMudarConta((u, evento) => {
      if (evento === 'PASSWORD_RECOVERY') { recuperando = true; if (u) telaLogado(u, { recuperando }); }
    });
    await iniciarSincronia({ forcar: true });
    const u = await usuarioAtual();
    // Limpa o #access_token da barra de endereço depois do login
    if (/access_token|type=/.test(location.hash)) history.replaceState(null, '', location.pathname + (recuperando ? '#configuracoes' : ''));
    if (u) await telaLogado(u, { recuperando }); else await telaVisitante();
  } catch (e) {
    await telaVisitante('entrar', e.message);
  }
}
iniciar();
