// =====================================================================
// Campanha.jsx — A campanha aberta. Cada papel vê um mundo diferente
// (docs/FASE-3-OFICINA-DO-MESTRE.md):
//
//   JOGADOR — 5 lugares simples: 🗺 Mesa · 💬 Conversa · 🧙 Personagem ·
//             📔 Diário (sessões e registros) · 📖 Regras.
//   MESTRE  — uma chave com dois modos:
//     🎬 Mesa ao vivo: a mesma mesa dos jogadores + a faixa de controle
//                      da cena (Mesa · Conversa · Fichas · Regras);
//     🛠 Oficina:      o preparo, que só ele vê (Visão geral, Sessões,
//                      Jogadores, NPCs, Cenários, Itens, Eventos,
//                      Dinâmicas, Mapas, Histórico, Campanha).
//   🎲 (botão)  — bandeja de dados, em qualquer lugar.
//
// ESTUDO APLICADO: a campanha e os membros são carregados AQUI, uma vez,
// e descem para as abas como "props". A aba Sala continua montada (só
// escondida) quando você está em Regras — assim o tempo real não para e
// as mensagens novas continuam contando.
// =====================================================================
import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../api.js';
import {
  TEMA_DO_PACOTE, NOME_DO_PACOTE, campanhaParaLocal, pactoPendente, sessaoAoVivo, tituloDaSessao,
  LUGARES_DO_JOGADOR, ABAS_DA_MESA_AO_VIVO, TIPO_DA_ABA, abaDoPapel, modoDoMestre,
} from '../logica.js';
import { espelharCampanha, removerCampanha } from '../../js/campanha.js';
import { Sala } from './Sala.jsx';
import { Regras } from './Regras.jsx';
import { Mesa } from './Mesa.jsx';
import { Personagens } from './Personagens.jsx';
import { AvisoDePacto } from '../componentes/Pacto.jsx';
import { Sessoes } from './Sessoes.jsx';
import { BandejaDeDados } from '../componentes/Dados.jsx';
import { Carregando } from '../componentes/Carregando.jsx';
import { PainelMestre } from '../componentes/PainelMestre.jsx';
import { CabecalhoDaOficina, ChaveDoModo } from '../oficina/CabecalhoDaOficina.jsx';
import { VisaoGeral } from '../oficina/VisaoGeral.jsx';
import { Biblioteca } from '../oficina/Biblioteca.jsx';
import { Historico } from '../oficina/Historico.jsx';
import { CartaoDaCena, FaixaDoMestre } from '../oficina/FaixaDaCena.jsx';

const TEMPLATE_DO_PACOTE = { fantasia: 'fantasia-5e', noir80: 'investigacao-80s', cyber: 'neon-2099' };

