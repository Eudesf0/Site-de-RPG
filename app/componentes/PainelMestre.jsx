// =====================================================================
// PainelMestre.jsx — Ferramentas só do mestre: convite e apagar.
// (As regras e os itens ficam na aba "Regras e itens".)
// =====================================================================
import { useState } from 'react';
import * as api from '../api.js';
import { linkDeConvite } from '../logica.js';
import { removerCampanha } from '../../js/campanha.js';

export function PainelMestre({ campanha, aoTrocarConvite, ir }) {
  const [aviso, setAviso] = useState('');
  const link = linkDeConvite(location.origin, location.pathname, campanha.codigo_convite);

  const copiar = async (texto, msg) => {
    try { await navigator.clipboard.writeText(texto); setAviso(msg); } catch { setAviso('Não consegui copiar: selecione e copie manualmente.'); }
  };
  const trocar = async () => {
    if (!confirm('Gerar um convite novo? O link e o código antigos param de funcionar (quem já entrou continua).')) return;
    try { aoTrocarConvite(await api.novoConvite(campanha.id)); setAviso('Convite novo gerado.'); } catch (e) { setAviso(e.message); }
  };
  const apagar = async () => {
    const r = prompt(`Isto apaga a campanha, a sala, os canais e TODAS as mensagens. As fichas continuam com os jogadores.\nDigite o nome da campanha para confirmar:\n${campanha.nome}`);
    if (r?.trim() !== campanha.nome) return;
    try { await api.apagarCampanha(campanha.id); removerCampanha(campanha.id); ir({ tela: 'lista' }, { substituir: true }); } catch (e) { setAviso(e.message); }
  };

  return (
    <div className="painel-mestre">
      <h2>Convidar jogadores</h2>
      <p>Mande o link — ou só o código, que o jogador digita em <strong>Campanhas → Entrar com código</strong>.</p>
      <div className="convite-codigo" aria-label="Código do convite">{campanha.codigo_convite}</div>
      <label className="convite">Link de convite
        <input readOnly value={link} onFocus={(e) => e.target.select()} />
      </label>
      <div className="acoes">
        <button className="botao botao-pequeno" onClick={() => copiar(link, 'Link copiado! Mande para os jogadores.')}>Copiar link</button>
        <button className="botao-sec botao-pequeno" onClick={() => copiar(campanha.codigo_convite, 'Código copiado!')}>Copiar código</button>
        <button className="botao-sec botao-pequeno" onClick={trocar}>Gerar novo</button>
      </div>
      {aviso && <p className="status" role="status">{aviso}</p>}
      <button className="link-botao perigo" onClick={apagar}>Apagar campanha</button>
    </div>
  );
}
