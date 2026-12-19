// =====================================================================
// Convite.jsx — Prévia do convite: mostra a campanha ANTES de entrar.
// =====================================================================
import { useEffect, useState } from 'react';
import { verConvite, entrarNaCampanha } from '../api.js';
import { NOME_DO_PACOTE, TEMA_DO_PACOTE } from '../logica.js';
import { LeituraDoPacto } from '../componentes/Pacto.jsx';

export function Convite({ codigo, ir }) {
  const [convite, setConvite] = useState(undefined);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [concordo, setConcordo] = useState(false);

  useEffect(() => {
    localStorage.removeItem('toca.convite.pendente');
    verConvite(codigo).then(setConvite).catch((e) => { setErro(e.message); setConvite(null); });
  }, [codigo]);

  const entrar = async () => {
    setOcupado(true); setErro('');
    try {
      const id = await entrarNaCampanha(codigo, convite.pacto_versao ?? null);
      ir({ tela: 'campanha', campanhaId: id, aba: 'sala' }, { substituir: true });
    } catch (e) { setErro(e.message); setOcupado(false); }
  };

  if (convite === undefined) return <p className="vazio">Abrindo o convite…</p>;
  if (!convite) {
    return (
      <section className="cartao sala-aviso">
        <h1>Convite não encontrado</h1>
        <p>{erro || 'Este convite não existe ou o mestre gerou um novo. Peça o link atualizado.'}</p>
        <button className="botao-sec" onClick={() => ir({ tela: 'lista' })}>Minhas campanhas</button>
      </section>
    );
  }
  return (
    <section className="cartao sala-aviso" data-tema={TEMA_DO_PACOTE[convite.pacote]}>
      <p className="texto-suave">Convite para a campanha</p>
      <h1>{convite.nome}</h1>
      <p>{NOME_DO_PACOTE[convite.pacote]} · mestre: <strong>{convite.mestre || 'sem apelido'}</strong></p>
      {convite.descricao && <p className="descricao-curta">{convite.descricao}</p>}
      {!convite.ja_sou_membro && convite.pacto_versao !== undefined && (
        <div className="pacto-convite">
          <h2>🤝 O pacto desta mesa</h2>
          <p className="texto-suave">Antes de entrar, leia o que o mestre combinou. Se não concordar, você não entra.</p>
          <LeituraDoPacto pacto={convite.pacto} />
          <label className="campo-check">
            <input type="checkbox" checked={concordo} onChange={(e) => setConcordo(e.target.checked)} />
            <span>Li e concordo com o pacto da mesa.</span>
          </label>
        </div>
      )}
      {erro && <p className="status" data-tipo="erro" role="alert">{erro}</p>}
      <div className="acoes">
        {convite.ja_sou_membro
          ? <button className="botao" onClick={() => ir({ tela: 'campanha', campanhaId: convite.campanha_id, aba: 'sala' }, { substituir: true })}>Você já está nela — abrir a sala</button>
          : <button className="botao" disabled={ocupado || (convite.pacto_versao !== undefined && !concordo)} aria-busy={ocupado} onClick={entrar}>{ocupado ? 'Entrando…' : 'Concordo e entrar como jogador'}</button>}
        <button className="botao-sec" onClick={() => ir({ tela: 'lista' })}>{convite.ja_sou_membro ? 'Agora não' : 'Não concordo / agora não'}</button>
      </div>
    </section>
  );
}
