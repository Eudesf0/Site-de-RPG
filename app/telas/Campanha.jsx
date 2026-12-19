// =====================================================================
// Campanha.jsx — A campanha aberta: cabeçalho + seis divisões.
//   💬 Sala        — canais, conversa, membros.
//   🗺 Mesa        — o mapa de batalha (Fase 3).
//   🧙 Personagens — pacto da mesa, fichas de cada jogador (completas),
//                    pedidos de ficha extra e histórico de alterações.
//   📅 Sessões     — preparo → ao vivo → encerrada; registros e rolagens.
//   🎲 (botão)     — bandeja de dados: rolagens oficiais, secretas do mestre.
//   👹 NPCs        — (em construção) NPCs e inimigos do mestre.
//   📖 Regras      — o mestre edita classes e itens; jogadores leem.
//
// ESTUDO APLICADO: a campanha e os membros são carregados AQUI, uma vez,
// e descem para as abas como "props". A aba Sala continua montada (só
// escondida) quando você está em Regras — assim o tempo real não para e
// as mensagens novas continuam contando.
// =====================================================================
import { useCallback, useEffect, useState } from 'react';
import * as api from '../api.js';
import { TEMA_DO_PACOTE, NOME_DO_PACOTE, campanhaParaLocal, pactoPendente, sessaoAoVivo, tituloDaSessao } from '../logica.js';
import { espelharCampanha, removerCampanha } from '../../js/campanha.js';
import { Sala } from './Sala.jsx';
import { Regras } from './Regras.jsx';
import { Mesa } from './Mesa.jsx';
import { Personagens } from './Personagens.jsx';
import { EmBreve } from './EmBreve.jsx';
import { AvisoDePacto } from '../componentes/Pacto.jsx';
import { Sessoes } from './Sessoes.jsx';
import { BandejaDeDados } from '../componentes/Dados.jsx';

const DIVISOES = [
  { id: 'sala', icone: '💬', nome: 'Sala' },
  { id: 'mesa', icone: '🗺', nome: 'Mesa' },
  { id: 'personagens', icone: '🧙', nome: 'Personagens' },
  { id: 'sessoes', icone: '📅', nome: 'Sessões' },
  { id: 'npcs', icone: '👹', nome: 'NPCs' },
  { id: 'regras', icone: '📖', nome: 'Regras e itens' },
];

const TEMPLATE_DO_PACOTE = { fantasia: 'fantasia-5e', noir80: 'investigacao-80s', cyber: 'neon-2099' };

