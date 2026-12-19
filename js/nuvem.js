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

import { prepararParaNuvem } from './mesclagem.js';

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
      else { localStorage.removeItem(CHAVE_ATIVA); localStorage.removeItem('toca.apelido'); }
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

/** Avisa mudanças de conta. `evento` inclui PASSWORD_RECOVERY (link de nova senha). */
export async function aoMudarConta(callback) {
  const c = await cliente();
  c.auth.onAuthStateChange((evento, sessao) => callback(sessao?.user || null, evento));
}

const paginaDeVolta = () => `${location.origin}${location.pathname}`;

/** Envia o link mágico. Volta para a página atual depois do clique. */
export async function entrarComEmail(email) {
  const c = await cliente();
  const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: paginaDeVolta() } });
  if (error) throw traduzirErro(error);
}

/** Login do dia a dia: e-mail e senha. A sessão fica guardada no aparelho. */
export async function entrarComSenha(email, senha) {
  const c = await cliente();
  const { error } = await c.auth.signInWithPassword({ email, password: senha });
  if (error) throw traduzirErro(error);
}

/**
 * Cria a conta com senha. Se o Supabase exigir confirmação de e-mail,
 * devolve { confirmar: true } (a pessoa confirma UMA vez e depois só usa a senha).
 */
export async function criarConta(email, senha) {
  const c = await cliente();
  const { data, error } = await c.auth.signUp({ email, password: senha, options: { emailRedirectTo: paginaDeVolta(), data: { tem_senha: true } } });
  if (error) throw traduzirErro(error);
  // E-mail já cadastrado: o Supabase devolve um usuário sem "identities" (por segurança, sem erro)
  if (data.user && data.user.identities?.length === 0) throw new Error('Este e-mail já tem conta. Use “Entrar” — ou “Esqueci a senha”, se a conta foi criada pelo link.');
  return { confirmar: !data.session };
}

/** Manda o link para criar uma senha nova. */
export async function recuperarSenha(email) {
  const c = await cliente();
  const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: paginaDeVolta() });
  if (error) throw traduzirErro(error);
}

/** Define (ou troca) a senha de quem já está logado — inclusive quem entrou pelo link. */
export async function definirSenha(senha) {
  const c = await cliente();
  const { error } = await c.auth.updateUser({ password: senha, data: { tem_senha: true } });
  if (error) throw traduzirErro(error);
}

/** Login com um clique pelo GitHub (precisa ser ativado no painel do Supabase). */
export async function entrarComGitHub() {
  const c = await cliente();
  const { error } = await c.auth.signInWithOAuth({ provider: 'github', options: { redirectTo: paginaDeVolta() } });
  if (error) throw traduzirErro(error);
}

/** Quais formas de login estão ligadas no projeto (lido do próprio Supabase). */
export async function formasDeLogin() {
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_CHAVE_PUBLICA } });
    const j = await r.json();
    return { github: !!j.external?.github, google: !!j.external?.google };
  } catch { return { github: false, google: false }; }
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
const linhaDaFicha = (bruta) => {
  const f = prepararParaNuvem(bruta);
  return {
    id: f.id,
    nome: f.nome.slice(0, 120),
    template_id: f.templateId,
    campanha_id: /^[0-9a-f-]{36}$/i.test(f.campanhaId || '') ? f.campanhaId : null,
    dados: f,
    criada_em: f.criadaEm,
    atualizada_em: f.atualizadaEm,
  };
};

/**
 * Minhas campanhas (como mestre ou jogador), com o apelido do mestre.
 * Quem filtra "só as minhas" é o banco: a regra só mostra campanhas de que sou membro.
 */
export async function listarCampanhasNuvem() {
  const c = await cliente();
  const { data, error } = await c.from('campanhas')
    .select('id, nome, pacote, descricao, config, criada_em, atualizada_em, mestre_id, membros(usuario_id, papel, personagem_nome, perfis(apelido))')
    .order('atualizada_em', { ascending: false });
  if (error) throw traduzirErro(error);
  return data || [];
}

/**
 * Fichas da nuvem que este navegador sincroniza: só as MINHAS.
 * (O mestre também consegue LER as fichas dos jogadores da campanha dele,
 * mas elas não são dele: não podem virar cópia local nem subir de volta.)
 * `alheias` = ids das fichas de outras pessoas que a consulta devolveu.
 */
export async function listarFichasNuvem(meuId) {
  const c = await cliente();
  const { data, error } = await c.from('fichas').select('dados, dono_id');
  if (error) throw traduzirErro(error);
  const minhas = data.filter((l) => !meuId || l.dono_id === meuId).map((l) => l.dados);
  const alheias = data.filter((l) => meuId && l.dono_id !== meuId).map((l) => l.dados?.id).filter(Boolean);
  return Object.assign(minhas, { alheias });
}

