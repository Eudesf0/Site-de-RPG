// O dado do jogador: uma bolha d20 que flutua sobre a mesa (arrasta e gruda na borda)
// e abre a bandeja em três tamanhos: compacta, grande ou presa ao lado. Protótipo: docs/prototipos/dado-flutuante.html
import { useEffect, useRef, useState } from 'react';
import { Jerboa, figurinoDe } from './Jerboa.jsx';
import { tocarSom, somLigado, guardarSom } from '../som.js';

const CHAVE_LUGAR = 'toca.dado.lugar';
const CHAVE_TAMANHO = 'toca.dado.tamanho';
const BOLHA = 64;
const MARGEM = 12;
const TAMANHOS = ['compacta', 'grande', 'fixada'];

// clientWidth/Height e não innerWidth/Height: a barra de rolagem da página não pode esconder a bolha.
const larguraDaTela = () => document.documentElement.clientWidth;
const alturaDaTela = () => document.documentElement.clientHeight;
const ehCelular = () => larguraDaTela() <= 700;
const limitar = (n, min, max) => Math.min(Math.max(n, min), max);
// No celular do jogador, a barra dos 5 lugares ocupa o rodapé.
const folgaDeBaixo = () => (ehCelular() ? 84 : MARGEM);

function lerLugar() {
  try {
    const l = JSON.parse(localStorage.getItem(CHAVE_LUGAR));
    if ((l?.lado === 'esquerda' || l?.lado === 'direita') && l.altura >= 0 && l.altura <= 1) return l;
  } catch { /* lugar salvo estragado: volta ao padrão */ }
  return { lado: 'direita', altura: 1 };
}

function emPixels({ lado, altura }) {
  const fundo = alturaDaTela() - BOLHA - folgaDeBaixo();
  return { x: lado === 'esquerda' ? MARGEM : larguraDaTela() - BOLHA - MARGEM, y: MARGEM + altura * (fundo - MARGEM) };
}

function lugarDe({ x, y }) {
  const fundo = alturaDaTela() - BOLHA - folgaDeBaixo();
  return { lado: x + BOLHA / 2 < larguraDaTela() / 2 ? 'esquerda' : 'direita', altura: limitar((y - MARGEM) / Math.max(1, fundo - MARGEM), 0, 1) };
}

/** A bandeja abre do lado da bolha que tem mais espaço. */
function estiloDaBandeja({ x, y }) {
  const naDireita = x > larguraDaTela() / 2;
  const acima = y > alturaDaTela() / 2;
  return {
    ...(naDireita ? { right: larguraDaTela() - x - BOLHA } : { left: x }),
    ...(acima ? { bottom: alturaDaTela() - y + 10, maxHeight: y - 10 - MARGEM } : { top: y + BOLHA + 10, maxHeight: alturaDaTela() - y - BOLHA - 10 - MARGEM }),
    transformOrigin: `${naDireita ? '100%' : '0'} ${acima ? '100%' : '0'}`,
  };
}

