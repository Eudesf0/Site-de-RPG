// =====================================================================
// VisaoGeral.jsx — O painel de preparo de UMA sessão (o formato do
// wireframe):
//   esquerda: a sessão e as suas cenas, em ordem;
//   centro:   a cena escolhida (descrição, cenário, momentos, NPCs, eventos, itens);
//   direita:  a situação da mesa e o botão "Começar a sessão";
//   embaixo:  ferramentas rápidas, dinâmicas da cena, notas do mestre.
//
// ESTUDO APLICADO: as cenas pertencem a uma sessão. Por isso, trocar a
// sessão no seletor recarrega as cenas, e trocar a cena só muda qual
// delas aparece no centro. As notas se salvam sozinhas (com um pequeno
// atraso, para não gravar a cada letra).
// =====================================================================
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../api.js';
import { ESTADO_DA_SESSAO, TIPOS_DE_CONTEUDO, tituloDaSessao, trocaDeOrdem, lerMomentos, situacaoDaMesa, sessaoParaPreparar, resumoDoConteudo } from '../logica.js';
import { Carregando } from '../componentes/Carregando.jsx';
import { EditorDeConteudo, TelaVazia } from './Biblioteca.jsx';
import jerboa from '../../assets/jerboa.svg';

export function VisaoGeral({ campanha, membros, sessoes, recarregarSessoes, conteudos, recarregarConteudos, trocarAba, irParaMesa, abrirDados }) {
  const [sessaoId, setSessaoId] = useState(() => sessaoParaPreparar(sessoes || [])?.id || '');
  useEffect(() => {   // a sessão escolhida sumiu (apagada) ou ainda não havia: pega a melhor
    if (sessoes && !sessoes.some((s) => s.id === sessaoId)) setSessaoId(sessaoParaPreparar(sessoes)?.id || '');
  }, [sessoes, sessaoId]);
  const sessao = (sessoes || []).find((s) => s.id === sessaoId) || null;

  const [cenas, setCenas] = useState(null);
  const [cenaId, setCenaId] = useState('');
  const [erro, setErro] = useState('');
  const recarregarCenas = useCallback(async () => {
    if (!sessaoId) { setCenas([]); return; }
    try { const c = await api.listarCenas(sessaoId); setCenas(c); setErro(''); return c; } catch (e) { setErro(e.message); setCenas([]); }
  }, [sessaoId]);
  useEffect(() => { setCenas(null); setCenaId(''); recarregarCenas(); }, [recarregarCenas]);
  useEffect(() => { if (cenas?.length && !cenas.some((c) => c.id === cenaId)) setCenaId(cenas[0].id); }, [cenas, cenaId]);
  const cena = cenas?.find((c) => c.id === cenaId) || null;

  if (sessoes === null) return <Carregando texto="Abrindo a oficina…" />;
  if (sessoes === undefined) return <p className="aviso">Falta rodar no Supabase o SQL da migração 006 (sessões).</p>;
  if (!sessoes.length) {
    return (
      <section className="oficina-cartao oficina-boas-vindas surgir">
        <TelaVazia texto="Bem-vindo à Oficina! Tudo começa com uma sessão: crie a primeira e depois monte as cenas dela."
          acao="+ Criar a Sessão 1" aoClicar={async () => { try { await api.criarSessao(campanha.id); await recarregarSessoes(); } catch (e) { setErro(e.message); } }} />
        {erro && <p className="status" role="status">{erro}</p>}
      </section>
    );
  }

  return (
    <div className="oficina-grade surgir">
      <ListaDeCenas campanha={campanha} sessoes={sessoes} sessao={sessao} setSessaoId={setSessaoId} cenas={cenas}
        cenaId={cenaId} setCenaId={setCenaId} recarregarCenas={recarregarCenas} recarregarSessoes={recarregarSessoes} />

      <section className="oficina-cartao area-cena" aria-label="Cena escolhida">
        {erro && <p className="aviso">{erro}</p>}
        {cenas === null && <Carregando texto="Abrindo as cenas…" />}
        {cenas?.length === 0 && <TelaVazia texto="Esta sessão ainda não tem cenas. Crie a primeira na lista ao lado (ex.: “Rua dos Mercadores”)." />}
        {cena && (
          <EditorDeCena key={cena.id} campanha={campanha} cena={cena} sessao={sessao} conteudos={conteudos}
            recarregarCenas={recarregarCenas} recarregarConteudos={recarregarConteudos} irParaMesa={irParaMesa} />
        )}
      </section>

      <SituacaoDaMesa campanha={campanha} membros={membros} sessao={sessao} recarregarSessoes={recarregarSessoes} irParaMesa={irParaMesa} trocarAba={trocarAba} />

      <section className="oficina-cartao area-ferramentas" aria-label="Ferramentas rápidas">
        <header><h2>Ferramentas rápidas</h2></header>
        <div className="oficina-ferramentas">
          <button onClick={() => trocarAba('npcs')}><span aria-hidden="true">👹</span>NPCs</button>
          <button onClick={() => trocarAba('eventos')}><span aria-hidden="true">⚡</span>Eventos</button>
          <button onClick={() => trocarAba('mapas')}><span aria-hidden="true">🗺</span>Mapas</button>
          <button onClick={abrirDados}><span aria-hidden="true">🎲</span>Dados</button>
        </div>
      </section>

      <section className="oficina-cartao area-dinamicas" aria-label="Dinâmicas da cena">
        <header><h2>Dinâmicas da cena</h2></header>
        {cena
          ? <Ligados campanha={campanha} cena={cena} tipo="dinamica" conteudos={conteudos} recarregarCenas={recarregarCenas} recarregarConteudos={recarregarConteudos} grande />
          : <p className="texto-suave">Escolha uma cena para ver as dinâmicas dela (testes com recompensa, como “Roubo ao mercador”).</p>}
      </section>

      {sessao && <NotasDoMestre key={sessao.id} campanha={campanha} sessao={sessao} />}
    </div>
  );
}

