// =====================================================================
// Personagens.jsx — Aba "🧙 Personagens" da campanha.
//   • MESTRE: vê de relance os personagens de todos os jogadores
//     (nome, classe, nível, PV, CA, atributos) — só leitura. Atualiza
//     sozinho: o jogador muda a ficha → ela sobe para a nuvem em ~2 s →
//     esta aba busca de novo a cada 15 s (e quando você volta para a aba).
//   • JOGADOR: vê o próprio personagem e entrega/troca a ficha aqui.
//
// Regra da campanha: UM personagem por jogador (membros.ficha_id).
// Segurança: o banco só deixa o mestre ler as fichas ligadas à campanha
// dele (migração 002, regra "ficha: mestre ve as da campanha").
// =====================================================================
import { useCallback, useEffect, useState } from 'react';
import * as api from '../api.js';
import { nomeDoMembro, ordenarMembros, resumoDaFicha, haQuanto } from '../logica.js';
import { CartaoFicha, EntregarFicha } from '../componentes/PainelMesa.jsx';

const A_CADA_MS = 15000;

export function Personagens({ campanha, membros, souMestre, eu, visivel, recarregarMembros }) {
  return souMestre
    ? <VisaoDoMestre membros={membros} visivel={visivel} />
    : <VisaoDoJogador campanha={campanha} membros={membros} eu={eu} recarregarMembros={recarregarMembros} />;
}

function VisaoDoMestre({ membros, visivel }) {
  const jogadores = ordenarMembros(membros.filter((m) => m.papel === 'jogador'));
  const ids = jogadores.map((m) => m.ficha_id).filter(Boolean);
  const chave = ids.join(',');
  const [fichas, setFichas] = useState({});
  const [erro, setErro] = useState('');
  const [, tique] = useState(0);

  const buscar = useCallback(() => {
    if (!chave) { setFichas({}); return; }
    api.obterFichasNuvem(chave.split(','))
      .then((l) => { setFichas(Object.fromEntries(l.map((f) => [f.id, f]))); setErro(''); })
      .catch((e) => setErro(e.message));
  }, [chave]);

  // Busca ao abrir, a cada 15 s enquanto a aba está aberta, e quando a janela volta ao foco
  useEffect(() => {
    if (!visivel) return undefined;
    buscar();
    const id = setInterval(() => { buscar(); tique((n) => n + 1); }, A_CADA_MS);
    const foco = () => document.visibilityState === 'visible' && buscar();
    document.addEventListener('visibilitychange', foco);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', foco); };
  }, [visivel, buscar]);

  const entregues = jogadores.filter((m) => m.ficha_id).length;
  return (
    <section className="personagens">
      <header className="divisao-topo">
        <div>
          <h2>Personagens da mesa</h2>
          <p className="texto-suave">{jogadores.length === 0
            ? 'Nenhum jogador ainda. Mande o código do convite (aba Sala → painel do mestre).'
            : `${entregues} de ${jogadores.length} jogador(es) entregaram a ficha. Atualiza sozinho a cada 15 s.`}</p>
        </div>
        <button className="botao-sec botao-pequeno" onClick={buscar}>↻ Atualizar agora</button>
      </header>
      {erro && <p className="aviso-erro" role="alert">{erro}</p>}
      <div className="grade-personagens">
        {jogadores.map((m) => {
          const nome = nomeDoMembro(m);
          const ficha = m.ficha_id ? fichas[m.ficha_id] : null;
          return (
            <div key={m.usuario_id} className="personagem">
              <p className="personagem-jogador">🎲 {m.perfis?.apelido || nome.secundario || 'jogador'}</p>
              {ficha
                ? <CartaoFicha resumo={resumoDaFicha(ficha.dados)} atualizada={ficha.atualizada_em} aoAtualizar={buscar}
                    rodape={`Mudou ${haQuanto(ficha.atualizada_em)}`} />
                : <div className="cartao-ficha-mestre sem-ficha">
                    <p>{m.ficha_id ? 'Abrindo a ficha…' : 'Ainda não entregou uma ficha.'}</p>
                    {!m.ficha_id && <p className="texto-suave pequeno">O jogador entrega pela aba 🧙 Personagens (ou pela mesa dele na Sala).</p>}
                  </div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function VisaoDoJogador({ campanha, membros, eu, recarregarMembros }) {
  const eu_membro = membros.find((m) => m.usuario_id === eu.id);
  const [canalMesaId, setCanalMesaId] = useState(null);
  const [ficha, setFicha] = useState(null);

  useEffect(() => {
    api.listarCanais(campanha.id).then((c) => setCanalMesaId(c.find((x) => x.tipo === 'mesa' && x.dono_id === eu.id)?.id || null)).catch(() => {});
  }, [campanha.id, eu.id]);
  useEffect(() => {
    if (!eu_membro?.ficha_id) { setFicha(null); return; }
    api.obterFichaNuvem(eu_membro.ficha_id).then(setFicha).catch(() => setFicha(null));
  }, [eu_membro?.ficha_id]);

  return (
    <section className="personagens">
      <header className="divisao-topo">
        <div>
          <h2>Meu personagem</h2>
          <p className="texto-suave">É assim que o mestre vê o seu personagem. Mudou a ficha? Ela chega ao mestre sozinha em alguns segundos.</p>
        </div>
      </header>
      {ficha && (
        <div className="grade-personagens">
          <div className="personagem">
            <CartaoFicha resumo={resumoDaFicha(ficha.dados)} atualizada={ficha.atualizada_em} rodape={`Mudou ${haQuanto(ficha.atualizada_em)}`} />
            <a className="botao-sec botao-pequeno" href={`ficha.html?id=${ficha.id}`}>Abrir a ficha completa</a>
          </div>
        </div>
      )}
      <div className="cartao entregar-ficha">
        <EntregarFicha dono={eu_membro} eu={eu} campanhaId={campanha.id} canalMesaId={canalMesaId} aoVincular={recarregarMembros} />
      </div>
    </section>
  );
}
