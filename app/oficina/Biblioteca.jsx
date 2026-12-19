// =====================================================================
// Biblioteca.jsx — Uma tela para cada tipo da Oficina: NPCs, Cenários,
// Itens, Eventos e Dinâmicas. A lista fica à esquerda, o formulário à
// direita.
//
// ESTUDO APLICADO: os cinco tipos usam ESTE MESMO componente. O que muda
// de um para o outro (os campos do formulário) vem de TIPOS_DE_CONTEUDO,
// em logica.js. Para criar um tipo novo, basta descrever os campos lá.
// =====================================================================
import { useEffect, useMemo, useState } from 'react';
import * as api from '../api.js';
import { TIPOS_DE_CONTEUDO, resumoDoConteudo, limparDados } from '../logica.js';
import jerboa from '../../assets/jerboa.svg';

const vazio = (tipo) => ({ id: null, tipo, nome: '', icone: '', descricao: '', dados: {} });

export function Biblioteca({ campanha, tipo, conteudos, recarregar, usos = {} }) {
  const t = TIPOS_DE_CONTEUDO[tipo];
  const lista = useMemo(() => (conteudos || []).filter((k) => k.tipo === tipo), [conteudos, tipo]);
  const [escolhido, setEscolhido] = useState(null);       // id, 'novo' ou null
  const [busca, setBusca] = useState('');
  useEffect(() => { setEscolhido(null); setBusca(''); }, [tipo]);

  const filtrada = lista.filter((k) => !busca.trim() || `${k.nome} ${resumoDoConteudo(k)}`.toLowerCase().includes(busca.trim().toLowerCase()));
  const atual = escolhido === 'novo' ? vazio(tipo) : lista.find((k) => k.id === escolhido) || null;

  return (
    <div className="oficina-biblioteca surgir">
      <section className="oficina-cartao" aria-label={t.nome}>
        <header>
          <h2>{t.nome} da campanha</h2>
          <button className="botao botao-pequeno" onClick={() => setEscolhido('novo')}>+ Novo {t.um}</button>
        </header>
        {conteudos === null
          ? <div><span className="esqueleto-linha" /><span className="esqueleto-linha" /><span className="esqueleto-linha" /></div>
          : lista.length === 0
            ? <TelaVazia texto={`Nenhum ${t.um} ainda.`} acao={`Criar o primeiro ${t.um}`} aoClicar={() => setEscolhido('novo')} />
            : (
              <>
                {lista.length > 6 && <input className="oficina-busca" type="search" placeholder={`Procurar ${t.nome.toLowerCase()}…`} value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Procurar" />}
                <ul className="oficina-lista">
                  {filtrada.map((k) => (
                    <li key={k.id}>
                      <button className="oficina-item" aria-current={escolhido === k.id || undefined} onClick={() => setEscolhido(k.id)}>
                        <span className="av" aria-hidden="true">{k.icone || t.icone}</span>
                        <span className="txt"><strong>{k.nome}</strong><small>{resumoDoConteudo(k) || 'sem detalhes'}</small></span>
                        {usos[k.id] > 0 && <span className="oficina-chip" title="Cenas que usam">{usos[k.id]} cena(s)</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
      </section>
      {atual
        ? <EditorDeConteudo key={atual.id || 'novo'} campanha={campanha} conteudo={atual}
            aoSalvar={async (id) => { await recarregar(); setEscolhido(id); }}
            aoApagar={async () => { await recarregar(); setEscolhido(null); }}
            aoFechar={() => setEscolhido(null)} />
        : lista.length > 0 && (
          <section className="oficina-cartao oficina-dica">
            <img src={jerboa} alt="" />
            <p>Escolha um {t.um} na lista para ver e editar — ou crie um novo.</p>
            <p className="texto-suave">Tudo aqui é só seu. Os jogadores só ficam sabendo quando você mostrar na Mesa ao vivo.</p>
          </section>
        )}
    </div>
  );
}

/** O formulário de um conteúdo (novo ou existente). Também é usado na Visão geral ("criar rápido"). */
export function EditorDeConteudo({ campanha, conteudo, aoSalvar, aoApagar, aoFechar }) {
  const t = TIPOS_DE_CONTEUDO[conteudo.tipo];
  const [f, setF] = useState(() => ({ nome: conteudo.nome, icone: conteudo.icone, descricao: conteudo.descricao, dados: { ...conteudo.dados } }));
  const [estado, setEstado] = useState({ ocupado: false, msg: '' });
  const mudar = (campo, valor) => setF((x) => ({ ...x, [campo]: valor }));
  const mudarDado = (chave, valor) => setF((x) => ({ ...x, dados: { ...x.dados, [chave]: valor } }));

  const salvar = async (e) => {
    e.preventDefault();
    if (!f.nome.trim()) { setEstado({ msg: 'Dê um nome.' }); return; }
    setEstado({ ocupado: true, msg: '' });
    const linha = { nome: f.nome.trim(), icone: f.icone.trim().slice(0, 8), descricao: f.descricao.trim(), dados: limparDados(conteudo.tipo, f.dados) };
    try {
      const id = conteudo.id
        ? (await api.atualizarConteudo(conteudo.id, linha), conteudo.id)
        : await api.criarConteudo(campanha.id, { tipo: conteudo.tipo, ...linha });
      setEstado({ ocupado: false, msg: 'Salvo!' });
      await aoSalvar?.(id);
    } catch (erro) { setEstado({ ocupado: false, msg: erro.message }); }
  };
  const apagar = async () => {
    if (!confirm(`Apagar “${conteudo.nome}”? Ele também sai das cenas onde estava.`)) return;
    try { await api.apagarConteudo(conteudo.id); await aoApagar?.(); } catch (erro) { setEstado({ msg: erro.message }); }
  };

  return (
    <form className="oficina-cartao oficina-editor surgir" onSubmit={salvar}>
      <header>
        <h2>{conteudo.id ? `Editar ${t.um}` : `Novo ${t.um}`}</h2>
        {aoFechar && <button type="button" className="botao-mini" onClick={aoFechar} aria-label="Fechar">✕</button>}
      </header>
      <div className="oficina-editor-nome">
        <label className="oficina-campo oficina-icone">Ícone
          <input value={f.icone} maxLength={8} placeholder={t.icone} onChange={(e) => mudar('icone', e.target.value)} />
        </label>
        <label className="oficina-campo">Nome
          <input value={f.nome} maxLength={120} placeholder={`Ex.: ${t.exemplo}`} onChange={(e) => mudar('nome', e.target.value)} required />
        </label>
      </div>
      <label className="oficina-campo">Descrição
        <textarea rows={3} value={f.descricao} maxLength={4000} onChange={(e) => mudar('descricao', e.target.value)} />
      </label>
      {t.campos.map((c) => (
        <label key={c.chave} className="oficina-campo">{c.rotulo}
          {c.opcoes
            ? (
              <select value={f.dados[c.chave] || ''} onChange={(e) => mudarDado(c.chave, e.target.value)}>
                <option value="">—</option>
                {c.opcoes.map((o) => <option key={o}>{o}</option>)}
              </select>
            )
            : c.longo
              ? <textarea rows={3} value={f.dados[c.chave] || ''} placeholder={c.dica} onChange={(e) => mudarDado(c.chave, e.target.value)} />
              : <input value={f.dados[c.chave] || ''} placeholder={c.dica} inputMode={c.numero ? 'numeric' : undefined} onChange={(e) => mudarDado(c.chave, e.target.value)} />}
        </label>
      ))}
      <div className="acoes">
        <button className="botao" disabled={estado.ocupado} aria-busy={!!estado.ocupado}>{estado.ocupado ? 'Salvando…' : 'Salvar'}</button>
        {conteudo.id && <button type="button" className="link-botao perigo" onClick={apagar}>Apagar</button>}
      </div>
      {estado.msg && <p className="status" role="status">{estado.msg}</p>}
    </form>
  );
}

export function TelaVazia({ texto, acao, aoClicar }) {
  return (
    <div className="oficina-vazio">
      <img src={jerboa} alt="" />
      <p>{texto}</p>
      {acao && <button className="botao-sec botao-pequeno" onClick={aoClicar}>{acao}</button>}
    </div>
  );
}
