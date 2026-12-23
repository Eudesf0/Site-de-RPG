// =====================================================================
// Dados.jsx — A bandeja de dados da campanha (botão 🎲 em todas as abas).
//
// Quem rola é o BANCO (função rolar, migração 006): assim a rolagem
// oficial não dá para inventar.
//   • Jogador: "📢 Para a mesa" = OFICIAL (todos veem, fica na sessão).
//     Desligado = só para mim (fica guardada só se ele escolheu guardar
//     as rolagens no diário do personagem).
//   • Mestre: sempre oficial; "🤫 Em segredo" = fica no histórico, mas os
//     jogadores só veem o resultado quando ele revelar.
// =====================================================================
import { useCallback, useEffect, useState } from 'react';
import * as api from '../api.js';
import { expressaoValida, detalheDaRolagem, naturalDoD20, humorDaRolagem, haQuanto } from '../logica.js';
import { ReacaoDoD20 } from './Jerboa.jsx';

const DADOS = [4, 6, 8, 10, 12, 20, 100];

export function BandejaDeDados({ campanha, souMestre, eu, membros, aberta, setAberta, sinal }) {
  const [expr, setExpr] = useState('1d20');
  const [rotulo, setRotulo] = useState('');
  const [paraMesa, setParaMesa] = useState(true);
  const [secreta, setSecreta] = useState(false);
  const [fichaId, setFichaId] = useState('');
  const [minhas, setMinhas] = useState([]);
  const [ultima, setUltima] = useState(null);
  const [lista, setLista] = useState([]);
  const [estado, setEstado] = useState({ ocupado: false, erro: '' });

  const carregar = useCallback(() => {
    api.listarRolagens(campanha.id, { limite: 30 }).then(setLista).catch(() => {});
  }, [campanha.id]);

  useEffect(() => {
    if (!aberta) return undefined;
    carregar();
    const id = setInterval(carregar, 10000);
    return () => clearInterval(id);
  }, [aberta, carregar]);
  useEffect(() => { if (aberta) carregar(); }, [sinal]);   // tempo real: chegou rolagem nova
  useEffect(() => {
    if (!aberta || souMestre) return;
    api.fichasDaCampanha(campanha.id).then((l) => {
      const mias = l.filter((f) => f.dono_id === eu.id);
      setMinhas(mias);
      const ativa = membros.find((m) => m.usuario_id === eu.id)?.ficha_id;
      setFichaId((atual) => atual || (mias.some((f) => f.id === ativa) ? ativa : (mias[0]?.id || '')));
    }).catch(() => {});
  }, [aberta, souMestre, campanha.id, eu.id]);

  const valida = expressaoValida(expr);
  const rolarAgora = async (e, expressao = valida) => {
    e?.preventDefault?.();
    if (!expressao) { setEstado({ ocupado: false, erro: 'Rolagem inválida. Use algo como 1d20+5 ou 2d6+1d4.' }); return; }
    setEstado({ ocupado: true, erro: '' });
    try {
      const r = await api.rolar(campanha.id, expressao, {
        rotulo: rotulo.trim(), fichaId: souMestre ? null : (fichaId || null),
        paraMesa: souMestre ? true : paraMesa, secreta: souMestre && secreta,
      });
      setUltima(r);
      setEstado({ ocupado: false, erro: '' });
      carregar();
    } catch (err) { setEstado({ ocupado: false, erro: err.message }); }
  };

  const apelido = (id) => (id === eu.id ? 'você' : membros.find((m) => m.usuario_id === id)?.perfis?.apelido || 'alguém');
  const nomeFicha = (id) => minhas.find((f) => f.id === id)?.dados?.nome || membros.find((m) => m.ficha_id === id)?.personagem_nome || '';

  if (!aberta) return null;
  return (
    <aside className="bandeja-dados cartao" aria-label="Bandeja de dados">
      <header className="bandeja-topo">
        <h2>🎲 Dados</h2>
        <button className="botao-sec botao-pequeno" onClick={() => setAberta(false)} aria-label="Fechar a bandeja de dados">✕</button>
      </header>

      <form className="bandeja-form" onSubmit={rolarAgora}>
        <div className="bandeja-rapidos" role="group" aria-label="Dados rápidos">
          {DADOS.map((f) => (
            <button key={f} type="button" className="botao-sec" onClick={() => { setExpr(`1d${f}`); rolarAgora(null, `1d${f}`); }}>d{f}</button>
          ))}
        </div>
        <label htmlFor="rolagem-expr">Rolagem</label>
        <div className="bandeja-linha">
          <input id="rolagem-expr" value={expr} onChange={(e) => setExpr(e.target.value)} inputMode="text" autoComplete="off"
            placeholder="1d20+5" aria-invalid={!valida || undefined} />
          <button className="botao" disabled={estado.ocupado || !valida} aria-busy={!!estado.ocupado}>{estado.ocupado ? '…' : 'Rolar'}</button>
        </div>
        <label htmlFor="rolagem-rotulo">Para quê? <small className="texto-suave">(opcional)</small></label>
        <input id="rolagem-rotulo" value={rotulo} maxLength={80} onChange={(e) => setRotulo(e.target.value)} placeholder="Furtividade, ataque, dano…" />

        {souMestre ? (
          <label className="campo-check bandeja-opcao">
            <input type="checkbox" checked={secreta} onChange={(e) => setSecreta(e.target.checked)} />
            <span>🤫 Em segredo <small className="texto-suave">— fica no histórico; os jogadores só veem quando você revelar</small></span>
          </label>
        ) : (
          <>
            {minhas.length > 0 && (
              <label>Personagem
                <select value={fichaId} onChange={(e) => setFichaId(e.target.value)}>
                  {minhas.map((f) => <option key={f.id} value={f.id}>{f.dados?.nome || 'Sem nome'}</option>)}
                </select>
              </label>
            )}
            <label className="campo-check bandeja-opcao">
              <input type="checkbox" checked={paraMesa} onChange={(e) => setParaMesa(e.target.checked)} />
              <span>📢 Para a mesa <small className="texto-suave">— oficial: todos veem e fica na sessão. Desligado: só você vê.</small></span>
            </label>
          </>
        )}
        {estado.erro && <p className="status" data-tipo="erro" role="alert">{estado.erro}</p>}
      </form>

      {ultima && <ResultadoGrande key={ultima.id} r={ultima} />}

      <h3 className="bandeja-sub">Últimas rolagens</h3>
      {lista.length === 0 && <p className="texto-suave pequeno">Nenhuma rolagem ainda.</p>}
      <ol className="bandeja-lista">
        {lista.map((r) => (
          <LinhaDeRolagem key={r.id} r={r} quem={apelido(r.autor_id)} personagem={nomeFicha(r.ficha_id)}
            podeRevelar={souMestre && r.autor_id === eu.id && r.secreta && !r.revelada}
            aoRevelar={() => api.revelarRolagem(r.id).then(carregar).catch((e) => setEstado({ ocupado: false, erro: e.message }))} />
        ))}
      </ol>
    </aside>
  );
}

