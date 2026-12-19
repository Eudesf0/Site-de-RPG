// =====================================================================
// Mesa.jsx — Aba "🗺 Mesa" da campanha (Fase 3, etapa 3.1).
//   • MESTRE: envia mapas (arquivo JPEG do aparelho), ajusta a grade, escolhe
//     qual mapa está NA MESA. Pode preparar mapas escondidos.
//   • JOGADOR: vê o mapa que está na mesa, mexe na própria visão
//     (zoom, arrastar) e mede distâncias com a régua.
//   • AVISOS para os jogadores: "o mestre está preparando o mapa…"
//     (sinal passageiro a cada 10 s, não fica gravado), "o mestre abriu
//     o mapa X" e "o mestre fechou o mapa".
//
// SEGURANÇA: esconder o painel é conforto. Quem garante é o banco
// (supabase/migrations/004_mesa_de_batalha.sql, testado em
// supabase/testes/20_testa_mesa.sql): jogador só lê o mapa da mesa.
// =====================================================================
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../api.js';
import { MapaCanvas } from '../mesa/MapaCanvas.jsx';
import { gradeDoMapa } from '../mesa/geometria.js';
import { mestrePreparando, SINAL_DO_MESTRE_MS, sessaoPadraoParaMapa, tituloDaSessao, ESTADO_DA_SESSAO } from '../logica.js';
import { prepararImagem, nomeDoArquivo, TEXTO_DOS_LIMITES } from '../mesa/imagem.js';
import { Carregando } from '../componentes/Carregando.jsx';

const ESCALAS = [[1.5, '1,5 m (padrão 5e)'], [1, '1 m'], [3, '3 m'], [5, '5 m']];

