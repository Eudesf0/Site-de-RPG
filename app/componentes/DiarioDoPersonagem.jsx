// =====================================================================
// DiarioDoPersonagem.jsx — O diário de UM personagem nesta campanha.
//   • Anotações do jogador sobre o personagem (cada uma carimbada com a
//     sessão ao vivo, se houver).
//   • As rolagens do personagem, se o jogador quiser guardar as não
//     oficiais também (pergunta uma vez; dá para mudar depois).
//   • Números do personagem (base para a tabela e o ranking da campanha).
// O mestre lê; só o jogador escreve.
// =====================================================================
import { useCallback, useEffect, useState } from 'react';
import * as api from '../api.js';
import { estatisticasDeRolagens, haQuanto } from '../logica.js';
import { LinhaDeRolagem } from './Dados.jsx';
import { Carregando } from './Carregando.jsx';

export function DiarioDoPersonagem({ campanha, ficha, membro, souDono, sessoes = [], aoMudarMembro, aoFechar }) {
  const [notas, setNotas] = useState(null);
  const [rolagens, setRolagens] = useState([]);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const nome = ficha.dados?.nome || 'personagem';

  const carregar = useCallback(() => {
    api.listarDiario(campanha.id, ficha.id).then(setNotas).catch((e) => { setErro(e.message); setNotas([]); });
    api.listarRolagens(campanha.id, { fichaId: ficha.id, limite: 200 }).then(setRolagens).catch(() => {});
  }, [campanha.id, ficha.id]);
  useEffect(() => { carregar(); }, [carregar]);

  const agir = async (fn) => { setErro(''); try { await fn(); carregar(); } catch (e) { setErro(e.message); } };
  const guardar = membro?.guardar_rolagens;
  const numero = (id) => sessoes.find((s) => s.id === id)?.numero;
  const est = estatisticasDeRolagens(rolagens);

  return (
    <section className="cartao diario-personagem" aria-label={`Diário de ${nome}`}>
      <header className="fc-topo">
        <h3>📓 Diário de {nome}</h3>
        {aoFechar && <button className="botao-sec botao-pequeno" onClick={aoFechar}>Fechar</button>}
      </header>
      {erro && <p className="status" data-tipo="erro" role="alert">{erro}</p>}

      {souDono && guardar === null && (
        <div className="pergunta-rolagens">
          <p><strong>Quer guardar as suas rolagens neste diário?</strong> As oficiais (para a mesa) já ficam na sessão.
            Se disser sim, as que você rolar <em>só para você</em> também ficam guardadas aqui — só você vê.</p>
          <div className="acoes">
            <button className="botao botao-pequeno" onClick={() => agir(async () => { await api.definirGuardarRolagens(campanha.id, membro.usuario_id, true); aoMudarMembro(); })}>Sim, guardar</button>
            <button className="botao-sec botao-pequeno" onClick={() => agir(async () => { await api.definirGuardarRolagens(campanha.id, membro.usuario_id, false); aoMudarMembro(); })}>Não, obrigado</button>
          </div>
        </div>
      )}
      {souDono && guardar !== null && guardar !== undefined && (
        <p className="texto-suave pequeno">
          {guardar ? '🗂 Suas rolagens “só para você” também ficam guardadas aqui.' : '🗂 Só as rolagens oficiais ficam guardadas.'}{' '}
          <button className="link-botao" onClick={() => agir(async () => { await api.definirGuardarRolagens(campanha.id, membro.usuario_id, !guardar); aoMudarMembro(); })}>
            {guardar ? 'Parar de guardar' : 'Guardar também as minhas'}
          </button>
        </p>
      )}

      <dl className="numeros-personagem" aria-label="Números do personagem">
        <div><dt>Rolagens</dt><dd>{est.rolagens}</dd></div>
        <div><dt>Oficiais</dt><dd>{est.oficiais}</dd></div>
        <div><dt>Média no d20</dt><dd>{est.mediaD20 ?? '—'}</dd></div>
        <div><dt>20 natural</dt><dd>{est.criticos}</dd></div>
        <div><dt>1 natural</dt><dd>{est.falhas}</dd></div>
        <div><dt>Maior total</dt><dd>{est.maiorTotal ?? '—'}</dd></div>
      </dl>

      {souDono && (
        <form className="nova-nota" onSubmit={(e) => { e.preventDefault(); if (texto.trim()) agir(async () => { await api.escreverNoDiario(campanha.id, ficha.id, texto.trim()); setTexto(''); }); }}>
          <label htmlFor={`nota-${ficha.id}`} className="sr-only">Nova anotação</label>
          <textarea id={`nota-${ficha.id}`} rows={2} maxLength={4000} value={texto} onChange={(e) => setTexto(e.target.value)}
            placeholder={`O que ${nome} viveu, descobriu ou prometeu…`} />
          <button className="botao-sec botao-pequeno" disabled={!texto.trim()}>Anotar</button>
        </form>
      )}

      <h4>Anotações</h4>
      {notas === null && <Carregando texto="Abrindo o diário…" />}
      {notas?.length === 0 && <p className="texto-suave pequeno">{souDono ? 'Nada anotado ainda.' : 'O jogador ainda não anotou nada.'}</p>}
      <ol className="lista-registros">
        {(notas || []).map((n) => (
          <li key={n.id}>
            <p>{n.texto}</p>
            <small className="texto-suave">{numero(n.sessao_id) ? `Sessão ${numero(n.sessao_id)} · ` : 'Fora de sessão · '}{haQuanto(n.criado_em)}</small>
            {souDono && <span className="registro-acoes"><button className="link-botao" onClick={() => window.confirm('Apagar esta anotação?') && agir(() => api.apagarDoDiario(n.id))}>Apagar</button></span>}
          </li>
        ))}
      </ol>

      {rolagens.length > 0 && (
        <>
          <h4>Rolagens de {nome}</h4>
          <ol className="bandeja-lista">
            {rolagens.slice(0, 30).map((r) => <LinhaDeRolagem key={r.id} r={r} quem={souDono ? 'você' : 'jogador'} />)}
          </ol>
        </>
      )}
    </section>
  );
}
