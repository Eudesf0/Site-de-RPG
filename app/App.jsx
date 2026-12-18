// =====================================================================
// App.jsx — Quem está logado e qual tela mostrar.
//
// ESTUDO APLICADO (React): a tela é uma FUNÇÃO do estado. Guardamos
// só duas coisas — a conta (`eu`) e a rota (lida do endereço) — e o
// React redesenha o que mudar. Navegar troca o endereço com
// history.pushState, sem recarregar a página.
// =====================================================================
import { useEffect, useState, useCallback } from 'react';
import { usuarioAtual, aoMudarConta, nuvemAtiva } from '../js/nuvem.js';
import { lerRota, endereco } from './logica.js';
import { Lista } from './telas/Lista.jsx';
import { Convite } from './telas/Convite.jsx';
import { Campanha } from './telas/Campanha.jsx';

export function App() {
  const [eu, setEu] = useState(undefined);          // undefined = ainda verificando
  const [rota, setRota] = useState(() => lerRota(location.search));

  useEffect(() => {
    // Sem conta neste navegador: nem carrega a biblioteca da nuvem.
    if (!nuvemAtiva() && !/access_token|code=/.test(location.hash + location.search)) { setEu(null); return; }
    usuarioAtual().then(setEu).catch(() => setEu(null));
    aoMudarConta((u) => setEu(u));
  }, []);

  useEffect(() => {
    const voltar = () => setRota(lerRota(location.search));
    addEventListener('popstate', voltar);
    return () => removeEventListener('popstate', voltar);
  }, []);

  const ir = useCallback((nova, { substituir = false } = {}) => {
    const url = endereco(nova);
    if (substituir) history.replaceState(null, '', url); else history.pushState(null, '', url);
    setRota(lerRota(location.search));
    if (!substituir) scrollTo(0, 0);
  }, []);

  if (eu === undefined) return <p className="vazio">Verificando sua conta…</p>;
  if (!eu) return <PrecisaDeConta rota={rota} />;
  if (rota.tela === 'convite') return <Convite codigo={rota.codigo} eu={eu} ir={ir} />;
  if (rota.tela === 'campanha') return <Campanha key={rota.campanhaId} rota={rota} eu={eu} ir={ir} />;
  return <Lista eu={eu} ir={ir} />;
}

function PrecisaDeConta({ rota }) {
  // Guarda o convite para não perder o link enquanto a pessoa cria a conta.
  useEffect(() => {
    if (rota.tela === 'convite') localStorage.setItem('toca.convite.pendente', rota.codigo);
  }, [rota]);
  return (
    <section className="cartao sala-aviso">
      <h1>Campanhas</h1>
      <p>As campanhas ficam na nuvem: o mestre cria e ajusta as regras, os jogadores entram pelo código do convite.
        Cada campanha tem a sua sala — conversa geral, privado com o mestre e a mesa de cada jogador para entregar a ficha.</p>
      <p>Para isso é preciso uma conta (grátis). Suas fichas continuam funcionando sem conta.</p>
      {rota.tela === 'convite' && <p className="aviso">Você recebeu um convite! Entre (ou crie sua conta) e volte por este mesmo link — ou só abra a Sala depois de entrar, que o convite estará esperando.</p>}
      <p><a className="botao" href="conta.html">Entrar ou criar conta</a></p>
    </section>
  );
}
