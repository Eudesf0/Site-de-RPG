// =====================================================================
// FaixaDaCena.jsx — Em cima do mapa, na Mesa:
//   • TODOS veem o cartão da cena atual (a última que o mestre mostrou);
//   • o MESTRE ainda tem a faixa de controle: escolher a cena, mostrar,
//     ir para a próxima e lançar os eventos e dinâmicas dela.
//
// ESTUDO APLICADO: o jogador não lê a tabela de cenas (o banco esconde).
// Ele chama a função cena_atual(), que devolve só título, ícone,
// descrição e cenário — nada dos segredos do mestre.
// =====================================================================
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as api from '../api.js';
import { TIPOS_DE_CONTEUDO, tituloDaSessao, resumoDoConteudo } from '../logica.js';

export function CartaoDaCena({ campanha, aoVivo, sinal }) {
  const [cena, setCena] = useState(null);
  useEffect(() => {
    if (!aoVivo) { setCena(null); return undefined; }
    const buscar = () => api.cenaAtual(campanha.id).then(setCena).catch(() => setCena(null));
    buscar();
    const id = setInterval(buscar, 20000);   // o tempo real avisa antes; isto é só a garantia
    return () => clearInterval(id);
  }, [campanha.id, aoVivo?.id, sinal]);
  if (!cena) return null;
  return (
    <section className="cartao-da-cena surgir" key={cena.id + cena.mostrada_em} aria-label="Cena atual">
      <span className="cartao-da-cena-icone" aria-hidden="true">{cena.icone || '🎬'}</span>
      <div>
        <strong>{cena.titulo}</strong>{cena.cenario && <small className="texto-suave"> · {cena.cenario}</small>}
        {cena.descricao && <p>{cena.descricao}</p>}
      </div>
    </section>
  );
}

export function FaixaDoMestre({ campanha, aoVivo, conteudos, irParaOficina, sinal, aoMudar = () => {} }) {
  const [cenas, setCenas] = useState(null);
  const [cenaId, setCenaId] = useState('');
  const [estado, setEstado] = useState({ ocupado: false, msg: '' });
  const carregar = useCallback(async () => {
    if (!aoVivo) { setCenas([]); return; }
    try {
      const c = await api.listarCenas(aoVivo.id);
      setCenas(c);
      // começa na última cena mostrada; senão, na primeira
      setCenaId((atual) => (c.some((x) => x.id === atual) ? atual
        : ([...c].filter((x) => x.mostrada_em).sort((a, b) => b.mostrada_em.localeCompare(a.mostrada_em))[0] || c[0])?.id || ''));
    } catch (e) { setCenas([]); setEstado({ msg: e.message }); }
  }, [aoVivo?.id]);
  useEffect(() => { carregar(); }, [carregar, sinal]);

  const cena = cenas?.find((c) => c.id === cenaId);
  const lancaveis = useMemo(() => (conteudos || []).filter((k) => cena?.ligados.includes(k.id) && (k.tipo === 'evento' || k.tipo === 'dinamica')), [conteudos, cena]);

  if (!aoVivo) {
    return (
      <div className="faixa-do-mestre">
        <span>Nenhuma sessão ao vivo. Prepare e comece uma na Oficina — aí as cenas, eventos e dinâmicas aparecem aqui.</span>
        <button className="botao-sec botao-pequeno" onClick={irParaOficina}>🛠 Ir para a Oficina</button>
      </div>
    );
  }
  const agir = async (fazer, msg) => {
    setEstado({ ocupado: true });
    try { await fazer(); await carregar(); setEstado({ msg }); aoMudar(); } catch (e) { setEstado({ msg: e.message }); }
  };
  const proxima = () => {
    const i = cenas.findIndex((c) => c.id === cenaId);
    const p = cenas[i + 1];
    if (!p) return;
    setCenaId(p.id);
    agir(() => api.mostrarCena(p.id), `Os jogadores estão vendo “${p.titulo}”.`);
  };

  return (
    <div className="faixa-do-mestre" aria-label="Controle da cena">
      <strong className="faixa-sessao">🎬 {tituloDaSessao(aoVivo)}</strong>
      {cenas === null ? <span className="carregando em-linha">Abrindo as cenas…</span>
        : cenas.length === 0 ? <span className="texto-suave">Esta sessão não tem cenas. <button className="link-botao" onClick={irParaOficina}>Criar na Oficina</button></span>
          : (
            <>
              <select className="oficina-select" value={cenaId} onChange={(e) => setCenaId(e.target.value)} aria-label="Cena">
                {cenas.map((c) => <option key={c.id} value={c.id}>{c.icone || '🎬'} {c.titulo}{c.mostrada_em ? ' ✓' : ''}</option>)}
              </select>
              <button className="botao botao-pequeno" disabled={estado.ocupado || !cena} aria-busy={!!estado.ocupado}
                onClick={() => agir(() => api.mostrarCena(cenaId), `Os jogadores estão vendo “${cena.titulo}”.`)}>Mostrar cena</button>
              <button className="botao-sec botao-pequeno" disabled={estado.ocupado || cenas.findIndex((c) => c.id === cenaId) >= cenas.length - 1} onClick={proxima}>Próxima ▸</button>
              {lancaveis.map((k) => (
                <button key={k.id} className="botao-sec botao-pequeno" disabled={estado.ocupado} title={resumoDoConteudo(k)}
                  onClick={() => agir(() => api.lancarNaMesa(k.id), k.tipo === 'evento' ? `Evento “${k.nome}” lançado.` : `Teste pedido: ${k.nome}.`)}>
                  {k.icone || TIPOS_DE_CONTEUDO[k.tipo].icone} {k.nome}
                </button>
              ))}
            </>
          )}
      {estado.msg && <span className="status" role="status">{estado.msg}</span>}
    </div>
  );
}
