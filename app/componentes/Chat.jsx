// =====================================================================
// Chat.jsx — Lista de mensagens + caixa de escrever.
// Enter envia; Shift+Enter quebra a linha.
// =====================================================================
import { useEffect, useRef, useState } from 'react';
import { nomeDoMembro, horaCurta } from '../logica.js';
import { Carregando } from './Carregando.jsx';

export function Chat({ mensagens, membros, eu, aoEnviar, rotulo }) {
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const lista = useRef(null);

  // Rola SÓ a lista de mensagens até o fim (scrollIntoView rolaria a página toda)
  useEffect(() => { if (lista.current) lista.current.scrollTop = lista.current.scrollHeight; }, [mensagens?.length]);

  const enviar = async (e) => {
    e?.preventDefault();
    const t = texto.trim();
    if (!t || enviando) return;
    setEnviando(true); setErro('');
    try { await aoEnviar(t); setTexto(''); } catch (err) { setErro(err.message); } finally { setEnviando(false); }
  };

  const autor = (id) => membros.find((m) => m.usuario_id === id);

  return (
    <div className="chat">
      <ol ref={lista} className="chat-lista" aria-live="polite">
        {mensagens === undefined && <Carregando como="li" texto="Carregando a conversa…" />}
        {mensagens?.length === 0 && <li className="vazio">Nada por aqui ainda. Diga olá!</li>}
        {mensagens?.map((m, i) => {
          const a = autor(m.autor_id);
          const nome = a ? nomeDoMembro(a) : { principal: 'ex-membro', secundario: '' };
          const anterior = mensagens[i - 1];
          const emSequencia = anterior && anterior.autor_id === m.autor_id && anterior.tipo === 'texto' && m.tipo === 'texto'
            && new Date(m.criada_em) - new Date(anterior.criada_em) < 5 * 60 * 1000;
          if (m.tipo === 'sistema') {
            return <li key={m.id} className="msg msg-sistema"><strong>{nome.principal}</strong> {m.texto} <time>{horaCurta(m.criada_em)}</time></li>;
          }
          return (
            <li key={m.id} className={`msg${m.autor_id === eu.id ? ' msg-minha' : ''}${emSequencia ? ' msg-seguida' : ''}`}>
              {!emSequencia && (
                <div className="msg-cabeca">
                  <strong className="msg-autor" data-papel={a?.papel}>{nome.principal}</strong>
                  {nome.secundario && <span className="msg-conta">{nome.secundario}</span>}
                  <time dateTime={m.criada_em}>{horaCurta(m.criada_em)}</time>
                </div>
              )}
              {m.tipo === 'ficha' ? <FichaEntregue dados={m.dados} texto={m.texto} /> : <p className="msg-texto">{m.texto}</p>}
            </li>
          );
        })}
      </ol>
      <form className="chat-escrever" onSubmit={enviar}>
        <label className="sr-only" htmlFor="chat-texto">Mensagem</label>
        <textarea id="chat-texto" rows={1} maxLength={2000} value={texto} placeholder={`Escrever em ${rotulo?.nome || 'canal'}…`}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) enviar(e); }} />
        <button className="botao" disabled={enviando || !texto.trim()}>Enviar</button>
      </form>
      {erro && <p className="status" data-tipo="erro" role="alert">{erro}</p>}
    </div>
  );
}

function FichaEntregue({ dados, texto }) {
  if (!dados) return <p className="msg-texto">{texto}</p>;
  return (
    <div className="ficha-entregue">
      <span className="ficha-entregue-selo">📜 Ficha entregue</span>
      <strong>{dados.nome}</strong>
      <span>{[dados.classe, `nível ${dados.nivel}`].filter(Boolean).join(' · ')}</span>
      <span>PV {dados.pv?.atual}/{dados.pv?.max} · CA {dados.ca}</span>
    </div>
  );
}
