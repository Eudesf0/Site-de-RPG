// =====================================================================
// Sala.jsx — A sala da campanha: canais à esquerda, conversa no meio,
// membros à direita (no celular, os lados viram gavetas).
//
// ESTUDO APLICADO: os dados chegam de dois jeitos —
//   1. carga inicial (campanha, membros, canais, últimas mensagens);
//   2. TEMPO REAL: o Supabase empurra cada mensagem nova e cada mudança
//      de membros; a "presença" diz quem está com a sala aberta agora.
// =====================================================================
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../api.js';
import {
  TEMA_DO_PACOTE, NOME_DO_PACOTE, ordenarCanais, ordenarMembros, rotuloDoCanal,
  juntarMensagens, campanhaParaLocal,
} from '../logica.js';
import { obterCampanha as campanhaLocal, salvarCampanha } from '../../js/campanha.js';
import { Chat } from '../componentes/Chat.jsx';
import { Membros } from '../componentes/Membros.jsx';
import { Voz } from '../componentes/Voz.jsx';
import { PainelMesa } from '../componentes/PainelMesa.jsx';
import { PainelMestre } from '../componentes/PainelMestre.jsx';

export function Sala({ campanhaId, canalInicial, eu, ir }) {
  const [campanha, setCampanha] = useState(undefined);
  const [membros, setMembros] = useState([]);
  const [canais, setCanais] = useState([]);
  const [canalId, setCanalId] = useState(canalInicial);
  const [mensagens, setMensagens] = useState({});        // { canalId: [..] }
  const [naoLidas, setNaoLidas] = useState({});          // { canalId: n }
  const [online, setOnline] = useState([]);
  const [gaveta, setGaveta] = useState(null);            // 'canais' | 'membros' | null (celular)
  const [erro, setErro] = useState('');
  const canalAtual = useRef(canalId);
  canalAtual.current = canalId;
  const canaisRef = useRef(canais);
  canaisRef.current = canais;

  const souMestre = membros.some((m) => m.usuario_id === eu.id && m.papel === 'mestre');
  const recarregarMembros = useCallback(() => api.listarMembros(campanhaId).then(setMembros).catch(() => {}), [campanhaId]);
  const recarregarCanais = useCallback(() => api.listarCanais(campanhaId).then(setCanais).catch(() => {}), [campanhaId]);

  // 1. Carga inicial
  useEffect(() => {
    Promise.all([api.obterCampanha(campanhaId), api.listarMembros(campanhaId), api.listarCanais(campanhaId)])
      .then(([c, m, k]) => {
        setCampanha(c); setMembros(m); setCanais(k);
        if (!c) return;
        // Guarda as regras da campanha no aparelho, para o Guia da ficha usar.
        // (Se o mestre tem a versão da página Campanhas, a dele manda.)
        const mestre = m.find((x) => x.papel === 'mestre');
        const local = campanhaLocal(c.id);
        if (!local || local.daNuvem) salvarCampanha(campanhaParaLocal(c, mestre?.perfis?.apelido || ''));
      })
      .catch((e) => { setErro(e.message); setCampanha(null); });
  }, [campanhaId]);

  // No celular, a sala ocupa a tela toda: rola até ela ao abrir
  const raiz = useRef(null);
  useEffect(() => {
    if (campanha && matchMedia('(max-width: 900px)').matches) raiz.current?.scrollIntoView({ block: 'start' });
  }, [campanha?.id]);

  // Canal inicial: o pedido no endereço, senão o #geral
  useEffect(() => {
    if (!canais.length) return;
    if (!canalId || !canais.some((k) => k.id === canalId)) setCanalId(canais.find((k) => k.tipo === 'geral')?.id);
  }, [canais, canalId]);

  // 2. Tempo real
  useEffect(() => {
    if (!campanha) return undefined;
    let sair = () => {};
    let ativo = true;
    api.ouvirSala(campanhaId, eu, {
      aoChegarMensagem: (m) => {
        if (!canaisRef.current.some((k) => k.id === m.canal_id)) recarregarCanais();   // canal novo (ex.: um privado)
        setMensagens((t) => (t[m.canal_id] ? { ...t, [m.canal_id]: juntarMensagens(t[m.canal_id], [m]) } : t));
        if (m.canal_id !== canalAtual.current && m.autor_id !== eu.id) {
          setNaoLidas((n) => ({ ...n, [m.canal_id]: (n[m.canal_id] || 0) + 1 }));
        }
      },
      aoMudarMembros: () => { recarregarMembros(); recarregarCanais(); },
      aoMudarPresenca: setOnline,
    }).then((f) => { if (ativo) sair = f; else f(); });
    return () => { ativo = false; sair(); };
  }, [campanha?.id]);

  // Mensagens do canal aberto
  useEffect(() => {
    if (!canalId) return;
    setNaoLidas((n) => ({ ...n, [canalId]: 0 }));
    history.replaceState(null, '', `?c=${campanhaId}&canal=${canalId}`);
    api.listarMensagens(canalId)
      .then((lista) => setMensagens((t) => ({ ...t, [canalId]: juntarMensagens(t[canalId] || [], lista) })))
      .catch((e) => setErro(e.message));
  }, [canalId]);

  const canaisOrdenados = useMemo(() => ordenarCanais(canais, membros, eu.id), [canais, membros, eu.id]);
  const canal = canais.find((k) => k.id === canalId);
  const temPrivado = canais.some((k) => k.tipo === 'privado' && k.dono_id === eu.id);

  const abrir = (id) => { setCanalId(id); setGaveta(null); };
  const pedirPrivado = async () => {
    try { const id = await api.abrirPrivado(campanhaId); await recarregarCanais(); abrir(id); } catch (e) { setErro(e.message); }
  };
  const enviar = async (texto, extra) => { await api.enviarMensagem(canalId, texto, extra); };

  if (campanha === undefined) return <p className="vazio">Abrindo a sala…</p>;
  if (!campanha) {
    return (
      <section className="cartao sala-aviso">
        <h1>Sala não encontrada</h1>
        <p>{erro || 'Esta campanha não existe ou você não faz parte dela.'}</p>
        <button className="botao-sec" onClick={() => ir({ tela: 'lista' })}>Minhas campanhas</button>
      </section>
    );
  }

  const rotulo = canal ? rotuloDoCanal(canal, membros, eu.id) : null;
  const donoDoCanal = canal?.dono_id ? membros.find((m) => m.usuario_id === canal.dono_id) : null;

  return (
    <div ref={raiz} className="sala" data-tema={TEMA_DO_PACOTE[campanha.pacote]} data-gaveta={gaveta || ''}>
      <header className="sala-topo">
        <button className="botao-mini sala-so-celular" aria-label="Canais" onClick={() => setGaveta(gaveta === 'canais' ? null : 'canais')}>☰</button>
        <div className="sala-titulo">
          <button className="sala-voltar" onClick={() => ir({ tela: 'lista' })}>‹ Campanhas</button>
          <h1>{campanha.nome}</h1>
          <span className="texto-suave">{NOME_DO_PACOTE[campanha.pacote]}{souMestre ? ' · você é o mestre' : ''}</span>
        </div>
        <button className="botao-mini sala-so-celular" aria-label="Membros" onClick={() => setGaveta(gaveta === 'membros' ? null : 'membros')}>👥</button>
      </header>

      {erro && <p className="status" data-tipo="erro" role="alert" onClick={() => setErro('')}>{erro} (toque para fechar)</p>}

      <nav className="sala-canais" aria-label="Canais">
        <h2>Canais</h2>
        <ul>
          {canaisOrdenados.map((k) => {
            const r = rotuloDoCanal(k, membros, eu.id);
            return (
              <li key={k.id}>
                <button className="canal" aria-current={k.id === canalId ? 'true' : undefined} title={r.dica} onClick={() => abrir(k.id)} data-tipo={k.tipo}>
                  <span className="canal-icone" aria-hidden="true">{r.icone}</span>
                  <span className="canal-nome">{r.nome}</span>
                  {naoLidas[k.id] > 0 && <span className="canal-novas" aria-label={`${naoLidas[k.id]} novas`}>{naoLidas[k.id]}</span>}
                </button>
              </li>
            );
          })}
        </ul>
        {!souMestre && !temPrivado && <button className="botao-sec botao-pequeno" onClick={pedirPrivado}>🔒 Pedir conversa privada com o mestre</button>}
      </nav>

      <section className="sala-centro" aria-label={rotulo?.nome || 'Canal'}>
        {canal && (
          <>
            <header className="canal-topo">
              <h2><span aria-hidden="true">{rotulo.icone}</span> {rotulo.nome}</h2>
              <span className="texto-suave">{rotulo.dica}</span>
            </header>
            {canal.tipo === 'voz'
              ? <Voz membros={membros} online={online} />
              : (
                <>
                  {canal.tipo === 'mesa' && (
                    <PainelMesa canal={canal} dono={donoDoCanal} eu={eu} souMestre={souMestre}
                      campanhaId={campanhaId} aoVincular={recarregarMembros} />
                  )}
                  <Chat mensagens={mensagens[canal.id]} membros={membros} eu={eu} aoEnviar={enviar} canal={canal} rotulo={rotulo} />
                </>
              )}
          </>
        )}
      </section>

      <aside className="sala-membros" aria-label="Membros">
        <Membros membros={ordenarMembros(membros)} online={online} eu={eu} souMestre={souMestre}
          aoAbrirMesa={(uid) => { const k = canais.find((x) => x.tipo === 'mesa' && x.dono_id === uid); if (k) abrir(k.id); }}
          aoRemover={async (uid) => { try { await api.removerMembro(campanhaId, uid); recarregarMembros(); recarregarCanais(); } catch (e) { setErro(e.message); } }}
          aoSair={async () => { try { await api.removerMembro(campanhaId, eu.id); ir({ tela: 'lista' }, { substituir: true }); } catch (e) { setErro(e.message); } }}
        />
        {souMestre && <PainelMestre campanha={campanha} aoMudar={setCampanha} ir={ir} />}
      </aside>
      {gaveta && <button className="sala-veu" aria-label="Fechar" onClick={() => setGaveta(null)} />}
    </div>
  );
}
