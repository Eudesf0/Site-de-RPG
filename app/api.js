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
export async function ouvirSala(campanhaId, eu, { aoChegarMensagem, aoMudarMembros, aoMudarPresenca, aoMudarCampanha = () => {} }) {
  const c = await cliente();
  const canal = c.channel(`sala:${campanhaId}`, { config: { presence: { key: eu.id } } })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensagens' }, (p) => aoChegarMensagem(p.new))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'membros', filter: `campanha_id=eq.${campanhaId}` }, () => aoMudarMembros())
    // O mestre mudou nome, temática ou regras (migração 003)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'campanhas', filter: `id=eq.${campanhaId}` }, (p) => aoMudarCampanha(p.new))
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

// ---------- Mesa de Batalha: mapas (migração 004) ----------
// O mestre recebe todos os mapas; o jogador, só o que está na mesa (o banco filtra).
export async function listarMapas(campanhaId) {
  const c = await cliente();
  const { data, error } = await c.from('mapas').select('*').eq('campanha_id', campanhaId).order('criado_em');
  falhou(error);
  return data || [];
}

/** Cria o mapa (id gerado aqui, como nas campanhas) e devolve o id. */
export async function criarMapa(campanhaId, { nome, imagem_url }) {
  const c = await cliente();
  const id = novoId();
  const { error } = await c.from('mapas').insert({ id, campanha_id: campanhaId, nome, imagem_url });
  falhou(error);
  return id;
}

export async function atualizarMapa(id, mudancas) {
  const c = await cliente();
  const { error } = await c.from('mapas').update(mudancas).eq('id', id);
  falhou(error);
}

export async function apagarMapa(id) {
  const c = await cliente();
  const { error } = await c.from('mapas').delete().eq('id', id);
  falhou(error);
}

/** Põe o mapa na mesa (e tira o anterior) numa ação só do banco. */
export async function porMapaNaMesa(id) {
  const c = await cliente();
  const { error } = await c.rpc('por_mapa_na_mesa', { mapa: id });
  falhou(error);
}

/**
 * Tempo real da Mesa. Duas fontes de aviso:
 *   • postgres_changes: o banco avisa quando um mapa que EU posso ver muda;
 *   • broadcast "mapas": o mestre grita "mudei!" depois de cada mudança —
 *     cobre o caso do mapa SAIR da mesa (aí o jogador já não pode vê-lo,
 *     então o banco não avisaria).
 * Devolve { sair, avisar }.
 */
export async function ouvirMesa(campanhaId, aoMudar) {
  const c = await cliente();
  const canal = c.channel(`mesa:${campanhaId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'mapas', filter: `campanha_id=eq.${campanhaId}` }, () => aoMudar())
    .on('broadcast', { event: 'mapas' }, () => aoMudar())
    .subscribe();
  return {
    sair: () => c.removeChannel(canal),
    avisar: () => canal.send({ type: 'broadcast', event: 'mapas', payload: {} }),
  };
}
