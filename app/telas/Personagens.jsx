// =====================================================================
// Personagens.jsx — Aba "🧙 Personagens" da campanha.
//   • MESTRE: o pacto da mesa (o que ele pode mexer nas fichas), os
//     pedidos de ficha extra, os personagens de cada jogador (em jogo e
//     na reserva) com a FICHA COMPLETA, e o histórico de alterações.
//   • JOGADOR: os seus personagens nesta campanha, o pacto (só leitura),
//     entregar/trocar ficha, pedir mais uma ao mestre e o histórico.
//
// Atualiza sozinha: busca de novo a cada 15 s enquanto a aba está aberta
// e quando a janela volta ao foco.
// Segurança: quem decide o que cada um vê e muda é o banco (002 e 005).
// =====================================================================
import { useCallback, useEffect, useState } from 'react';
import * as api from '../api.js';
import {
  nomeDoMembro, ordenarMembros, resumoDaFicha, haQuanto, lerPacto, pactoPendente,
  fichasDoJogador, aplicarEdicaoDoMestre, TEXTO_DA_ALTERACAO,
} from '../logica.js';
import { CartaoFicha, EntregarFicha } from '../componentes/PainelMesa.jsx';
import { FichaCompleta } from '../componentes/FichaCompleta.jsx';
import { EditorDoPacto, LeituraDoPacto } from '../componentes/Pacto.jsx';
import { DiarioDoPersonagem } from '../componentes/DiarioDoPersonagem.jsx';

const A_CADA_MS = 15000;
const TEMPLATE_DO_PACOTE = { fantasia: 'fantasia-5e', noir80: 'investigacao-80s', cyber: 'neon-2099' };

/** Busca fichas, pedidos e histórico; repete a cada 15 s enquanto visível. */
function useDadosDaCampanha(campanhaId, visivel) {
  const [dados, setDados] = useState({ fichas: null, pedidos: [], alteracoes: [], erro: '' });
  const buscar = useCallback(async () => {
    try {
      const [fichas, pedidos, alteracoes] = await Promise.all([
        api.fichasDaCampanha(campanhaId),
        api.listarPedidos(campanhaId).catch(() => []),        // sem a 005: segue sem pedidos
        api.listarAlteracoes(campanhaId).catch(() => []),
      ]);
      setDados({ fichas, pedidos, alteracoes, erro: '' });
    } catch (e) { setDados((d) => ({ ...d, fichas: d.fichas || [], erro: e.message })); }
  }, [campanhaId]);
  useEffect(() => {
    if (!visivel) return undefined;
    buscar();
    const id = setInterval(buscar, A_CADA_MS);
    const foco = () => document.visibilityState === 'visible' && buscar();
    document.addEventListener('visibilitychange', foco);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', foco); };
  }, [visivel, buscar]);
  return [dados, buscar];
}

export function Personagens({ campanha, membros, souMestre, eu, visivel, recarregarMembros, aoMudarCampanha, sessoes = [] }) {
  const [dados, buscar] = useDadosDaCampanha(campanha.id, visivel);
  const atualizarTudo = () => { buscar(); recarregarMembros(); };
  return souMestre
    ? <VisaoDoMestre campanha={campanha} membros={membros} dados={dados} atualizar={atualizarTudo} aoMudarCampanha={aoMudarCampanha} sessoes={sessoes} />
    : <VisaoDoJogador campanha={campanha} membros={membros} eu={eu} dados={dados} atualizar={atualizarTudo} sessoes={sessoes} recarregarMembros={recarregarMembros} />;
}