export async function enviarFichas(fichas) {
  if (!fichas.length) return;
  const c = await cliente();
  // defaultToNull: false → campo ausente usa o PADRÃO da coluna (ex.: dono_id = auth.uid())
  const { error } = await c.from('fichas').upsert(fichas.map(linhaDaFicha), { defaultToNull: false });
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
export function traduzirErro(e) {
  const m = String(e?.message || e);
  if (/rate limit|too many|seconds/i.test(m)) return new Error('Muitos pedidos seguidos. Espere um pouco e tente de novo (o e-mail grátis do Supabase tem limite por hora).');
  if (/invalid.*email|email.*invalid/i.test(m)) return new Error('Esse e-mail não parece válido.');
  if (/bucket not found/i.test(m) || (/mapas|por_mapa_na_mesa/i.test(m) && /schema cache|does not exist|could not find|PGRST20[25]/i.test(m))) {
    return new Error('A Mesa de Batalha ainda não foi preparada no banco (falta rodar o SQL da migração 004).');
  }
  if (/conteudos|cenas|notas_mestre|mostrar_cena|cena_atual|lancar_na_mesa/i.test(m) && /schema cache|does not exist|could not find|PGRST20[025]/i.test(m)) {
    return new Error('Falta rodar no Supabase o SQL da migração 007 (Oficina do Mestre).');
  }
  if (/sessoes|registros|rolagens|diario_personagem|mapas_sessoes|comecar_sessao|encerrar_sessao|revelar_rolagem|guardar_rolagens|rolar/i.test(m) && /schema cache|does not exist|could not find|PGRST20[025]/i.test(m)) {
    return new Error('Falta rodar no Supabase o SQL da migração 006 (sessões, diário e rolagens).');
  }
  if (/pacto|pedidos_ficha|alteracoes_ficha|entregar_ficha|aceitar_pacto|escolher_personagem|pedir_ficha_extra|responder_pedido_ficha|definir_fichas_liberadas|pacto_lido/i.test(m) && /schema cache|does not exist|could not find|PGRST20[025]/i.test(m)) {
    return new Error('Falta rodar no Supabase o SQL da migração 005 (pacto da campanha e fichas por jogador).');
  }
  if (/campanhas|membros|canais|mensagens|entrar_na_campanha|ver_convite|abrir_privado|novo_convite/i.test(m) && /schema cache|does not exist|could not find|PGRST20[25]/i.test(m)) {
    return new Error('A Sala ainda não foi preparada no banco (falta rodar o SQL da migração 002).');
  }
  if (/schema cache|does not exist|PGRST205/i.test(m)) return new Error('O banco ainda não foi preparado (falta rodar o SQL da migração 001).');
  if (/mime type|invalid_mime/i.test(m)) return new Error('Por enquanto só aceitamos imagens JPEG (.jpg ou .jpeg).');
  if (/exceeded the maximum allowed size|payload too large|entity too large/i.test(m)) return new Error('A imagem passou do limite de 3 MB.');
  if (/largura|altura|mapas_check/i.test(m) && /check constraint/i.test(m)) return new Error('O tamanho da imagem está fora do limite (de 900 × 700 até 1920 × 1080).');
  if (/invalid login credentials/i.test(m)) return new Error('E-mail ou senha incorretos. Se a conta foi criada pelo link, use “Esqueci a senha” para criar uma.');
  if (/email not confirmed/i.test(m)) return new Error('Falta confirmar o e-mail: abra o link que enviamos no cadastro.');
  if (/already registered|already been registered/i.test(m)) return new Error('Este e-mail já tem conta. Use “Entrar”.');
  if (/password.*(at least|characters|weak)/i.test(m)) return new Error('Senha fraca: use pelo menos 8 caracteres, misturando letras e números.');
  if (/provider is not enabled|unsupported provider/i.test(m)) return new Error('O login pelo GitHub ainda não foi ativado no Supabase.');
  if (/same.*password|different from the old/i.test(m)) return new Error('A nova senha precisa ser diferente da atual.');
  if (/not-null|null value/i.test(m)) return new Error(`O banco recusou uma ficha incompleta (${m}).`);
  if (/row-level security|permission denied/i.test(m)) return new Error('O banco recusou por permissão. Saia e entre de novo na conta.');
  if (/fetch|network/i.test(m)) return new Error('Sem conexão com a nuvem agora. Suas fichas continuam salvas neste navegador.');
  return new Error(m);
}