export function Mesa({ campanha, souMestre, visivel = true, aoAviso = () => {}, sessoes = [] }) {
  const [mapas, setMapas] = useState(null);
  const [erro, setErro] = useState('');
  const [escolhido, setEscolhido] = useState('');
  const [rascunho, setRascunho] = useState({});     // mudanças do mestre ainda não salvas
  const [ferramenta, setFerramenta] = useState('mover');
  const [cheia, setCheia] = useState(false);
  const [painelAberto, setPainelAberto] = useState(false);
  const aviso = useRef({ avisar: () => {}, contarEstado: () => {} });
  const [estadoMestre, setEstadoMestre] = useState(null);   // { preparando, quando }
  const [, tique] = useState(0);

  const carregar = useCallback(() => api.listarMapas(campanha.id)
    .then((m) => { setMapas(m); setErro(''); })
    .catch((e) => { setErro(e.message); setMapas([]); }), [campanha.id]);

  useEffect(() => {
    carregar();
    let fim = () => {};
    api.ouvirMesa(campanha.id, carregar, (e) => setEstadoMestre({ preparando: Boolean(e.preparando), quando: Date.now() }))
      .then((o) => { aviso.current = o; fim = o.sair; });
    return () => fim();
  }, [campanha.id, carregar]);

  // Tela cheia "de verdade" no celular: trava a rolagem da página por trás
  useEffect(() => {
    document.body.classList.toggle('mesa-tela-cheia', cheia);
    const sair = (e) => { if (e.key === 'Escape') setCheia(false); };
    addEventListener('keydown', sair);
    return () => { document.body.classList.remove('mesa-tela-cheia'); removeEventListener('keydown', sair); };
  }, [cheia]);

  const naMesa = mapas?.find((m) => m.ativo);

  // Jogador: avisa quando o mapa da mesa muda (não no primeiro carregamento)
  const anterior = useRef(undefined);
  useEffect(() => {
    if (mapas === null) return;
    const atual = naMesa ? { id: naMesa.id, nome: naMesa.nome } : null;
    const antes = anterior.current;
    anterior.current = atual;
    if (souMestre || antes === undefined) return;
    if (atual && atual.id !== antes?.id) aoAviso(`🗺 O mestre abriu o mapa: ${atual.nome}`);
    else if (!atual && antes) aoAviso('🚪 O mestre fechou o mapa.');
  }, [mapas, naMesa?.id]);

  // Jogador: o aviso "preparando" some sozinho se os sinais pararem
  useEffect(() => {
    if (souMestre) return undefined;
    const id = setInterval(() => tique((n) => n + 1), 5000);
    return () => clearInterval(id);
  }, [souMestre]);
  const base = souMestre ? (mapas?.find((m) => m.id === escolhido) || naMesa || mapas?.[0]) : naMesa;
  const mapa = base && rascunho.id === base.id ? { ...base, ...rascunho } : base;
  // A imagem fica num balde PRIVADO: pedimos um endereço temporário (assinado)
  const [urlImagem, setUrlImagem] = useState('');
  useEffect(() => {
    setUrlImagem('');
    if (!mapa?.imagem_path) return undefined;
    let vivo = true;
    api.urlDaImagem(mapa.imagem_path).then((u) => vivo && setUrlImagem(u)).catch((e) => vivo && setErro(e.message));
    return () => { vivo = false; };
  }, [mapa?.imagem_path]);

  const grade = useMemo(() => (mapa ? gradeDoMapa(mapa) : null), [mapa?.grade_tamanho, mapa?.grade_x, mapa?.grade_y]);

  // ----- mestre: salvar mudanças com um pequeno atraso (enquanto mexe nos botões) -----
  const timer = useRef(0);
  const mudar = (campos) => {
    if (!mapa) return;
    const novo = { ...(rascunho.id === mapa.id ? rascunho : {}), ...campos, id: mapa.id };
    setRascunho(novo);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const { id, ...mudancas } = novo;
      try {
        await api.atualizarMapa(id, mudancas);
        setMapas((lista) => lista.map((m) => (m.id === id ? { ...m, ...mudancas } : m)));
        setRascunho((r) => (r.id === id ? {} : r));
        aviso.current.avisar();
      } catch (e) { setErro(e.message); }
    }, 600);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const acao = async (fn) => {
    try { await fn(); await carregar(); aviso.current.avisar(); } catch (e) { setErro(e.message); }
  };

  // Mestre: "estou preparando" = está na aba Mesa olhando um mapa que não está na mesa (ou ainda sem mapa)
  const preparandoAgora = souMestre && visivel && mapas !== null && (!mapa || !mapa.ativo);
  useEffect(() => {
    if (!souMestre) return undefined;
    aviso.current.contarEstado({ preparando: preparandoAgora });
    if (!preparandoAgora) return undefined;
    const id = setInterval(() => aviso.current.contarEstado({ preparando: true }), SINAL_DO_MESTRE_MS);
    return () => { clearInterval(id); aviso.current.contarEstado({ preparando: false }); };
  }, [souMestre, preparandoAgora]);

  const mestreTrabalhando = !souMestre && mestrePreparando(estadoMestre);

  if (mapas === null) return <Carregando texto="Abrindo a mesa…" />;

  const semMapa = (
    <div className="cartao mesa-vazia">
      <p className="mesa-vazia-icone" aria-hidden="true">🗺</p>
      {souMestre
        ? <p>Nenhum mapa ainda. Adicione o primeiro em <strong>Mapas</strong>: envie uma imagem JPEG e ajuste a grade.</p>
        : mestreTrabalhando
          ? <p className="mestre-preparando"><span aria-hidden="true">🛠</span> O mestre está preparando o mapa<span className="reticencias" aria-hidden="true" /></p>
          : <p>A mesa está vazia. Quando o mestre abrir um mapa, ele aparece aqui sozinho.</p>}
    </div>
  );

  return (
    <div className={`mesa ${cheia ? 'mesa-cheia' : ''} ${souMestre ? 'mesa-do-mestre' : ''}`}>
      {erro && <p className="aviso-erro" role="alert">{erro}</p>}

      <div className="mesa-topo">
        <div className="mesa-titulo">
          <strong>{mapa?.nome || 'Mesa de Batalha'}</strong>
          {souMestre && mapa && (
            <span className={`selo-mesa ${mapa.ativo ? 'na-mesa' : ''}`}>
              {mapa.ativo ? '🟢 Na mesa: todos veem' : '👁 Só você vê (preparando)'}
            </span>
          )}
        </div>
        {mestreTrabalhando && mapa && <span className="selo-mesa preparando">🛠 O mestre está preparando outro mapa…</span>}
        {souMestre && (
          <button className="botao-sec botao-pequeno mesa-botao-painel" aria-expanded={painelAberto} onClick={() => setPainelAberto(!painelAberto)}>
            ⚙ Mapas
          </button>
        )}
      </div>

      <div className="mesa-corpo">
        {mapa && visivel ? (
          <MapaCanvas imagemUrl={urlImagem} grade={grade} gradeVisivel={mapa.grade_visivel}
            metros={Number(mapa.metros_por_quadrado) || 1.5} ferramenta={ferramenta} setFerramenta={setFerramenta}
            podeCalibrar={souMestre} aoCalibrar={(g) => mudar({ grade_tamanho: g.tamanho, grade_x: g.x, grade_y: g.y })}
            cheia={cheia} setCheia={setCheia} />
        ) : mapa ? null : semMapa}

        {souMestre && (
          <PainelDeMapas aberto={painelAberto} fechar={() => setPainelAberto(false)} mapas={mapas} mapa={mapa}
            escolher={(id) => { setEscolhido(id); setRascunho({}); setFerramenta('mover'); }}
            mudar={mudar} acao={acao} campanhaId={campanha.id} setFerramenta={setFerramenta} sessoes={sessoes} />
        )}
      </div>
    </div>
  );
}

