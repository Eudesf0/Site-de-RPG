// =====================================================================
// nuvem.js — Conversa com o Supabase (login, perfil e fichas).
//
// ESTUDO APLICADO / REALIDADE TÉCNICA:
// • A URL e a chave abaixo são PÚBLICAS de propósito (publishable key).
//   Quem protege os dados são as regras RLS do banco
//   (supabase/migrations/001_perfis_e_fichas.sql): cada pessoa só lê e
//   escreve as próprias linhas. NUNCA coloque a "secret key" aqui.
// • A biblioteca oficial (supabase-js, licença MIT) fica copiada em
//   js/vendor/ — o site não depende de CDN de terceiros. Ela só é
//   carregada quando precisa (import dinâmico de <script>), para quem
//   não usa conta não pagar os ~220 KB.
// • Login por "link mágico": a pessoa digita o e-mail, recebe um link,
//   clica e volta logada. Sem senha para esquecer ou vazar.
// =====================================================================

export const SUPABASE_URL = 'https://wcrtufljrvotoonftmfk.supabase.co';
export const SUPABASE_CHAVE_PUBLICA = 'sb_publishable_VB0_iSjgdURmUVZ3_iRTUQ_YIJUEnnQ';
const BIBLIOTECA = new URL('./vendor/supabase-2.120.1.js', import.meta.url).href;

/** Marca local: "esta pessoa já entrou neste navegador" (evita carregar a biblioteca à toa). */
const CHAVE_ATIVA = 'toca.nuvem.ativa';
export const nuvemAtiva = () => localStorage.getItem(CHAVE_ATIVA) === '1';

let clientePromessa = null;

function carregarBiblioteca() {
  if (window.supabase?.createClient) return Promise.resolve();
  return new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = BIBLIOTECA;
    s.onload = ok;
    s.onerror = () => erro(new Error('Não consegui carregar a biblioteca da nuvem.'));
    document.head.append(s);
  });
}

/** Cliente único do Supabase (criado na primeira vez que alguém pede). */
export function cliente() {
  clientePromessa ||= carregarBiblioteca().then(() => {
    const c = window.supabase.createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    c.auth.onAuthStateChange((_evento, sessao) => {
      if (sessao) localStorage.setItem(CHAVE_ATIVA, '1');
      else localStorage.removeItem(CHAVE_ATIVA);
    });
    return c;
  });
  return clientePromessa;
}

// ---------------------------------------------------------------------
// Conta
// ---------------------------------------------------------------------
export async function usuarioAtual() {
  const c = await cliente();
  const { data } = await c.auth.getSession();
  return data.session?.user || null;
}

export async function aoMudarConta(callback) {
  const c = await cliente();
  c.auth.onAuthStateChange((_evento, sessao) => callback(sessao?.user || null));
}

/** Envia o link mágico. Volta para a página atual depois do clique. */
export async function entrarComEmail(email) {
  const c = await cliente();
  const volta = `${location.origin}${location.pathname}`;
  const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: volta } });
  if (error) throw traduzirErro(error);
}

export async function sair() {
  const c = await cliente();
  await c.auth.signOut();
  localStorage.removeItem(CHAVE_ATIVA);
}

export async function obterPerfil() {
  const c = await cliente();
  const u = await usuarioAtual();
  if (!u) return null;
  const { data, error } = await c.from('perfis').select('id, apelido, avatar_url').eq('id', u.id).maybeSingle();
  if (error) throw traduzirErro(error);
  return data;
}

export async function salvarPerfil({ apelido }) {
  const c = await cliente();
  const u = await usuarioAtual();
  const { error } = await c.from('perfis')
    .update({ apelido: String(apelido).slice(0, 40), atualizado_em: new Date().toISOString() })
    .eq('id', u.id);
  if (error) throw traduzirErro(error);
}

// ---------------------------------------------------------------------
// Fichas
// ---------------------------------------------------------------------
const linhaDaFicha = (f) => ({
  id: f.id,
  nome: String(f.nome || '').slice(0, 120),
  template_id: f.templateId,
  campanha_id: /^[0-9a-f-]{36}$/i.test(f.campanhaId || '') ? f.campanhaId : null,
  dados: f,
  criada_em: f.criadaEm,
  atualizada_em: f.atualizadaEm,
});

export async function listarFichasNuvem() {
  const c = await cliente();
  const { data, error } = await c.from('fichas').select('dados');
  if (error) throw traduzirErro(error);
  return data.map((l) => l.dados);
}

export async function enviarFichas(fichas) {
  if (!fichas.length) return;
  const c = await cliente();
  const { error } = await c.from('fichas').upsert(fichas.map(linhaDaFicha));
  if (error) throw traduzirErro(error);
}

export async function apagarFichasNuvem(ids) {
  if (!ids.length) return;
  const c = await cliente();
  const { error } = await c.from('fichas').delete().in('id', ids);
  if (error) throw traduzirErro(error);
}

// ---------------------------------------------------------------------
// Mensagens de erro em português (as do servidor vêm em inglês)
// ---------------------------------------------------------------------
function traduzirErro(e) {
  const m = String(e?.message || e);
  if (/rate limit|too many|seconds/i.test(m)) return new Error('Muitos pedidos seguidos. Espere um pouco e tente de novo (o e-mail grátis do Supabase tem limite por hora).');
  if (/invalid.*email|email.*invalid/i.test(m)) return new Error('Esse e-mail não parece válido.');
  if (/schema cache|does not exist|PGRST205/i.test(m)) return new Error('O banco ainda não foi preparado (falta rodar o SQL da migração 001).');
  if (/fetch|network/i.test(m)) return new Error('Sem conexão com a nuvem agora. Suas fichas continuam salvas neste navegador.');
  return new Error(m);
}
