// =====================================================================
// Regras.jsx — Aba "Regras e itens" da campanha.
//   • MESTRE: edita temática, apresentação, classes liberadas, nomes,
//     itens renomeados e itens próprios. Salva sozinho na nuvem.
//   • JOGADOR: vê um resumo do que vale na campanha (só leitura).
//
// SEGURANÇA: esconder os campos é só conforto. Quem garante é o banco:
// a regra "campanha: mestre edita" recusa qualquer mudança de quem não é
// o mestre (testado em supabase/testes/10_testa_sala.sql).
// =====================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../api.js';
import { PACOTES } from '../../js/temas/pacotes.js';
import { CLASSES } from '../../js/srd/classes.js';
import { ITENS } from '../../js/srd/equipamento.js';
import { resolverCatalogo } from '../../js/catalogo.js';
import { campanhaParaLocal, configDaCampanha } from '../logica.js';

const GRUPOS_ITENS = [
  ['Armas', (i) => i.tipo === 'arma'],
  ['Armaduras e escudo', (i) => i.tipo === 'armadura'],
  ['Focos, ferramentas e munição', (i) => ['foco', 'ferramenta', 'municao', 'item'].includes(i.tipo)],
  ['Pacotes', (i) => i.tipo === 'pacote'],
];
const mecanica = (it) => (it.tipo === 'arma' ? `${it.dano} ${it.tipoDano}` : it.tipo === 'armadura' ? `CA ${it.ca}` : '');

export function Regras({ campanha, souMestre, aoMudar }) {
  return souMestre
    ? <EditorDoMestre campanha={campanha} aoMudar={aoMudar} />
    : <ResumoDoJogador campanha={campanha} />;
}

