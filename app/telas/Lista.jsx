// =====================================================================
// Lista.jsx — Minhas campanhas na nuvem: entrar, criar e usar convite.
// =====================================================================
import { useEffect, useState } from 'react';
import { minhasCampanhas, criarCampanha } from '../api.js';
import { listarCampanhas as campanhasLocais } from '../../js/campanha.js';
import { NOME_DO_PACOTE, TEMA_DO_PACOTE, configDaCampanhaLocal } from '../logica.js';

export function Lista({ eu, ir }) {
  const [campanhas, setCampanhas] = useState(null);
  const [erro, setErro] = useState('');
  const pendente = localStorage.getItem('toca.convite.pendente');

  const carregar = () => minhasCampanhas(eu.id).then(setCampanhas).catch((e) => { setErro(e.message); setCampanhas([]); });
  useEffect(() => { carregar(); }, []);

  return (
    <>
      <div className="titulo-secao">
        <h1>Sala da Campanha</h1>
      </div>
      <p className="intro">Cada campanha tem a sua sala: o canal <strong>#geral</strong> de todos, a sala de voz,
        o <strong>privado</strong> de cada jogador com o mestre e a <strong>mesa</strong> onde o jogador entrega a ficha.</p>

      {pendente && (
        <p className="aviso">Há um convite esperando por você.{' '}
          <button className="botao botao-pequeno" onClick={() => { localStorage.removeItem('toca.convite.pendente'); ir({ tela: 'convite', codigo: pendente }); }}>Ver convite</button>
        </p>
      )}
      {erro && <p className="status" data-tipo="erro" role="alert">{erro}</p>}

      <h2 className="subtitulo">Minhas campanhas</h2>
      {campanhas === null && <p className="vazio">Carregando…</p>}
      {campanhas?.length === 0 && !erro && <p className="vazio">Você ainda não está em nenhuma campanha. Crie uma como mestre ou use um convite.</p>}
      <div className="grade-3">
        {campanhas?.map((c) => (
          <article key={c.id} className="cartao cartao-campanha-sala" data-tema={TEMA_DO_PACOTE[c.pacote]}>
            <span className="selo-papel" data-papel={c.meuPapel}>{c.meuPapel === 'mestre' ? 'Você é o mestre' : 'Jogador'}</span>
            <h3>{c.nome}</h3>
            <p className="texto-suave">{NOME_DO_PACOTE[c.pacote]} · {c.total} {c.total === 1 ? 'pessoa' : 'pessoas'}</p>
            {c.descricao && <p className="descricao-curta">{c.descricao}</p>}
            <button className="botao" onClick={() => ir({ tela: 'sala', campanhaId: c.id })}>Entrar na sala</button>
          </article>
        ))}
      </div>

      <div className="sala-duas-colunas">
        <NovaCampanha jaNaNuvem={new Set((campanhas || []).map((c) => c.id))} aoCriar={(id) => ir({ tela: 'sala', campanhaId: id })} />
        <UsarConvite ir={ir} />
      </div>
    </>
  );
}

function NovaCampanha({ jaNaNuvem, aoCriar }) {
  const locais = campanhasLocais().filter((c) => !jaNaNuvem.has(c.id));
  const [origem, setOrigem] = useState('');
  const [nome, setNome] = useState('');
  const [pacote, setPacote] = useState('fantasia');
  const [descricao, setDescricao] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  const escolherOrigem = (id) => {
    setOrigem(id);
    const c = locais.find((x) => x.id === id);
    if (c) { setNome(c.nome); setPacote(c.pacote); setDescricao(c.descricao || ''); }
  };

  const enviar = async (e) => {
    e.preventDefault();
    setOcupado(true); setErro('');
    try {
      const local = locais.find((x) => x.id === origem);
      const id = await criarCampanha({
        id: local?.id, nome: nome.trim(), pacote, descricao: descricao.trim(),
        config: local ? configDaCampanhaLocal(local) : {},
      });
      aoCriar(id);
    } catch (err) { setErro(err.message); setOcupado(false); }
  };

  return (
    <form className="cartao form-conta" onSubmit={enviar}>
      <h2>Criar campanha (mestre)</h2>
      {locais.length > 0 && (
        <label>Começar de uma campanha da página Campanhas
          <select value={origem} onChange={(e) => escolherOrigem(e.target.value)}>
            <option value="">— campanha nova, em branco —</option>
            {locais.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
      )}
      <label>Nome <input required maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="A Casa Abandonada" /></label>
      <label>Temática
        <select value={pacote} onChange={(e) => setPacote(e.target.value)}>
          {Object.entries(NOME_DO_PACOTE).map(([id, n]) => <option key={id} value={id}>{n}</option>)}
        </select>
      </label>
      <label>Descrição (opcional) <textarea rows={3} maxLength={4000} value={descricao} onChange={(e) => setDescricao(e.target.value)} /></label>
      {origem && <p className="texto-suave">As classes liberadas, os nomes trocados e os itens próprios dessa campanha vão junto.</p>}
      {erro && <p className="status" data-tipo="erro" role="alert">{erro}</p>}
      <button className="botao" disabled={ocupado || !nome.trim()}>{ocupado ? 'Criando…' : 'Criar e abrir a sala'}</button>
    </form>
  );
}

function UsarConvite({ ir }) {
  const [texto, setTexto] = useState('');
  const codigo = (texto.match(/convite=([0-9a-z]+)/i)?.[1] || texto).trim();
  return (
    <form className="cartao form-conta" onSubmit={(e) => { e.preventDefault(); ir({ tela: 'convite', codigo }); }}>
      <h2>Tenho um convite</h2>
      <p className="texto-suave">Cole o link que o mestre mandou (ou só o código).</p>
      <label>Link ou código <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="…sala.html?convite=a1b2c3d4e5" /></label>
      <button className="botao-sec" disabled={!/^[0-9a-z]{4,40}$/i.test(codigo)}>Ver convite</button>
    </form>
  );
}
