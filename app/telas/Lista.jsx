// =====================================================================
// Lista.jsx — Minhas campanhas (na nuvem): abrir, criar, entrar com código.
//
// Não há mais arquivo de campanha para exportar/importar: o jogador entra
// pelo CÓDIGO (ou link) do convite, e o mestre é quem criou.
// Campanhas antigas, de antes da nuvem, aparecem à parte para o mestre
// levá-las para a nuvem (mantendo o mesmo id, as fichas continuam ligadas).
// =====================================================================
import { useEffect, useState } from 'react';
import { criarCampanha } from '../api.js';
import { atualizarEspelhoDeCampanhas } from '../../js/sincronia.js';
import { campanhasAntigas, removerCampanha } from '../../js/campanha.js';
import { NOME_DO_PACOTE, TEMA_DO_PACOTE, configDaCampanha, PACTO_PADRAO } from '../logica.js';
import { EditorDoPacto } from '../componentes/Pacto.jsx';
import { Carregando } from '../componentes/Carregando.jsx';

export function Lista({ eu, ir }) {
  const [campanhas, setCampanhas] = useState(null);
  const [antigas, setAntigas] = useState(() => campanhasAntigas());
  const [erro, setErro] = useState('');
  const pendente = localStorage.getItem('toca.convite.pendente');

  useEffect(() => {
    atualizarEspelhoDeCampanhas(eu.id)
      .then((lista) => {
        setCampanhas(lista.map((k) => {
          const membros = k.membros || [];
          const mestre = membros.find((m) => m.papel === 'mestre');
          const eu_ = membros.find((m) => m.usuario_id === eu.id);
          return { ...k, meuPapel: eu_?.papel || 'jogador', personagem: eu_?.personagem_nome || '', mestre: mestre?.perfis?.apelido || '', total: membros.length };
        }));
        setAntigas(campanhasAntigas());
      })
      .catch((e) => { setErro(e.message); setCampanhas([]); });
  }, [eu.id]);

  return (
    <>
      <h1>Campanhas</h1>
      <p className="intro">Cada campanha tem a sua <strong>sala</strong> (conversa geral, voz, privado com o mestre e a mesa de cada
        jogador) e as suas <strong>regras e itens</strong>. Quem cria é o mestre; os jogadores entram pelo <strong>código do convite</strong>.</p>

      {pendente && (
        <p className="aviso">Há um convite esperando por você.{' '}
          <button className="botao botao-pequeno" onClick={() => { localStorage.removeItem('toca.convite.pendente'); ir({ tela: 'convite', codigo: pendente }); }}>Ver convite</button>
        </p>
      )}
      {erro && <p className="status" data-tipo="erro" role="alert">{erro}</p>}

      <div className="sala-duas-colunas">
        <EntrarComCodigo ir={ir} />
        <NovaCampanha aoCriar={(id) => ir({ tela: 'campanha', campanhaId: id, aba: 'oficina' })} />
      </div>

      <h2 className="subtitulo">Minhas campanhas</h2>
      {campanhas === null && <Carregando texto="Procurando suas campanhas…" />}
      {campanhas?.length === 0 && !erro && <p className="vazio">Você ainda não está em nenhuma campanha. Crie uma como mestre ou entre com o código do convite.</p>}
      <div className="grade-3">
        {campanhas?.map((c) => (
          <article key={c.id} className="cartao cartao-campanha-sala" data-tema={TEMA_DO_PACOTE[c.pacote]}>
            <span className="selo-papel" data-papel={c.meuPapel}>{c.meuPapel === 'mestre' ? '👑 Você é o mestre' : `Jogador${c.personagem ? ` · ${c.personagem}` : ''}`}</span>
            <h3>{c.nome}</h3>
            <p className="texto-suave">{NOME_DO_PACOTE[c.pacote]} · {c.total} {c.total === 1 ? 'pessoa' : 'pessoas'}{c.meuPapel !== 'mestre' && c.mestre ? ` · mestre: ${c.mestre}` : ''}</p>
            {c.descricao && <p className="descricao-curta">{c.descricao}</p>}
            <div className="acoes">
              {c.meuPapel === 'mestre'
                ? <>
                  <button className="botao" onClick={() => ir({ tela: 'campanha', campanhaId: c.id, aba: 'oficina' })}>🛠 Oficina</button>
                  <button className="botao-sec" onClick={() => ir({ tela: 'campanha', campanhaId: c.id, aba: 'mesa' })}>🎬 Mesa</button>
                </>
                : <>
                  <button className="botao" onClick={() => ir({ tela: 'campanha', campanhaId: c.id, aba: '' })}>Entrar na mesa</button>
                  <button className="botao-sec" onClick={() => ir({ tela: 'campanha', campanhaId: c.id, aba: 'sala' })}>💬 Conversa</button>
                </>}
            </div>
          </article>
        ))}
      </div>

      {antigas.length > 0 && campanhas !== null && (
        <CampanhasAntigas antigas={antigas} jaNaNuvem={new Set(campanhas.map((c) => c.id))}
          aoMudar={() => setAntigas(campanhasAntigas())} ir={ir} />
      )}
    </>
  );
}