// ---------------------------------------------------------------------
// Jogador: só leitura
// ---------------------------------------------------------------------
function ResumoDoJogador({ campanha }) {
  const local = campanhaParaLocal(campanha);
  const cat = resolverCatalogo({ campanha: local });
  const liberadas = cat.classes.filter((c) => c.liberada);
  const renomeados = Object.keys(local.overrides.itens).map((id) => cat.porId[id]).filter(Boolean);
  const proprios = cat.itens.filter((i) => i.personalizado);
  return (
    <div className="regras">
      <p className="aviso">🔒 Só o mestre altera as regras. Aqui você vê o que vale na sua ficha — a Guia de apoio já usa estes nomes.</p>
      {campanha.descricao && <section className="cartao"><h3>Apresentação</h3><p className="descricao-longa">{campanha.descricao}</p></section>}
      <section className="cartao">
        <h3>Classes disponíveis <small className="texto-suave">({liberadas.length} de {CLASSES.length})</small></h3>
        <ul className="lista-regras">
          {liberadas.map((c) => <li key={c.id}><strong>{c.nome}</strong>{c.nomeSrd && c.nomeSrd !== c.nome && <small> (SRD: {c.nomeSrd})</small>} — {c.resumo}</li>)}
        </ul>
      </section>
      <section className="cartao">
        <h3>Itens próprios da campanha</h3>
        {proprios.length === 0 ? <p className="vazio">Nenhum ainda.</p> : (
          <ul className="lista-regras">
            {proprios.map((i) => <li key={i.id}><strong>{i.nome}</strong>{i.nomeSrd && <small> (funciona como {cat.porId[i.baseId]?.nome || i.nomeSrd}{mecanica(i) ? ` · ${mecanica(i)}` : ''})</small>}{i.descricao && ` — ${i.descricao}`}</li>)}
          </ul>
        )}
      </section>
      {renomeados.length > 0 && (
        <section className="cartao">
          <h3>Itens com outro nome nesta campanha</h3>
          <ul className="lista-regras">
            {renomeados.map((i) => <li key={i.id}><strong>{i.nome}</strong>{i.nomeSrd && <small> (SRD: {i.nomeSrd})</small>}{i.descricao && ` — ${i.descricao}`}</li>)}
          </ul>
        </section>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------
// Mestre: editor com salvamento automático
// ---------------------------------------------------------------------
function EditorDoMestre({ campanha, aoMudar }) {
  // Rascunho próprio: o que chega do tempo real não atropela o que o mestre está digitando
  const [rascunho, setRascunho] = useState(() => ({
    nome: campanha.nome, pacote: campanha.pacote, descricao: campanha.descricao || '', ...configDaCampanha(campanha.config || {}),
  }));
  const [status, setStatus] = useState({ texto: '✓ Tudo salvo', tipo: '' });
  const timer = useRef(null);
  const pendente = useRef(null);

  const salvarAgora = async () => {
    const r = pendente.current;
    if (!r) return;
    pendente.current = null;
    if (!r.nome.trim()) { setStatus({ texto: 'Dê um nome à campanha para salvar.', tipo: 'erro' }); return; }
    try {
      const mudancas = { nome: r.nome.trim().slice(0, 80), pacote: r.pacote, descricao: r.descricao, config: configDaCampanha(r) };
      await api.atualizarCampanha(campanha.id, mudancas);
      aoMudar((c) => ({ ...c, ...mudancas }));
      setStatus({ texto: `✓ Salvo na nuvem às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, tipo: 'ok' });
    } catch (e) { setStatus({ texto: e.message, tipo: 'erro' }); }
  };

  const mudar = (fn) => {
    setRascunho((r) => {
      const novo = fn(structuredClone(r));
      pendente.current = novo;
      return novo;
    });
    setStatus({ texto: 'Salvando…', tipo: '' });
    clearTimeout(timer.current);
    timer.current = setTimeout(salvarAgora, 700);
  };
  // Saiu da aba com algo por salvar: salva já
  useEffect(() => () => { clearTimeout(timer.current); salvarAgora(); }, []);

  const local = useMemo(() => ({ ...rascunho, id: campanha.id }), [rascunho, campanha.id]);
  const cat = useMemo(() => resolverCatalogo({ campanha: local }), [local]);
  const pacote = PACOTES[rascunho.pacote] || PACOTES.fantasia;

  const ov = (grupo, id, campo, valor) => mudar((r) => {
    const alvo = r.overrides[grupo][id] || {};
    if (valor.trim()) alvo[campo] = valor; else delete alvo[campo];
    if (Object.keys(alvo).length) r.overrides[grupo][id] = alvo; else delete r.overrides[grupo][id];
    return r;
  });
  const liberar = (id, sim) => mudar((r) => {
    // Lista vazia = todas liberadas. Ao desmarcar a primeira, começa com todas.
    const atual = new Set(r.classesLiberadas.length ? r.classesLiberadas : CLASSES.map((c) => c.id));
    if (sim) atual.add(id); else atual.delete(id);
    if (atual.size === 0) { alert('Deixe pelo menos uma classe liberada.'); return r; }
    r.classesLiberadas = atual.size === CLASSES.length ? [] : [...atual];
    return r;
  });
  const custom = (i, campo, valor) => mudar((r) => { r.itensCustom[i][campo] = valor; return r; });
  const opcoesBase = ITENS.filter((i) => i.tipo !== 'pacote');

  return (
    <div className="regras">
      <p className="status regras-status" data-tipo={status.tipo} aria-live="polite">{status.texto}</p>

      <section className="cartao">
        <h3>Dados da mesa</h3>
        <div className="grade-campos">
          <div className="campo"><label htmlFor="r-nome">Nome da campanha</label>
            <input id="r-nome" maxLength={80} value={rascunho.nome} onChange={(e) => mudar((r) => ({ ...r, nome: e.target.value }))} /></div>
          <div className="campo"><label htmlFor="r-pacote">Temática</label>
            <select id="r-pacote" value={rascunho.pacote} onChange={(e) => mudar((r) => ({ ...r, pacote: e.target.value }))}>
              {Object.values(PACOTES).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select></div>
        </div>
        <div className="campo"><label htmlFor="r-desc">Apresentação para os jogadores</label>
          <textarea id="r-desc" rows={3} maxLength={4000} value={rascunho.descricao} placeholder="O mundo, o tom da campanha, o que os personagens precisam saber…"
            onChange={(e) => mudar((r) => ({ ...r, descricao: e.target.value }))} /></div>
        <p className="pequeno">{pacote.descricao} Ao trocar a temática, os nomes padrão mudam; os seus ajustes abaixo continuam valendo.</p>
      </section>

      <section className="cartao">
        <h3>Classes liberadas e nomes</h3>
        <p className="pequeno">Desmarque o que não existe neste mundo. Deixe o campo vazio para usar o nome da temática (em cinza). A mecânica é sempre a do SRD.</p>
        <div className="tabela-rolagem"><table className="tabela tabela-mestre">
          <thead><tr><th>Liberar</th><th>Base (SRD)</th><th>Nome na campanha</th><th>Resumo para o jogador</th></tr></thead>
          <tbody>{CLASSES.map((c) => {
            const o = rascunho.overrides.classes[c.id] || {};
            const doTema = pacote.classes[c.id] || {};
            const liberada = cat.classes.find((x) => x.id === c.id).liberada;
            return (
              <tr key={c.id}>
                <td><input type="checkbox" checked={liberada} onChange={(e) => liberar(c.id, e.target.checked)} aria-label={`Liberar ${c.nome}`} /></td>
                <th scope="row">{c.nome}<small>d{c.dadoVida}{c.conjuracao ? ' · conjura' : ''}</small></th>
                <td><input value={o.nome || ''} placeholder={doTema.nome || c.nome} onChange={(e) => ov('classes', c.id, 'nome', e.target.value)} aria-label={`Nome de ${c.nome} na campanha`} /></td>
                <td><input value={o.resumo || ''} placeholder={doTema.resumo || c.resumo} onChange={(e) => ov('classes', c.id, 'resumo', e.target.value)} aria-label={`Resumo de ${c.nome} na campanha`} /></td>
              </tr>
            );
          })}</tbody>
        </table></div>
      </section>

      <section className="cartao">
        <h3>Itens: nomes e descrições</h3>
        {GRUPOS_ITENS.map(([titulo, filtro]) => {
          const lista = ITENS.filter(filtro);
          return (
            <details key={titulo} className="gu-catalogo"><summary>{titulo} <small>({lista.length})</small></summary>
              <div className="tabela-rolagem"><table className="tabela tabela-mestre">
                <thead><tr><th>Base (SRD)</th><th>Nome na campanha</th><th>Descrição</th></tr></thead>
                <tbody>{lista.map((it) => {
                  const o = rascunho.overrides.itens[it.id] || {};
                  return (
                    <tr key={it.id}>
                      <th scope="row">{it.nome}{mecanica(it) && <small>{mecanica(it)}</small>}</th>
                      <td><input value={o.nome || ''} placeholder={pacote.itens[it.id]?.nome || it.nome} onChange={(e) => ov('itens', it.id, 'nome', e.target.value)} aria-label={`Nome de ${it.nome} na campanha`} /></td>
                      <td><input value={o.descricao || ''} placeholder="Descrição (opcional)" onChange={(e) => ov('itens', it.id, 'descricao', e.target.value)} aria-label={`Descrição de ${it.nome} na campanha`} /></td>
                    </tr>
                  );
                })}</tbody>
              </table></div>
            </details>
          );
        })}
      </section>

      <section className="cartao">
        <h3>Itens próprios da campanha</h3>
        <p className="pequeno">Ex.: “Pistola do Velho Kenji” vinculada à <i>Besta leve</i> herda 1d8 perfurante. Aparece na Guia dos jogadores com o selo <b>Campanha</b>.</p>
        {rascunho.itensCustom.length > 0 && (
          <div className="tabela-rolagem"><table className="tabela tabela-mestre">
            <thead><tr><th>Nome</th><th>Funciona como</th><th>Descrição / história</th><th><span className="visualmente-oculto">Remover</span></th></tr></thead>
            <tbody>{rascunho.itensCustom.map((it, i) => (
              <tr key={it.id}>
                <td><input value={it.nome} maxLength={80} onChange={(e) => custom(i, 'nome', e.target.value)} aria-label="Nome do item próprio" /></td>
                <td><select value={it.baseId} onChange={(e) => custom(i, 'baseId', e.target.value)} aria-label="Item base">
                  {opcoesBase.map((b) => <option key={b.id} value={b.id}>{cat.porId[b.id].nome}{cat.porId[b.id].nome !== b.nome ? ` (SRD: ${b.nome})` : ''}</option>)}
                </select></td>
                <td><input value={it.descricao} maxLength={500} onChange={(e) => custom(i, 'descricao', e.target.value)} aria-label="Descrição do item próprio" /></td>
                <td><button type="button" className="botao-mini perigo" aria-label={`Remover ${it.nome || 'item'}`}
                  onClick={() => { if (confirm(`Remover o item “${it.nome || 'sem nome'}”?`)) mudar((r) => { r.itensCustom.splice(i, 1); return r; }); }}>×</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <button type="button" className="botao-adicionar"
          onClick={() => mudar((r) => { r.itensCustom.push({ id: `c-${Date.now().toString(36)}`, nome: '', baseId: 'adaga', descricao: '' }); return r; })}>
          + Novo item próprio
        </button>
      </section>
    </div>
  );
}
