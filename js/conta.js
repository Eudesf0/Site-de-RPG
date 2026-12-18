// =====================================================================
// conta.js — Página "Conta" (conta.html): entrar por link mágico,
// editar o apelido, sincronizar as fichas e sair.
// =====================================================================

import { entrarComEmail, sair, usuarioAtual, obterPerfil, salvarPerfil, aoMudarConta } from './nuvem.js';
import { iniciarSincronia, sincronizarAgora } from './sincronia.js';
import { listarFichas } from './armazenamento.js';

const $ = (s) => document.querySelector(s);
const area = $('#area-conta');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function telaEntrar(msg = '') {
  area.innerHTML = `
    <form id="form-entrar" class="cartao form-conta">
      <h2 class="subtitulo">Entrar ou criar conta</h2>
      <p>Digite seu e-mail. Mandamos um <strong>link de acesso</strong>: é só clicar nele, neste mesmo aparelho.
      Não tem senha para decorar. Se for a primeira vez, a conta é criada no clique.</p>
      <div class="campo"><label for="email">E-mail</label>
        <input id="email" type="email" required autocomplete="email" inputmode="email" placeholder="voce@exemplo.com"></div>
      <button class="botao" type="submit">Enviar link de acesso</button>
      <p class="status" id="msg-conta" aria-live="polite">${esc(msg)}</p>
    </form>`;
  $('#form-entrar').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#email').value.trim();
    const botao = e.submitter;
    botao.disabled = true;
    $('#msg-conta').textContent = 'Enviando…';
    try {
      await entrarComEmail(email);
      area.innerHTML = `
        <div class="cartao form-conta">
          <h2 class="subtitulo">📬 Confira seu e-mail</h2>
          <p>Enviamos um link para <strong>${esc(email)}</strong>. Abra o e-mail <strong>neste aparelho</strong> e toque no link
          — você volta para cá já logado(a).</p>
          <p class="pequeno">Não chegou em 1 minuto? Olhe o spam/promoções. O remetente é do Supabase (“Magic Link”).</p>
          <button type="button" class="botao-sec" id="voltar">Usar outro e-mail</button>
        </div>`;
      $('#voltar').addEventListener('click', () => telaEntrar());
    } catch (err) {
      $('#msg-conta').textContent = err.message;
      botao.disabled = false;
    }
  });
}

async function telaLogado(u) {
  let perfil = null;
  let erroPerfil = '';
  try { perfil = await obterPerfil(); } catch (e) { erroPerfil = e.message; }
  const locais = listarFichas();
  area.innerHTML = `
    <div class="grade-2">
      <section class="cartao form-conta">
        <h2 class="subtitulo">Seu perfil</h2>
        <p class="pequeno">Conectado como <strong>${esc(u.email)}</strong></p>
        ${erroPerfil ? `<p class="aviso">${esc(erroPerfil)}</p>` : ''}
        <form id="form-perfil">
          <div class="campo"><label for="apelido">Apelido na mesa</label>
            <input id="apelido" maxlength="40" value="${esc(perfil?.apelido)}" placeholder="Como os outros vão te ver"></div>
          <button class="botao" type="submit" ${perfil ? '' : 'disabled'}>Salvar apelido</button>
          <span class="status" id="msg-perfil" aria-live="polite"></span>
        </form>
        <p class="pequeno">O papel de <b>mestre</b> ou <b>jogador</b> não fica no perfil: ele é definido em cada campanha.</p>
        <button type="button" class="botao-sec perigo" id="sair">Sair desta conta</button>
      </section>
      <section class="cartao form-conta">
        <h2 class="subtitulo">☁ Fichas na nuvem</h2>
        <p>Suas fichas continuam funcionando sem internet. Logado(a), cada alteração também vai para a nuvem
        e aparece nos outros aparelhos em que você entrar.</p>
        <p><strong>${locais.length}</strong> ficha(s) neste navegador.</p>
        <button type="button" class="botao" id="sincronizar">Sincronizar agora</button>
        <p class="status" id="msg-sinc" aria-live="polite"></p>
        <p class="pequeno">Se a mesma ficha for editada em dois aparelhos ao mesmo tempo, vale a alteração mais recente.</p>
      </section>
    </div>`;
  $('#form-perfil').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('#msg-perfil').textContent = 'Salvando…';
    try {
      await salvarPerfil({ apelido: $('#apelido').value.trim() });
      $('#msg-perfil').textContent = '✓ Salvo';
      const link = document.querySelector('nav a[href="conta.html"]');
      if (link && $('#apelido').value.trim()) link.textContent = $('#apelido').value.trim();
    } catch (err) { $('#msg-perfil').textContent = err.message; }
  });
  $('#sincronizar').addEventListener('click', async () => {
    $('#msg-sinc').textContent = 'Sincronizando…';
    try {
      const r = await sincronizarAgora();
      $('#msg-sinc').textContent = `✓ ${r.enviadas} enviada(s), ${r.baixadas} recebida(s)${r.ignoradas ? ` · ${r.ignoradas} antiga(s) ficam só aqui` : ''}.`;
    } catch (err) { $('#msg-sinc').textContent = err.message; }
  });
  $('#sair').addEventListener('click', async () => {
    if (!confirm('Sair da conta? As fichas continuam neste navegador.')) return;
    await sair();
    location.reload();
  });
}

async function iniciar() {
  try {
    await iniciarSincronia({ forcar: true });
    const u = await usuarioAtual();
    // Limpa o #access_token da barra de endereço depois do login
    if (location.hash.includes('access_token')) history.replaceState(null, '', location.pathname);
    if (u) await telaLogado(u); else telaEntrar();
    aoMudarConta((novo) => { if (novo && !area.querySelector('#form-perfil')) telaLogado(novo); });
  } catch (e) {
    telaEntrar(e.message);
  }
}
iniciar();
