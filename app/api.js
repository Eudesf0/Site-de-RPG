// =====================================================================
// api.js — Tudo o que a Sala pede ao Supabase.
//
// ESTUDO APLICADO: reaproveita o MESMO cliente das outras páginas
// (js/nuvem.js), então quem já entrou na conta já está logado aqui.
// Quem decide o que cada um pode ver são as regras do banco
// (supabase/migrations/002_sala_da_campanha.sql) — esta camada só pede.
// =====================================================================
import { cliente, traduzirErro } from '../js/nuvem.js';

const falhou = (error) => { if (error) throw traduzirErro(error); };
const novoId = () => crypto.randomUUID();

// ---------- campanhas ----------
export async function minhasCampanhas(meuId) {
  const c = await cliente();
  const { data, error } = await c.from('campanhas')
    .select('id, nome, pacote, descricao, mestre_id, atualizada_em, membros(usuario_id, papel, personagem_nome)')
    .order('atualizada_em', { ascending: false });
  falhou(error);
  return (data || []).map((k) => ({
    ...k,
    meuPapel: k.membros.find((m) => m.usuario_id === meuId)?.papel || 'jogador',
    total: k.membros.length,
  }));
}

/**
 * Cria a campanha. O id nasce AQUI e não pedimos a linha de volta: o banco
 * só torna o criador membro depois do insert (ver lição no teste 10).
 * Se vier de uma campanha da página Campanhas, usa o MESMO id dela.
 */
export async function criarCampanha({ id, nome, pacote, descricao = '', config = {} }) {
  const c = await cliente();
  const novo = id || novoId();
  const { error } = await c.from('campanhas').insert({ id: novo, nome, pacote, descricao, config });
  falhou(error);
  return novo;
}

export async function obterCampanha(id) {
  const c = await cliente();
  const { data, error } = await c.from('campanhas').select('*').eq('id', id).maybeSingle();
  falhou(error);
  return data;
}

export async function atualizarCampanha(id, mudancas) {
  const c = await cliente();
  const { error } = await c.from('campanhas').update(mudancas).eq('id', id);
  falhou(error);
}

export async function apagarCampanha(id) {
  const c = await cliente();
  const { error } = await c.from('campanhas').delete().eq('id', id);
  falhou(error);
}

export async function novoConvite(campanhaId) {
  const c = await cliente();
  const { data, error } = await c.rpc('novo_convite', { campanha: campanhaId });
  falhou(error);
  return data;
}

export async function verConvite(codigo) {
  const c = await cliente();
  const { data, error } = await c.rpc('ver_convite', { codigo });
  falhou(error);
  return data?.[0] || null;
}

export async function entrarNaCampanha(codigo) {
  const c = await cliente();
  const { data, error } = await c.rpc('entrar_na_campanha', { codigo });
  falhou(error);
  return data;
}

// ---------- membros ----------
export async function listarMembros(campanhaId) {
  const c = await cliente();
  const { data, error } = await c.from('membros')
    .select('usuario_id, papel, ficha_id, personagem_nome, entrou_em, perfis(apelido, avatar_url)')
    .eq('campanha_id', campanhaId);
  falhou(error);
  return data || [];
}

export async function removerMembro(campanhaId, usuarioId) {
  const c = await cliente();
  const { error } = await c.from('membros').delete().eq('campanha_id', campanhaId).eq('usuario_id', usuarioId);
  falhou(error);
}

// ---------- canais e mensagens ----------
export async function listarCanais(campanhaId) {
  const c = await cliente();
  const { data, error } = await c.from('canais').select('id, tipo, nome, dono_id').eq('campanha_id', campanhaId);
  falhou(error);
  return data || [];
}

export async function abrirPrivado(campanhaId) {
  const c = await cliente();
  const { data, error } = await c.rpc('abrir_privado', { campanha: campanhaId });
  falhou(error);
  return data;
}

export async function listarMensagens(canalId, limite = 80) {
  const c = await cliente();
  const { data, error } = await c.from('mensagens')
    .select('id, canal_id, autor_id, tipo, texto, dados, criada_em')
    .eq('canal_id', canalId).order('id', { ascending: false }).limit(limite);
  falhou(error);
  return (data || []).reverse();
}

export async function enviarMensagem(canalId, texto, { tipo = 'texto', dados = null } = {}) {
  const c = await cliente();
  const { error } = await c.from('mensagens').insert({ canal_id: canalId, texto, tipo, dados });
  falhou(error);
}

/**
 * Tempo real: avisa mensagens novas (de QUALQUER canal que eu posso ver —
 * o próprio Supabase filtra pelas regras) e mudanças de membros.
 * Também conta quem está online ("presença"). Devolve a função de sair.
 */
export async function ouvirSala(campanhaId, eu, { aoChegarMensagem, aoMudarMembros, aoMudarPresenca }) {
  const c = await cliente();
  const canal = c.channel(`sala:${campanhaId}`, { config: { presence: { key: eu.id } } })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensagens' }, (p) => aoChegarMensagem(p.new))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'membros', filter: `campanha_id=eq.${campanhaId}` }, () => aoMudarMembros())
    .on('presence', { event: 'sync' }, () => aoMudarPresenca(Object.keys(canal.presenceState())))
    .subscribe((estado) => {
      if (estado === 'SUBSCRIBED') canal.track({ desde: new Date().toISOString() });
    });
  return () => c.removeChannel(canal);
}

// ---------- fichas ----------
export async function minhasFichasNuvem(meuId) {
  const c = await cliente();
  const { data, error } = await c.from('fichas').select('id, nome, template_id, campanha_id, dados').eq('dono_id', meuId)
    .order('atualizada_em', { ascending: false });
  falhou(error);
  return data || [];
}

/** Ficha de um membro (o mestre pode ler as ligadas à campanha dele). */
export async function obterFichaNuvem(id) {
  const c = await cliente();
  const { data, error } = await c.from('fichas').select('id, nome, dados, atualizada_em').eq('id', id).maybeSingle();
  falhou(error);
  return data;
}

/**
 * Liga a ficha à campanha: marca a ficha (na nuvem), atualiza o meu
 * "membro" (nome do personagem) e entrega um cartão na minha mesa.
 * Devolve a ficha atualizada, para a cópia do aparelho ficar igual.
 */
export async function vincularFicha({ campanhaId, ficha, meuId, canalMesaId, resumo }) {
  const c = await cliente();
  const agora = new Date().toISOString();
  const dados = { ...ficha.dados, campanhaId, atualizadaEm: agora };
  let r = await c.from('fichas').update({ campanha_id: campanhaId, dados, atualizada_em: agora }).eq('id', ficha.id);
  falhou(r.error);
  r = await c.from('membros').update({ ficha_id: ficha.id, personagem_nome: (dados.nome || '').slice(0, 120) })
    .eq('campanha_id', campanhaId).eq('usuario_id', meuId);
  falhou(r.error);
  if (canalMesaId) {
    await enviarMensagem(canalMesaId, `Entregou a ficha de ${dados.nome || 'um personagem'}.`, {
      tipo: 'ficha', dados: { fichaId: ficha.id, ...resumo, atributos: undefined },
    });
  }
  return dados;
}