export function Campanha({ rota, eu, ir }) {
  const { campanhaId } = rota;
  const [campanha, setCampanha] = useState(undefined);
  const [membros, setMembros] = useState([]);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');          // "O mestre abriu o mapa…" (some sozinho)
  const [novidadeNaMesa, setNovidadeNaMesa] = useState(false);
  const avisar = useCallback((texto) => {
    setAviso(texto);
    if (abaAberta.current !== 'mesa') setNovidadeNaMesa(true);
  }, []);
  useEffect(() => { if (!aviso) return undefined; const t = setTimeout(() => setAviso(''), 6000); return () => clearTimeout(t); }, [aviso]);

  // Sessões (migração 006): a lista desce para várias abas; o tempo real avisa mudanças.
  // null = carregando; undefined = banco sem a 006.
  const [sessoes, setSessoes] = useState(null);
  const [sinal, setSinal] = useState({ registros: 0, rolagens: 0 });
  const [dadosAbertos, setDadosAbertos] = useState(false);
  const [cenaMudou, setCenaMudou] = useState(0);        // o mestre mostrou uma cena: o cartão busca de novo
  const recarregarSessoes = useCallback(() => api.listarSessoes(campanhaId)
    .then((l) => { setSessoes(l); return l; }).catch(() => { setSessoes(undefined); return []; }), [campanhaId]);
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

  // A aba que vale para o meu papel (jogador com link da Oficina cai na Mesa)
  const aba = abaDoPapel(rota.aba, souMestre, !!aoVivo);
  const abaAberta = useRef(aba);
  abaAberta.current = aba;
  useEffect(() => { if (aba === 'mesa') setNovidadeNaMesa(false); }, [aba]);
  const modo = souMestre ? modoDoMestre(aba) : 'jogador';

  // Biblioteca da Oficina (migração 007) — só o mestre carrega.
  // null = carregando; undefined = banco sem a 007.
  const [conteudos, setConteudos] = useState(null);
  const [erroOficina, setErroOficina] = useState('');
  const recarregarConteudos = useCallback(() => api.listarConteudos(campanhaId)
    .then((l) => { setConteudos(l); setErroOficina(''); return l; })
    .catch((e) => { setConteudos(undefined); setErroOficina(e.message); return []; }), [campanhaId]);
  useEffect(() => { if (souMestre) recarregarConteudos(); }, [souMestre, recarregarConteudos]);

  // Mantém a cópia de leitura do aparelho igual à nuvem (a Guia da ficha usa)
  useEffect(() => {
    if (campanha && membros.length) espelharCampanha(campanhaParaLocal(campanha, { mestre: nomeMestre, papel: souMestre ? 'mestre' : 'jogador' }));
  }, [campanha, nomeMestre, souMestre]);

  if (campanha === undefined) return <Carregando texto="Abrindo a campanha…" />;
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
  const irParaMesa = () => trocarAba('mesa');
  const irParaOficina = () => trocarAba('oficina');
  // O mestre entrou sem aba no endereço: espera saber se há sessão ao vivo para escolher Oficina ou Mesa
  if (souMestre && !rota.aba && sessoes === null) return <Carregando texto="Abrindo a campanha…" />;

  const abas = modo === 'jogador' ? LUGARES_DO_JOGADOR : ABAS_DA_MESA_AO_VIVO;
  const tipoDaBiblioteca = TIPO_DA_ABA[aba];
  const precisaDa007 = modo === 'oficina' && (aba === 'oficina' || tipoDaBiblioteca);

  return (
    // A Oficina é o "canto do mestre" e usa sempre o visual da Toca (deserto à noite);
    // a Mesa e as telas do jogador seguem o tema da campanha (fantasia, anos 80, neon).
    <div className={`campanha campanha-${modo}`} data-tema={modo === 'oficina' ? 'toca' : TEMA_DO_PACOTE[campanha.pacote]}>
      {modo === 'oficina'
        ? <CabecalhoDaOficina campanha={campanha} aba={aba} trocarAba={trocarAba} irParaMesa={irParaMesa} temAoVivo={!!aoVivo}
            voltar={() => ir({ tela: 'lista' })} />
        : (
          <>
            <header className="campanha-topo">
              <button className="sala-voltar" onClick={() => ir({ tela: 'lista' })}>‹ Minhas campanhas</button>
              <div className="campanha-titulo">
                <h1>{campanha.nome}</h1>
                <span className="texto-suave">
                  {NOME_DO_PACOTE[campanha.pacote]} · {souMestre ? 'você é o mestre' : `mestre: ${nomeMestre || 'sem apelido'}`}
                </span>
              </div>
              {souMestre
                ? <ChaveDoModo modo="vivo" irParaOficina={irParaOficina} irParaMesa={irParaMesa} temAoVivo={!!aoVivo} />
                : <button className="botao-sec botao-pequeno" onClick={() => trocarAba('personagens')}>🧙 Meu personagem</button>}
            </header>

            <div className={modo === 'jogador' ? 'campanha-abas lugares-do-jogador' : 'campanha-abas'} role="tablist"
              aria-label={modo === 'jogador' ? 'Lugares da campanha' : 'Mesa ao vivo'}>
              {abas.map((d) => (
                <button key={d.id} role="tab" aria-selected={aba === d.id} onClick={() => trocarAba(d.id)}>
                  <span aria-hidden="true">{d.icone}</span> {d.nome}
                  {d.id === 'mesa' && novidadeNaMesa && <span className="ponto-novidade" aria-label="(novidade)" />}
                </button>
              ))}
            </div>
          </>
        )}

      {aoVivo && modo !== 'vivo' && (
        <button className="faixa-ao-vivo" onClick={() => trocarAba(souMestre ? 'mesa' : 'sessoes')}>
          <span className="ponto-ao-vivo" aria-hidden="true" /> <span>{tituloDaSessao(aoVivo)} está <strong>ao vivo</strong> — o que acontece agora fica registrado</span>
        </button>
      )}

      {pactoPendente(euMembro, campanha) && (
        <AvisoDePacto campanha={campanha} eu={eu} aoAceitar={recarregarMembros}
          aoSair={() => { removerCampanha(campanhaId); ir({ tela: 'lista' }); }} />
      )}

      {aviso && <p className="campanha-aviso" role="status" onClick={() => setAviso('')}>{aviso}</p>}

      {precisaDa007 && conteudos === undefined && (
        <p className="aviso">{erroOficina || 'Falta rodar no Supabase o SQL da migração 007 (Oficina do Mestre).'}</p>
      )}

      <div hidden={aba !== 'sala'}>
        <Sala campanha={campanha} membros={membros} recarregarMembros={recarregarMembros} souMestre={souMestre}
          canalInicial={rota.canal} visivel={aba === 'sala'} eu={eu} ir={ir}
          aoMudarCampanha={(nova) => setCampanha((c) => ({ ...c, ...nova }))} aoTrocarConvite={(codigo) => setCampanha((c) => ({ ...c, codigo_convite: codigo }))} />
      </div>

      {aba === 'mesa' && sessoes !== undefined && (
        <div className="mesa-da-cena">
          {souMestre && <FaixaDoMestre campanha={campanha} aoVivo={aoVivo} conteudos={conteudos} irParaOficina={irParaOficina} sinal={sinal.registros}
            aoMudar={() => setCenaMudou((n) => n + 1)} />}
          <CartaoDaCena campanha={campanha} aoVivo={aoVivo} sinal={sinal.registros + cenaMudou} />
        </div>
      )}
      {aba === 'mapas' && <p className="oficina-dica-linha">🗺 Aqui você prepara os mapas (abra o painel <strong>Mapas</strong> no canto do mapa). Os jogadores só veem o mapa que você puser na mesa.</p>}
      {/* A Mesa fica sempre montada (escondida) para avisar "o mestre abriu o mapa" de qualquer aba */}
      <div hidden={aba !== 'mesa' && aba !== 'mapas'}>
        <Mesa campanha={campanha} souMestre={souMestre} visivel={aba === 'mesa' || aba === 'mapas'} aoAviso={avisar} sessoes={sessoes || []} />
      </div>

      {(aba === 'personagens' || aba === 'fichas') && <Personagens campanha={campanha} membros={membros} souMestre={souMestre} eu={eu} visivel recarregarMembros={recarregarMembros}
        aoMudarCampanha={(nova) => setCampanha((c) => ({ ...c, ...nova }))} sessoes={sessoes || []} />}
      {aba === 'sessoes' && <Sessoes campanha={campanha} souMestre={souMestre} eu={eu} membros={membros} sessoes={sessoes}
        recarregar={recarregarSessoes} sinal={sinal.registros + sinal.rolagens} />}

      {modo === 'oficina' && aba === 'oficina' && conteudos !== undefined && (
        <VisaoGeral campanha={campanha} membros={membros} sessoes={sessoes} recarregarSessoes={recarregarSessoes}
          conteudos={conteudos} recarregarConteudos={recarregarConteudos} trocarAba={trocarAba} irParaMesa={irParaMesa}
          abrirDados={() => setDadosAbertos(true)} />
      )}
      {modo === 'oficina' && tipoDaBiblioteca && conteudos !== undefined && (
        <Biblioteca campanha={campanha} tipo={tipoDaBiblioteca} conteudos={conteudos} recarregar={recarregarConteudos} />
      )}
      {modo === 'oficina' && aba === 'historico' && <Historico campanha={campanha} membros={membros} sinal={sinal.rolagens} />}
      {modo === 'oficina' && aba === 'campanha' && (
        <div className="oficina-duas-colunas surgir">
          <section className="oficina-cartao">
            <PainelMestre campanha={campanha} ir={ir} aoTrocarConvite={(codigo) => setCampanha((c) => ({ ...c, codigo_convite: codigo }))} />
            <p className="texto-suave pequeno">O pacto da mesa (o que você pode mudar nas fichas) fica na aba 🧙 Jogadores.</p>
            <a className="botao-sec botao-pequeno" href={`ficha.html?novo=${TEMPLATE_DO_PACOTE[campanha.pacote]}&campanha=${campanha.id}`}>+ Ficha nesta campanha</a>
          </section>
          <Regras campanha={campanha} souMestre={souMestre} aoMudar={setCampanha} />
        </div>
      )}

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
