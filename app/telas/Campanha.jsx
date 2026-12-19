// =====================================================================
// Campanha.jsx — A campanha aberta: cabeçalho + abas.
//   • Sala: canais, conversa, membros (todos).
//   • Mesa: o mapa de batalha com grade, zoom e régua (Fase 3).
//   • Regras e itens: o mestre edita; jogadores leem.
//
// ESTUDO APLICADO: a campanha e os membros são carregados AQUI, uma vez,
// e descem para as abas como "props". A aba Sala continua montada (só
// escondida) quando você está em Regras — assim o tempo real não para e
// as mensagens novas continuam contando.
// =====================================================================
import { useCallback, useEffect, useState } from 'react';
import * as api from '../api.js';
import { TEMA_DO_PACOTE, NOME_DO_PACOTE, campanhaParaLocal } from '../logica.js';
import { espelharCampanha, removerCampanha } from '../../js/campanha.js';
import { Sala } from './Sala.jsx';
import { Regras } from './Regras.jsx';
import { Mesa } from './Mesa.jsx';

const TEMPLATE_DO_PACOTE = { fantasia: 'fantasia-5e', noir80: 'investigacao-80s', cyber: 'neon-2099' };

export function Campanha({ rota, eu, ir }) {
  const { campanhaId, aba } = rota;
  const [campanha, setCampanha] = useState(undefined);
  const [membros, setMembros] = useState([]);
  const [erro, setErro] = useState('');

  // Se eu não apareço mais na lista, fui removido pelo mestre (ou a campanha foi apagada)
  const recarregarMembros = useCallback(() => api.listarMembros(campanhaId).then((m) => {
    if (!m.some((x) => x.usuario_id === eu.id)) { removerCampanha(campanhaId); setCampanha(null); return; }
    setMembros(m);
  }).catch(() => {}), [campanhaId, eu.id]);

  useEffect(() => {
    Promise.all([api.obterCampanha(campanhaId), api.listarMembros(campanhaId)])
      .then(([c, m]) => {
        setCampanha(c); setMembros(m);
        if (!c) removerCampanha(campanhaId);   // saí ou foi apagada: tira a cópia do aparelho
      })
      .catch((e) => { setErro(e.message); setCampanha(null); });
  }, [campanhaId]);

  const souMestre = membros.some((m) => m.usuario_id === eu.id && m.papel === 'mestre');
  const nomeMestre = membros.find((m) => m.papel === 'mestre')?.perfis?.apelido || '';

  // Mantém a cópia de leitura do aparelho igual à nuvem (a Guia da ficha usa)
  useEffect(() => {
    if (campanha && membros.length) espelharCampanha(campanhaParaLocal(campanha, { mestre: nomeMestre, papel: souMestre ? 'mestre' : 'jogador' }));
  }, [campanha, nomeMestre, souMestre]);

  if (campanha === undefined) return <p className="vazio">Abrindo a campanha…</p>;
  if (!campanha) {
    return (
      <section className="cartao sala-aviso">
        <h1>Campanha não encontrada</h1>
        <p>{erro || 'Esta campanha não existe mais ou você não faz parte dela. Peça um convite ao mestre.'}</p>
        <button className="botao-sec" onClick={() => ir({ tela: 'lista' })}>Minhas campanhas</button>
      </section>
    );
  }

  const trocarAba = (nova) => ir({ ...rota, aba: nova, canal: nova === 'sala' ? rota.canal : '' }, { substituir: true });

  return (
    <div className="campanha" data-tema={TEMA_DO_PACOTE[campanha.pacote]}>
      <header className="campanha-topo">
        <button className="sala-voltar" onClick={() => ir({ tela: 'lista' })}>‹ Minhas campanhas</button>
        <div className="campanha-titulo">
          <h1>{campanha.nome}</h1>
          <span className="texto-suave">
            {NOME_DO_PACOTE[campanha.pacote]} · {souMestre ? 'você é o mestre' : `mestre: ${nomeMestre || 'sem apelido'}`}
          </span>
        </div>
        <a className="botao-sec botao-pequeno" href={`ficha.html?novo=${TEMPLATE_DO_PACOTE[campanha.pacote]}&campanha=${campanha.id}`}>+ Ficha nesta campanha</a>
      </header>

      <div className="abas campanha-abas" role="tablist" aria-label="Partes da campanha">
        <button role="tab" aria-selected={aba === 'sala'} onClick={() => trocarAba('sala')}>💬 Sala</button>
        <button role="tab" aria-selected={aba === 'mesa'} onClick={() => trocarAba('mesa')}>🗺 Mesa</button>
        <button role="tab" aria-selected={aba === 'regras'} onClick={() => trocarAba('regras')}>{souMestre ? '✎ Regras e itens' : '📖 Regras e itens'}</button>
      </div>

      <div hidden={aba !== 'sala'}>
        <Sala campanha={campanha} membros={membros} recarregarMembros={recarregarMembros} souMestre={souMestre}
          canalInicial={rota.canal} visivel={aba === 'sala'} eu={eu} ir={ir}
          aoMudarCampanha={(nova) => setCampanha((c) => ({ ...c, ...nova }))} aoTrocarConvite={(codigo) => setCampanha((c) => ({ ...c, codigo_convite: codigo }))} />
      </div>
      {aba === 'mesa' && <Mesa campanha={campanha} souMestre={souMestre} />}
      {aba === 'regras' && <Regras campanha={campanha} souMestre={souMestre} aoMudar={setCampanha} />}
    </div>
  );
}
