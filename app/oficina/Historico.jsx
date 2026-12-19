// =====================================================================
// Historico.jsx — Tudo o que já aconteceu na campanha, num lugar só:
// as rolagens (inclusive as secretas do mestre) e as mudanças nas fichas.
// Os registros de cada sessão continuam na aba 📅 Sessões.
// =====================================================================
import { useCallback, useEffect, useState } from 'react';
import * as api from '../api.js';
import { TEXTO_DA_ALTERACAO, haQuanto } from '../logica.js';
import { LinhaDeRolagem } from '../componentes/Dados.jsx';
import { Esqueleto } from '../componentes/Carregando.jsx';
import { TelaVazia } from './Biblioteca.jsx';

export function Historico({ campanha, membros, sinal }) {
  const [rolagens, setRolagens] = useState(null);
  const [alteracoes, setAlteracoes] = useState(null);
  const [erro, setErro] = useState('');
  const carregar = useCallback(() => {
    api.listarRolagens(campanha.id, { limite: 60 }).then(setRolagens).catch((e) => { setErro(e.message); setRolagens([]); });
    api.listarAlteracoes(campanha.id, 80).then(setAlteracoes).catch(() => setAlteracoes([]));
  }, [campanha.id]);
  useEffect(() => { carregar(); }, [carregar, sinal]);

  const apelido = (id) => membros.find((m) => m.usuario_id === id)?.perfis?.apelido || 'alguém';
  const personagem = (fichaId) => membros.find((m) => m.ficha_id && m.ficha_id === fichaId)?.personagem_nome || '';
  const revelar = async (id) => { try { await api.revelarRolagem(id); carregar(); } catch (e) { setErro(e.message); } };

  return (
    <div className="oficina-duas-colunas surgir">
      <section className="oficina-cartao" aria-label="Rolagens">
        <header><h2>Rolagens</h2><span className="texto-suave pequeno">as 60 mais novas</span></header>
        {erro && <p className="aviso">{erro}</p>}
        {rolagens === null ? <Esqueleto linhas={5} titulo={false} />
          : rolagens.length === 0 ? <TelaVazia texto="Nenhuma rolagem guardada ainda." />
            : <ol className="bandeja-lista">{rolagens.map((r) => (
                <LinhaDeRolagem key={r.id} r={r} quem={apelido(r.autor_id)} personagem={personagem(r.ficha_id)}
                  podeRevelar={r.secreta && !r.revelada} aoRevelar={() => revelar(r.id)} />))}</ol>}
      </section>
      <section className="oficina-cartao" aria-label="Mudanças nas fichas">
        <header><h2>Mudanças nas fichas</h2></header>
        {alteracoes === null ? <Esqueleto linhas={5} titulo={false} />
          : alteracoes.length === 0 ? <TelaVazia texto="Nenhuma ficha mudou ainda." />
            : (
              <ol className="oficina-historico">
                {alteracoes.map((a) => (
                  <li key={a.id}>
                    <span aria-hidden="true">{TEXTO_DA_ALTERACAO[a.tipo] || '•'}</span>
                    <span>{a.texto} <small className="texto-suave">— {apelido(a.autor_id)}, {haQuanto(a.criado_em)}</small></span>
                  </li>
                ))}
              </ol>
            )}
      </section>
    </div>
  );
}