// ---------------------------------------------------------------------
// Esquerda: sessão + cenas
// ---------------------------------------------------------------------
function ListaDeCenas({ campanha, sessoes, sessao, setSessaoId, cenas, cenaId, setCenaId, recarregarCenas, recarregarSessoes }) {
  const [nova, setNova] = useState('');
  const [estado, setEstado] = useState({ ocupado: false, msg: '' });
  const criar = async (e) => {
    e.preventDefault();
    if (!nova.trim() || !sessao) return;
    setEstado({ ocupado: true });
    try {
      const id = await api.criarCena(campanha.id, sessao.id, { titulo: nova.trim() });
      setNova(''); await recarregarCenas(); setCenaId(id); setEstado({});
    } catch (erro) { setEstado({ msg: erro.message }); }
  };
  const mover = async (id, passo) => {
    const trocas = trocaDeOrdem(cenas, id, passo);
    if (!trocas.length) return;
    try { for (const [qual, ordem] of trocas) await api.atualizarCena(qual, { ordem }); await recarregarCenas(); } catch (erro) { setEstado({ msg: erro.message }); }
  };
  const novaSessao = async () => {
    try { await api.criarSessao(campanha.id); const lista = await recarregarSessoes(); const s = lista?.find?.((x) => x.estado === 'preparo' && x.numero === Math.max(...lista.map((y) => y.numero))); if (s) setSessaoId(s.id); }
    catch (erro) { setEstado({ msg: erro.message }); }
  };

  return (
    <section className="oficina-cartao area-cenas" aria-label="Cenas da sessão">
      <header><h2>Cenas da sessão</h2><button className="link-botao" onClick={novaSessao}>+ sessão</button></header>
      <select className="oficina-select" aria-label="Sessão" value={sessao?.id || ''} onChange={(e) => setSessaoId(e.target.value)}>
        {sessoes.map((s) => <option key={s.id} value={s.id}>{ESTADO_DA_SESSAO[s.estado]?.icone} {tituloDaSessao(s)}</option>)}
      </select>
      {cenas === null
        ? <div><span className="esqueleto-cartao" style={{ height: '3rem', marginBottom: '.4rem' }} /><span className="esqueleto-cartao" style={{ height: '3rem' }} /></div>
        : (
          <ol className="oficina-lista">
            {cenas.map((c, i) => (
              <li key={c.id} className="oficina-cena-linha">
                <button className="oficina-item" aria-current={c.id === cenaId || undefined} onClick={() => setCenaId(c.id)}>
                  <span className="av" aria-hidden="true">{c.icone || '🎬'}</span>
                  <span className="txt"><strong>{c.titulo}</strong>
                    <small>{[c.ligados.length && `${c.ligados.length} ligado(s)`, lerMomentos(c.momentos).length && `${lerMomentos(c.momentos).length} momento(s)`, c.mostrada_em && 'já mostrada'].filter(Boolean).join(' · ') || 'vazia'}</small>
                  </span>
                  <span className={c.estado === 'pronta' ? 'ponto' : 'ponto off'} title={c.estado === 'pronta' ? 'pronta' : 'rascunho'} />
                </button>
                <span className="oficina-mover">
                  <button className="botao-mini" disabled={i === 0} onClick={() => mover(c.id, -1)} aria-label={`Subir ${c.titulo}`}>↑</button>
                  <button className="botao-mini" disabled={i === cenas.length - 1} onClick={() => mover(c.id, 1)} aria-label={`Descer ${c.titulo}`}>↓</button>
                </span>
              </li>
            ))}
          </ol>
        )}
      <form className="oficina-nova-cena" onSubmit={criar}>
        <input value={nova} maxLength={120} placeholder="Nova cena (ex.: Rua dos Mercadores)" onChange={(e) => setNova(e.target.value)} aria-label="Título da nova cena" />
        <button className="botao botao-pequeno" disabled={estado.ocupado || !nova.trim()} aria-busy={!!estado.ocupado}>+ Cena</button>
      </form>
      {estado.msg && <p className="status" role="status">{estado.msg}</p>}
      <p className="texto-suave pequeno">🟢 pronta · ⚪ rascunho. Use ↑ ↓ para mudar a ordem.</p>
    </section>
  );
}

