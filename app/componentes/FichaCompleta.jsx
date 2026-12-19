// =====================================================================
// FichaCompleta.jsx — A ficha INTEIRA de um personagem, só para ler,
// montada a partir do modelo da temática (js/templates.js).
//
// O mestre vê tudo. Se o pacto deixa (e o jogador aceitou a versão atual
// do pacto), aparecem campos para mudar VIDA, EQUIPAMENTO e/ou ATRIBUTOS.
// O resto fica com 🔒. Quem garante de verdade é o banco (migração 005):
// a tela só evita pedir o que ele vai recusar.
// =====================================================================
import { useMemo, useState } from 'react';
import { obterTemplate } from '../../js/templates.js';
import { modificador, comSinal, bonusProficiencia } from '../../js/regras.js';
import { lerPacto, aplicarEdicaoDoMestre } from '../logica.js';

const valorDe = (v) => (v === undefined || v === null || v === '' ? '—' : String(v));

export function FichaCompleta({ ficha, pacto, podeEditar = false, bloqueio = '', aoSalvar, aoFechar }) {
  const d = ficha.dados || {};
  const t = obterTemplate(d.templateId || ficha.template_id);
  const p = lerPacto(pacto);
  const pb = bonusProficiencia(d.nivel);
  const edita = (parte) => podeEditar && p[parte];

  // Rascunho da edição do mestre
  const [atr, setAtr] = useState(() => ({ ...(d.atributos || {}) }));
  const [pv, setPv] = useState(() => ({ atual: d.recursos?.pv?.atual ?? 0, max: d.recursos?.pv?.max ?? 0 }));
  const [inv, setInv] = useState(() => (d.tabelas?.inventario || []).map((l) => ({ ...l })));
  const [estado, setEstado] = useState({ ocupado: false, msg: '', tipo: '' });

  const nova = useMemo(() => aplicarEdicaoDoMestre(d, { atributos: atr, pv, inventario: inv }, p), [d, atr, pv, inv, p]);
  const algumaEdicao = podeEditar && (p.atributos || p.vida || p.itens);

  const salvar = async () => {
    if (!nova) return;
    setEstado({ ocupado: true, msg: '', tipo: '' });
    try { await aoSalvar({ atributos: atr, pv, inventario: inv }); setEstado({ ocupado: false, msg: '', tipo: '' }); }
    catch (e) { setEstado({ ocupado: false, msg: e.message, tipo: 'erro' }); }
  };

  const proficiente = new Set(d.proficiencias || []);
  const especial = new Set(d.especialidades || []);
  const salvas = new Set(d.salvaguardas || []);

  return (
    <article className="ficha-completa" aria-label={`Ficha de ${d.nome || 'personagem'}`}>
      <header className="fc-topo">
        <div>
          <h3>{d.nome || 'Sem nome'}</h3>
          <p className="texto-suave">{t.nome} · nível {d.nivel || 1}{d.xp ? ` · ${d.xp} XP` : ''} · proficiência {comSinal(pb)}</p>
        </div>
        {aoFechar && <button className="botao-sec botao-pequeno" onClick={aoFechar}>Fechar</button>}
      </header>

      {algumaEdicao && <p className="fc-dica">✏️ O pacto deixa você mudar: {['vida', 'itens', 'atributos'].filter((k) => p[k]).map((k) => ({ vida: 'vida (PV)', itens: 'equipamento', atributos: 'atributos' }[k])).join(', ')}. O resto está 🔒.</p>}
      {!podeEditar && bloqueio && <p className="fc-dica">🔒 {bloqueio}</p>}

      <dl className="fc-identidade">
        {(t.identidade || []).map((c) => <div key={c.id}><dt>{c.label}</dt><dd>{valorDe(d.identidade?.[c.id])}</dd></div>)}
        {d.jogador && <div><dt>Jogador</dt><dd>{d.jogador}</dd></div>}
      </dl>

      <section className="fc-bloco">
        <h4>Atributos {!edita('atributos') && algumaEdicao && <small>🔒</small>}</h4>
        <ul className="fc-atributos">
          {t.atributos.map((a) => {
            const v = edita('atributos') ? atr[a.id] : d.atributos?.[a.id];
            return (
              <li key={a.id} title={a.nome}>
                <small>{a.abrev}{a.sub ? ` · ${a.sub}` : ''}</small>
                <strong>{comSinal(modificador(v ?? 10))}</strong>
                {edita('atributos')
                  ? <input type="number" min={1} max={30} aria-label={a.nome} value={v ?? ''} onChange={(e) => setAtr({ ...atr, [a.id]: e.target.value })} />
                  : <span>{valorDe(v)}</span>}
                {salvas.has(a.id) && <em title="Proficiente na salvaguarda">●</em>}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="fc-bloco fc-duas">
        <div>
          <h4>Combate</h4>
          <dl className="fc-lista">
            {(t.combate || []).map((c) => <div key={c.id}><dt>{c.label}</dt><dd>{valorDe(d.combate?.[c.id])}</dd></div>)}
          </dl>
        </div>
        <div>
          <h4>Recursos {!edita('vida') && algumaEdicao && <small>🔒</small>}</h4>
          <dl className="fc-lista">
            {(t.recursos || []).map((r) => {
              const v = d.recursos?.[r.id] || {};
              if (r.id === 'pv' && edita('vida')) {
                return (
                  <div key={r.id} className="fc-pv-edita"><dt>{r.label}</dt>
                    <dd>
                      <input type="number" aria-label="PV atual" value={pv.atual} onChange={(e) => setPv({ ...pv, atual: e.target.value })} />
                      {' / '}
                      <input type="number" aria-label="PV máximo" min={0} value={pv.max} onChange={(e) => setPv({ ...pv, max: e.target.value })} />
                      <span className="fc-pv-atalhos">
                        <button type="button" className="botao-sec botao-pequeno" onClick={() => setPv({ ...pv, atual: Number(pv.atual) - 1 })}>−1</button>
                        <button type="button" className="botao-sec botao-pequeno" onClick={() => setPv({ ...pv, atual: Number(pv.atual) - 5 })}>−5</button>
                        <button type="button" className="botao-sec botao-pequeno" onClick={() => setPv({ ...pv, atual: Number(pv.atual) + 5 })}>+5</button>
                      </span>
                    </dd>
                  </div>
                );
              }
              return <div key={r.id}><dt>{r.label}</dt><dd>{valorDe(v.atual)}{r.semMax ? '' : ` / ${valorDe(v.max)}`}</dd></div>;
            })}
            {(t.extras || []).map((c) => <div key={c.id}><dt>{c.label}</dt><dd>{valorDe(d.extras?.[c.id])}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="fc-bloco">
        <h4>Perícias <small className="texto-suave">(● treinada · ★ especialista)</small></h4>
        <ul className="fc-pericias">
          {(t.pericias || []).map((x) => {
            const bonus = modificador(d.atributos?.[x.attr] ?? 10) + (proficiente.has(x.id) ? pb : 0) + (especial.has(x.id) ? pb : 0);
            const marca = especial.has(x.id) ? '★' : proficiente.has(x.id) ? '●' : '○';
            return <li key={x.id} data-treinada={proficiente.has(x.id) || undefined}><span>{marca} {x.nome}</span><strong>{comSinal(bonus)}</strong></li>;
          })}
        </ul>
      </section>

      {(t.tabelas || []).map((tb) => {
        const editaItens = tb.id === 'inventario' && edita('itens');
        const linhas = editaItens ? inv : (d.tabelas?.[tb.id] || []);
        return (
          <section className="fc-bloco" key={tb.id}>
            <h4>{tb.titulo} {tb.id === 'inventario' && !editaItens && algumaEdicao && <small>🔒</small>}</h4>
            {linhas.length === 0 && !editaItens && <p className="texto-suave">{tb.vazio}</p>}
            {(linhas.length > 0 || editaItens) && (
              <div className="fc-tabela-rolagem">
                <table className="fc-tabela">
                  <thead><tr>{tb.colunas.map((c) => <th key={c.id}>{c.label}</th>)}{editaItens && <th aria-label="Tirar" />}</tr></thead>
                  <tbody>
                    {linhas.map((l, i) => (
                      <tr key={i}>
                        {tb.colunas.map((c) => (
                          <td key={c.id}>
                            {editaItens
                              ? <input aria-label={c.label} type={c.tipo === 'number' ? 'number' : 'text'} value={l[c.id] ?? ''}
                                  onChange={(e) => setInv(inv.map((x, j) => (j === i ? { ...x, [c.id]: e.target.value } : x)))} />
                              : valorDe(l[c.id])}
                          </td>
                        ))}
                        {editaItens && <td><button type="button" className="botao-sec botao-pequeno perigo" title="Tirar este item"
                          onClick={() => setInv(inv.filter((_, j) => j !== i))}>Tirar</button></td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {editaItens && <button type="button" className="botao-sec botao-pequeno" onClick={() => setInv([...inv, { item: '', qtd: 1, nota: '' }])}>+ Dar um item</button>}
          </section>
        );
      })}

      {(d.grimorio?.magias || []).length > 0 && (
        <section className="fc-bloco">
          <h4>Grimório</h4>
          <ul className="fc-magias">
            {d.grimorio.magias.map((m) => <li key={m.id || m.nome}><strong>{m.nome || 'Magia sem nome'}</strong> <small className="texto-suave">{m.nivel ? `${m.nivel}º círculo` : 'truque'}{m.escola ? ` · ${m.escola}` : ''}</small></li>)}
          </ul>
        </section>
      )}

      {(t.textos || []).map((tx) => (d.textos?.[tx.id] || '').trim() && (
        <section className="fc-bloco" key={tx.id}>
          <h4>{tx.label}</h4>
          <p className="fc-texto">{d.textos[tx.id]}</p>
        </section>
      ))}

      {algumaEdicao && (
        <footer className="fc-salvar">
          {estado.msg && <p className="status" data-tipo={estado.tipo} role="status">{estado.msg}</p>}
          <button className="botao" disabled={!nova || estado.ocupado} aria-busy={!!estado.ocupado} onClick={salvar}>
            {estado.ocupado ? 'Salvando…' : nova ? 'Salvar mudanças na ficha' : 'Nada mudou ainda'}
          </button>
        </footer>
      )}
    </article>
  );
}