// ---------------------------------------------------------------------
// MESTRE
// ---------------------------------------------------------------------
function VisaoDoMestre({ campanha, membros, dados, atualizar, aoMudarCampanha, sessoes }) {
  const jogadores = ordenarMembros(membros.filter((m) => m.papel === 'jogador'));
  const [aberta, setAberta] = useState(null);          // id da ficha aberta por inteiro
  const [salvo, setSalvo] = useState('');               // aviso fora da ficha: ela remonta quando chega a versão nova
  const [diario, setDiario] = useState(null);           // id da ficha com o diário aberto
  const fichas = dados.fichas || [];
  const pendentes = dados.pedidos.filter((p) => p.estado === 'pendente');
  const apelido = (id) => membros.find((m) => m.usuario_id === id)?.perfis?.apelido || 'jogador';
  const comFicha = jogadores.filter((m) => fichasDoJogador(fichas, m).length > 0).length;

  const salvarComoMestre = async (fichaId, mudancas) => {
    // Lê a versão MAIS NOVA antes de aplicar: se o jogador mexeu agora há pouco, nada dele se perde
    const atual = await api.obterFichaNuvem(fichaId);
    if (!atual) throw new Error('A ficha não está mais nesta campanha.');
    const nova = aplicarEdicaoDoMestre(atual.dados, mudancas, campanha.pacto);
    if (!nova) throw new Error('Nada mudou.');
    await api.salvarFichaComoMestre(fichaId, nova);
    setSalvo('✓ Salvo! O jogador recebe na próxima sincronia, e ficou anotado no histórico.');
    atualizar();
  };

  return (
    <section className="personagens">
      <header className="divisao-topo">
        <div>
          <h2>Personagens da mesa</h2>
          <p className="texto-suave">{jogadores.length === 0
            ? 'Nenhum jogador ainda. Mande o código do convite (aba Sala → painel do mestre).'
            : `${comFicha} de ${jogadores.length} jogador(es) com personagem. Atualiza sozinho a cada 15 s.`}</p>
        </div>
        <button className="botao-sec botao-pequeno" onClick={atualizar}>↻ Atualizar agora</button>
      </header>
      {dados.erro && <p className="aviso-erro" role="alert">{dados.erro}</p>}

      <PactoDoMestre campanha={campanha} jogadores={jogadores} aoMudarCampanha={aoMudarCampanha} />

      {pendentes.length > 0 && (
        <section className="cartao pedidos-ficha" aria-label="Pedidos de ficha extra">
          <h3>🙋 Pedidos de mais uma ficha</h3>
          {pendentes.map((p) => <Pedido key={p.id} pedido={p} quem={apelido(p.usuario_id)} aoResponder={atualizar} />)}
        </section>
      )}

      {jogadores.map((m) => {
        const lista = fichasDoJogador(fichas, m);
        const pendente = pactoPendente(m, campanha);
        return (
          <section key={m.usuario_id} className="jogador-bloco">
            <header className="jogador-cabeca">
              <h3>🎲 {m.perfis?.apelido || nomeDoMembro(m).secundario || 'jogador'}</h3>
              <LimiteDeFichas campanhaId={campanha.id} membro={m} usadas={lista.length} aoMudar={atualizar} />
            </header>
            {pendente && <p className="selo-aviso">⏳ Ainda não aceitou a versão nova do pacto — até lá, você só vê a ficha.</p>}
            {lista.length === 0 && <p className="texto-suave">Ainda não entregou uma ficha.</p>}
            <div className="grade-personagens">
              {lista.map((f) => (
                <div key={f.id} className="personagem" data-em-jogo={f.id === m.ficha_id || undefined}>
                  <p className="personagem-jogador">{f.id === m.ficha_id ? '⭐ Em jogo' : '🗃 Na reserva'}</p>
                  <CartaoFicha resumo={resumoDaFicha(f.dados)} rodape={`Mudou ${haQuanto(f.atualizada_em)}`} />
                  <button className="botao-sec botao-pequeno" aria-expanded={aberta === f.id} onClick={() => { setSalvo(''); setAberta(aberta === f.id ? null : f.id); }}>
                    {aberta === f.id ? 'Fechar a ficha' : '📖 Ver ficha completa'}
                  </button>
                  <button className="botao-sec botao-pequeno" aria-expanded={diario === f.id} onClick={() => setDiario(diario === f.id ? null : f.id)}>
                    {diario === f.id ? 'Fechar o diário' : '📓 Diário'}
                  </button>
                </div>
              ))}
            </div>
            {lista.some((f) => f.id === aberta) && salvo && <p className="status" data-tipo="ok" role="status">{salvo}</p>}
            {lista.filter((f) => f.id === aberta).map((f) => (
              <FichaCompleta key={`${f.id}:${f.atualizada_em}`} ficha={f} pacto={campanha.pacto}
                podeEditar={!pendente} bloqueio={pendente ? 'O jogador ainda não aceitou o pacto atual: por enquanto você só vê.' : ''}
                aoSalvar={(mud) => salvarComoMestre(f.id, mud)} aoFechar={() => setAberta(null)} />
            ))}
            {lista.filter((f) => f.id === diario).map((f) => (
              <DiarioDoPersonagem key={`d-${f.id}`} campanha={campanha} ficha={f} membro={m} souDono={false} sessoes={sessoes} aoFechar={() => setDiario(null)} />
            ))}
          </section>
        );
      })}

      <Historico alteracoes={dados.alteracoes} apelido={apelido} titulo="📜 Histórico de alterações das fichas" />
    </section>
  );
}