// ---------------------------------------------------------------------
// Centro: a cena
// ---------------------------------------------------------------------
const SUB_ABAS = [
  { id: 'info', nome: 'ℹ Informações' },
  { id: 'npc', nome: '👹 NPCs' },
  { id: 'evento', nome: '⚡ Eventos' },
  { id: 'item', nome: '🎒 Itens' },
];

function EditorDeCena({ campanha, cena, sessao, conteudos, recarregarCenas, recarregarConteudos, irParaMesa }) {
  const [sub, setSub] = useState('info');
  const [f, setF] = useState(() => ({ titulo: cena.titulo, icone: cena.icone, descricao: cena.descricao, cenario_id: cena.cenario_id || '', estado: cena.estado, momentos: lerMomentos(cena.momentos) }));
  const [novoMomento, setNovoMomento] = useState('');
  const [estado, setEstado] = useState({ ocupado: false, msg: '' });
  const mudou = f.titulo !== cena.titulo || f.icone !== cena.icone || f.descricao !== cena.descricao || (f.cenario_id || null) !== (cena.cenario_id || null)
    || f.estado !== cena.estado || JSON.stringify(f.momentos) !== JSON.stringify(lerMomentos(cena.momentos));
  const cenarios = (conteudos || []).filter((k) => k.tipo === 'cenario');
  const cenario = cenarios.find((k) => k.id === f.cenario_id);
  const contar = (tipo) => (conteudos || []).filter((k) => k.tipo === tipo && cena.ligados.includes(k.id)).length;

  const salvar = async () => {
    if (!f.titulo.trim()) { setEstado({ msg: 'A cena precisa de um título.' }); return; }
    setEstado({ ocupado: true });
    try {
      await api.atualizarCena(cena.id, { titulo: f.titulo.trim(), icone: f.icone.trim().slice(0, 8), descricao: f.descricao.trim(), cenario_id: f.cenario_id || null, estado: f.estado, momentos: f.momentos });
      await recarregarCenas(); setEstado({ msg: 'Cena salva!' });
    } catch (erro) { setEstado({ msg: erro.message }); }
  };
  const apagar = async () => {
    if (!confirm(`Apagar a cena “${cena.titulo}”? (Os NPCs e eventos continuam na biblioteca.)`)) return;
    try { await api.apagarCena(cena.id); await recarregarCenas(); } catch (erro) { setEstado({ msg: erro.message }); }
  };
  const mostrar = async () => {
    if (mudou) await salvar();
    setEstado({ ocupado: true });
    try { await api.mostrarCena(cena.id); await recarregarCenas(); setEstado({ msg: 'Os jogadores estão vendo esta cena.' }); irParaMesa(); }
    catch (erro) { setEstado({ msg: erro.message }); }
  };
  const addMomento = (e) => {
    e.preventDefault();
    if (!novoMomento.trim()) return;
    setF((x) => ({ ...x, momentos: [...x.momentos, { texto: novoMomento.trim().slice(0, 200), feito: false }] }));
    setNovoMomento('');
  };

  return (
    <>
      <div className="oficina-cena-topo">
        <label className="oficina-cena-icone" title="Ícone da cena">
          <input value={f.icone} maxLength={8} placeholder="🎬" aria-label="Ícone da cena" onChange={(e) => setF({ ...f, icone: e.target.value })} />
        </label>
        <div className="oficina-cena-nome">
          <input className="oficina-cena-titulo" value={f.titulo} maxLength={120} aria-label="Título da cena" onChange={(e) => setF({ ...f, titulo: e.target.value })} />
          <span className="texto-suave pequeno">{cenario ? `${cenario.icone || '🏞'} ${cenario.nome}` : 'sem cenário'}{cena.mostrada_em ? ' · já mostrada aos jogadores' : ' · os jogadores ainda não viram'}</span>
        </div>
        <button type="button" className={f.estado === 'pronta' ? 'oficina-chip pronta' : 'oficina-chip'} onClick={() => setF({ ...f, estado: f.estado === 'pronta' ? 'rascunho' : 'pronta' })}
          title="Clique para alternar">{f.estado === 'pronta' ? '🟢 pronta' : '⚪ rascunho'}</button>
      </div>

      <div className="oficina-sub" role="tablist" aria-label="Partes da cena">
        {SUB_ABAS.map((s) => (
          <button key={s.id} role="tab" aria-selected={sub === s.id} onClick={() => setSub(s.id)}>
            {s.nome}{s.id !== 'info' && ` (${contar(s.id)})`}
          </button>
        ))}
      </div>

      {sub === 'info' && (
        <div className="oficina-tres">
          <label className="oficina-caixa">
            <h3>Descrição <small className="texto-suave">(o que você lê para a mesa)</small></h3>
            <textarea rows={6} value={f.descricao} maxLength={4000} placeholder="A Rua dos Mercadores é o coração comercial da cidade…"
              onChange={(e) => setF({ ...f, descricao: e.target.value })} />
          </label>
          <div className="oficina-caixa">
            <h3>Cenário</h3>
            <select className="oficina-select" value={f.cenario_id} onChange={(e) => setF({ ...f, cenario_id: e.target.value })} aria-label="Cenário da cena">
              <option value="">— nenhum —</option>
              {cenarios.map((k) => <option key={k.id} value={k.id}>{k.icone || '🏞'} {k.nome}</option>)}
            </select>
            <div className="oficina-ambiente">{cenario ? <><b>{cenario.icone || '🏞'} {cenario.nome}</b><span>{resumoDoConteudo(cenario) || cenario.descricao || 'Sem detalhes.'}</span></> : <span>Crie cenários na aba 🏞 Cenários e escolha aqui.</span>}</div>
          </div>
          <div className="oficina-caixa">
            <h3>Momentos que podem acontecer</h3>
            <ul className="oficina-momentos">
              {f.momentos.map((m, i) => (
                <li key={i}>
                  <label><input type="checkbox" checked={m.feito} onChange={() => setF({ ...f, momentos: f.momentos.map((x, j) => (j === i ? { ...x, feito: !x.feito } : x)) })} /> {m.texto}</label>
                  <button className="botao-mini" onClick={() => setF({ ...f, momentos: f.momentos.filter((_, j) => j !== i) })} aria-label={`Tirar ${m.texto}`}>✕</button>
                </li>
              ))}
            </ul>
            <form className="oficina-nova-cena" onSubmit={addMomento}>
              <input value={novoMomento} maxLength={200} placeholder="Ex.: Conflito entre guildas" onChange={(e) => setNovoMomento(e.target.value)} aria-label="Novo momento" />
              <button className="botao-sec botao-pequeno" disabled={!novoMomento.trim()}>+</button>
            </form>
          </div>
        </div>
      )}
      {sub !== 'info' && (
        <Ligados campanha={campanha} cena={cena} tipo={sub} conteudos={conteudos} recarregarCenas={recarregarCenas} recarregarConteudos={recarregarConteudos} grande />
      )}

      <div className="oficina-cena-acoes">
        <button className="botao" disabled={!mudou || estado.ocupado} aria-busy={!!estado.ocupado} onClick={salvar}>{mudou ? 'Salvar cena' : 'Cena salva'}</button>
        {sessao?.estado === 'ao_vivo' && <button className="botao-sec" disabled={estado.ocupado} onClick={mostrar}>🎬 Mostrar aos jogadores</button>}
        <button className="link-botao perigo" onClick={apagar}>Apagar cena</button>
        {estado.msg && <span className="status" role="status">{estado.msg}</span>}
      </div>
    </>
  );
}

