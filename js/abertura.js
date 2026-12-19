// =====================================================================
// abertura.js — A animação de abertura da página Início.
//
// O ratinho (jerboa) do logo sai da toca, corre pulando até a borda
// direita da tela, some, "dá a volta" reaparecendo pela esquerda e
// volta pulando para a toca.
//
// ESTUDO APLICADO:
// • Web Animations API (element.animate): as mesmas animações do CSS,
//   mas controladas pelo JavaScript. Dá para encadear as etapas (await
//   animacao.finished) e pular tudo com um clique.
// • Duas camadas: uma caixa leva o ratinho na HORIZONTAL (andar) e o
//   desenho dentro dela pula na VERTICAL (os saltos). Somando as duas,
//   sai o "corre pulando".
// • Só roda UMA vez por visita (sessionStorage) e NUNCA para quem pediu
//   "reduzir movimento" no aparelho (acessibilidade). Clicar no logo repete.
// =====================================================================
const CHAVE = 'toca.abertura.vista';
const logo = document.getElementById('heroi-simbolo');
const ratinho = document.getElementById('jerboa');
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');

// Onde o ratinho fica no desenho do logo (coordenadas do viewBox 256×236)
const RECORTE = { x: 26, y: 84, w: 150, h: 132 };

let rodando = null;

function montarCorredor() {
  const caixa = logo.getBoundingClientRect();
  const escala = caixa.width / 256;
  const largura = RECORTE.w * escala;
  const altura = RECORTE.h * escala;
  const esquerda = caixa.left + scrollX + RECORTE.x * escala;
  const topo = caixa.top + scrollY + RECORTE.y * escala;

  // A "pista": uma faixa da largura da tela que esconde o que sai pelas bordas
  const pista = document.createElement('div');
  pista.className = 'abertura-pista';
  pista.setAttribute('aria-hidden', 'true');
  pista.style.top = `${topo - altura * 0.6}px`;   // folga em cima para os pulos
  pista.style.height = `${altura * 1.6}px`;

  const andar = document.createElement('div');     // camada que anda (horizontal)
  andar.className = 'abertura-andar';
  andar.style.left = `${esquerda}px`;
  andar.style.top = `${altura * 0.6}px`;
  andar.style.width = `${largura}px`;
  andar.style.height = `${altura}px`;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');  // camada que pula
  svg.setAttribute('viewBox', `${RECORTE.x} ${RECORTE.y} ${RECORTE.w} ${RECORTE.h}`);
  svg.classList.add('abertura-ratinho');
  svg.append(ratinho.cloneNode(true));
  svg.querySelector('g').removeAttribute('id');

  andar.append(svg);
  pista.append(andar);
  document.body.append(pista);
  return { pista, andar, svg, largura, esquerda };
}

async function abrir() {
  if (rodando || !logo || !ratinho) return;
  const { pista, andar, svg, largura, esquerda } = montarCorredor();
  const larguraTela = document.documentElement.clientWidth;
  const ateDireita = larguraTela - esquerda + 10;            // até sumir na borda direita
  const daEsquerda = -(esquerda + largura + 10);              // ponto de "volta", fora da tela à esquerda
  const pxPorSegundo = Math.max(500, larguraTela * 0.75);     // velocidade parecida em celular e PC
  const ms = (px) => (Math.abs(px) / pxPorSegundo) * 1000;
  const animacoes = [];
  let pulou = false;
  // Depois do clique para pular, toda etapa nova já nasce terminada
  const anima = (el, quadros, opcoes) => {
    const a = el.animate(quadros, { fill: 'forwards', ...opcoes });
    animacoes.push(a);
    if (pulou) a.finish();
    return a;
  };
  const pulos = (duracao) => anima(svg, [
    { transform: 'translateY(0) rotate(0deg)' },
    { transform: 'translateY(-38%) rotate(-6deg)', offset: 0.45 },
    { transform: 'translateY(0) rotate(0deg)' },
  ], { duration: 340, iterations: Math.max(1, Math.round(duracao / 340)), easing: 'ease-in-out' });

  const pular = () => { pulou = true; for (const a of animacoes) a.finish(); };
  rodando = pular;
  addEventListener('pointerdown', pular, { once: true });
  addEventListener('keydown', pular, { once: true });

  // O ratinho do logo some: a toca fica vazia
  ratinho.style.transition = 'opacity .2s';
  ratinho.style.opacity = '0';

  try {
    // 1. Sai da toca: cresce de dentro dela
    await anima(svg, [
      { transform: 'translateY(30%) scale(.35)', opacity: 0 },
      { transform: 'translateY(-12%) scale(1.03)', opacity: 1, offset: 0.7 },
      { transform: 'translateY(0) scale(1)', opacity: 1 },
    ], { duration: 650, easing: 'cubic-bezier(.2,.8,.3,1)' }).finished;

    // 2. Corre pulando até a borda direita
    let t = ms(ateDireita);
    pulos(t);
    await anima(andar, [{ transform: 'translateX(0)' }, { transform: `translateX(${ateDireita}px)` }], { duration: t, easing: 'ease-in' }).finished;

    // 3. "Dá a volta": reaparece pela esquerda e vem até a toca
    t = ms(daEsquerda);
    pulos(t);
    await anima(andar, [{ transform: `translateX(${daEsquerda}px)` }, { transform: 'translateX(0)' }], { duration: t, easing: 'ease-out' }).finished;

    // 4. Pula de volta para dentro do logo
    await anima(svg, [
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(-22%) scale(1.06)', offset: 0.5 },
      { transform: 'translateY(0) scale(1)' },
    ], { duration: 420, easing: 'ease-in-out' }).finished;
  } catch { /* animação cancelada */ }

  ratinho.style.opacity = '';
  pista.remove();
  removeEventListener('pointerdown', pular);
  removeEventListener('keydown', pular);
  rodando = null;
  if (!pulou) logo.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 300 });
}

if (logo && ratinho) {
  // Clicar no logo repete a abertura
  logo.style.cursor = 'pointer';
  logo.addEventListener('click', () => { if (!menosMovimento.matches) abrir(); });

  if (!menosMovimento.matches && !sessionStorage.getItem(CHAVE)) {
    sessionStorage.setItem(CHAVE, '1');
    // Espera as fontes e o desenho assentarem (senão o ratinho sai do lugar errado)
    const comecar = () => setTimeout(abrir, 350);
    if (document.readyState === 'complete') comecar(); else addEventListener('load', comecar, { once: true });
  }
}
