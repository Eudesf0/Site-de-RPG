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

export const ABAS = ['sala', 'mesa', 'personagens', 'sessoes', 'regras', 'fichas',
  'oficina', 'npcs', 'cenarios', 'itens', 'eventos', 'dinamicas', 'mapas', 'historico', 'campanha'];

/** Lê a "rota" do endereço: campanhas.html, ?c=<id>[&aba=regras] ou ?convite=<código>. */
export function lerRota(busca = '') {
  const p = new URLSearchParams(busca);
  const convite = (p.get('convite') || '').trim();
  if (/^[0-9a-z]{4,40}$/i.test(convite)) return { tela: 'convite', codigo: convite };
  const c = p.get('c') || p.get('id') || '';   // ?id= era o endereço antigo da página Campanhas
  const aba = ABAS.includes(p.get('aba')) ? p.get('aba') : '';   // '' = a aba inicial de cada papel
  if (/^[0-9a-f-]{36}$/i.test(c)) return { tela: 'campanha', campanhaId: c, aba, canal: p.get('canal') || '' };
  return { tela: 'lista' };
}

export function endereco(rota) {
  if (rota.tela === 'campanha') {
    return `?c=${rota.campanhaId}${rota.aba ? `&aba=${rota.aba}` : ''}${rota.canal ? `&canal=${rota.canal}` : ''}`;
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

// ---------------------------------------------------------------------
// Pacto da campanha (migração 005)
// O mestre combina, ANTES de o jogador entrar, o que ele pode mexer nas
// fichas. O banco confere de novo (gatilho conferir_edicao_do_mestre):
// esta parte só serve para a tela mostrar e montar a edição certa.
// ---------------------------------------------------------------------
export const PACTO_PADRAO = Object.freeze({ atributos: false, vida: false, itens: false, acordos: '' });

export const PERMISSOES_DO_PACTO = [
  { id: 'vida', titulo: 'Vida (PV)', icone: '❤️', texto: 'O mestre pode aplicar dano e cura direto na sua ficha.' },
  { id: 'itens', titulo: 'Equipamento', icone: '🎒', texto: 'O mestre pode dar, tirar ou trocar itens do seu equipamento (ex.: um roubo que deu certo).' },
  { id: 'atributos', titulo: 'Atributos', icone: '💪', texto: 'O mestre pode mudar seus atributos (FOR, DES, CON…), por exemplo por uma maldição ou bênção.' },
];

/** Pacto vindo do banco (ou de nada) → sempre com os 4 campos. */
export function lerPacto(p) {
  const o = p && typeof p === 'object' ? p : {};
  return {
    atributos: o.atributos === true,
    vida: o.vida === true,
    itens: o.itens === true,
    acordos: typeof o.acordos === 'string' ? o.acordos.slice(0, 2000) : '',
  };
}

/** O pacto não deixa o mestre mexer em nada e não tem combinados escritos? */
export const pactoVazio = (p) => {
  const x = lerPacto(p);
  return !x.atributos && !x.vida && !x.itens && !x.acordos.trim();
};

/** O jogador precisa aceitar de novo (o mestre mudou o pacto depois que ele entrou)? */
export function pactoPendente(membro, campanha) {
  if (!membro || membro.papel !== 'jogador') return false;
  if (membro.pacto_aceito === undefined) return false;   // banco sem a 005: nada a aceitar
  return (Number(membro.pacto_aceito) || 0) < (Number(campanha?.pacto_versao) || 1);
}

/**
 * Monta a ficha nova depois da edição do mestre, aplicando SÓ o que o
 * pacto permite. `mudancas` = { atributos?: {for: 14}, pv?: {atual, max}, inventario?: [...] }.
 * Devolve null se nada mudou.
 */
export function aplicarEdicaoDoMestre(dados, mudancas, pacto, agora = new Date().toISOString()) {
  const p = lerPacto(pacto);
  const nova = structuredClone(dados);
  let mudou = false;
  if (p.atributos && mudancas.atributos) {
    for (const [k, v] of Object.entries(mudancas.atributos)) {
      const n = Math.max(1, Math.min(30, Math.round(Number(v))));
      if (Number.isFinite(n) && nova.atributos?.[k] !== n) { nova.atributos = { ...nova.atributos, [k]: n }; mudou = true; }
    }
  }
  if (p.vida && mudancas.pv) {
    const antes = nova.recursos?.pv || {};
    const max = Math.max(0, Math.round(Number(mudancas.pv.max ?? antes.max) || 0));
    const atual = Math.max(-max, Math.min(max, Math.round(Number(mudancas.pv.atual ?? antes.atual) || 0)));
    if (atual !== antes.atual || max !== antes.max) {
      nova.recursos = { ...nova.recursos, pv: { ...antes, atual, max } };
      mudou = true;
    }
  }
  if (p.itens && Array.isArray(mudancas.inventario)) {
    const limpar = (lista) => lista
      .map((l) => ({ ...l, item: String(l.item ?? '').trim().slice(0, 120), ...(l.qtd !== undefined && l.qtd !== '' ? { qtd: Number(l.qtd) || 0 } : {}) }))
      .filter((l) => l.item);
    const limpo = limpar(mudancas.inventario);
    if (JSON.stringify(limpo) !== JSON.stringify(limpar(nova.tabelas?.inventario || []))) {
      nova.tabelas = { ...nova.tabelas, inventario: limpo };
      mudou = true;
    }
  }
  if (!mudou) return null;
  nova.atualizadaEm = agora;
  return nova;
}

/** Fichas de um jogador na campanha: a ativa primeiro, depois a reserva. */
export function fichasDoJogador(fichas = [], membro) {
  const minhas = fichas.filter((f) => f.dono_id === membro?.usuario_id);
  return minhas.sort((a, b) => (b.id === membro?.ficha_id) - (a.id === membro?.ficha_id));
}

export const TEXTO_DA_ALTERACAO = {
  mestre_editou: '✏️', entregou: '📜', trocou: '🔁', tirou: '📤', pedido: '🙋', liberou: '✅', recusou: '✖️', pacto: '🤝',
};

// ---------------------------------------------------------------------
// Sessões e rolagens (migração 006)
// ---------------------------------------------------------------------
export const ESTADO_DA_SESSAO = {
  preparo: { icone: '🛠', nome: 'Em preparo' },
  ao_vivo: { icone: '🔴', nome: 'Ao vivo' },
  encerrada: { icone: '✅', nome: 'Encerrada' },
};

export const ABAS_DA_SESSAO = [
  { id: 'momentos', icone: '🎭', nome: 'Cenários e momentos' },
  { id: 'mapas', icone: '🗺', nome: 'Mapas' },
  { id: 'alteracoes', icone: '🛠', nome: 'Criações e alterações' },
  { id: 'rolagens', icone: '🎲', nome: 'Rolagens' },
];

export const tituloDaSessao = (s) => `Sessão ${s?.numero ?? '?'}${s?.titulo ? ` — ${s.titulo}` : ''}`;
export const sessaoAoVivo = (lista = []) => lista.find((s) => s.estado === 'ao_vivo') || null;

/**
 * Para onde vai um mapa novo: a sessão ao vivo; senão a próxima em preparo
 * (a de menor número); senão nenhuma.
 */
export function sessaoPadraoParaMapa(lista = []) {
  return sessaoAoVivo(lista)?.id
    || [...lista].filter((s) => s.estado === 'preparo').sort((a, b) => a.numero - b.numero)[0]?.id
    || '';
}

/** Confere a expressão antes de mandar ao banco (ele confere de novo). */
export function expressaoValida(expr) {
  const e = String(expr || '').toLowerCase().replace(/\s/g, '');
  if (!e || e.length > 60 || !/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(e)) return null;
  let dados = 0;
  for (const [, n, f] of e.matchAll(/(\d*)d(\d+)/g)) {
    const q = Number(n || 1); const lados = Number(f);
    if (q < 1 || lados < 2 || lados > 1000) return null;
    dados += q;
  }
  return dados <= 100 ? e : null;
}

/** "2d6 [3, 5] + 1d4 [2] + 3" — para mostrar como saiu cada dado. */
export function detalheDaRolagem(partes = []) {
  return partes.map((p, i) => {
    const sinal = (p.sinal ?? Math.sign(p.fixo ?? 1)) < 0 ? '−' : (i ? '+' : '');
    if (p.fixo !== undefined) return `${sinal}${i ? ' ' : ''}${Math.abs(p.fixo)}`;
    return `${sinal}${i ? ' ' : ''}${p.dado} [${p.valores.join(', ')}]`;
  }).join(' ').trim();
}

/** O valor do d20 quando a rolagem tem um único d20 (com vantagem, dois d20, não conta). */
function valorDoD20(partes = []) {
  const d20 = partes.filter((p) => p.faces === 20);
  return d20.length === 1 && d20[0].valores.length === 1 ? d20[0].valores[0] : null;
}

/** d20 natural (crítico / falha), olhando só rolagens com um único d20. */
export function naturalDoD20(partes = []) {
  const v = valorDoD20(partes);
  return v === 20 ? 'critico' : v === 1 ? 'falha' : null;
}

/** Como o jerboa reage: critico, falha, alto (15+), baixo (5-) ou medio (o resto e rolagens sem d20). */
export function humorDaRolagem(partes = []) {
  const v = valorDoD20(partes);
  if (v === null) return 'medio';
  if (v === 20) return 'critico';
  if (v === 1) return 'falha';
  return v >= 15 ? 'alto' : v <= 5 ? 'baixo' : 'medio';
}

/** Números do personagem (base para a tabela e o ranking da campanha). */
export function estatisticasDeRolagens(lista = []) {
  const d20s = [];
  for (const r of lista) for (const p of r.partes || []) if (p.faces === 20) d20s.push(...p.valores);
  const soma = d20s.reduce((a, b) => a + b, 0);
  return {
    rolagens: lista.length,
    oficiais: lista.filter((r) => r.oficial).length,
    d20: d20s.length,
    mediaD20: d20s.length ? Math.round((soma / d20s.length) * 10) / 10 : null,
    criticos: d20s.filter((v) => v === 20).length,
    falhas: d20s.filter((v) => v === 1).length,
    maiorTotal: lista.length ? Math.max(...lista.map((r) => r.total)) : null,
  };
}


// =====================================================================
// Oficina do Mestre × Mesa (docs/FASE-3-OFICINA-DO-MESTRE.md)
//   Jogador: 5 lugares simples.
//   Mestre: 🛠 Oficina (preparo, só ele vê) | 🎬 Mesa ao vivo (a mesa de todos + controles).
// =====================================================================
export const LUGARES_DO_JOGADOR = [
  { id: 'mesa', icone: '🗺', nome: 'Mesa' },
  { id: 'sala', icone: '💬', nome: 'Conversa' },
  { id: 'personagens', icone: '🧙', nome: 'Personagem' },
  { id: 'sessoes', icone: '📔', nome: 'Diário' },
  { id: 'regras', icone: '📖', nome: 'Regras' },
];
export const ABAS_DA_MESA_AO_VIVO = [
  { id: 'mesa', icone: '🗺', nome: 'Mesa' },
  { id: 'sala', icone: '💬', nome: 'Conversa' },
  { id: 'fichas', icone: '🧙', nome: 'Fichas' },
  { id: 'regras', icone: '📖', nome: 'Regras' },
];
export const ABAS_DA_OFICINA = [
  { id: 'oficina', icone: '🏠', nome: 'Visão geral' },
  { id: 'sessoes', icone: '📅', nome: 'Sessões' },
  { id: 'personagens', icone: '🧙', nome: 'Jogadores' },
  { id: 'npcs', icone: '👹', nome: 'NPCs' },
  { id: 'cenarios', icone: '🏞', nome: 'Cenários' },
  { id: 'itens', icone: '🎒', nome: 'Itens' },
  { id: 'eventos', icone: '⚡', nome: 'Eventos' },
  { id: 'dinamicas', icone: '🎲', nome: 'Dinâmicas' },
  { id: 'mapas', icone: '🗺', nome: 'Mapas' },
  { id: 'historico', icone: '📔', nome: 'Histórico' },
  { id: 'campanha', icone: '⚙', nome: 'Campanha' },
];

/** Em que modo o mestre está, pela aba aberta. */
export const modoDoMestre = (aba) => (ABAS_DA_MESA_AO_VIVO.some((a) => a.id === aba) ? 'vivo' : 'oficina');

/**
 * A aba que vale de verdade para este papel. Sem aba no endereço: o jogador
 * cai na Mesa; o mestre cai na Mesa se tem sessão ao vivo, senão na Oficina.
 * Aba que não é do papel (jogador com link da Oficina) vira a inicial.
 */
export function abaDoPapel(aba, souMestre, temAoVivo = false) {
  if (souMestre) {
    const valida = [...ABAS_DA_OFICINA, ...ABAS_DA_MESA_AO_VIVO].some((a) => a.id === aba);
    return valida ? aba : (temAoVivo ? 'mesa' : 'oficina');
  }
  if (aba === 'fichas') return 'personagens';
  return LUGARES_DO_JOGADOR.some((a) => a.id === aba) ? aba : 'mesa';
}

/** O que cada tipo da biblioteca guarda em "dados" (o formulário é montado a partir daqui). */
export const TIPOS_DE_CONTEUDO = {
  npc: { aba: 'npcs', nome: 'NPCs', um: 'NPC', icone: '👹', exemplo: 'Duarte, o Mercador', campos: [
    { chave: 'papel', rotulo: 'Papel', dica: 'Comerciante, guarda, vilã…' },
    { chave: 'atitude', rotulo: 'Atitude com o grupo', opcoes: ['amigável', 'neutra', 'desconfiada', 'hostil'] },
    { chave: 'itens', rotulo: 'Itens que carrega (um por linha)', longo: true, dica: 'Bolsa de moedas\nChave de metal' },
    { chave: 'segredo', rotulo: 'Segredo', longo: true, dica: 'Só você vê.' },
  ] },
  cenario: { aba: 'cenarios', nome: 'Cenários', um: 'cenário', icone: '🏞', exemplo: 'Mercado de Arthen', campos: [
    { chave: 'clima', rotulo: 'Clima e cheiro do lugar', dica: 'Quente, poeira, cheiro de especiarias' },
    { chave: 'perigos', rotulo: 'Perigos', longo: true },
  ] },
  item: { aba: 'itens', nome: 'Itens', um: 'item', icone: '🎒', exemplo: 'Chave de metal', campos: [
    { chave: 'raridade', rotulo: 'Raridade', opcoes: ['comum', 'incomum', 'raro', 'muito raro', 'lendário'] },
    { chave: 'valor', rotulo: 'Valor', dica: '15 po' },
    { chave: 'efeito', rotulo: 'Efeito', longo: true },
  ] },
  evento: { aba: 'eventos', nome: 'Eventos', um: 'evento', icone: '⚡', exemplo: 'Tempestade de areia', campos: [
    { chave: 'gatilho', rotulo: 'Quando acontece', dica: 'Se o grupo demorar no mercado' },
    { chave: 'consequencia', rotulo: 'O que muda', longo: true },
  ] },
  dinamica: { aba: 'dinamicas', nome: 'Dinâmicas', um: 'dinâmica', icone: '🎲', exemplo: 'Roubo ao mercador', campos: [
    { chave: 'pericia', rotulo: 'Teste de', dica: 'Prestidigitação, Persuasão, Combate…' },
    { chave: 'cd', rotulo: 'CD (dificuldade)', numero: true, dica: '14' },
    { chave: 'recompensa', rotulo: 'Recompensa', dica: 'Itens do Duarte, informação…' },
    { chave: 'sucesso', rotulo: 'Se der certo', longo: true },
    { chave: 'falha', rotulo: 'Se der errado', longo: true },
  ] },
};
export const TIPO_DA_ABA = Object.fromEntries(Object.entries(TIPOS_DE_CONTEUDO).map(([tipo, t]) => [t.aba, tipo]));

/** Uma linha curta para a lista: "Comerciante · desconfiada", "Prestidigitação CD 14 · Recompensa: itens". */
export function resumoDoConteudo(k) {
  const d = k?.dados || {};
  const partes = {
    npc: [d.papel, d.atitude],
    cenario: [d.clima],
    item: [d.raridade, d.valor],
    evento: [d.gatilho && `Quando: ${d.gatilho}`],
    dinamica: [[d.pericia, d.cd && `CD ${d.cd}`].filter(Boolean).join(' '), d.recompensa && `Recompensa: ${d.recompensa}`],
  }[k?.tipo] || [];
  return partes.filter((p) => p && String(p).trim()).join(' · ');
}

/** Limpa o que veio do formulário: só as chaves do tipo, sem espaços sobrando; CD só número. */
export function limparDados(tipo, dados = {}) {
  const limpo = {};
  for (const c of TIPOS_DE_CONTEUDO[tipo]?.campos || []) {
    let v = String(dados[c.chave] ?? '').trim();
    if (c.numero) v = v.replace(/\D/g, '').slice(0, 3);
    if (v) limpo[c.chave] = v;
  }
  return limpo;
}

/** Subir/descer uma cena: as duas trocam de "ordem". Devolve [[id, novaOrdem], …] ou [] se não dá. */
export function trocaDeOrdem(cenas, id, passo) {
  const lista = [...cenas].sort((a, b) => a.ordem - b.ordem);
  const i = lista.findIndex((c) => c.id === id);
  const j = i + passo;
  if (i < 0 || j < 0 || j >= lista.length) return [];
  return [[lista[i].id, lista[j].ordem], [lista[j].id, lista[i].ordem]];
}

/** Os "momentos que podem acontecer" de uma cena: [{texto, feito}]. */
export const lerMomentos = (m) => (Array.isArray(m) ? m : [])
  .filter((x) => x && typeof x.texto === 'string' && x.texto.trim())
  .map((x) => ({ texto: x.texto.trim().slice(0, 200), feito: !!x.feito }));

/** O resumo do cartão "Situação da mesa". */
export function situacaoDaMesa(membros = [], campanha = {}, pedidos = []) {
  const jogadores = membros.filter((m) => m.papel !== 'mestre');
  const versao = campanha.pacto_versao ?? 1;
  return {
    jogadores: jogadores.length,
    comPersonagem: jogadores.filter((m) => m.ficha_id).length,
    aceitaram: jogadores.filter((m) => (m.pacto_aceito ?? 0) >= versao).length,
    versao,
    pedidos: pedidos.filter((p) => p.estado === 'pendente').length,
  };
}

/** A sessão que a Visão geral abre primeiro: a ao vivo; senão a próxima em preparo; senão a mais nova. */
export function sessaoParaPreparar(sessoes = []) {
  return sessoes.find((s) => s.estado === 'ao_vivo')
    || [...sessoes].filter((s) => s.estado === 'preparo').sort((a, b) => a.numero - b.numero)[0]
    || sessoes[0] || null;
}
