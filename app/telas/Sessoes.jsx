// =====================================================================
// Sessoes.jsx — Aba "📅 Sessões" da campanha (migração 006).
//
// Ciclo: 🛠 Preparo → 🔴 Ao vivo → ✅ Encerrada.
// O PREPARO não é registrado (é o bastidor do mestre e o jogador nem vê
// a sessão). Do "Começar sessão" em diante, tudo vira registro, em abas:
// 🎭 cenários e momentos · 🗺 mapas · 🛠 criações e alterações · 🎲 rolagens.
// =====================================================================
import { useCallback, useEffect, useState } from 'react';
import * as api from '../api.js';
import { ESTADO_DA_SESSAO, ABAS_DA_SESSAO, tituloDaSessao, haQuanto } from '../logica.js';
import { LinhaDeRolagem } from '../componentes/Dados.jsx';
import { Carregando } from '../componentes/Carregando.jsx';

const dataCurta = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }) : '');

export function Sessoes({ campanha, souMestre, eu, membros, sessoes, recarregar, sinal }) {
  const [escolhida, setEscolhida] = useState(null);
  const [erro, setErro] = useState('');
  const atual = sessoes?.find((s) => s.id === escolhida) || sessoes?.find((s) => s.estado === 'ao_vivo') || sessoes?.[0] || null;

  const agir = async (fn) => {
    setErro('');
    try { await fn(); recarregar(); } catch (e) { setErro(e.message); }
  };

  if (sessoes === null) return <Carregando texto="Abrindo as sessões…" />;
  if (sessoes === undefined) return <p className="aviso">Falta rodar no Supabase o SQL da migração 006 para usar as sessões.</p>;

  return (
    <section className="sessoes">
      <header className="divisao-topo">
        <div>
          <h2>📅 Sessões</h2>
          <p className="texto-suave">{souMestre
            ? 'Prepare em paz: o preparo não é registrado. Ao clicar em “Começar sessão”, mapas abertos, alterações nas fichas, momentos e rolagens passam a ficar guardados na sessão.'
            : 'As sessões que já aconteceram (e a que está ao vivo), com o que o mestre liberou para o grupo rever.'}</p>
        </div>
      </header>
      {erro && <p className="aviso-erro" role="alert">{erro}</p>}

      {souMestre && <NovaSessao aoCriar={(dados) => agir(() => api.criarSessao(campanha.id, dados))} />}

      {sessoes.length === 0 && <p className="vazio">{souMestre ? 'Nenhuma sessão ainda. Crie a primeira acima.' : 'Nenhuma sessão começou ainda.'}</p>}
      <ol className="lista-sessoes">
        {sessoes.map((s) => (
          <li key={s.id}>
            <button className="sessao-item" aria-current={atual?.id === s.id || undefined} data-estado={s.estado} onClick={() => setEscolhida(s.id)}>
              <span className="sessao-estado">{ESTADO_DA_SESSAO[s.estado].icone} {ESTADO_DA_SESSAO[s.estado].nome}</span>
              <strong>{tituloDaSessao(s)}</strong>
              <small className="texto-suave">{s.data_marcada ? dataCurta(s.data_marcada) : ''}
                {s.estado === 'encerrada' && s.terminou_em ? ` · terminou ${haQuanto(s.terminou_em)}` : ''}</small>
            </button>
          </li>
        ))}
      </ol>

      {atual && (
        <DetalheDaSessao key={atual.id} sessao={atual} campanha={campanha} souMestre={souMestre} eu={eu} membros={membros}
          agir={agir} sinal={sinal} />
      )}
    </section>
  );
}

function NovaSessao({ aoCriar }) {
  const [titulo, setTitulo] = useState('');
  const [data, setData] = useState('');
  return (
    <form className="cartao nova-sessao" onSubmit={(e) => { e.preventDefault(); aoCriar({ titulo: titulo.trim(), data_marcada: data || null }); setTitulo(''); setData(''); }}>
      <label>Título da próxima sessão <input value={titulo} maxLength={120} onChange={(e) => setTitulo(e.target.value)} placeholder="A ponte quebrada" /></label>
      <label>Data <input type="date" value={data} onChange={(e) => setData(e.target.value)} /></label>
      <button className="botao-sec">+ Nova sessão</button>
    </form>
  );
}