function PactoDoMestre({ campanha, jogadores, aoMudarCampanha }) {
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState(() => lerPacto(campanha.pacto));
  const [estado, setEstado] = useState({ ocupado: false, msg: '', tipo: '' });
  const aceitaram = jogadores.filter((m) => !pactoPendente(m, campanha)).length;
  const salvar = async () => {
    setEstado({ ocupado: true, msg: '', tipo: '' });
    try {
      await api.atualizarPacto(campanha.id, rascunho);
      const nova = await api.obterCampanha(campanha.id);
      aoMudarCampanha(nova);
      setEditando(false);
      setEstado({ ocupado: false, msg: 'Pacto salvo. Os jogadores vão ver um aviso para aceitar a versão nova.', tipo: 'ok' });
    } catch (e) { setEstado({ ocupado: false, msg: e.message, tipo: 'erro' }); }
  };
  if (campanha.pacto === undefined) {
    return <p className="aviso">Falta rodar no Supabase o SQL da migração 005 para usar o pacto da mesa e as fichas extras.</p>;
  }
  return (
    <details className="cartao pacto-cartao" open={editando || undefined}>
      <summary>
        <strong>🤝 Pacto da mesa</strong> <span className="texto-suave">· versão {campanha.pacto_versao || 1}
          {jogadores.length > 0 && ` · ${aceitaram} de ${jogadores.length} aceitaram`}</span>
      </summary>
      {editando ? (
        <>
          <EditorDoPacto valor={rascunho} aoMudar={setRascunho} id="pacto-mestre" />
          <p className="texto-suave pequeno">Ao salvar, a versão sobe e cada jogador precisa aceitar de novo. Até aceitar, você não mexe na ficha dele.</p>
          <div className="acoes">
            <button className="botao botao-pequeno" disabled={estado.ocupado} aria-busy={!!estado.ocupado} onClick={salvar}>{estado.ocupado ? 'Salvando…' : 'Salvar pacto'}</button>
            <button className="botao-sec botao-pequeno" onClick={() => { setEditando(false); setRascunho(lerPacto(campanha.pacto)); }}>Cancelar</button>
          </div>
        </>
      ) : (
        <>
          <LeituraDoPacto pacto={campanha.pacto} />
          <button className="botao-sec botao-pequeno" onClick={() => setEditando(true)}>Mudar o pacto</button>
        </>
      )}
      {estado.msg && <p className="status" data-tipo={estado.tipo} role="status">{estado.msg}</p>}
    </details>
  );
}

function Pedido({ pedido, quem, aoResponder }) {
  const [erro, setErro] = useState('');
  const responder = async (aceitar) => {
    try { await api.responderPedido(pedido.id, aceitar); aoResponder(); } catch (e) { setErro(e.message); }
  };
  return (
    <div className="pedido">
      <p><strong>{quem}</strong> pediu mais uma ficha {haQuanto(pedido.criado_em)}{pedido.motivo ? <>: “{pedido.motivo}”</> : '.'}</p>
      <div className="acoes">
        <button className="botao botao-pequeno" onClick={() => responder(true)}>Liberar</button>
        <button className="botao-sec botao-pequeno" onClick={() => responder(false)}>Recusar</button>
      </div>
      {erro && <p className="status" data-tipo="erro">{erro}</p>}
    </div>
  );
}

