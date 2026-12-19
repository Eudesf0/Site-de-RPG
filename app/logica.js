// =====================================================================
// logica.js — Regras da Sala que NÃO dependem de tela nem de servidor.
//
// ESTUDO APLICADO: separar "o que decidir" (aqui, funções puras) de
// "como mostrar" (componentes React) e "onde guardar" (api.js) deixa
// esta parte testável com `npm test`, sem navegador e sem internet.
// =====================================================================

/** Pacote da campanha → tema visual do site (as variáveis CSS). */
export const TEMA_DO_PACOTE = { fantasia: 'fantasia', noir80: 'oitentista', cyber: 'cyberpunk' };
export const NOME_DO_PACOTE = { fantasia: 'Fantasia medieval', noir80: 'Arquivo 1985', cyber: 'Neon 2099' };

export const ABAS = ['sala', 'mesa', 'personagens', 'sessoes', 'npcs', 'regras'];

/** Lê a "rota" do endereço: campanhas.html, ?c=<id>[&aba=regras] ou ?convite=<código>. */
export function lerRota(busca = '') {
  const p = new URLSearchParams(busca);
  const convite = (p.get('convite') || '').trim();
  if (/^[0-9a-z]{4,40}$/i.test(convite)) return { tela: 'convite', codigo: convite };
  const c = p.get('c') || p.get('id') || '';   // ?id= era o endereço antigo da página Campanhas
  const aba = ABAS.includes(p.get('aba')) ? p.get('aba') : 'sala';
  if (/^[0-9a-f-]{36}$/i.test(c)) return { tela: 'campanha', campanhaId: c, aba, canal: p.get('canal') || '' };
  return { tela: 'lista' };
}

export function endereco(rota) {
  if (rota.tela === 'campanha') {
    return `?c=${rota.campanhaId}${rota.aba && rota.aba !== 'sala' ? `&aba=${rota.aba}` : ''}${rota.canal ? `&canal=${rota.canal}` : ''}`;
  }
  if (rota.tela === 'convite') return `?convite=${rota.codigo}`;
  return '?';
}

/** Link de convite completo, a partir da página atual. */
export const linkDeConvite = (origem, caminho, codigo) => `${origem}${caminho}?convite=${codigo}`;

/** Membro como aparece: personagem em destaque, apelido da conta embaixo. */
export function nomeDoMembro(m) {
  const apelido = m?.perfis?.apelido || 'sem apelido';
  const personagem = (m?.personagem_nome || '').trim();
  return {
    principal: personagem || apelido,
    secundario: personagem ? apelido : (m?.papel === 'mestre' ? 'mestre' : 'sem personagem'),
  };
}

/** Mestre primeiro; depois jogadores por nome. */
export function ordenarMembros(lista = []) {
  return [...lista].sort((a, b) => {
    if (a.papel !== b.papel) return a.papel === 'mestre' ? -1 : 1;
    return nomeDoMembro(a).principal.localeCompare(nomeDoMembro(b).principal, 'pt-BR');
  });
}

/**
 * Nome e ícone do canal PARA QUEM ESTÁ VENDO. Ex.: o jogador vê "Minha mesa";
 * o mestre vê "Mesa · Rita Valente".
 */
export function rotuloDoCanal(canal, membros = [], meuId = '') {
  const dono = membros.find((m) => m.usuario_id === canal.dono_id);
  const deQuem = dono ? nomeDoMembro(dono).principal : 'ex-membro';
  const meu = canal.dono_id && canal.dono_id === meuId;
  switch (canal.tipo) {
    case 'geral': return { icone: '#', nome: 'geral', dica: 'Conversa de todos da campanha' };
    case 'voz': return { icone: '🔊', nome: 'Sala de voz', dica: 'Conversa por voz' };
    case 'mesa': return meu
      ? { icone: '📜', nome: 'Minha mesa', dica: 'Onde você entrega a ficha ao mestre' }
      : { icone: '📜', nome: `Mesa · ${deQuem}`, dica: 'Ficha e anotações deste jogador' };
    case 'privado': return meu
      ? { icone: '🔒', nome: 'Privado com o mestre', dica: 'Só você e o mestre leem' }
      : { icone: '🔒', nome: `Privado · ${deQuem}`, dica: 'Só você e este jogador leem' };
    default: return { icone: '?', nome: canal.nome || canal.tipo, dica: '' };
  }
}