/** O que está ligado à cena, de um tipo: lista + "adicionar da biblioteca" + "criar novo". */
function Ligados({ campanha, cena, tipo, conteudos, recarregarCenas, recarregarConteudos, grande = false }) {
  const t = TIPOS_DE_CONTEUDO[tipo];
  const doTipo = (conteudos || []).filter((k) => k.tipo === tipo);
  const ligados = doTipo.filter((k) => cena.ligados.includes(k.id));
  const livres = doTipo.filter((k) => !cena.ligados.includes(k.id));
  const [criando, setCriando] = useState(false);
  const [msg, setMsg] = useState('');

  const ligar = async (id, sim) => {
    try { await api.ligarNaCena(cena.id, id, sim); await recarregarCenas(); setMsg(''); } catch (e) { setMsg(e.message); }
  };

  return (
    <div className={grande ? 'oficina-ligados' : 'oficina-ligados pequeno'}>
      {ligados.length === 0 && !criando && <p className="texto-suave">Nenhum {t.um} nesta cena ainda.</p>}
      <ul className="oficina-lista">
        {ligados.map((k) => (
          <li key={k.id} className="oficina-item estatico">
            <span className="av" aria-hidden="true">{k.icone || t.icone}</span>
            <span className="txt"><strong>{k.nome}</strong><small>{resumoDoConteudo(k) || k.descricao.slice(0, 90) || '—'}</small></span>
            <button className="botao-mini" onClick={() => ligar(k.id, false)} aria-label={`Tirar ${k.nome} da cena`} title="Tirar da cena">✕</button>
          </li>
        ))}
      </ul>
      {criando
        ? <EditorDeConteudo campanha={campanha} conteudo={{ id: null, tipo, nome: '', icone: '', descricao: '', dados: {} }}
            aoSalvar={async (id) => { await recarregarConteudos(); await ligar(id, true); setCriando(false); }} aoFechar={() => setCriando(false)} />
        : (
          <div className="oficina-adicionar">
            {livres.length > 0 && (
              <select className="oficina-select" value="" aria-label={`Adicionar ${t.um} da biblioteca`} onChange={(e) => e.target.value && ligar(e.target.value, true)}>
                <option value="">+ Adicionar {t.um} da biblioteca…</option>
                {livres.map((k) => <option key={k.id} value={k.id}>{k.icone || t.icone} {k.nome}</option>)}
              </select>
            )}
            <button className="botao-sec botao-pequeno" onClick={() => setCriando(true)}>+ Criar {t.um}</button>
          </div>
        )}
      {msg && <p className="status" role="status">{msg}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------
// Direita: situação da mesa
// ---------------------------------------------------------------------
function SituacaoDaMesa({ campanha, membros, sessao, recarregarSessoes, irParaMesa, trocarAba }) {
  const [pedidos, setPedidos] = useState([]);
  const [estado, setEstado] = useState({ ocupado: false, msg: '' });
  useEffect(() => { api.listarPedidos(campanha.id).then(setPedidos).catch(() => setPedidos([])); }, [campanha.id]);
  const s = useMemo(() => situacaoDaMesa(membros, campanha, pedidos), [membros, campanha, pedidos]);

  const comecar = async () => {
    if (!confirm(`Começar a ${tituloDaSessao(sessao)}? A partir de agora tudo fica registrado.`)) return;
    setEstado({ ocupado: true });
    try { await api.comecarSessao(sessao.id); await recarregarSessoes(); irParaMesa(); } catch (e) { setEstado({ msg: e.message }); }
  };

  return (
    <aside className="oficina-cartao area-lado" aria-label="Situação da mesa">
      <header><h2>Situação da mesa</h2>
        {sessao && <span className={`oficina-estado estado-${sessao.estado}`}>{ESTADO_DA_SESSAO[sessao.estado]?.nome}</span>}
      </header>
      <div className="oficina-linha"><span>Jogadores</span><b>{s.jogadores}</b></div>
      <div className="oficina-linha"><span>Com personagem na mesa</span><b>{s.comPersonagem} de {s.jogadores}</b></div>
      <div className="oficina-linha"><span>Pacto v{s.versao}</span><b>{s.aceitaram} de {s.jogadores} aceitaram</b></div>
      {s.pedidos > 0 && <button className="oficina-pendencia" onClick={() => trocarAba('personagens')}>🙋 {s.pedidos} pedido(s) de ficha esperando resposta</button>}
      {sessao?.data_marcada && <p className="oficina-pendencia">📅 Marcada para {new Date(`${sessao.data_marcada}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })}</p>}
      {sessao?.estado === 'preparo' && (
        <button className="botao oficina-comecar" disabled={estado.ocupado} aria-busy={!!estado.ocupado} onClick={comecar}>▶ Começar a {tituloDaSessao(sessao).split(' — ')[0]}</button>
      )}
      {sessao?.estado === 'ao_vivo' && <button className="botao oficina-comecar" onClick={irParaMesa}>🎬 Ir para a Mesa ao vivo</button>}
      {sessao?.estado === 'encerrada' && <p className="texto-suave">Esta sessão já terminou. O resumo e os registros estão na aba 📅 Sessões.</p>}
      {estado.msg && <p className="status" role="status">{estado.msg}</p>}
      <p className="texto-suave pequeno">Ao começar, você vai para a 🎬 Mesa ao vivo e tudo passa a ser registrado.</p>
      <svg className="oficina-oasis" viewBox="0 0 300 70" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <rect width="300" height="70" fill="#2b2015" /><path d="M0 48 Q75 34 150 46 T300 42 V70H0Z" fill="#8a5216" />
        <ellipse cx="150" cy="58" rx="46" ry="6" fill="#3f7f8a" opacity=".8" />
        <path d="M128 54 Q124 34 130 20" stroke="#5a3a1a" strokeWidth="3" fill="none" />
        <g fill="#3d4a22"><path d="M130 20 Q114 14 104 26 Q118 18 130 22Z" /><path d="M130 20 Q146 10 156 22 Q142 16 130 22Z" /></g>
        <image href={jerboa} x="190" y="36" width="26" height="23" />
        <text x="150" y="20" textAnchor="middle" fill="#E9B97A" fontSize="11" fontFamily="Montserrat, sans-serif">Tudo pronto? O oásis espera.</text>
      </svg>
    </aside>
  );
}

// ---------------------------------------------------------------------
// Notas do mestre (salvam sozinhas)
// ---------------------------------------------------------------------
function NotasDoMestre({ campanha, sessao }) {
  const [texto, setTexto] = useState(null);
  const [estado, setEstado] = useState('');
  const salvo = useRef('');
  useEffect(() => {
    api.lerNotaDoMestre(sessao.id).then((t) => { salvo.current = t; setTexto(t); }).catch((e) => { setTexto(''); setEstado(e.message); });
  }, [sessao.id]);
  useEffect(() => {
    if (texto === null || texto === salvo.current) return undefined;
    setEstado('escrevendo…');
    const id = setTimeout(async () => {
      try { await api.salvarNotaDoMestre(campanha.id, sessao.id, texto); salvo.current = texto; setEstado('salvo ✓'); } catch (e) { setEstado(e.message); }
    }, 900);
    return () => clearTimeout(id);
  }, [texto, campanha.id, sessao.id]);

  return (
    <section className="oficina-cartao area-notas" aria-label="Notas do mestre">
      <header><h2>Notas do mestre</h2><span className="texto-suave pequeno">{estado || 'só você vê'}</span></header>
      {texto === null
        ? <div><span className="esqueleto-linha" /><span className="esqueleto-linha" /></div>
        : <textarea className="oficina-notas" value={texto} maxLength={20000} aria-label={`Notas da ${tituloDaSessao(sessao)}`}
            placeholder="Lembretes, ganchos, nomes que você vai inventar na hora…" onChange={(e) => setTexto(e.target.value)} />}
    </section>
  );
}
