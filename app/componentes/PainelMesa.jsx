// =====================================================================
// PainelMesa.jsx — O topo do canal "mesa".
//   • Jogador: escolhe uma ficha da nuvem e entrega ao mestre.
//   • Mestre: vê o cartão da ficha que o jogador entregou.
// =====================================================================
import { useEffect, useState } from 'react';
import * as api from '../api.js';
import { resumoDaFicha } from '../logica.js';
import { obterFicha, gravarDaNuvem } from '../../js/armazenamento.js';

export function PainelMesa({ canal, dono, eu, souMestre, campanhaId, aoVincular }) {
  const minha = canal.dono_id === eu.id;
  if (minha) return <EntregarFicha dono={dono} eu={eu} campanhaId={campanhaId} canalMesaId={canal.id} aoVincular={aoVincular} />;
  if (souMestre) return <FichaDoJogador dono={dono} />;
  return null;
}

export function EntregarFicha({ dono, eu, campanhaId, canalMesaId, aoVincular }) {
  const [fichas, setFichas] = useState(null);
  const [escolhida, setEscolhida] = useState('');
  const [estado, setEstado] = useState({ ocupado: false, msg: '', tipo: '' });

  useEffect(() => {
    api.minhasFichasNuvem(eu.id).then((l) => {
      setFichas(l);
      setEscolhida(dono?.ficha_id && l.some((f) => f.id === dono.ficha_id) ? dono.ficha_id : (l[0]?.id || ''));
    }).catch((e) => setEstado({ msg: e.message, tipo: 'erro' }));
  }, [eu.id]);

  const entregar = async () => {
    const ficha = fichas.find((f) => f.id === escolhida);
    if (!ficha) return;
    setEstado({ ocupado: true, msg: '', tipo: '' });
    try {
      const dados = await api.vincularFicha({
        campanhaId, ficha, meuId: eu.id, canalMesaId, resumo: resumoDaFicha(ficha.dados),
      });
      if (obterFicha(ficha.id)) gravarDaNuvem(dados);   // a cópia do aparelho também fica ligada
      setFichas((l) => l.map((f) => (f.id === ficha.id ? { ...f, dados, campanha_id: campanhaId } : f)));
      setEstado({ msg: 'Ficha entregue! O mestre já pode vê-la.', tipo: 'ok' });
      aoVincular();
    } catch (e) { setEstado({ msg: e.message, tipo: 'erro' }); }
  };

  const atual = fichas?.find((f) => f.id === dono?.ficha_id);
  return (
    <div className="painel-mesa">
      {atual
        ? <p>Personagem nesta campanha: <strong>{atual.dados?.nome || atual.nome}</strong>. Pode trocar ou entregar de novo (atualiza o mestre).</p>
        : <p>Entregue sua ficha ao mestre: ele passa a ver nome, classe, PV, CA e atributos, e o seu personagem aparece em destaque na lista de membros.</p>}
      {fichas === null && <p className="vazio">Procurando suas fichas na nuvem…</p>}
      {fichas?.length === 0 && (
        <p className="aviso">Nenhuma ficha sua na nuvem ainda. Crie uma em <a href="fichas.html">Fichas</a> — com a conta ligada,
          ela sobe sozinha (dá para conferir na página <a href="conta.html">Conta</a>).</p>
      )}
      {fichas?.length > 0 && (
        <div className="acoes">
          <label className="sr-only" htmlFor="ficha-entregar">Ficha</label>
          <select id="ficha-entregar" value={escolhida} onChange={(e) => setEscolhida(e.target.value)}>
            {fichas.map((f) => <option key={f.id} value={f.id}>{f.dados?.nome || f.nome || 'Sem nome'}{f.campanha_id === campanhaId ? ' ✓' : ''}</option>)}
          </select>
          <button className="botao botao-pequeno" disabled={estado.ocupado || !escolhida} onClick={entregar}>
            {estado.ocupado ? 'Entregando…' : 'Entregar ao mestre'}
          </button>
        </div>
      )}
      {estado.msg && <p className="status" data-tipo={estado.tipo} role="status">{estado.msg}</p>}
    </div>
  );
}

function FichaDoJogador({ dono }) {
  const [ficha, setFicha] = useState(undefined);
  const [erro, setErro] = useState('');
  const carregar = () => {
    if (!dono?.ficha_id) { setFicha(null); return; }
    api.obterFichaNuvem(dono.ficha_id).then(setFicha).catch((e) => setErro(e.message));
  };
  useEffect(carregar, [dono?.ficha_id]);

  if (!dono) return <div className="painel-mesa"><p className="vazio">Este jogador saiu da campanha.</p></div>;
  if (ficha === undefined) return <div className="painel-mesa"><p className="vazio">Abrindo a ficha…</p></div>;
  if (!ficha) return <div className="painel-mesa"><p className="vazio">{erro || 'Este jogador ainda não entregou uma ficha.'}</p></div>;
  return (
    <div className="painel-mesa">
      <CartaoFicha resumo={resumoDaFicha(ficha.dados)} atualizada={ficha.atualizada_em} aoAtualizar={carregar} />
    </div>
  );
}

const SIGLA = { for: 'FOR', des: 'DES', con: 'CON', int: 'INT', sab: 'SAB', car: 'CAR' };

export function CartaoFicha({ resumo, atualizada, aoAtualizar, rodape }) {
  const pct = resumo.pv.max ? Math.max(0, Math.min(100, (resumo.pv.atual / resumo.pv.max) * 100)) : 0;
  return (
    <article className="cartao-ficha-mestre">
      <header>
        <div>
          <h3>{resumo.nome}</h3>
          <span className="texto-suave">{[resumo.classe, `nível ${resumo.nivel}`].filter(Boolean).join(' · ')}</span>
        </div>
        <div className="cfm-ca" title="Classe de Armadura"><small>CA</small><strong>{resumo.ca}</strong></div>
      </header>
      <div className="cfm-pv" title="Pontos de vida">
        <span>PV {resumo.pv.atual}/{resumo.pv.max}</span>
        <span className="cfm-barra"><span style={{ width: `${pct}%` }} /></span>
      </div>
      <ul className="cfm-atributos">
        {resumo.atributos.map((a) => (
          <li key={a.id}><small>{SIGLA[a.id] || a.id.toUpperCase()}</small><strong>{a.mod}</strong><span>{a.valor}</span></li>
        ))}
      </ul>
      <footer className="texto-suave">
        {rodape || `Atualizada ${atualizada ? new Date(atualizada).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'}`}
        {aoAtualizar && <>{' · '}<button className="link-botao" onClick={aoAtualizar}>recarregar</button></>}
      </footer>
    </article>
  );
}