/**
 * Canais em ordem: geral, voz, os MEUS (mesa, privado) e depois os dos
 * jogadores (o mestre vê todos), agrupados por jogador.
 */
export function ordenarCanais(canais = [], membros = [], meuId = '') {
  const tipo = { geral: 0, voz: 1, mesa: 2, privado: 3 };
  const chave = (c) => {
    if (!c.dono_id) return [tipo[c.tipo] ?? 9, '', 0];
    const dono = membros.find((m) => m.usuario_id === c.dono_id);
    const quem = c.dono_id === meuId ? '' : `~${dono ? nomeDoMembro(dono).principal : 'zzz'}`;
    return [2, quem, tipo[c.tipo] ?? 9];
  };
  return [...canais].sort((a, b) => {
    const [a1, a2, a3] = chave(a);
    const [b1, b2, b3] = chave(b);
    return a1 - b1 || a2.localeCompare(b2, 'pt-BR') || a3 - b3;
  });
}

/** Junta mensagens novas às que já estão na tela, sem repetir e em ordem. */
export function juntarMensagens(atuais = [], novas = []) {
  const porId = new Map(atuais.map((m) => [m.id, m]));
  for (const m of novas) porId.set(m.id, m);
  return [...porId.values()].sort((a, b) => a.id - b.id);
}

const mod = (v) => Math.floor((Number(v) - 10) / 2);
const comSinal = (n) => (n >= 0 ? `+${n}` : `${n}`);

/** Resumo de uma ficha (o "cartão" que o mestre vê). Aceita fichas antigas e incompletas. */
export function resumoDaFicha(f = {}) {
  const pv = f.recursos?.pv || {};
  // O banco (jsonb) não guarda a ordem das chaves: reordena no padrão da ficha
  const ordem = ['for', 'des', 'con', 'int', 'sab', 'car'];
  const pos = (id) => (ordem.includes(id) ? ordem.indexOf(id) : 99);
  const atributos = Object.entries(f.atributos || {}).sort(([a], [b]) => pos(a) - pos(b)).map(([id, valor]) => ({
    id, valor: Number(valor) || 0, mod: comSinal(mod(Number(valor) || 10)),
  }));
  return {
    nome: (f.nome || '').trim() || 'Sem nome',
    classe: f.identidade?.classe || f.identidade?.ocupacao || f.identidade?.papel || f.classeId || '',
    nivel: Number(f.nivel) || 1,
    pv: { atual: Number(pv.atual) || 0, max: Number(pv.max) || 0 },
    ca: Number(f.combate?.ca) || 10,
    atributos,
    templateId: f.templateId || '',
  };
}

// Conversões nuvem ⇄ aparelho moram em js/campanha.js (as páginas sem React também usam)
export { configDaCampanha, campanhaParaLocal } from '../js/campanha.js';

/** Hora curta para o chat: "14:05" hoje, "18/12 14:05" em outros dias. */
export function horaCurta(iso, agora = new Date()) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === agora.toDateString()
    ? hm
    : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${hm}`;
}

/** "agora mesmo", "há 5 min", "há 2 h", "há 3 dias" — para "atualizada há…". */
export function haQuanto(iso, agora = new Date()) {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '—';
  const s = Math.max(0, Math.round((agora.getTime() - t) / 1000));
  if (s < 60) return 'agora mesmo';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'ontem' : `há ${d} dias`;
}

/** O aviso "mestre preparando" vale enquanto chegarem sinais (a cada 10 s); some 25 s depois do último. */
export const SINAL_DO_MESTRE_MS = 10000;
export function mestrePreparando(estado, agora = Date.now()) {
  return Boolean(estado?.preparando && estado.quando && agora - estado.quando < 25000);
}