export function DadoFlutuante({ aberta, setAberta, children }) {
  const [lugar, setLugar] = useState(lerLugar);
  const [arrasto, setArrasto] = useState(null);
  const [tamanho, setTamanho] = useState(() => (TAMANHOS.includes(localStorage.getItem(CHAVE_TAMANHO)) ? localStorage.getItem(CHAVE_TAMANHO) : 'compacta'));
  const [ajuda, setAjuda] = useState(false);
  const [som, setSom] = useState(somLigado);
  const [, redesenhar] = useState(0);
  const raiz = useRef(null);
  const toque = useRef(null);
  const acabouDeArrastar = useRef(false);

  const celular = ehCelular();
  const tamanhoNaTela = celular && tamanho === 'fixada' ? 'grande' : tamanho;
  const fixada = aberta && tamanhoNaTela === 'fixada';
  const posicao = arrasto || emPixels(lugar);

  useEffect(() => {
    const aoRedimensionar = () => redesenhar((n) => n + 1);
    addEventListener('resize', aoRedimensionar);
    return () => removeEventListener('resize', aoRedimensionar);
  }, []);
  useEffect(() => {
    document.body.classList.toggle('com-dado-fixo', fixada);
    return () => document.body.classList.remove('com-dado-fixo');
  }, [fixada]);
  useEffect(() => {
    if (!aberta) return undefined;
    const aoTeclar = (e) => { if (e.key === 'Escape') fechar(); };
    addEventListener('keydown', aoTeclar);
    return () => removeEventListener('keydown', aoTeclar);
  }, [aberta]);

  const tema = () => figurinoDe(raiz.current);
  const abrir = () => { setAberta(true); tocarSom('abrir', tema()); };
  const fechar = () => { setAberta(false); tocarSom('fechar', tema()); };
  const mudarTamanho = (novo) => { setTamanho(novo); localStorage.setItem(CHAVE_TAMANHO, novo); };
  const alternarSom = () => { guardarSom(!som); setSom(!som); };

  const aoApertar = (e) => {
    const naBarra = !e.currentTarget.classList.contains('dado-bolha');
    if (e.button !== 0 || e.target.closest('.dado-barra button') || (naBarra && (fixada || celular))) return;
    toque.current = { x: e.clientX, y: e.clientY, inicio: posicao, moveu: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const aoMover = (e) => {
    const t = toque.current;
    if (!t) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    if (!t.moveu && Math.hypot(dx, dy) < 6) return;
    t.moveu = true;
    t.ultimo = { x: limitar(t.inicio.x + dx, 0, larguraDaTela() - BOLHA), y: limitar(t.inicio.y + dy, 0, alturaDaTela() - BOLHA) };
    setArrasto(t.ultimo);
  };
  const aoSoltar = () => {
    const t = toque.current;
    toque.current = null;
    if (!t?.moveu) return;
    acabouDeArrastar.current = true;
    const novo = lugarDe(t.ultimo);
    setLugar(novo);
    setArrasto(null);
    localStorage.setItem(CHAVE_LUGAR, JSON.stringify(novo));
  };
  const arrastavel = { onPointerDown: aoApertar, onPointerMove: aoMover, onPointerUp: aoSoltar, onPointerCancel: aoSoltar };

  const aoClicarNaBolha = () => {
    if (acabouDeArrastar.current) { acabouDeArrastar.current = false; return; }
    if (aberta) fechar(); else abrir();
  };

  return (
    <div className="dado-flutuante" ref={raiz}>
      {!fixada && !(celular && aberta) && (
        <button type="button" className={`dado-bolha${arrasto ? ' arrastando' : ''}`} style={{ left: posicao.x, top: posicao.y }}
          aria-expanded={aberta} aria-label="Dados (arraste para mudar de lugar)" title="Dados" onClick={aoClicarNaBolha} {...arrastavel}>
          <Jerboa className="dado-espia" />
          <span className="dado-d20" aria-hidden="true">20</span>
        </button>
      )}
      {aberta && (
        <section className="dado-bandeja cartao" data-tamanho={tamanhoNaTela} aria-label="Bandeja de dados"
          style={celular || fixada ? undefined : estiloDaBandeja(posicao)}>
          <header className={`dado-barra${arrasto ? ' arrastando' : ''}`} {...arrastavel}>
            <h2>🎲 Dados</h2>
            <button type="button" onClick={() => setAjuda(!ajuda)} aria-pressed={ajuda} title="Como usar" aria-label="Como usar">ⓘ</button>
            <button type="button" onClick={alternarSom} aria-pressed={som} title={som ? 'Desligar o som' : 'Ligar o som'} aria-label="Som">{som ? '🔊' : '🔇'}</button>
            <button type="button" onClick={() => mudarTamanho(tamanhoNaTela === 'compacta' ? 'grande' : 'compacta')}
              title={tamanhoNaTela === 'compacta' ? 'Bandeja maior' : 'Bandeja menor'} aria-label="Mudar o tamanho">{tamanhoNaTela === 'compacta' ? '⤢' : '⤡'}</button>
            {!celular && (
              <button type="button" onClick={() => mudarTamanho(fixada ? 'grande' : 'fixada')} aria-pressed={fixada}
                title={fixada ? 'Soltar da lateral' : 'Prender ao lado'} aria-label="Prender ao lado">📌</button>
            )}
            <button type="button" onClick={fechar} title="Minimizar" aria-label="Minimizar">—</button>
          </header>
          <div className="dado-miolo">
            {ajuda && (
              <p className="dado-ajuda">Arraste o d20 (ou esta barra) para qualquer canto: ele gruda na borda mais perto.
                ⤢ aumenta a bandeja, 📌 prende ao lado do mapa, — volta a ser só o d20. Em “Testes da ficha”, toque num
                atributo ou perícia para rolar com o bônus certo.</p>
            )}
            {children}
          </div>
        </section>
      )}
    </div>
  );
}