function ResultadoGrande({ r }) {
  const nat = naturalDoD20(r.partes);
  return (
    <div className="rolagem-resultado" data-natural={nat || undefined} role="status" aria-live="polite">
      <ReacaoDoD20 humor={humorDaRolagem(r.partes)} />
      <strong>{r.total}</strong>
      <span>{detalheDaRolagem(r.partes)}</span>
      {nat === 'critico' && <em>20 natural!</em>}
      {nat === 'falha' && <em>1 natural…</em>}
      <small className="texto-suave">
        {r.secreta ? '🤫 secreta (só você vê)' : r.oficial ? '📢 oficial — a mesa viu' : r.guardada ? '🔒 só para você (guardada no diário)' : '🔒 só para você (não guardada)'}
      </small>
    </div>
  );
}

export function LinhaDeRolagem({ r, quem, personagem, podeRevelar, aoRevelar }) {
  const nat = naturalDoD20(r.partes);
  return (
    <li className="linha-rolagem" data-natural={nat || undefined}>
      <span className="lr-total">{r.total}</span>
      <span className="lr-texto">
        <strong>{quem}</strong>{personagem ? ` (${personagem})` : ''}{r.rotulo ? ` — ${r.rotulo}` : ''}
        <br /><small className="texto-suave">{detalheDaRolagem(r.partes)} · {haQuanto(r.criada_em)}
          {r.secreta && (r.revelada ? ' · 🤫 revelada' : ' · 🤫 secreta')}{!r.oficial && ' · 🔒 não oficial'}</small>
      </span>
      {podeRevelar && <button className="botao-sec botao-pequeno" onClick={aoRevelar}>Revelar</button>}
    </li>
  );
}
