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
export async function criarCampanha({ id, nome, pacote, descricao = '', config = {}, pacto = null }) {
  const c = await cliente();
  const novo = id || novoId();
  const linha = { id: novo, nome, pacote, descricao, config };
  if (pacto) linha.pacto = pacto;   // migração 005
  const { error } = await c.from('campanhas').insert(linha);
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
  // As imagens dos mapas ficam no Storage, fora do banco: apaga a pasta da campanha antes
  try {
    const { data } = await c.storage.from('mapas').list(id, { limit: 1000 });
    if (data?.length) await c.storage.from('mapas').remove(data.map((a) => `${id}/${a.name}`));
  } catch { /* sem a migração 004 não há pasta: segue */ }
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

/** Entrar exige dizer QUAL versão do pacto a pessoa leu e aceitou (migração 005). */
export async function entrarNaCampanha(codigo, pactoLido) {
  const c = await cliente();
  const { data, error } = await c.rpc('entrar_na_campanha', { codigo, pacto_lido: pactoLido });
  falhou(error);
  return data;
}

// ---------- membros ----------
export async function listarMembros(campanhaId) {
  const c = await cliente();
  const { data, error } = await c.from('membros')
    .select('*, perfis(apelido, avatar_url)')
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

/** Várias fichas de uma vez (a aba Personagens do mestre). O banco só devolve as que ele pode ver. */
export async function obterFichasNuvem(ids) {
  if (!ids.length) return [];
  const c = await cliente();
  const { data, error } = await c.from('fichas').select('id, nome, dados, atualizada_em').in('id', ids);
  falhou(error);
  return data || [];
}

/**
 * Liga a ficha à campanha pela função do banco entregar_ficha (que confere
 * o limite de fichas liberadas) e entrega um cartão na minha mesa.
 * Devolve os dados novos da ficha, para a cópia do aparelho ficar igual.
 */
export async function vincularFicha({ campanhaId, ficha, canalMesaId, resumo, tirar = null }) {
  const dados = await entregarFicha(campanhaId, ficha.id, tirar);
  if (canalMesaId) {
    await enviarMensagem(canalMesaId, `Entregou a ficha de ${dados.nome || 'um personagem'}.`, {
      tipo: 'ficha', dados: { fichaId: ficha.id, ...resumo, atributos: undefined },
    }).catch(() => {});
  }
  return dados;
}

// ---------- Pacto e fichas por jogador (migração 005) ----------
const rpc = async (nome, args) => {
  const c = await cliente();
  const { data, error } = await c.rpc(nome, args);
  falhou(error);
  return data;
};
export const aceitarPacto = (campanhaId, versao) => rpc('aceitar_pacto', { campanha: campanhaId, versao });
export const atualizarPacto = (campanhaId, pacto) => atualizarCampanha(campanhaId, { pacto });
/** Entrega (e, se `tirar`, tira outra ficha para abrir vaga). Devolve os dados novos da ficha. */
export const entregarFicha = (campanhaId, fichaId, tirar = null) =>
  rpc('entregar_ficha', { campanha: campanhaId, ficha: fichaId, tirar });
export const escolherPersonagem = (campanhaId, fichaId) => rpc('escolher_personagem', { campanha: campanhaId, ficha: fichaId });
export const pedirFichaExtra = (campanhaId, motivo) => rpc('pedir_ficha_extra', { campanha: campanhaId, motivo });
export const responderPedido = (pedidoId, aceitar) => rpc('responder_pedido_ficha', { pedido: pedidoId, aceitar });
export const definirFichasLiberadas = (campanhaId, jogadorId, quantas) =>
  rpc('definir_fichas_liberadas', { campanha: campanhaId, jogador: jogadorId, quantas });

/** Fichas ligadas à campanha. O mestre recebe as de todos; o jogador, só as dele (o banco filtra). */
export async function fichasDaCampanha(campanhaId) {
  const c = await cliente();
  const { data, error } = await c.from('fichas').select('id, dono_id, nome, template_id, dados, atualizada_em')
    .eq('campanha_id', campanhaId).order('criada_em');
  falhou(error);
  return data || [];
}

export async function listarPedidos(campanhaId) {
  const c = await cliente();
  const { data, error } = await c.from('pedidos_ficha').select('*').eq('campanha_id', campanhaId)
    .order('criado_em', { ascending: false }).limit(50);
  falhou(error);
  return data || [];
}

export async function listarAlteracoes(campanhaId, limite = 60) {
  const c = await cliente();
  const { data, error } = await c.from('alteracoes_ficha').select('*').eq('campanha_id', campanhaId)
    .order('id', { ascending: false }).limit(limite);
  falhou(error);
  return data || [];
}

/** O mestre grava a ficha de um jogador. O banco confere se o pacto deixa (gatilho da 005). */
export async function salvarFichaComoMestre(fichaId, dados) {
  const c = await cliente();
  const { data, error } = await c.from('fichas').update({ dados, atualizada_em: dados.atualizadaEm })
    .eq('id', fichaId).select('id');
  falhou(error);
  if (!data?.length) throw new Error('O banco não deixou salvar (a ficha saiu da campanha?).');
}

// ---------- Sessões, registros, rolagens e diário (migração 006) ----------
export async function listarSessoes(campanhaId) {
  const c = await cliente();
  const { data, error } = await c.from('sessoes').select('*').eq('campanha_id', campanhaId).order('numero', { ascending: false });
  falhou(error);
  return data || [];
}
export async function criarSessao(campanhaId, { titulo = '', data_marcada = null } = {}) {
  const c = await cliente();
  const { error } = await c.from('sessoes').insert({ campanha_id: campanhaId, titulo, data_marcada: data_marcada || null });
  falhou(error);
}
export async function atualizarSessao(id, mudancas) {
  const c = await cliente();
  const { error } = await c.from('sessoes').update(mudancas).eq('id', id);
  falhou(error);
}
export async function apagarSessao(id) {
  const c = await cliente();
  const { error } = await c.from('sessoes').delete().eq('id', id);
  falhou(error);
}
export const comecarSessao = (id) => rpc('comecar_sessao', { sessao: id });
export const encerrarSessao = (id, resumo) => rpc('encerrar_sessao', { sessao: id, resumo_final: resumo ?? null });

export async function listarRegistros(sessaoId) {
  const c = await cliente();
  const { data, error } = await c.from('registros').select('*').eq('sessao_id', sessaoId).order('id');
  falhou(error);
  return data || [];
}
export async function escreverMomento(campanhaId, sessaoId, texto, visivel = true) {
  const c = await cliente();
  const { data: { user } } = await c.auth.getUser();
  const { error } = await c.from('registros').insert({ campanha_id: campanhaId, sessao_id: sessaoId, aba: 'momentos', texto, visivel, autor_id: user?.id });
  falhou(error);
}
export async function mostrarRegistro(id, visivel) {
  const c = await cliente();
  const { error } = await c.from('registros').update({ visivel }).eq('id', id);
  falhou(error);
}
export async function apagarRegistro(id) {
  const c = await cliente();
  const { error } = await c.from('registros').delete().eq('id', id);
  falhou(error);
}

/** Rolagens que eu posso ver (o banco filtra: secretas do mestre ficam com ele até revelar). */
export async function listarRolagens(campanhaId, { sessaoId, fichaId, autorId, limite = 40 } = {}) {
  const c = await cliente();
  let q = c.from('rolagens').select('*').eq('campanha_id', campanhaId);
  if (sessaoId) q = q.eq('sessao_id', sessaoId);
  if (fichaId) q = q.eq('ficha_id', fichaId);
  if (autorId) q = q.eq('autor_id', autorId);
  const { data, error } = await q.order('id', { ascending: false }).limit(limite);
  falhou(error);
  return data || [];
}
/** Quem rola é o banco. paraMesa=false: só para mim (gravada só se eu escolhi guardar). */
export const rolar = (campanhaId, expressao, { rotulo = '', fichaId = null, paraMesa = true, secreta = false } = {}) =>
  rpc('rolar', { campanha: campanhaId, expressao, rotulo, ficha: fichaId, para_mesa: paraMesa, secreta });
export const revelarRolagem = (id) => rpc('revelar_rolagem', { rolagem: id });

export async function definirGuardarRolagens(campanhaId, meuId, guardar) {
  const c = await cliente();
  const { error } = await c.from('membros').update({ guardar_rolagens: guardar }).eq('campanha_id', campanhaId).eq('usuario_id', meuId);
  falhou(error);
}

export async function listarDiario(campanhaId, fichaId) {
  const c = await cliente();
  const { data, error } = await c.from('diario_personagem').select('*').eq('campanha_id', campanhaId).eq('ficha_id', fichaId)
    .order('id', { ascending: false }).limit(200);
  falhou(error);
  return data || [];
}
export async function escreverNoDiario(campanhaId, fichaId, texto) {
  const c = await cliente();
  const { error } = await c.from('diario_personagem').insert({ campanha_id: campanhaId, ficha_id: fichaId, texto });
  falhou(error);
}
export async function apagarDoDiario(id) {
  const c = await cliente();
  const { error } = await c.from('diario_personagem').delete().eq('id', id);
  falhou(error);
}

export async function sessoesDosMapas(campanhaId) {
  const c = await cliente();
  const { data, error } = await c.from('mapas_sessoes').select('mapa_id, sessao_id, sessoes!inner(campanha_id)').eq('sessoes.campanha_id', campanhaId);
  falhou(error);
  return data || [];
}
export async function ligarMapaSessao(mapaId, sessaoId, ligar) {
  const c = await cliente();
  const { error } = ligar
    ? await c.from('mapas_sessoes').upsert({ mapa_id: mapaId, sessao_id: sessaoId }, { ignoreDuplicates: true })
    : await c.from('mapas_sessoes').delete().eq('mapa_id', mapaId).eq('sessao_id', sessaoId);
  falhou(error);
}

/** Novidades de sessões e rolagens em tempo real (a tela também busca de tempos em tempos). */
export async function ouvirSessoes(campanhaId, aoMudar) {
  const c = await cliente();
  const canal = c.channel(`sessoes:${campanhaId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sessoes', filter: `campanha_id=eq.${campanhaId}` }, () => aoMudar('sessoes'))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'registros', filter: `campanha_id=eq.${campanhaId}` }, () => aoMudar('registros'))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rolagens', filter: `campanha_id=eq.${campanhaId}` }, () => aoMudar('rolagens'))
    .subscribe();
  return () => c.removeChannel(canal);
}

// ---------- Mesa de Batalha: mapas (migração 004) ----------
// O mestre recebe todos os mapas; o jogador, só o que está na mesa (o banco filtra).
export async function listarMapas(campanhaId) {
  const c = await cliente();
  const { data, error } = await c.from('mapas').select('*').eq('campanha_id', campanhaId).order('criado_em');
  falhou(error);
  return data || [];
}

/**
 * Cria o mapa: primeiro sobe a IMAGEM (JPEG já preparado por mesa/imagem.js)
 * para o Storage, em <campanha>/<mapa>.jpg; depois nasce a linha do mapa.
 * Se a linha falhar, apaga a imagem para não sobrar arquivo órfão.
 */
export async function criarMapa(campanhaId, { nome, blob, largura, altura, sessaoId = null }) {
  const c = await cliente();
  const id = novoId();
  const imagem_path = `${campanhaId}/${id}.jpg`;
  const envio = await c.storage.from('mapas').upload(imagem_path, blob, { contentType: 'image/jpeg', upsert: false });
  falhou(envio.error);
  const { error } = await c.from('mapas').insert({ id, campanha_id: campanhaId, nome, imagem_path, largura, altura });
  if (error) { await c.storage.from('mapas').remove([imagem_path]); falhou(error); }
  if (sessaoId) await ligarMapaSessao(id, sessaoId, true).catch(() => {});   // sem a 006: o mapa fica só na campanha
  return id;
}

// Endereços temporários (assinados) das imagens: valem 1 hora; guardamos
// por 50 min para não baixar a mesma imagem de novo a cada atualização.
const enderecos = new Map();
export async function urlDaImagem(caminho) {
  const guardado = enderecos.get(caminho);
  if (guardado && Date.now() - guardado.quando < 50 * 60 * 1000) return guardado.url;
  const c = await cliente();
  const { data, error } = await c.storage.from('mapas').createSignedUrl(caminho, 3600);
  falhou(error);
  enderecos.set(caminho, { url: data.signedUrl, quando: Date.now() });
  return data.signedUrl;
}

export async function atualizarMapa(id, mudancas) {
  const c = await cliente();
  const { error } = await c.from('mapas').update(mudancas).eq('id', id);
  falhou(error);
}

/** Apaga o mapa e a imagem dele (a linha primeiro: sem ela, ninguém mais vê o arquivo). */
export async function apagarMapa(mapa) {
  const c = await cliente();
  const { error } = await c.from('mapas').delete().eq('id', mapa.id);
  falhou(error);
  await c.storage.from('mapas').remove([mapa.imagem_path]);
  enderecos.delete(mapa.imagem_path);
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
export async function ouvirMesa(campanhaId, aoMudar, aoEstadoDoMestre = () => {}) {
  const c = await cliente();
  const canal = c.channel(`mesa:${campanhaId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'mapas', filter: `campanha_id=eq.${campanhaId}` }, () => aoMudar())
    .on('broadcast', { event: 'mapas' }, () => aoMudar())
    // "O mestre está preparando o mapa…": aviso passageiro, não fica gravado
    .on('broadcast', { event: 'estado-do-mestre' }, (m) => aoEstadoDoMestre(m.payload || {}))
    .subscribe();
  return {
    sair: () => c.removeChannel(canal),
    avisar: () => canal.send({ type: 'broadcast', event: 'mapas', payload: {} }),
    contarEstado: (estado) => canal.send({ type: 'broadcast', event: 'estado-do-mestre', payload: estado }),
  };
}

// ---------- Oficina do Mestre (migração 007) ----------
// Tudo aqui é só do mestre: o banco não entrega nada disto aos jogadores.
export async function listarConteudos(campanhaId) {
  const c = await cliente();
  const { data, error } = await c.from('conteudos').select('*').eq('campanha_id', campanhaId).order('nome');
  falhou(error);
  return data || [];
}
export async function criarConteudo(campanhaId, { tipo, nome, icone = '', descricao = '', dados = {} }) {
  const c = await cliente();
  const id = novoId();
  const { error } = await c.from('conteudos').insert({ id, campanha_id: campanhaId, tipo, nome, icone, descricao, dados });
  falhou(error);
  return id;
}
export async function atualizarConteudo(id, mudancas) {
  const c = await cliente();
  const { error } = await c.from('conteudos').update(mudancas).eq('id', id);
  falhou(error);
}
export async function apagarConteudo(id) {
  const c = await cliente();
  const { error } = await c.from('conteudos').delete().eq('id', id);
  falhou(error);
}

/** Cenas da sessão, em ordem, com a lista do que está ligado a cada uma. */
export async function listarCenas(sessaoId) {
  const c = await cliente();
  const { data, error } = await c.from('cenas').select('*, cenas_conteudos(conteudo_id)').eq('sessao_id', sessaoId).order('ordem');
  falhou(error);
  return (data || []).map(({ cenas_conteudos: ligados, ...cena }) => ({ ...cena, ligados: (ligados || []).map((l) => l.conteudo_id) }));
}
export async function criarCena(campanhaId, sessaoId, { titulo, icone = '', descricao = '' }) {
  const c = await cliente();
  const id = novoId();
  const { error } = await c.from('cenas').insert({ id, campanha_id: campanhaId, sessao_id: sessaoId, titulo, icone, descricao });
  falhou(error);
  return id;
}
export async function atualizarCena(id, mudancas) {
  const c = await cliente();
  const { error } = await c.from('cenas').update(mudancas).eq('id', id);
  falhou(error);
}
export async function apagarCena(id) {
  const c = await cliente();
  const { error } = await c.from('cenas').delete().eq('id', id);
  falhou(error);
}
export async function ligarNaCena(cenaId, conteudoId, ligar) {
  const c = await cliente();
  const { error } = ligar
    ? await c.from('cenas_conteudos').upsert({ cena_id: cenaId, conteudo_id: conteudoId }, { ignoreDuplicates: true })
    : await c.from('cenas_conteudos').delete().eq('cena_id', cenaId).eq('conteudo_id', conteudoId);
  falhou(error);
}

export async function lerNotaDoMestre(sessaoId) {
  const c = await cliente();
  const { data, error } = await c.from('notas_mestre').select('texto').eq('sessao_id', sessaoId).maybeSingle();
  falhou(error);
  return data?.texto || '';
}
export async function salvarNotaDoMestre(campanhaId, sessaoId, texto) {
  const c = await cliente();
  const { error } = await c.from('notas_mestre').upsert({ sessao_id: sessaoId, campanha_id: campanhaId, texto });
  falhou(error);
}

export const mostrarCena = (id) => rpc('mostrar_cena', { cena: id });
export const cenaAtual = (campanhaId) => rpc('cena_atual', { c: campanhaId });
export const lancarNaMesa = (conteudoId) => rpc('lancar_na_mesa', { conteudo: conteudoId });