function EntrarComCodigo({ ir }) {
  const [texto, setTexto] = useState('');
  const codigo = (texto.match(/convite=([0-9a-z]+)/i)?.[1] || texto).trim();
  const valido = /^[0-9a-z]{4,40}$/i.test(codigo);
  return (
    <form className="cartao form-conta" onSubmit={(e) => { e.preventDefault(); if (valido) ir({ tela: 'convite', codigo }); }}>
      <h2>Entrar com código</h2>
      <p className="texto-suave">O mestre te passou um código (ou um link)? Cole aqui para entrar como jogador.</p>
      <label>Código ou link do convite <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="ex.: a1b2c3d4e5" autoComplete="off" /></label>
      <button className="botao" disabled={!valido}>Ver convite</button>
    </form>
  );
}

function NovaCampanha({ aoCriar }) {
  const [nome, setNome] = useState('');
  const [pacote, setPacote] = useState('fantasia');
  const [pacto, setPacto] = useState(PACTO_PADRAO);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');

  const enviar = async (e) => {
    e.preventDefault();
    setOcupado(true); setErro('');
    try { aoCriar(await criarCampanha({ nome: nome.trim(), pacote, pacto: { ...pacto, acordos: pacto.acordos.trim() } })); } catch (err) { setErro(err.message); setOcupado(false); }
  };

  return (
    <form className="cartao form-conta" onSubmit={enviar}>
      <h2>Criar campanha (você será o mestre)</h2>
      <label>Nome <input required maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="A Casa Abandonada" /></label>
      <label>Temática
        <select value={pacote} onChange={(e) => setPacote(e.target.value)}>
          {Object.entries(NOME_DO_PACOTE).map(([id, n]) => <option key={id} value={id}>{n}</option>)}
        </select>
      </label>
      <details className="pacto-na-criacao">
        <summary><strong>🤝 Pacto da mesa</strong> <span className="texto-suave">— o que você pode mexer nas fichas (o jogador concorda ao entrar)</span></summary>
        <EditorDoPacto valor={pacto} aoMudar={setPacto} id="pacto-novo" />
      </details>
      <p className="texto-suave">Depois você ajusta classes, nomes e itens na aba <strong>Regras e itens</strong>, e o pacto na aba <strong>Personagens</strong>.</p>
      {erro && <p className="status" data-tipo="erro" role="alert">{erro}</p>}
      <button className="botao-sec" disabled={ocupado || !nome.trim()} aria-busy={ocupado}>{ocupado ? 'Criando…' : 'Criar campanha'}</button>
    </form>
  );
}

function CampanhasAntigas({ antigas, jaNaNuvem, aoMudar, ir }) {
  const [msg, setMsg] = useState('');
  const levar = async (c) => {
    if (!confirm(`Levar “${c.nome}” para a nuvem? Você vira o mestre dela, ganha a sala e o convite. Se esta campanha veio de um arquivo de OUTRO mestre, não faça isso: peça o código do convite a ele.`)) return;
    try {
      const id = await criarCampanha({ id: c.id, nome: (c.nome || 'Campanha').slice(0, 80), pacote: c.pacote, descricao: c.descricao || '', config: configDaCampanha(c) });
      ir({ tela: 'campanha', campanhaId: id, aba: 'campanha' });
    } catch (e) { setMsg(/duplicate|already exists|23505/i.test(e.message) ? 'Esta campanha já está na nuvem (talvez criada por outra pessoa). Peça o convite ao mestre.' : e.message); }
  };
  const apagar = (c) => {
    if (!confirm(`Apagar a cópia antiga “${c.nome}” deste aparelho? As fichas continuam, só perdem o vínculo.`)) return;
    removerCampanha(c.id); aoMudar();
  };
  return (
    <section className="campanhas-antigas">
      <h2 className="subtitulo">Campanhas antigas (só neste aparelho)</h2>
      <p className="texto-suave">Criadas antes da nuvem. Ninguém mais vê nem edita — leve para a nuvem para ganhar a sala e convidar jogadores.</p>
      {msg && <p className="status" data-tipo="erro" role="alert">{msg}</p>}
      <ul>
        {antigas.filter((c) => !jaNaNuvem.has(c.id)).map((c) => (
          <li key={c.id}>
            <strong>{c.nome}</strong> <span className="texto-suave">· {NOME_DO_PACOTE[c.pacote] || c.pacote} · {c.itensCustom.length} item(ns) próprio(s)</span>
            <span className="acoes">
              <button className="botao botao-pequeno" onClick={() => levar(c)}>Levar para a nuvem</button>
              <button className="link-botao" onClick={() => apagar(c)}>apagar</button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
