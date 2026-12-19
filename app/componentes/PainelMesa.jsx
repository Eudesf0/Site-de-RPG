// =====================================================================
// PainelMesa.jsx — O topo do canal "mesa".
//   • Jogador: escolhe uma ficha da nuvem e entrega ao mestre.
//   • Mestre: vê o cartão da ficha que o jogador entregou.
// =====================================================================
import { useEffect, useState } from 'react';
import * as api from '../api.js';
import { resumoDaFicha } from '../logica.js';
import { obterFicha, gravarDaNuvem } from '../../js/armazenamento.js';
import { Carregando } from './Carregando.jsx';

export function PainelMesa({ canal, dono, eu, souMestre, campanhaId, aoVincular }) {
  const minha = canal.dono_id === eu.id;
  if (minha) return <EntregarFicha dono={dono} eu={eu} campanhaId={campanhaId} canalMesaId={canal.id} aoVincular={aoVincular} />;
  if (souMestre) return <FichaDoJogador dono={dono} />;
  return null;
}

/**
 * O jogador entrega uma ficha da nuvem ao mestre. Respeita o limite de
 * fichas liberadas (migração 005): sem vaga, escolhe qual sai para dar
 * lugar — ou pede mais uma ao mestre na aba Personagens.
 */
export function EntregarFicha({ dono, eu, campanhaId, canalMesaId, aoVincular }) {
  const [fichas, setFichas] = useState(null);
  const [escolhida, setEscolhida] = useState('');
  const [tirar, setTirar] = useState('');
  const [estado, setEstado] = useState({ ocupado: false, msg: '', tipo: '' });

  const carregar = () => api.minhasFichasNuvem(eu.id).then((l) => {
    setFichas(l);
    const livres = l.filter((f) => f.campanha_id !== campanhaId);
    setEscolhida((atual) => (l.some((f) => f.id === atual) ? atual : (livres[0]?.id || dono?.ficha_id || l[0]?.id || '')));
  }).catch((e) => setEstado({ msg: e.message, tipo: 'erro' }));
  useEffect(() => { carregar(); }, [eu.id]);

  const ligadas = (fichas || []).filter((f) => f.campanha_id === campanhaId);
  const liberadas = dono?.fichas_liberadas ?? 1;
  const ficha = fichas?.find((f) => f.id === escolhida);
  const jaLigada = ficha?.campanha_id === campanhaId;
  const semVaga = !jaLigada && ligadas.length >= liberadas;
  const tirarValido = semVaga && ligadas.some((f) => f.id === tirar);
  useEffect(() => { if (semVaga && !ligadas.some((f) => f.id === tirar)) setTirar(dono?.ficha_id && ligadas.some((f) => f.id === dono.ficha_id) ? dono.ficha_id : (ligadas[0]?.id || '')); }, [semVaga, escolhida, fichas]);

  const entregar = async () => {
    if (!ficha) return;
    setEstado({ ocupado: true, msg: '', tipo: '' });
    try {
      const dados = await api.vincularFicha({
        campanhaId, ficha, canalMesaId, resumo: resumoDaFicha(ficha.dados), tirar: semVaga ? tirar : null,
      });
      if (obterFicha(ficha.id)) gravarDaNuvem(dados);   // a cópia do aparelho também fica ligada
      const saiu = semVaga ? tirar : null;
      if (saiu && obterFicha(saiu)) {
        const velha = obterFicha(saiu);
        gravarDaNuvem({ ...velha, campanhaId: '', atualizadaEm: new Date().toISOString() });
      }
      await carregar();
      setEstado({ msg: jaLigada ? 'Entregue de novo: o mestre recebeu o cartão atualizado.' : 'Ficha entregue! O mestre já pode vê-la.', tipo: 'ok' });
      aoVincular();
    } catch (e) { setEstado({ msg: e.message, tipo: 'erro' }); }
  };

  const nome = (f) => f.dados?.nome || f.nome || 'Sem nome';
  return (
    <div className="painel-mesa">
      {ligadas.length > 0
        ? <p>Nesta campanha: {ligadas.map((f) => <strong key={f.id}>{nome(f)}{f.id === dono?.ficha_id ? ' ⭐' : ''} </strong>)}
            <span className="texto-suave">({ligadas.length} de {liberadas} ficha(s) liberadas)</span></p>
        : <p>Entregue sua ficha ao mestre: ele passa a ver o seu personagem inteiro e acompanha as mudanças.</p>}
      {fichas === null && <Carregando emLinha texto="Procurando suas fichas na nuvem…" />}
      {fichas?.length === 0 && (
        <p className="aviso">Nenhuma ficha sua na nuvem ainda. Crie uma em <a href="fichas.html">Fichas</a> — com a conta ligada,
          ela sobe sozinha (dá para conferir na página <a href="conta.html">Conta</a>).</p>
      )}
      {fichas?.length > 0 && (
        <div className="acoes entregar-linha">
          <label htmlFor="ficha-entregar">Ficha</label>
          <select id="ficha-entregar" value={escolhida} onChange={(e) => setEscolhida(e.target.value)}>
            {fichas.map((f) => <option key={f.id} value={f.id}>{nome(f)}{f.campanha_id === campanhaId ? ' ✓ (já entregue)' : ''}</option>)}
          </select>
          {semVaga && (
            <>
              <label htmlFor="ficha-tirar">no lugar de</label>
              <select id="ficha-tirar" value={tirar} onChange={(e) => setTirar(e.target.value)}>
                {ligadas.map((f) => <option key={f.id} value={f.id}>{nome(f)}</option>)}
              </select>
            </>
          )}
          <button className="botao botao-pequeno" disabled={estado.ocupado || !escolhida || (semVaga && !tirarValido)} aria-busy={!!estado.ocupado} onClick={entregar}>
            {estado.ocupado ? 'Entregando…' : jaLigada ? 'Entregar de novo' : semVaga ? 'Trocar' : 'Entregar ao mestre'}
          </button>
        </div>
      )}
      {semVaga && <p className="texto-suave pequeno">Suas {liberadas} vaga(s) estão ocupadas: a ficha escolhida entra e a outra sai da campanha (continua sua). Para ter mais uma, peça ao mestre na aba 🧙 Personagens.</p>}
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
