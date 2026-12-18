// =====================================================================
// Membros.jsx — Quem está na campanha: personagem em destaque, conta embaixo.
// A bolinha verde vem da "presença" do tempo real (sala aberta agora).
// =====================================================================
import { nomeDoMembro } from '../logica.js';

export function Membros({ membros, online, eu, souMestre, aoAbrirMesa, aoRemover, aoSair }) {
  return (
    <div className="membros">
      <h2>Membros <span className="texto-suave">({membros.length})</span></h2>
      <ul>
        {membros.map((m) => {
          const n = nomeDoMembro(m);
          const estaOnline = online.includes(m.usuario_id);
          const clicavel = souMestre && m.papel === 'jogador';
          const conteudo = (
            <>
              <span className="membro-ponto" data-online={estaOnline} title={estaOnline ? 'Na sala agora' : 'Fora da sala'} />
              <span className="membro-nomes">
                <strong>{n.principal}{m.usuario_id === eu.id && <span className="texto-suave"> (você)</span>}</strong>
                <small>{m.papel === 'mestre' ? `👑 ${n.secundario === 'mestre' ? 'mestre' : `${n.secundario} · mestre`}` : n.secundario}</small>
              </span>
            </>
          );
          return (
            <li key={m.usuario_id} className="membro" data-papel={m.papel}>
              {clicavel
                ? <button className="membro-botao" title="Abrir a mesa deste jogador" onClick={() => aoAbrirMesa(m.usuario_id)}>{conteudo}</button>
                : <div className="membro-botao">{conteudo}</div>}
              {clicavel && (
                <button className="botao-mini membro-remover" title="Remover da campanha" aria-label={`Remover ${n.principal}`}
                  onClick={() => { if (confirm(`Remover ${n.principal} (${n.secundario}) da campanha?`)) aoRemover(m.usuario_id); }}>×</button>
              )}
            </li>
          );
        })}
      </ul>
      {!souMestre && (
        <button className="botao-sec botao-pequeno" onClick={() => { if (confirm('Sair desta campanha? Você pode voltar com um convite novo.')) aoSair(); }}>
          Sair da campanha
        </button>
      )}
    </div>
  );
}
