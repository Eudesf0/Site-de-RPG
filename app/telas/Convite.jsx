// =====================================================================
// Convite.jsx — Prévia do convite: mostra a campanha ANTES de entrar.
// =====================================================================
import { useEffect, useState } from 'react';
import { verConvite, entrarNaCampanha } from '../api.js';
import { NOME_DO_PACOTE, TEMA_DO_PACOTE } from '../logica.js';

export function Convite({ codigo, ir }) {
  const [convite, setConvite] = useState(undefined);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    localStorage.removeItem('toca.convite.pendente');
    verConvite(codigo).then(setConvite).catch((e) => { setErro(e.message); setConvite(null); });
  }, [codigo]);

  const entrar = async () => {
    setOcupado(true); setErro('');
    try {
      const id = await entrarNaCampanha(codigo);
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
      {erro && <p className="status" data-tipo="erro" role="alert">{erro}</p>}
      <div className="acoes">
        {convite.ja_sou_membro
          ? <button className="botao" onClick={() => ir({ tela: 'campanha', campanhaId: convite.campanha_id, aba: 'sala' }, { substituir: true })}>Você já está nela — abrir a sala</button>
          : <button className="botao" disabled={ocupado} onClick={entrar}>{ocupado ? 'Entrando…' : 'Entrar como jogador'}</button>}
        <button className="botao-sec" onClick={() => ir({ tela: 'lista' })}>Agora não</button>
      </div>
    </section>
  );
}
