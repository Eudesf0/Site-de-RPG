// =====================================================================
// abertura.js — A animação de abertura da página Início.
//
// Uma pequena "cena de teatrinho" com o ratinho (jerboa) do logo:
//   1. Toca vazia. Dois olhinhos piscam no escuro e olham em volta.
//   2. As orelhas aparecem devagar e tremem; a cabeça sobe, fareja,
//      olha para um lado e para o outro.
//   3. Ele sai da toca, a cauda se desenrola e ele pisca.
//   4. Agacha, toma impulso e corre pulando até a borda direita
//      (orelhas balançando, poeirinha a cada pulo).
//   5. "Dá a volta": reaparece pela esquerda, freia derrapando na
//      frente da toca e se ajeita.
//   6. Mergulha na toca... e logo põe a cabeça para fora de novo,
//      voltando à pose do logo com uma piscadinha.
//
// ESTUDO APLICADO:
// • Web Animations API (element.animate): animações controladas pelo JS.
//   Cada etapa espera a anterior (await animacao.finished).
// • O desenho do ratinho no index.html foi dividido em partes com classes
//   (j-cabeca, j-orelha-frente, j-olho, j-focinho, j-cauda...). Cada
//   parte gira ou estica sozinha em volta do próprio ponto (CSS
//   transform-box: fill-box + transform-origin).
// • Um recorte (clipPath "chao") esconde o que está abaixo do chão da
//   toca: é assim que o ratinho "sai de dentro do buraco".
// • Na corrida, um clone do ratinho vai para uma "pista" do tamanho da
//   tela: uma camada anda na horizontal e o desenho pula na vertical.
// • Só roda UMA vez por visita (sessionStorage) e NUNCA para quem pediu
//   "reduzir movimento" (aí ela não começa sozinha). Clique, tecla ou o
//   botão "Pular" terminam tudo na hora. Tocar no logo assiste de novo —
//   isso vale SEMPRE, até com "reduzir movimento", porque foi a pessoa
//   que pediu.
// =====================================================================
const CHAVE = 'toca.abertura.vista';
const logo = document.getElementById('heroi-simbolo');
const ratinho = document.getElementById('jerboa');
const olhosNoEscuro = document.getElementById('olhos-escuro');
const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');

// Onde o ratinho fica no desenho do logo (coordenadas do viewBox 256×236)
const RECORTE = { x: 26, y: 84, w: 150, h: 132 };
const FUNDO = 135;      // quanto (no desenho) ele desce para ficar "dentro da toca"
const PULO_MS = 340;    // duração de cada pulinho da corrida

let rodando = null;

const partes = (g) => ({
  todo: g.querySelector('.j-todo'),
  cauda: g.querySelector('.j-cauda'),
  cabeca: g.querySelector('.j-cabeca'),
  orelhaTras: g.querySelector('.j-orelha-tras'),
  orelhaFrente: g.querySelector('.j-orelha-frente'),
  focinho: g.querySelector('.j-focinho'),
  olho: g.querySelector('.j-olho'),
});

function montarPista() {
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
  pista.style.height = `${altura * 1.75}px`;      // e embaixo para a poeira
  document.body.append(pista);
  return { pista, largura, altura, esquerda };
}

function montarCorredor(pista, largura, altura, esquerda) {
  const andar = document.createElement('div');     // camada que anda (horizontal)
  andar.className = 'abertura-andar';
  andar.style.left = `${esquerda}px`;
  andar.style.top = `${altura * 0.6}px`;
  andar.style.width = `${largura}px`;
  andar.style.height = `${altura}px`;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');  // camada que pula
  svg.setAttribute('viewBox', `${RECORTE.x} ${RECORTE.y} ${RECORTE.w} ${RECORTE.h}`);
  svg.classList.add('abertura-ratinho');
  const copia = ratinho.cloneNode(true);
  copia.removeAttribute('id');
  copia.removeAttribute('style');
  svg.append(copia);
  andar.append(svg);
  pista.append(andar);
  return { andar, svg, R: partes(copia) };
}