function LimiteDeFichas({ campanhaId, membro, usadas, aoMudar }) {
  const [erro, setErro] = useState('');
  if (membro.fichas_liberadas === undefined) return null;   // banco sem a 005
  const n = membro.fichas_liberadas;
  const mudar = async (novo) => {
    try { setErro(''); await api.definirFichasLiberadas(campanhaId, membro.usuario_id, novo); aoMudar(); } catch (e) { setErro(e.message); }
  };
  return (
    <div className="limite-fichas">
      <span>{usadas} de {n} ficha(s)</span>
      <button className="botao-sec botao-pequeno" aria-label="Liberar uma ficha a menos" disabled={n <= 1 || n <= usadas} onClick={() => mudar(n - 1)}>−</button>
      <button className="botao-sec botao-pequeno" aria-label="Liberar mais uma ficha" disabled={n >= 10} onClick={() => mudar(n + 1)}>+</button>
      {erro && <small className="status" data-tipo="erro">{erro}</small>}
    </div>
  );
}

function Historico({ alteracoes, apelido, titulo }) {
  if (!alteracoes?.length) return null;
  return (
    <details className="cartao historico-fichas">
      <summary><strong>{titulo}</strong> <span className="texto-suave">· {alteracoes.length} registro(s)</span></summary>
      <ol>
        {alteracoes.map((a) => (
          <li key={a.id}>
            <span aria-hidden="true">{TEXTO_DA_ALTERACAO[a.tipo] || '•'}</span>{' '}
            {a.texto} <small className="texto-suave">— {a.autor_id === a.dono_id ? apelido(a.dono_id) : (a.tipo === 'mestre_editou' || a.tipo === 'liberou' || a.tipo === 'recusou' ? 'mestre' : apelido(a.autor_id))}, {haQuanto(a.criado_em)}</small>
          </li>
        ))}
      </ol>
    </details>
  );
}

// ---------------------------------------------------------------------
// JOGADOR
// ---------------------------------------------------------------------
function VisaoDoJogador({ campanha, membros, eu, dados, atualizar, sessoes, recarregarMembros }) {
  const eu_membro = membros.find((m) => m.usuario_id === eu.id);
  const [canalMesaId, setCanalMesaId] = useState(null);
  const [aberta, setAberta] = useState(null);
  const [diario, setDiario] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    api.listarCanais(campanha.id).then((c) => setCanalMesaId(c.find((x) => x.tipo === 'mesa' && x.dono_id === eu.id)?.id || null)).catch(() => {});
  }, [campanha.id, eu.id]);

  const minhas = fichasDoJogador(dados.fichas || [], eu_membro);
  const liberadas = eu_membro?.fichas_liberadas ?? 1;
  const meuPedido = dados.pedidos.find((p) => p.usuario_id === eu.id && p.estado === 'pendente');
  const ultimoRecusado = dados.pedidos.find((p) => p.usuario_id === eu.id && p.estado !== 'pendente');

  const porEmJogo = async (id) => {
    try { setErro(''); await api.escolherPersonagem(campanha.id, id); atualizar(); } catch (e) { setErro(e.message); }
  };

  return (
    <section className="personagens">
      <header className="divisao-topo">
        <div>
          <h2>Meus personagens</h2>
          <p className="texto-suave">É assim que o mestre vê. Mudou a ficha? Ela chega ao mestre sozinha em alguns segundos.
            {eu_membro?.fichas_liberadas !== undefined && <> Você pode ter <strong>{liberadas}</strong> ficha(s) nesta campanha.</>}</p>
        </div>
      </header>
      {(dados.erro || erro) && <p className="aviso-erro" role="alert">{dados.erro || erro}</p>}

      {campanha.pacto !== undefined && (
        <details className="cartao pacto-cartao">
          <summary><strong>🤝 O pacto desta mesa</strong> <span className="texto-suave">· versão {campanha.pacto_versao || 1}</span></summary>
          <LeituraDoPacto pacto={campanha.pacto} />
        </details>
      )}

      {minhas.length > 0 && (
        <div className="grade-personagens">
          {minhas.map((f) => (
            <div key={f.id} className="personagem" data-em-jogo={f.id === eu_membro?.ficha_id || undefined}>
              <p className="personagem-jogador">{f.id === eu_membro?.ficha_id ? '⭐ Em jogo' : '🗃 Na reserva'}</p>
              <CartaoFicha resumo={resumoDaFicha(f.dados)} rodape={`Mudou ${haQuanto(f.atualizada_em)}`} />
              <div className="acoes">
                <a className="botao-sec botao-pequeno" href={`ficha.html?id=${f.id}`}>✏️ Editar</a>
                <button className="botao-sec botao-pequeno" onClick={() => setAberta(aberta === f.id ? null : f.id)}>{aberta === f.id ? 'Fechar' : '📖 Ver como o mestre'}</button>
                <button className="botao-sec botao-pequeno" onClick={() => setDiario(diario === f.id ? null : f.id)}>{diario === f.id ? 'Fechar o diário' : '📓 Diário'}</button>
                {f.id !== eu_membro?.ficha_id && <button className="botao-sec botao-pequeno" onClick={() => porEmJogo(f.id)}>⭐ Pôr em jogo</button>}
              </div>
            </div>
          ))}
        </div>
      )}
      {minhas.filter((f) => f.id === aberta).map((f) => (
        <FichaCompleta key={f.id} ficha={f} pacto={campanha.pacto} aoFechar={() => setAberta(null)} />
      ))}
      {minhas.filter((f) => f.id === diario).map((f) => (
        <DiarioDoPersonagem key={`d-${f.id}`} campanha={campanha} ficha={f} membro={eu_membro} souDono sessoes={sessoes}
          aoMudarMembro={recarregarMembros} aoFechar={() => setDiario(null)} />
      ))}

      <div className="cartao entregar-ficha">
        <EntregarFicha dono={eu_membro} eu={eu} campanhaId={campanha.id} canalMesaId={canalMesaId} aoVincular={atualizar} />
        {minhas.length < liberadas && (
          <p className="texto-suave pequeno">Ou <a href={`ficha.html?novo=${TEMPLATE_DO_PACOTE[campanha.pacote]}&campanha=${campanha.id}`}>crie uma ficha nova para esta campanha</a> — depois entregue aqui.</p>
        )}
      </div>

      {eu_membro?.fichas_liberadas !== undefined && minhas.length >= liberadas && (
        <PedirFicha campanhaId={campanha.id} pendente={meuPedido} ultimo={ultimoRecusado} aoPedir={atualizar} />
      )}

      <Historico alteracoes={dados.alteracoes} apelido={(id) => (id === eu.id ? 'você' : 'mestre')} titulo="📜 O que mudou nas minhas fichas" />
    </section>
  );
}