function DetalheDaSessao({ sessao, campanha, souMestre, eu, membros, agir, sinal }) {
  const [aba, setAba] = useState('momentos');
  const [registros, setRegistros] = useState([]);
  const [rolagens, setRolagens] = useState([]);
  const [resumo, setResumo] = useState(sessao.resumo || '');
  const [encerrando, setEncerrando] = useState(false);
  const preparo = sessao.estado === 'preparo';

  const carregar = useCallback(() => {
    if (preparo) return;
    api.listarRegistros(sessao.id).then(setRegistros).catch(() => {});
    api.listarRolagens(campanha.id, { sessaoId: sessao.id, limite: 200 }).then(setRolagens).catch(() => {});
  }, [sessao.id, campanha.id, preparo]);
  useEffect(() => {
    carregar();
    if (sessao.estado !== 'ao_vivo') return undefined;
    const id = setInterval(carregar, 15000);
    return () => clearInterval(id);
  }, [carregar, sessao.estado]);
  useEffect(() => { carregar(); }, [sinal]);

  const apelido = (id) => (id === eu.id ? 'você' : membros.find((m) => m.usuario_id === id)?.perfis?.apelido || 'alguém');
  const personagem = (id) => membros.find((m) => m.ficha_id === id)?.personagem_nome || '';
  const contagem = (id) => (id === 'rolagens' ? rolagens.length : registros.filter((r) => r.aba === id).length);

  return (
    <article className="cartao sessao-detalhe" aria-label={tituloDaSessao(sessao)}>
      <header className="sessao-cabeca">
        <div>
          <p className="sessao-estado" data-estado={sessao.estado}>{ESTADO_DA_SESSAO[sessao.estado].icone} {ESTADO_DA_SESSAO[sessao.estado].nome}</p>
          <h3>{tituloDaSessao(sessao)}</h3>
          <p className="texto-suave pequeno">
            {sessao.data_marcada && `Marcada para ${dataCurta(sessao.data_marcada)}. `}
            {sessao.comecou_em && `Começou ${new Date(sessao.comecou_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}. `}
            {sessao.terminou_em && `Terminou ${new Date(sessao.terminou_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.`}
          </p>
        </div>
        {souMestre && (
          <div className="acoes">
            {preparo && <button className="botao" onClick={() => agir(() => api.comecarSessao(sessao.id))}>▶ Começar sessão</button>}
            {preparo && <button className="botao-sec botao-pequeno perigo" onClick={() => window.confirm('Apagar esta sessão em preparo?') && agir(() => api.apagarSessao(sessao.id))}>Apagar</button>}
            {sessao.estado === 'ao_vivo' && !encerrando && <button className="botao" onClick={() => setEncerrando(true)}>■ Encerrar sessão</button>}
          </div>
        )}
      </header>

      {souMestre && (encerrando || sessao.estado === 'encerrada') && (
        <div className="sessao-resumo-editor">
          <label htmlFor={`resumo-${sessao.id}`}>Resumo da sessão <small className="texto-suave">(o grupo vê)</small></label>
          <textarea id={`resumo-${sessao.id}`} rows={4} maxLength={8000} value={resumo} onChange={(e) => setResumo(e.target.value)}
            placeholder="O que aconteceu, quem apareceu, o que foi ganho, o gancho para a próxima…" />
          <div className="acoes">
            {encerrando
              ? <>
                  <button className="botao" onClick={() => agir(async () => { await api.encerrarSessao(sessao.id, resumo.trim()); setEncerrando(false); })}>Encerrar e guardar o resumo</button>
                  <button className="botao-sec botao-pequeno" onClick={() => setEncerrando(false)}>Voltar</button>
                </>
              : <button className="botao-sec botao-pequeno" disabled={resumo === (sessao.resumo || '')} onClick={() => agir(() => api.atualizarSessao(sessao.id, { resumo: resumo.trim() }))}>Salvar resumo</button>}
          </div>
        </div>
      )}
      {!souMestre && sessao.resumo && <blockquote className="sessao-resumo">{sessao.resumo}</blockquote>}

      {preparo ? (
        <p className="texto-suave">🛠 Em preparo: os jogadores ainda não veem esta sessão e nada é registrado. Prepare os mapas na aba 🗺 Mesa (eles podem ser ligados a esta sessão).</p>
      ) : (
        <>
          <div className="sessao-abas" role="tablist" aria-label="Registros da sessão">
            {ABAS_DA_SESSAO.map((a) => (
              <button key={a.id} role="tab" aria-selected={aba === a.id} onClick={() => setAba(a.id)}>
                <span aria-hidden="true">{a.icone}</span> {a.nome} <small>({contagem(a.id)})</small>
              </button>
            ))}
          </div>
          {aba === 'momentos' && souMestre && sessao.estado !== 'preparo' && (
            <NovoMomento aoEscrever={(texto, visivel) => agir(async () => { await api.escreverMomento(campanha.id, sessao.id, texto, visivel); carregar(); })} />
          )}
          {aba === 'rolagens' ? (
            <ol className="bandeja-lista">
              {rolagens.length === 0 && <li className="texto-suave">Nenhuma rolagem nesta sessão.</li>}
              {rolagens.map((r) => (
                <LinhaDeRolagem key={r.id} r={r} quem={apelido(r.autor_id)} personagem={personagem(r.ficha_id)}
                  podeRevelar={souMestre && r.autor_id === eu.id && r.secreta && !r.revelada}
                  aoRevelar={() => agir(async () => { await api.revelarRolagem(r.id); carregar(); })} />
              ))}
            </ol>
          ) : (
            <ol className="lista-registros">
              {registros.filter((r) => r.aba === aba).length === 0 && <li className="texto-suave">Nada registrado aqui ainda.</li>}
              {registros.filter((r) => r.aba === aba).map((r) => (
                <li key={r.id} data-escondido={!r.visivel || undefined}>
                  <p>{r.texto}</p>
                  <small className="texto-suave">{new Date(r.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    {!r.visivel && ' · 🙈 só o mestre vê'}</small>
                  {souMestre && (
                    <span className="registro-acoes">
                      <button className="link-botao" onClick={() => agir(async () => { await api.mostrarRegistro(r.id, !r.visivel); carregar(); })}>
                        {r.visivel ? 'Esconder dos jogadores' : 'Mostrar aos jogadores'}
                      </button>
                      {r.aba === 'momentos' && <button className="link-botao" onClick={() => window.confirm('Apagar este momento?') && agir(async () => { await api.apagarRegistro(r.id); carregar(); })}>Apagar</button>}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </article>
  );
}

function NovoMomento({ aoEscrever }) {
  const [texto, setTexto] = useState('');
  const [visivel, setVisivel] = useState(true);
  return (
    <form className="novo-momento" onSubmit={(e) => { e.preventDefault(); if (texto.trim()) { aoEscrever(texto.trim(), visivel); setTexto(''); } }}>
      <label htmlFor="momento-texto" className="sr-only">Novo momento</label>
      <textarea id="momento-texto" rows={2} maxLength={4000} value={texto} onChange={(e) => setTexto(e.target.value)}
        placeholder="Registre um cenário ou momento: “O grupo chegou à ponte quebrada…”" />
      <div className="acoes">
        <label className="campo-check"><input type="checkbox" checked={visivel} onChange={(e) => setVisivel(e.target.checked)} /> Os jogadores podem ver</label>
        <button className="botao-sec botao-pequeno" disabled={!texto.trim()}>Registrar</button>
      </div>
    </form>
  );
}
