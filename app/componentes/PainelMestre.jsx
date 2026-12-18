// =====================================================================
// PainelMestre.jsx — Ferramentas só do mestre: convite e regras.
// =====================================================================
import { useState } from 'react';
import * as api from '../api.js';
import { linkDeConvite, configDaCampanhaLocal } from '../logica.js';
import { obterCampanha as campanhaLocal } from '../../js/campanha.js';

export function PainelMestre({ campanha, aoMudar, ir }) {
  const [aviso, setAviso] = useState('');
  const link = linkDeConvite(location.origin, location.pathname, campanha.codigo_convite);
  const local = campanhaLocal(campanha.id);
  const temRegrasLocais = local && !local.daNuvem;

  const copiar = async () => {
    try { await navigator.clipboard.writeText(link); setAviso('Link copiado! Mande para os jogadores.'); } catch { setAviso('Copie o link acima manualmente.'); }
  };
  const trocar = async () => {
    if (!confirm('Gerar um convite novo? O link antigo para de funcionar (quem já entrou continua).')) return;
    try { const codigo = await api.novoConvite(campanha.id); aoMudar({ ...campanha, codigo_convite: codigo }); setAviso('Convite novo gerado.'); } catch (e) { setAviso(e.message); }
  };
  const enviarRegras = async () => {
    try {
      const config = configDaCampanhaLocal(local);
      await api.atualizarCampanha(campanha.id, { config, descricao: local.descricao || campanha.descricao });
      aoMudar({ ...campanha, config });
      setAviso('Regras da página Campanhas enviadas para a sala.');
    } catch (e) { setAviso(e.message); }
  };
  const apagar = async () => {
    const r = prompt(`Isto apaga a sala, os canais e TODAS as mensagens. As fichas continuam com os jogadores.\nDigite o nome da campanha para confirmar:\n${campanha.nome}`);
    if (r?.trim() !== campanha.nome) return;
    try { await api.apagarCampanha(campanha.id); ir({ tela: 'lista' }, { substituir: true }); } catch (e) { setAviso(e.message); }
  };

  return (
    <div className="painel-mestre">
      <h2>Mestre</h2>
      <label className="convite">Link de convite
        <input readOnly value={link} onFocus={(e) => e.target.select()} />
      </label>
      <div className="acoes">
        <button className="botao botao-pequeno" onClick={copiar}>Copiar link</button>
        <button className="botao-sec botao-pequeno" onClick={trocar}>Gerar novo</button>
      </div>
      {temRegrasLocais && (
        <p className="texto-suave">Esta sala veio da sua campanha “{local.nome}”. Mudou classes ou itens lá?{' '}
          <button className="link-botao" onClick={enviarRegras}>Enviar as regras atualizadas</button></p>
      )}
      {(!local || local.daNuvem) && <p className="texto-suave">Classes liberadas e nomes trocados: por enquanto, monte na página <a href="campanhas.html">Campanhas</a> e escolha “Começar de uma campanha” ao criar a sala. Editar direto aqui vem em breve.</p>}
      {aviso && <p className="status" role="status">{aviso}</p>}
      <button className="link-botao perigo" onClick={apagar}>Apagar campanha</button>
    </div>
  );
}
