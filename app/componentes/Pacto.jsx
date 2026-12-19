// =====================================================================
// Pacto.jsx — O "pacto da mesa" (migração 005).
//   • EditorDoPacto: o mestre marca o que pode mexer nas fichas e
//     escreve os combinados (ao criar a campanha e na aba Personagens).
//   • LeituraDoPacto: o jogador lê antes de entrar (e quando muda).
//   • AvisoDePacto: faixa no topo da campanha quando o mestre mudou o
//     pacto e o jogador ainda não aceitou a versão nova.
// =====================================================================
import { useState } from 'react';
import { PERMISSOES_DO_PACTO, lerPacto } from '../logica.js';
import * as api from '../api.js';

export function EditorDoPacto({ valor, aoMudar, id = 'pacto' }) {
  const p = lerPacto(valor);
  return (
    <fieldset className="pacto-editor">
      <legend>O que você, mestre, pode mexer nas fichas dos jogadores?</legend>
      <p className="texto-suave pequeno">Você sempre <strong>vê</strong> a ficha inteira. Marque só o que poderá <strong>mudar</strong>.
        O jogador lê isto e precisa concordar para entrar.</p>
      {PERMISSOES_DO_PACTO.map((x) => (
        <label key={x.id} className="campo-check pacto-opcao">
          <input type="checkbox" checked={p[x.id]} onChange={(e) => aoMudar({ ...p, [x.id]: e.target.checked })} />
          <span><strong>{x.icone} {x.titulo}</strong><br /><small className="texto-suave">{x.texto}</small></span>
        </label>
      ))}
      <label htmlFor={`${id}-acordos`}>Outros combinados da mesa <small className="texto-suave">(opcional)</small></label>
      <textarea id={`${id}-acordos`} rows={3} maxLength={2000} value={p.acordos}
        placeholder="Ex.: roubos entre jogadores valem; morte é permanente; sem celular na sessão…"
        onChange={(e) => aoMudar({ ...p, acordos: e.target.value })} />
    </fieldset>
  );
}

export function LeituraDoPacto({ pacto }) {
  const p = lerPacto(pacto);
  const pode = PERMISSOES_DO_PACTO.filter((x) => p[x.id]);
  const naoPode = PERMISSOES_DO_PACTO.filter((x) => !p[x.id]);
  return (
    <div className="pacto-leitura">
      <p>O mestre <strong>vê a sua ficha inteira</strong> e acompanha as mudanças.</p>
      {pode.length > 0 && (
        <>
          <p><strong>Ele também pode mudar:</strong></p>
          <ul>{pode.map((x) => <li key={x.id}>{x.icone} <strong>{x.titulo}</strong> — {x.texto.replace(/^O mestre pode /, '')}</li>)}</ul>
        </>
      )}
      {naoPode.length > 0 && (
        <p className="texto-suave">🔒 Não pode mudar: {naoPode.map((x) => x.titulo.toLowerCase()).join(', ')}.</p>
      )}
      {p.acordos.trim() && (
        <>
          <p><strong>Combinados da mesa:</strong></p>
          <blockquote className="pacto-acordos">{p.acordos}</blockquote>
        </>
      )}
      <p className="texto-suave pequeno">Tudo o que o mestre mudar na sua ficha fica anotado no histórico, para você ver.</p>
    </div>
  );
}

export function AvisoDePacto({ campanha, eu, aoAceitar, aoSair }) {
  const [aberto, setAberto] = useState(true);
  const [estado, setEstado] = useState({ ocupado: false, erro: '' });
  const agir = async (fn) => {
    setEstado({ ocupado: true, erro: '' });
    try { await fn(); } catch (e) { setEstado({ ocupado: false, erro: e.message }); }
  };
  return (
    <section className="cartao aviso-pacto" role="alert">
      <h2>🤝 O mestre mudou o pacto da mesa</h2>
      <p>Leia e diga se concorda. Enquanto você não aceitar, o mestre não mexe na sua ficha.</p>
      {aberto ? <LeituraDoPacto pacto={campanha.pacto} />
        : <button className="link-botao" onClick={() => setAberto(true)}>Ler o pacto</button>}
      {estado.erro && <p className="status" data-tipo="erro">{estado.erro}</p>}
      <div className="acoes">
        <button className="botao" disabled={estado.ocupado}
          onClick={() => agir(async () => { await api.aceitarPacto(campanha.id, campanha.pacto_versao); aoAceitar(); })}>
          Concordo
        </button>
        <button className="botao-sec perigo" disabled={estado.ocupado}
          onClick={() => agir(async () => {
            if (!window.confirm('Sair da campanha? Suas fichas continuam suas.')) { setEstado({ ocupado: false, erro: '' }); return; }
            await api.removerMembro(campanha.id, eu.id); aoSair();
          })}>
          Não concordo — sair da campanha
        </button>
      </div>
    </section>
  );
}
