// O jerboa chibi, mascote da Toca. O figurino vem do [data-tema] mais próximo
// (toca, fantasia, oitentista, cyberpunk); o visual mora em app/jerboa.css.
// Guia: docs/GUIA-VISUAL.md
import { useLayoutEffect, useRef, useState } from 'react';

const FIGURINOS = ['fantasia', 'oitentista', 'cyberpunk'];

export function Jerboa({ className = '' }) {
  const svg = useRef(null);
  const [figurino, setFigurino] = useState('toca');
  // Lê o tema mais próximo (e não um seletor CSS) porque a Oficina é "toca" dentro de uma campanha de outro tema.
  useLayoutEffect(() => {
    const tema = svg.current?.closest('[data-tema]')?.dataset.tema;
    setFigurino(FIGURINOS.includes(tema) ? tema : 'toca');
  }, []);
  return (
    <svg ref={svg} className={`jerboa ${className}`} data-figurino={figurino} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <g className="j-corpo">
        <g className="j-cauda">
          <path className="c-cauda-fora" d="M34 86Q12 94 7 76 4 63 11 53" />
          <path className="c-cauda" d="M34 86Q12 94 7 76 4 63 11 53" />
          <ellipse className="c-escuro" cx="12" cy="47" rx="5" ry="8.5" transform="rotate(-12 12 47)" />
          <ellipse className="c-claro sem" cx="11" cy="43" rx="2.4" ry="3.4" transform="rotate(-12 11 43)" />
        </g>
        <g className="orelha tras"><ellipse className="c-escuro" cx="49" cy="28" rx="8" ry="18" transform="rotate(-22 49 28)" /></g>
        <ellipse className="c-pelo" cx="43" cy="75" rx="17" ry="17" />
        <ellipse className="c-claro sem" cx="51" cy="78" rx="7" ry="10" />
        <g className="ac ac-oitentista"><path className="c-casaco" d="M29 67Q40 60 54 64L59 74 54 90Q40 94 29 88Z" /><path className="c-casaco" d="M50 63 57 73 61 64Z" /></g>
        <g className="ac ac-cyberpunk"><path className="c-circuito" d="M34 70h6v6h6M38 82h8l3-3" /></g>
        <ellipse className="c-pelo" cx="37" cy="83" rx="11" ry="9" />
        <path className="c-escuro" d="M28 91Q48 88 67 92Q71 96 65 98H31Q24 96 28 91Z" />
        <g className="ac ac-fantasia"><g className="varinha"><path className="c-vara" d="M58 80 77 64" /><path className="c-estrela" d="M78 57l2 4.5 4.8.4-3.7 3 1.2 4.7-4.3-2.5-4.2 2.6 1.1-4.8-3.6-3.1 4.8-.3Z" /></g></g>
        <g className="ac ac-oitentista"><g className="lupa"><path className="c-vara" d="M59 80 70 73" /><circle className="c-vidro" cx="76" cy="69" r="7" /></g></g>
        <ellipse className="c-claro" cx="58" cy="79" rx="4" ry="3" />
        <g className="ac ac-fantasia"><path className="c-chapeu" d="M38 40Q38 22 26 6Q48 16 58 37Z" /></g>
        <path className="c-pelo" d="M44 53A17 17 0 0 1 73 41Q85 47 85 56Q84 63 75 64Q67 71 59 70A17 17 0 0 1 44 53Z" />
        <ellipse className="c-claro sem" cx="73" cy="61" rx="8" ry="4.2" />
        <g className="ac ac-toca"><path className="c-lenco" d="M47 62Q58 70 72 66L73 71Q58 76 46 67Z" /><path className="c-lenco" d="M49 65 40 74 45 75 51 68Z" /></g>
        <g className="orelha frente">
          <ellipse className="c-pelo" cx="60" cy="24" rx="9.5" ry="20" transform="rotate(8 60 24)" />
          <ellipse className="c-rosa sem" cx="60.5" cy="26" rx="5" ry="13.5" transform="rotate(8 60.5 26)" />
          <circle className="ac ac-cyberpunk c-led" cx="62.5" cy="5.5" r="2.6" />
        </g>
        <g className="ac ac-fantasia"><ellipse className="c-chapeu" cx="49" cy="39.5" rx="15" ry="3.6" transform="rotate(-8 49 39.5)" /></g>
        <g className="ac ac-oitentista"><path className="c-fedora" d="M47 38Q47 24 60 24 73 24 73 38Z" /><path className="c-faixa sem" d="M47.4 33h25.2v4.2H47.4Z" /><ellipse className="c-fedora" cx="60" cy="38.5" rx="20" ry="4.3" /></g>
        <g className="j-olho"><ellipse className="c-olho" cx="68" cy="50" rx="3.2" ry="4.4" /><circle className="c-brilho" cx="69.2" cy="48.3" r="1.2" /></g>
        <path className="j-olho-x" d="M65 47l6 6M71 47l-6 6" />
        <g className="ac ac-cyberpunk"><path className="c-visor" d="M61 44.5H87Q89 49 85 54H63Q58.5 49.5 61 44.5Z" /></g>
        <g className="oculos-aura"><path d="M58 45H88V48Q86 54 80 54 75 54 74 49H72Q71 54 65 54 59 54 58 48Z" /><path className="reflexo" d="M62 47l3-1.5M77 47l3-1.5" /></g>
        <circle className="c-rosa" cx="85" cy="55" r="2.6" />
        <ellipse className="c-rosa sem" cx="70" cy="58.5" rx="3.4" ry="1.9" opacity=".5" />
        <path className="c-bigode" d="M80 60l10-2M80 62l10 2.5" />
      </g>
    </svg>
  );
}

const ESTRELAS_TONTAS = [0, 1, 2];
const FAISCAS = [0, 1, 2, 3, 4, 5, 6, 7];

/** A reação ao d20 natural: 20 = o jerboa farma aura; 1 = o dado cai na cabeça dele. */
export function ReacaoDoD20({ natural }) {
  if (natural !== 'critico' && natural !== 'falha') return null;
  const aura = natural === 'critico';
  return (
    <div className={`reacao-d20 ${aura ? 'reacao-aura' : 'reacao-tombo'}`} aria-hidden="true">
      {aura ? (
        <>
          <span className="aura-raios" />
          <span className="aura-chama" />
          <span className="aura-chama atras" />
          {FAISCAS.map((i) => <span key={i} className="aura-faisca" style={{ '--i': i }} />)}
          <span className="aura-texto">+AURA</span>
        </>
      ) : (
        <>
          <span className="tombo-nuvem" />
          <span className="tombo-dado">1</span>
          {ESTRELAS_TONTAS.map((i) => <span key={i} className="tombo-estrela" style={{ '--i': i }}>✦</span>)}
          <span className="tombo-galo" />
        </>
      )}
      <Jerboa className={aura ? 'feliz' : 'tonto'} />
    </div>
  );
}