function PedirFicha({ campanhaId, pendente, ultimo, aoPedir }) {
  const [motivo, setMotivo] = useState('');
  const [estado, setEstado] = useState({ ocupado: false, msg: '', tipo: '' });
  if (pendente) {
    return <p className="cartao selo-aviso">⏳ Você pediu mais uma ficha {haQuanto(pendente.criado_em)}. Esperando o mestre responder.</p>;
  }
  const pedir = async (e) => {
    e.preventDefault();
    setEstado({ ocupado: true, msg: '', tipo: '' });
    try { await api.pedirFichaExtra(campanhaId, motivo.trim()); setMotivo(''); setEstado({ ocupado: false, msg: 'Pedido enviado ao mestre.', tipo: 'ok' }); aoPedir(); }
    catch (err) { setEstado({ ocupado: false, msg: err.message, tipo: 'erro' }); }
  };
  return (
    <form className="cartao pedir-ficha" onSubmit={pedir}>
      <h3>🙋 Quer mais um personagem nesta campanha?</h3>
      <p className="texto-suave">Quem libera é o mestre. Conte por quê (ex.: “meu personagem morreu”, “quero um parceiro para ele”).</p>
      {ultimo?.estado === 'recusado' && <p className="texto-suave pequeno">O último pedido foi recusado {haQuanto(ultimo.respondido_em)}.</p>}
      <label className="sr-only" htmlFor="motivo-ficha">Motivo</label>
      <textarea id="motivo-ficha" rows={2} maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Por que você quer mais uma ficha?" />
      <button className="botao-sec botao-pequeno" disabled={estado.ocupado} aria-busy={!!estado.ocupado}>{estado.ocupado ? 'Enviando…' : 'Pedir ao mestre'}</button>
      {estado.msg && <p className="status" data-tipo={estado.tipo} role="status">{estado.msg}</p>}
    </form>
  );
}