function PainelDeMapas({ aberto, fechar, mapas, mapa, escolher, mudar, acao, campanhaId, setFerramenta, sessoes = [] }) {
  const [sessaoDoNovo, setSessaoDoNovo] = useState('');
  const [ligacoes, setLigacoes] = useState([]);           // [{mapa_id, sessao_id}] (migração 006)
  const padrao = sessaoPadraoParaMapa(sessoes);
  useEffect(() => { setSessaoDoNovo(padrao); }, [padrao]);
  const recarregarLigacoes = useCallback(() => { if (sessoes.length) api.sessoesDosMapas(campanhaId).then(setLigacoes).catch(() => {}); }, [campanhaId, sessoes.length]);
  useEffect(() => { if (aberto) recarregarLigacoes(); }, [aberto, recarregarLigacoes, mapas.length]);
  const ligada = (mapaId, sessaoId) => ligacoes.some((l) => l.mapa_id === mapaId && l.sessao_id === sessaoId);
  const [nome, setNome] = useState('');
  const [preparada, setPreparada] = useState(null);   // a imagem já reduzida, esperando "Adicionar"
  const [erroArquivo, setErroArquivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const entrada = useRef(null);

  const limpar = () => {
    if (preparada) URL.revokeObjectURL(preparada.previa);
    setPreparada(null); setNome('');
    if (entrada.current) entrada.current.value = '';
  };

  const escolherArquivo = async (e) => {
    const arquivo = e.target.files?.[0];
    setErroArquivo('');
    if (preparada) URL.revokeObjectURL(preparada.previa);
    setPreparada(null);
    if (!arquivo) return;
    try {
      const pronta = await prepararImagem(arquivo);
      setPreparada(pronta);
      if (!nome) setNome(nomeDoArquivo(arquivo.name));
    } catch (erro) {
      setErroArquivo(erro.message);
      e.target.value = '';
    }
  };

  const adicionar = async (e) => {
    e.preventDefault();
    if (!preparada) { setErroArquivo('Escolha uma imagem JPEG primeiro.'); return; }
    setEnviando(true);
    await acao(async () => {
      const id = await api.criarMapa(campanhaId, { nome: nome.trim() || 'Mapa', blob: preparada.blob, largura: preparada.largura, altura: preparada.altura, sessaoId: sessaoDoNovo || null });
      recarregarLigacoes();
      escolher(id);
    });
    setEnviando(false);
    limpar();
  };

  const passo = (campo, delta, min, max) => {
    const v = Math.round((Number(mapa[campo]) + delta) * 10) / 10;
    mudar({ [campo]: Math.min(max, Math.max(min, v)) });
  };

  return (
    <aside className={`mesa-painel cartao ${aberto ? 'aberto' : ''}`} aria-label="Mapas do mestre">
      <div className="mesa-painel-topo">
        <h2>Mapas</h2>
        <button className="botao-sec botao-pequeno mesa-fechar" onClick={fechar} aria-label="Fechar painel">✕</button>
      </div>

      {mapas.length > 0 && (
        <ul className="lista-mapas">
          {mapas.map((m) => (
            <li key={m.id}>
              <button aria-current={mapa?.id === m.id} onClick={() => escolher(m.id)}>
                <span>{m.ativo ? '🟢' : '⚪'}</span> {m.nome}
              </button>
            </li>
          ))}
        </ul>
      )}

      {mapa && (
        <section className="mesa-editor" aria-label={`Ajustes de ${mapa.nome}`}>
          <label className="campo">Nome
            <input value={mapa.nome} maxLength={80} onChange={(e) => mudar({ nome: e.target.value || 'Mapa' })} />
          </label>
          <div className="linha-botoes">
            {mapa.ativo
              ? <button className="botao-sec" onClick={() => acao(() => api.atualizarMapa(mapa.id, { ativo: false }))}>Tirar da mesa</button>
              : <button className="botao" onClick={() => acao(() => api.porMapaNaMesa(mapa.id))}>Pôr na mesa</button>}
          </div>

          {sessoes.length > 0 && (
            <fieldset className="mapa-sessoes">
              <legend>Sessões deste mapa</legend>
              {[...sessoes].sort((a, b) => a.numero - b.numero).map((s) => (
                <label key={s.id} className="campo-check">
                  <input type="checkbox" checked={ligada(mapa.id, s.id)}
                    onChange={(e) => acao(async () => { await api.ligarMapaSessao(mapa.id, s.id, e.target.checked); recarregarLigacoes(); })} />
                  {ESTADO_DA_SESSAO[s.estado].icone} {tituloDaSessao(s)}
                </label>
              ))}
            </fieldset>
          )}

          <h3>Grade</h3>
          <button className="botao-sec largura-total" onClick={() => { setFerramenta('calibrar'); fechar(); }}>🎯 Marcar um quadrado no mapa</button>
          <p className="texto-suave pequeno">Se o mapa já tem grade desenhada, marque um quadrado dela e a nossa se encaixa.</p>

          <div className="ajuste">
            <span>Tamanho do quadrado</span>
            <div className="ajuste-controles">
              <button onClick={() => passo('grade_tamanho', -1, 8, 600)} aria-label="Diminuir quadrado">−</button>
              <input type="number" inputMode="decimal" min="8" max="600" step="0.5" value={mapa.grade_tamanho}
                onChange={(e) => e.target.value && mudar({ grade_tamanho: Math.min(600, Math.max(8, Number(e.target.value))) })} aria-label="Tamanho do quadrado em pixels" />
              <button onClick={() => passo('grade_tamanho', 1, 8, 600)} aria-label="Aumentar quadrado">+</button>
            </div>
          </div>
          <div className="ajuste">
            <span>Deslocar a grade</span>
            <div className="ajuste-controles setas">
              <button onClick={() => passo('grade_x', -1, -600, 600)} aria-label="Grade para a esquerda">←</button>
              <button onClick={() => passo('grade_x', 1, -600, 600)} aria-label="Grade para a direita">→</button>
              <button onClick={() => passo('grade_y', -1, -600, 600)} aria-label="Grade para cima">↑</button>
              <button onClick={() => passo('grade_y', 1, -600, 600)} aria-label="Grade para baixo">↓</button>
            </div>
          </div>
          <label className="campo">Cada quadrado vale
            <select value={Number(mapa.metros_por_quadrado)} onChange={(e) => mudar({ metros_por_quadrado: Number(e.target.value) })}>
              {ESCALAS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
          <label className="campo-check">
            <input type="checkbox" checked={mapa.grade_visivel} onChange={(e) => mudar({ grade_visivel: e.target.checked })} /> Mostrar a grade
          </label>

          <button className="botao-sec perigo largura-total" onClick={() => { if (confirm(`Apagar o mapa “${mapa.nome}”?`)) acao(() => api.apagarMapa(mapa)); }}>
            Apagar este mapa
          </button>
        </section>
      )}

      <form className="mesa-novo" onSubmit={adicionar}>
        <h3>+ Novo mapa</h3>
        <label className="campo">Nome
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} placeholder="Ex.: Taverna do Javali" />
        </label>
        {sessoes.length > 0 && (
          <label className="campo">Sessão
            <select value={sessaoDoNovo} onChange={(e) => setSessaoDoNovo(e.target.value)}>
              <option value="">Nenhuma (só na campanha)</option>
              {[...sessoes].sort((a, b) => a.numero - b.numero).map((s) => (
                <option key={s.id} value={s.id}>{ESTADO_DA_SESSAO[s.estado].icone} {tituloDaSessao(s)}</option>
              ))}
            </select>
          </label>
        )}
        <label className="campo">Imagem do mapa
          <input ref={entrada} type="file" accept="image/jpeg,.jpg,.jpeg" onChange={escolherArquivo} />
        </label>
        <p className="texto-suave pequeno">{TEXTO_DOS_LIMITES}. Maior que Full HD? O site reduz sozinho.</p>
        {erroArquivo && <p className="aviso-erro" role="alert">{erroArquivo}</p>}
        {preparada && (
          <figure className="mapa-previa">
            <img src={preparada.previa} alt="Prévia do mapa escolhido" />
            <figcaption>
              {preparada.largura} × {preparada.altura}
              {preparada.reduzida && ` (reduzida de ${preparada.original.largura} × ${preparada.original.altura})`}
              {' · '}{Math.round(preparada.blob.size / 1024)} KB
            </figcaption>
          </figure>
        )}
        <button className="botao largura-total" disabled={!preparada || enviando} aria-busy={enviando}>{enviando ? 'Enviando…' : 'Adicionar mapa'}</button>
      </form>
    </aside>
  );
}