async function abrir() {
  if (rodando || !logo || !ratinho) return;
  const { pista, largura, altura, esquerda } = montarPista();
  const L = partes(ratinho);
  const larguraTela = document.documentElement.clientWidth;
  const pxPorSegundo = Math.max(480, larguraTela * 0.7);      // velocidade parecida em celular e PC
  const ms = (px) => (Math.abs(px) / pxPorSegundo) * 1000;
  const animacoes = [];
  const esperas = [];
  let pulou = false;
  let timerPoeira = 0;

  // Toda animação passa por aqui: depois do "pular", ela já nasce terminada
  const anima = (el, quadros, opcoes) => {
    const a = el.animate(quadros, { fill: 'forwards', ...opcoes });
    animacoes.push(a);
    if (pulou) a.finish();
    return a;
  };
  const espera = (t) => new Promise((ok) => {
    if (pulou) return ok();
    const id = setTimeout(ok, t);
    esperas.push(() => { clearTimeout(id); ok(); });
  });
  const sobe = (de, ate, duracao, easing = 'ease-out') =>
    anima(ratinho, [{ transform: `translateY(${de}px)` }, { transform: `translateY(${ate}px)` }], { duration: duracao, easing }).finished;
  const piscar = (el, duracao = 220) => anima(el, [
    { transform: 'scaleY(1)' }, { transform: 'scaleY(.1)', offset: 0.5 }, { transform: 'scaleY(1)' },
  ], { duration: duracao }).finished;
  const tremerOrelhas = (P, vezes = 2) => {
    anima(P.orelhaTras, [{ transform: 'rotate(0)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(0)' }], { duration: 260, iterations: vezes, delay: 60 });
    return anima(P.orelhaFrente, [{ transform: 'rotate(0)' }, { transform: 'rotate(12deg)' }, { transform: 'rotate(0)' }], { duration: 260, iterations: vezes }).finished;
  };
  const caudaAparece = (P) => anima(P.cauda, [
    { opacity: 0, transform: 'scaleX(0)' }, { opacity: 1, transform: 'scaleX(1.08)', offset: 0.7 }, { opacity: 1, transform: 'scaleX(1)' },
  ], { duration: 500, easing: 'ease-out' }).finished;

  // Poeirinha nos pés do corredor (dentro da pista)
  const poeira = (andar, quantas = 3, forca = 1) => {
    if (pulou) return;
    const p = pista.getBoundingClientRect();
    const r = andar.getBoundingClientRect();
    const x = r.left - p.left + r.width * 0.62;
    const y = altura * 0.6 + altura * 0.93;
    for (let i = 0; i < quantas; i++) {
      const bolinha = document.createElement('span');
      bolinha.className = 'abertura-poeira';
      const tam = (6 + Math.random() * 8) * forca * (altura / 110);
      bolinha.style.cssText = `left:${x}px;top:${y}px;width:${tam}px;height:${tam}px`;
      pista.append(bolinha);
      bolinha.animate([
        { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0.7 },
        { transform: `translate(${-50 - (60 + Math.random() * 90) * forca}%, ${-50 - (40 + Math.random() * 80) * forca}%) scale(1.3)`, opacity: 0 },
      ], { duration: 450 + Math.random() * 250, easing: 'ease-out' }).onfinish = () => bolinha.remove();
    }
  };

  // Corrida pulando: o desenho pula, as orelhas balançam, a cauda ondula
  let daCorrida = [];
  const correr = (C, duracao) => {
    const vezes = Math.max(1, Math.round(duracao / PULO_MS));
    const ciclo = (el, quadros) => anima(el, quadros, { duration: PULO_MS, iterations: vezes, easing: 'ease-in-out' });
    daCorrida = [
      ciclo(C.svg, [
        { transform: 'translateY(0) rotate(0deg)' },
        { transform: 'translateY(-34%) rotate(-7deg)', offset: 0.45 },
        { transform: 'translateY(0) rotate(0deg)' },
      ]),
      ciclo(C.R.cabeca, [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)', offset: 0.45 }, { transform: 'rotate(0)' }]),
      ciclo(C.R.orelhaFrente, [{ transform: 'rotate(0)' }, { transform: 'rotate(-28deg)', offset: 0.5 }, { transform: 'rotate(0)' }]),
      ciclo(C.R.orelhaTras, [{ transform: 'rotate(0)' }, { transform: 'rotate(-22deg)', offset: 0.55 }, { transform: 'rotate(0)' }]),
      ciclo(C.R.cauda, [{ transform: 'rotate(0)' }, { transform: 'rotate(10deg)', offset: 0.5 }, { transform: 'rotate(0)' }]),
    ];
    clearInterval(timerPoeira);
    timerPoeira = setInterval(() => poeira(C.andar), PULO_MS);
  };
  const parar = () => { clearInterval(timerPoeira); for (const a of daCorrida) a.finish(); daCorrida = []; };

  const pular = () => {
    if (pulou) return;
    pulou = true;
    clearInterval(timerPoeira);
    for (const a of animacoes) a.finish();
    for (const fim of esperas) fim();
  };
  rodando = pular;
  addEventListener('pointerdown', pular);
  addEventListener('keydown', pular);

  // Botão visível para quem não sabe que dá para pular
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'abertura-pular';
  botao.textContent = 'Pular abertura ⏭';
  botao.addEventListener('click', pular);
  document.body.append(botao);

  try {
    // ---------- 1. Toca vazia: olhinhos no escuro ----------
    anima(ratinho, [{ transform: `translateY(${FUNDO}px)` }, { transform: `translateY(${FUNDO}px)` }], { duration: 1 });
    anima(L.cauda, [{ opacity: 0 }, { opacity: 0 }], { duration: 1 });
    await espera(300);
    await anima(olhosNoEscuro, [{ opacity: 0 }, { opacity: 1 }], { duration: 500 }).finished;
    await espera(250);
    await piscar(olhosNoEscuro);
    await anima(olhosNoEscuro, [
      { transform: 'translateX(0)' }, { transform: 'translateX(-5px)', offset: 0.25 },
      { transform: 'translateX(-5px)', offset: 0.45 }, { transform: 'translateX(5px)', offset: 0.7 },
      { transform: 'translateX(5px)', offset: 0.85 }, { transform: 'translateX(0)' },
    ], { duration: 1100, easing: 'ease-in-out' }).finished;
    await piscar(olhosNoEscuro);
    await anima(olhosNoEscuro, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished;

    // ---------- 2. Orelhas, depois a cabeça: fareja e olha em volta ----------
    await sobe(FUNDO, 92, 900);
    await tremerOrelhas(L);
    await espera(250);
    await sobe(92, 50, 800);
    anima(L.focinho, [{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 170, iterations: 6 });
    await anima(L.cabeca, [
      { transform: 'rotate(0)' }, { transform: 'rotate(-12deg)', offset: 0.25 }, { transform: 'rotate(-12deg)', offset: 0.45 },
      { transform: 'rotate(9deg)', offset: 0.7 }, { transform: 'rotate(9deg)', offset: 0.85 }, { transform: 'rotate(0)' },
    ], { duration: 1500, easing: 'ease-in-out' }).finished;

    // ---------- 3. Sai da toca ----------
    await anima(ratinho, [
      { transform: 'translateY(50px)' }, { transform: 'translateY(-12px)', offset: 0.65 }, { transform: 'translateY(0)' },
    ], { duration: 650, easing: 'ease-out' }).finished;
    await caudaAparece(L);
    await piscar(L.olho);
    await espera(250);

    // ---------- 4. Agacha, toma impulso e corre até a borda direita ----------
    ratinho.style.opacity = '0';                    // a toca fica vazia; quem corre é o clone
    const C = montarCorredor(pista, largura, altura, esquerda);
    await anima(C.R.todo, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.08,.84)' }], { duration: 280, easing: 'ease-in' }).finished;
    anima(C.R.todo, [{ transform: 'scale(1.08,.84)' }, { transform: 'scale(.94,1.1)', offset: 0.3 }, { transform: 'scale(1,1)' }], { duration: 300 });
    poeira(C.andar, 5, 1.2);
    const ateDireita = larguraTela - esquerda + 10;
    let t = ms(ateDireita);
    correr(C, t);
    await anima(C.andar, [{ transform: 'translateX(0)' }, { transform: `translateX(${ateDireita}px)` }], { duration: t, easing: 'ease-in' }).finished;
    parar();
    await espera(450);

    // ---------- 5. Volta pela esquerda e freia derrapando na frente da toca ----------
    const daEsquerda = -(esquerda + largura + 10);
    const freio = Math.min(90, largura * 0.6);
    t = ms(daEsquerda + freio);
    correr(C, t);
    await anima(C.andar, [{ transform: `translateX(${daEsquerda}px)` }, { transform: `translateX(${-freio}px)` }], { duration: t }).finished;
    parar();
    anima(C.R.todo, [{ transform: 'rotate(0)' }, { transform: 'rotate(-12deg)', offset: 0.3 }, { transform: 'rotate(-12deg)', offset: 0.75 }, { transform: 'rotate(0)' }], { duration: 650, easing: 'ease-out' });
    poeira(C.andar, 7, 1.5);
    await anima(C.andar, [{ transform: `translateX(${-freio}px)` }, { transform: 'translateX(0)' }], { duration: 650, easing: 'cubic-bezier(.1,.7,.3,1)' }).finished;
    await piscar(C.R.olho);
    await tremerOrelhas(C.R, 1);
    await espera(200);

    // ---------- 6. Mergulha na toca... e põe a cabeça para fora ----------
    ratinho.style.opacity = '';
    pista.replaceChildren();                       // tira o clone; o ratinho do logo assume
    anima(L.cauda, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 });
    await anima(ratinho, [
      { transform: 'translateY(0)' }, { transform: 'translateY(-16px)', offset: 0.3 }, { transform: `translateY(${FUNDO}px)` },
    ], { duration: 700, easing: 'ease-in' }).finished;
    await espera(600);
    await sobe(FUNDO, 92, 300);
    await tremerOrelhas(L, 1);
    await espera(200);
    await anima(ratinho, [
      { transform: 'translateY(92px)' }, { transform: 'translateY(-10px)', offset: 0.7 }, { transform: 'translateY(0)' },
    ], { duration: 700, easing: 'ease-out' }).finished;
    await caudaAparece(L);
    await piscar(L.olho, 320);                      // piscadinha final
  } catch { /* animação cancelada */ }

  // Arruma tudo: o ratinho do logo volta exatamente à pose original
  clearInterval(timerPoeira);
  for (const a of animacoes) a.cancel();
  ratinho.style.opacity = '';
  pista.remove();
  botao.remove();
  removeEventListener('pointerdown', pular);
  removeEventListener('keydown', pular);
  rodando = null;
  if (!pulou) logo.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 300 });
}

if (logo && ratinho && olhosNoEscuro) {
  // Tocar no logo assiste de novo (pedido da própria pessoa: vale mesmo com "reduzir movimento")
  logo.style.cursor = 'pointer';
  logo.insertAdjacentHTML('afterbegin', '<title>Toque para ver o ratinho sair da toca</title>');
  logo.addEventListener('click', () => abrir());

  if (!menosMovimento.matches && !sessionStorage.getItem(CHAVE)) {
    sessionStorage.setItem(CHAVE, '1');
    // Espera as fontes e o desenho assentarem (senão o ratinho sai do lugar errado)
    const comecar = () => setTimeout(abrir, 350);
    if (document.readyState === 'complete') comecar(); else addEventListener('load', comecar, { once: true });
  }
}
