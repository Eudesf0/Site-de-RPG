// =====================================================================
// Voz.jsx — Sala de voz (por enquanto, quem está presente).
//
// REALIDADE TÉCNICA: voz de verdade usa WebRTC — os navegadores falam
// direto entre si (P2P), e o Supabase Realtime serve só de "telefonista"
// para combinar a ligação. Funciona bem até ~5 pessoas; mais que isso
// pede um servidor de mídia (SFU). Ver docs/FASE-2-MESA.md, seção 10.
// =====================================================================
import { nomeDoMembro } from '../logica.js';

export function Voz({ membros, online }) {
  const presentes = membros.filter((m) => online.includes(m.usuario_id));
  return (
    <div className="voz">
      <div className="voz-palco">
        {presentes.length === 0 && <p className="vazio">Ninguém com a sala aberta agora.</p>}
        {presentes.map((m) => {
          const n = nomeDoMembro(m);
          return (
            <div key={m.usuario_id} className="voz-pessoa" data-papel={m.papel}>
              <span className="voz-avatar" aria-hidden="true">{n.principal.slice(0, 1).toUpperCase()}</span>
              <strong>{n.principal}</strong>
              <small>{n.secundario}</small>
            </div>
          );
        })}
      </div>
      <p className="aviso">🔊 <strong>Em construção:</strong> a conversa por voz vem na próxima etapa (direto entre os navegadores, sem custo).
        Por enquanto, aqui você vê quem está com a sala aberta.</p>
    </div>
  );
}
