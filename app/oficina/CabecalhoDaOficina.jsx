// =====================================================================
// CabecalhoDaOficina.jsx — O topo da Oficina: a paisagem do deserto
// (dunas, torre de areia, palmeira, camelo, lua), a chave
// "🛠 Oficina | 🎬 Mesa ao vivo" e as 11 abas, com o ratinho que pula
// pela duna até a aba escolhida.
//
// ESTUDO APLICADO: o pulo usa a Web Animations API (elemento.animate),
// a mesma da abertura do site. Quem pediu "menos movimento" no sistema
// vê o ratinho só trocar de lugar, sem pular.
// =====================================================================
import { useEffect, useLayoutEffect, useRef } from 'react';
import jerboa from '../../assets/jerboa.svg';
import { ABAS_DA_OFICINA } from '../logica.js';

export function CabecalhoDaOficina({ campanha, aba, trocarAba, irParaMesa, temAoVivo, voltar }) {
  const abasRef = useRef(null);
  const ratoRef = useRef(null);
  const xAtual = useRef(null);

  const pular = (animar) => {
    const rato = ratoRef.current;
    const botao = abasRef.current?.querySelector('[aria-selected="true"]');
    if (!rato || !botao) return;
    const caixa = rato.parentElement.getBoundingClientRect();
    const b = botao.getBoundingClientRect();
    const alvo = Math.max(0, Math.min(caixa.width - rato.offsetWidth, b.left + b.width / 2 - caixa.left - rato.offsetWidth / 2));
    const de = xAtual.current ?? alvo;
    const lado = alvo < de ? -1 : 1;
    xAtual.current = alvo;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    rato.getAnimations?.().forEach((a) => a.cancel());
    if (!animar || quieto || Math.abs(alvo - de) < 2 || !rato.animate) {
      rato.style.transform = `translateX(${alvo}px) scaleX(${lado})`;
      return;
    }
    const pulos = Math.max(1, Math.round(Math.abs(alvo - de) / 90));
    const quadros = [];
    for (let i = 0; i <= pulos; i++) {
      const x = de + (alvo - de) * (i / pulos);
      quadros.push({ transform: `translateX(${x}px) translateY(0) scaleX(${lado}) scaleY(.9)` });
      if (i < pulos) quadros.push({ transform: `translateX(${x + (alvo - de) / pulos / 2}px) translateY(-22px) scaleX(${lado}) rotate(${-8 * lado}deg)` });
    }
    rato.style.transform = `translateX(${alvo}px) scaleX(${lado})`;
    rato.animate(quadros, { duration: Math.min(260 * pulos, 1600), easing: 'ease-in-out' });
  };

  // Na primeira vez o ratinho já aparece no lugar; depois, pula.
  const primeira = useRef(true);
  useLayoutEffect(() => {
    pular(!primeira.current);
    primeira.current = false;
    // a aba escolhida fica à vista (no celular as abas rolam para o lado)
    abasRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [aba]);
  useEffect(() => {
    const ajustar = () => pular(false);
    addEventListener('resize', ajustar);
    const abas = abasRef.current;
    abas?.addEventListener('scroll', ajustar, { passive: true });
    return () => { removeEventListener('resize', ajustar); abas?.removeEventListener('scroll', ajustar); };
  }, []);

  return (
    <header className="oficina-topo">
      <div className="oficina-cena">
        <Paisagem />
        <div className="oficina-titulo">
          <button className="sala-voltar" onClick={voltar}>‹ Minhas campanhas</button>
          <div className="oficina-titulo-linha">
            <span className="oficina-selo" aria-hidden="true">🛠</span>
            <div>
              <h1>Oficina do Mestre</h1>
              <p>{campanha.nome} · prepare cenas, NPCs, itens e dinâmicas — só você vê</p>
            </div>
          </div>
        </div>
        <ChaveDoModo modo="oficina" irParaOficina={() => {}} irParaMesa={irParaMesa} temAoVivo={temAoVivo} />
        <img ref={ratoRef} className="oficina-ratinho" src={jerboa} alt="" />
      </div>
      <div ref={abasRef} className="oficina-abas" role="tablist" aria-label="Partes da oficina">
        {ABAS_DA_OFICINA.map((a) => (
          <button key={a.id} role="tab" aria-selected={aba === a.id} onClick={() => trocarAba(a.id)}>
            <span className="ic" aria-hidden="true">{a.icone}</span> {a.nome}
          </button>
        ))}
      </div>
    </header>
  );
}

/** "🛠 Oficina | 🎬 Mesa ao vivo" — o mestre troca de mundo. */
export function ChaveDoModo({ modo, irParaOficina, irParaMesa, temAoVivo }) {
  return (
    <div className="chave-do-modo" role="group" aria-label="Modo do mestre">
      <button aria-pressed={modo === 'oficina'} onClick={irParaOficina}>🛠 Oficina</button>
      <button aria-pressed={modo === 'vivo'} onClick={irParaMesa}>
        🎬 Mesa{temAoVivo ? ' ao vivo' : ''}{temAoVivo && <span className="ponto-ao-vivo" aria-label="(sessão ao vivo)" />}
      </button>
    </div>
  );
}

function Paisagem() {
  return (
    <svg className="oficina-paisagem" viewBox="0 0 1200 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="of-ceu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1410" stopOpacity=".2" /><stop offset=".65" stopColor="#5a3414" stopOpacity=".55" /><stop offset="1" stopColor="#E08B1F" stopOpacity=".55" />
        </linearGradient>
        <linearGradient id="of-torre" x1="0" x2="1"><stop offset=".5" stopColor="#C9822A" /><stop offset=".5" stopColor="#9a5810" /></linearGradient>
        <radialGradient id="of-lua" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#FFC928" stopOpacity=".5" /><stop offset="1" stopColor="#FFC928" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="1200" height="170" fill="url(#of-ceu)" />
      <circle cx="840" cy="42" r="60" fill="url(#of-lua)" />
      <path d="M850 24a20 20 0 1 0 6 34 16 16 0 1 1-6-34z" fill="#F6E9D7" opacity=".9" />
      <g fill="#F6E9D7">
        <path className="of-brilho" d="M700 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
        <path className="of-brilho" d="M1000 18l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" />
        <path className="of-brilho" d="M560 60l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" />
        <path className="of-brilho" d="M1100 70l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" />
        <circle cx="760" cy="55" r="1.2" /><circle cx="905" cy="25" r="1" /><circle cx="1150" cy="20" r="1.3" /><circle cx="630" cy="20" r="1" />
      </g>
      <path d="M0 122 Q150 92 300 116 T600 110 T900 104 T1200 114 V170 H0Z" fill="#2b2015" />
      <g className="of-camelo"><g transform="translate(0 70)" fill="#1e150c">
        <g className="of-passo">
          <path d="M14 26 Q16 14 24 15 Q28 4 34 14 Q38 9 41 16 Q44 20 44 26 Q30 32 14 26Z" />
          <path d="M42 20 Q50 16 51 6" stroke="#1e150c" strokeWidth="4" fill="none" strokeLinecap="round" />
          <ellipse cx="54" cy="6" rx="5" ry="2.8" />
          <path d="M14 24 Q8 24 8 30" stroke="#1e150c" strokeWidth="1.6" fill="none" />
          <path d="M18 27 L16 44 M23 27 L24 44 M37 27 L36 44 M41 26 L43 44" stroke="#1e150c" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      </g></g>
      <g transform="translate(-250 14)">
        <path d="M1012 140 V92 h22 V140Z" fill="#7a4610" />
        <path d="M1010 93 q13 -18 26 0Z" fill="#b8701c" />
        <rect x="928" y="60" width="54" height="90" fill="url(#of-torre)" />
        <path d="M928 60 h54 v-6 h-6 v4 h-6 v-4 h-6 v4 h-6 v-4 h-6 v4 h-6 v-4 h-6 v4 h-6 v-4 h-6Z" fill="#E9B97A" />
        <rect x="939" y="26" width="32" height="30" fill="url(#of-torre)" />
        <rect x="934" y="54" width="42" height="6" fill="#E9B97A" />
        <path d="M937 28 Q955 -4 973 28Z" fill="#E08B1F" />
        <path d="M955 7 v-8" stroke="#E9B97A" strokeWidth="2" />
        <path className="of-janela" d="M950 48 v-8 a5 5 0 0 1 10 0 v8Z" fill="#FFC928" />
        <path className="of-janela" d="M938 96 v-9 a5 5 0 0 1 10 0 v9Z" fill="#FFC928" style={{ animationDelay: '.8s' }} />
        <path d="M962 96 v-9 a5 5 0 0 1 10 0 v9Z" fill="#2a1d10" />
        <path d="M945 150 V128 a10 10 0 1 1 20 0 V150Z" fill="#141210" />
        <path d="M943 128 a12 12 0 1 1 24 0" fill="none" stroke="#E9B97A" strokeWidth="1.5" opacity=".7" />
      </g>
      <g transform="translate(600 86)">
        <path d="M10 70 Q4 40 12 8" stroke="#5a3a1a" strokeWidth="4" fill="none" />
        <g fill="#3d4a22"><path d="M12 8 Q-8 0 -20 14 Q-4 4 12 10Z" /><path d="M12 8 Q30 -4 42 10 Q26 2 12 10Z" /><path d="M12 8 Q4 -14 -10 -14 Q4 -8 12 9Z" /><path d="M12 8 Q24 -14 36 -10 Q22 -6 12 9Z" /></g>
      </g>
      <path d="M0 142 Q200 118 420 138 T820 134 T1200 136 V170 H0Z" fill="#8a5216" />
      <path d="M0 158 Q260 140 520 156 T1000 150 T1200 156 V170 H0Z" fill="#c4781c" />
      <path d="M0 158 Q260 140 520 156 T1000 150 T1200 156" fill="none" stroke="#FFD59A" strokeOpacity=".35" strokeWidth="1.5" />
    </svg>
  );
}