export function Campanha({ rota, eu, ir }) {
  const { campanhaId, aba } = rota;
  const [campanha, setCampanha] = useState(undefined);
  const [membros, setMembros] = useState([]);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');          // "O mestre abriu o mapa…" (some sozinho)
  const [novidadeNaMesa, setNovidadeNaMesa] = useState(false);
  const avisar = useCallback((texto) => {
    setAviso(texto);
    if (rota.aba !== 'mesa') setNovidadeNaMesa(true);
  }, [rota.aba]);
  useEffect(() => { if (!aviso) return undefined; const t = setTimeout(() => setAviso(''), 6000); return () => clearTimeout(t); }, [aviso]);
  useEffect(() => { if (rota.aba === 'mesa') setNovidadeNaMesa(false); }, [rota.aba]);

  // Sessões (migração 006): a lista desce para várias abas; o tempo real avisa mudanças.
  // null = carregando; undefined = banco sem a 006.
  const [sessoes, setSessoes] = useState(null);
  const [sinal, setSinal] = useState({ registros: 0, rolagens: 0 });
  const [dadosAbertos, setDadosAbertos] = useState(false);
  const recarregarSessoes = useCallback(() => api.listarSessoes(campanhaId).then(setSessoes).catch(() => setSessoes(undefined)), [campanhaId]);
  useEffect(() => {
    recarregarSessoes();
    let sair = () => {};
    api.ouvirSessoes(campanhaId, (qual) => {
      if (qual === 'sessoes') recarregarSessoes();
      else setSinal((x) => ({ ...x, [qual]: x[qual] + 1 }));
    }).then((f) => { sair = f; }).catch(() => {});
    const id = setInterval(recarregarSessoes, 30000);
    return () => { sair(); clearInterval(id); };
  }, [campanhaId, recarregarSessoes]);
  const aoVivo = sessaoAoVivo(sessoes || []);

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
  const euMembro = membros.find((m) => m.usuario_id === eu.id);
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
        {souMestre
          ? <a className="botao-sec botao-pequeno" href={`ficha.html?novo=${TEMPLATE_DO_PACOTE[campanha.pacote]}&campanha=${campanha.id}`}>+ Ficha nesta campanha</a>
          : <button className="botao-sec botao-pequeno" onClick={() => trocarAba('personagens')}>🧙 Meus personagens</button>}
      </header>

      <div className="campanha-abas" role="tablist" aria-label="Partes da campanha">
        {DIVISOES.map((d) => (
          <button key={d.id} role="tab" aria-selected={aba === d.id} onClick={() => trocarAba(d.id)}>
            <span aria-hidden="true">{d.icone}</span> {d.nome}
            {d.id === 'mesa' && novidadeNaMesa && <span className="ponto-novidade" aria-label="(novidade)" />}
          </button>
        ))}
      </div>

      {aoVivo && (
        <button className="faixa-ao-vivo" onClick={() => trocarAba('sessoes')}>
          <span className="ponto-ao-vivo" aria-hidden="true" /> <span>{tituloDaSessao(aoVivo)} está <strong>ao vivo</strong> — o que acontece agora fica registrado</span>
        </button>
      )}

      {pactoPendente(euMembro, campanha) && (
        <AvisoDePacto campanha={campanha} eu={eu} aoAceitar={recarregarMembros}
          aoSair={() => { removerCampanha(campanhaId); ir({ tela: 'lista' }); }} />
      )}

      {aviso && <p className="campanha-aviso" role="status" onClick={() => setAviso('')}>{aviso}</p>}

      <div hidden={aba !== 'sala'}>
        <Sala campanha={campanha} membros={membros} recarregarMembros={recarregarMembros} souMestre={souMestre}
          canalInicial={rota.canal} visivel={aba === 'sala'} eu={eu} ir={ir}
          aoMudarCampanha={(nova) => setCampanha((c) => ({ ...c, ...nova }))} aoTrocarConvite={(codigo) => setCampanha((c) => ({ ...c, codigo_convite: codigo }))} />
      </div>
      {/* A Mesa fica sempre montada (escondida) para avisar "o mestre abriu o mapa" de qualquer aba */}
      <div hidden={aba !== 'mesa'}>
        <Mesa campanha={campanha} souMestre={souMestre} visivel={aba === 'mesa'} aoAviso={avisar} sessoes={sessoes || []} />
      </div>
      {aba === 'personagens' && <Personagens campanha={campanha} membros={membros} souMestre={souMestre} eu={eu} visivel recarregarMembros={recarregarMembros}
        aoMudarCampanha={(nova) => setCampanha((c) => ({ ...c, ...nova }))} sessoes={sessoes || []} />}
      {aba === 'sessoes' && <Sessoes campanha={campanha} souMestre={souMestre} eu={eu} membros={membros} sessoes={sessoes}
        recarregar={recarregarSessoes} sinal={sinal.registros + sinal.rolagens} />}
      {aba === 'npcs' && <EmBreve qual={aba} souMestre={souMestre} />}

      {sessoes !== undefined && (
        <>
          <button className="botao-dados" aria-expanded={dadosAbertos} onClick={() => setDadosAbertos((a) => !a)} title="Rolar dados">
            🎲<span className="sr-only"> Dados</span>
          </button>
          <BandejaDeDados campanha={campanha} souMestre={souMestre} eu={eu} membros={membros}
            aberta={dadosAbertos} setAberta={setDadosAbertos} sinal={sinal.rolagens} />
        </>
      )}
      {aba === 'regras' && <Regras campanha={campanha} souMestre={souMestre} aoMudar={setCampanha} />}
    </div>
  );
}
