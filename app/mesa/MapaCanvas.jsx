// =====================================================================
// MapaCanvas.jsx — O mapa desenhado num <canvas>, com grade, zoom e régua.
//
// ESTUDO APLICADO:
// • Pointer Events: mouse, caneta e dedo chegam pelo MESMO evento
//   (pointerdown/move/up). Guardamos cada dedo num Map pelo pointerId:
//   1 dedo = arrastar/medir; 2 dedos = pinça (zoom + mover).
// • CELULAR PRIMEIRO: a régua funciona por TOQUE-TOQUE (toca na origem,
//   toca no destino) — além de arrastar. Botões grandes na barra de baixo.
// • A câmera fica num useRef (não em useState): mudar a câmera não
//   re-renderiza o React, só pede um novo desenho (requestAnimationFrame).
//   Assim a pinça fica lisa mesmo em celular fraco.
// • Canvas nítido em tela "retina": o tamanho real é multiplicado pelo
//   devicePixelRatio.
// =====================================================================
import { useCallback, useEffect, useRef, useState } from 'react';
import { Carregando } from '../componentes/Carregando.jsx';
import {
  telaParaMapa, mapaParaTela, enquadrar, zoomEm, quadradoDe, centroDoQuadrado, distanciaEmQuadrados,
  textoDaDistancia, calibrarGrade, linhasDaGrade, pinca,
} from './geometria.js';

const TOQUE_MAX = 8;   // px: andou menos que isso = foi um toque, não um arrasto

export function MapaCanvas({ imagemUrl, grade, gradeVisivel, metros, ferramenta, setFerramenta, aoCalibrar, podeCalibrar, cheia, setCheia }) {
  const caixaRef = useRef(null);
  const canvasRef = useRef(null);
  const cam = useRef({ x: 0, y: 0, zoom: 1 });
  const tela = useRef({ w: 0, h: 0 });
  // A imagem chegou antes de a caixa ter tamanho (ex.: a aba estava escondida)? Enquadra quando o tamanho chegar.
  const enquadrarDepois = useRef(null);
  const dedos = useRef(new Map());
  const gesto = useRef(null);
  const regua = useRef(null);          // { a, b, esperandoDestino }
  const marca = useRef(null);          // { a, b } da calibragem
  const quadro = useRef(0);
  const [img, setImg] = useState(null);
  const [estado, setEstado] = useState('carregando');
  const [dica, setDica] = useState('');

  // Os valores mais novos ficam num ref para o desenho (que roda fora do React)
  const atual = useRef({});
  atual.current = { img, grade, gradeVisivel, metros, ferramenta };

  const desenhar = useCallback(() => {
    cancelAnimationFrame(quadro.current);
    quadro.current = requestAnimationFrame(() => {
      const cv = canvasRef.current;
      if (!cv) return;
      const ctx = cv.getContext('2d');
      const dpr = window.devicePixelRatio || 1;
      const { w, h } = tela.current;
      const { img: imagem, grade: g, gradeVisivel: verGrade, metros: m } = atual.current;
      const c = cam.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#0d0c0b';
      ctx.fillRect(0, 0, w, h);
      if (!imagem) return;

      // ---- mundo (coordenadas do mapa) ----
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.zoom, c.zoom);
      ctx.drawImage(imagem, 0, 0);
      const iw = imagem.naturalWidth;
      const ih = imagem.naturalHeight;

      if (verGrade) {
        const a = telaParaMapa({ x: 0, y: 0 }, c);
        const b = telaParaMapa({ x: w, y: h }, c);
        const area = { x: Math.max(0, a.x), y: Math.max(0, a.y) };
        area.w = Math.min(iw, b.x) - area.x;
        area.h = Math.min(ih, b.y) - area.y;
        if (area.w > 0 && area.h > 0) {
          const { verticais, horizontais } = linhasDaGrade(g, area);
          ctx.beginPath();
          for (const x of verticais) { ctx.moveTo(x, area.y); ctx.lineTo(x, area.y + area.h); }
          for (const y of horizontais) { ctx.moveTo(area.x, y); ctx.lineTo(area.x + area.w, y); }
          ctx.strokeStyle = 'rgba(0, 0, 0, .55)';
          ctx.lineWidth = 2 / c.zoom;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 241, 184, .28)';
          ctx.lineWidth = 1 / c.zoom;
          ctx.stroke();
        }
      }

      // ---- régua ----
      let rotulo = null;
      const r = regua.current;
      if (r) {
        const qa = quadradoDe(r.a, g);
        const qb = quadradoDe(r.b, g);
        for (const q of r.esperandoDestino ? [qa] : [qa, qb]) {
          ctx.fillStyle = 'rgba(255, 201, 40, .35)';
          ctx.fillRect(centroDoQuadrado(q, g).x - g.tamanho / 2, centroDoQuadrado(q, g).y - g.tamanho / 2, g.tamanho, g.tamanho);
        }
        if (!r.esperandoDestino) {
          const pa = centroDoQuadrado(qa, g);
          const pb = centroDoQuadrado(qb, g);
          ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
          ctx.strokeStyle = '#FFC928'; ctx.lineWidth = 4 / c.zoom; ctx.setLineDash([12 / c.zoom, 8 / c.zoom]); ctx.stroke();
          ctx.setLineDash([]);
          for (const p of [pa, pb]) { ctx.beginPath(); ctx.arc(p.x, p.y, 6 / c.zoom, 0, Math.PI * 2); ctx.fillStyle = '#FFC928'; ctx.fill(); }
          rotulo = { p: mapaParaTela(pb, c), texto: textoDaDistancia(distanciaEmQuadrados(qa, qb), m) };
        }
      }

      // ---- marcação da calibragem ----
      const mk = marca.current;
      if (mk) {
        ctx.strokeStyle = '#5ee0ff'; ctx.lineWidth = 3 / c.zoom; ctx.setLineDash([8 / c.zoom, 6 / c.zoom]);
        ctx.strokeRect(Math.min(mk.a.x, mk.b.x), Math.min(mk.a.y, mk.b.y), Math.abs(mk.b.x - mk.a.x), Math.abs(mk.b.y - mk.a.y));
        ctx.setLineDash([]);
      }
      ctx.restore();

      // ---- etiquetas (coordenadas da tela, sempre do mesmo tamanho) ----
      if (rotulo) {
        ctx.font = '600 15px system-ui, sans-serif';
        const larg = ctx.measureText(rotulo.texto).width + 20;
        const x = Math.min(Math.max(rotulo.p.x + 14, 6), w - larg - 6);
        const y = Math.min(Math.max(rotulo.p.y - 44, 6), h - 36);
        ctx.fillStyle = 'rgba(20, 18, 16, .9)';
        ctx.beginPath(); ctx.roundRect(x, y, larg, 32, 16); ctx.fill();
        ctx.strokeStyle = '#FFC928'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#F6E9D7'; ctx.fillText(rotulo.texto, x + 10, y + 21);
      }
    });
  }, []);

  // Carrega a imagem do mapa
  useEffect(() => {
    if (!imagemUrl) return undefined;
    let vivo = true;
    setEstado('carregando'); setImg(null);
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => {
      if (!vivo) return;
      setImg(im); setEstado('ok');
      const medida = { w: im.naturalWidth, h: im.naturalHeight };
      if (tela.current.w > 0 && tela.current.h > 0) { cam.current = enquadrar(medida, tela.current); enquadrarDepois.current = null; }
      else enquadrarDepois.current = medida;
    };
    im.onerror = () => { if (vivo) setEstado('erro'); };
    im.src = imagemUrl;
    return () => { vivo = false; };
  }, [imagemUrl]);

  // Redesenha quando algo do React muda
  useEffect(desenhar, [img, grade, gradeVisivel, metros, desenhar]);

  // Tamanho do canvas acompanha a caixa (girar o celular, tela cheia…)
  useEffect(() => {
    const caixa = caixaRef.current;
    const ob = new ResizeObserver(() => {
      // o aviso de tamanho pode chegar logo depois do mapa sair da tela: aí não há mais canvas
      if (!canvasRef.current) return;
      const r = caixa.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const antes = tela.current;
      tela.current = { w: r.width, h: r.height };
      canvasRef.current.width = Math.round(r.width * dpr);
      canvasRef.current.height = Math.round(r.height * dpr);
      if (enquadrarDepois.current && r.width > 0 && r.height > 0) {
        cam.current = enquadrar(enquadrarDepois.current, tela.current);
        enquadrarDepois.current = null;
      } else if (antes.w) {
        // mantém o centro do que se via
        cam.current.x += (r.width - antes.w) / 2; cam.current.y += (r.height - antes.h) / 2;
      }
      desenhar();
    });
    ob.observe(caixa);
    return () => ob.disconnect();
  }, [desenhar]);

  // Trocar de ferramenta limpa o que estava pela metade
  useEffect(() => {
    marca.current = null;
    if (ferramenta !== 'regua') regua.current = null;
    setDica(ferramenta === 'regua' ? 'Toque na origem e depois no destino (ou arraste).'
      : ferramenta === 'calibrar' ? 'Arraste de um canto ao outro de UM quadrado desenhado no mapa.' : '');
    desenhar();
  }, [ferramenta, desenhar]);

  // ----- entrada: mouse, caneta e dedos -----
  const ponto = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const aoApertar = (e) => {
    if (!img) return;
    canvasRef.current.setPointerCapture(e.pointerId);
    const p = ponto(e);
    dedos.current.set(e.pointerId, p);
    if (dedos.current.size === 2) {               // começou uma pinça: cancela o resto
      const [d1, d2] = [...dedos.current.values()];
      const pc = pinca(d1, d2);
      gesto.current = { tipo: 'pinca', dist: pc.dist, meio: pc.meio, cam: { ...cam.current } };
      if (regua.current && !regua.current.esperandoDestino && gestoAntesEraRegua()) regua.current = null;
      marca.current = null;
      desenhar();
      return;
    }
    if (dedos.current.size > 2) return;
    const m = telaParaMapa(p, cam.current);
    const mover = ferramenta === 'mover' || e.button === 1;
    if (mover) gesto.current = { tipo: 'mover', inicio: p, cam: { ...cam.current } };
    else if (ferramenta === 'regua') {
      const r = regua.current;
      if (r?.esperandoDestino) { r.b = m; r.esperandoDestino = false; gesto.current = { tipo: 'destino', inicio: p }; }
      else { regua.current = { a: m, b: m, esperandoDestino: false }; gesto.current = { tipo: 'regua', inicio: p, novo: true }; }
    } else if (ferramenta === 'calibrar') {
      marca.current = { a: m, b: m };
      gesto.current = { tipo: 'calibrar', inicio: p };
    }
    desenhar();
  };
  const gestoAntesEraRegua = () => gesto.current?.tipo === 'regua';

  const aoMover = (e) => {
    const p = ponto(e);
    if (dedos.current.has(e.pointerId)) dedos.current.set(e.pointerId, p);
    const gs = gesto.current;
    // Mouse sem apertar com a régua esperando o destino: mostra a prévia
    if (!gs && regua.current?.esperandoDestino && e.pointerType === 'mouse') {
      regua.current.b = telaParaMapa(p, cam.current);
      return desenhar();
    }
    if (!gs) return;
    if (gs.tipo === 'pinca' && dedos.current.size >= 2) {
      const [d1, d2] = [...dedos.current.values()];
      const pc = pinca(d1, d2);
      let c = zoomEm(gs.cam, pc.dist / gs.dist, gs.meio);
      c = { ...c, x: c.x + pc.meio.x - gs.meio.x, y: c.y + pc.meio.y - gs.meio.y };
      cam.current = c;
    } else if (gs.tipo === 'mover') {
      cam.current = { ...gs.cam, x: gs.cam.x + p.x - gs.inicio.x, y: gs.cam.y + p.y - gs.inicio.y };
    } else if (gs.tipo === 'regua' || gs.tipo === 'destino') {
      regua.current.b = telaParaMapa(p, cam.current);
    } else if (gs.tipo === 'calibrar') {
      marca.current.b = telaParaMapa(p, cam.current);
    }
    desenhar();
  };

  const aoSoltar = (e) => {
    const p = ponto(e);
    dedos.current.delete(e.pointerId);
    const gs = gesto.current;
    if (!gs) return;
    if (gs.tipo === 'pinca') {
      if (dedos.current.size === 0) gesto.current = null;
      return;
    }
    gesto.current = null;
    const andou = Math.hypot(p.x - gs.inicio.x, p.y - gs.inicio.y) > TOQUE_MAX;
    if (gs.tipo === 'regua' && !andou) {
      // Foi só um toque: a origem está marcada, agora espera o destino
      regua.current.esperandoDestino = true;
      setDica('Agora toque no destino.');
    } else if (gs.tipo === 'regua' || gs.tipo === 'destino') {
      setDica('Toque em outro lugar para medir de novo.');
    } else if (gs.tipo === 'calibrar') {
      const nova = calibrarGrade(marca.current.a, marca.current.b);
      marca.current = null;
      if (nova) { aoCalibrar(nova); setFerramenta('mover'); } else setDica('Arraste um pouco mais: de um canto ao outro do quadrado.');
    }
    desenhar();
  };

  // Roda do mouse = zoom em volta do cursor (precisa de passive:false para não rolar a página)
  useEffect(() => {
    const cv = canvasRef.current;
    const roda = (e) => {
      if (!atual.current.img) return;
      e.preventDefault();
      cam.current = zoomEm(cam.current, Math.exp(-e.deltaY * 0.0015), ponto(e));
      desenhar();
    };
    cv.addEventListener('wheel', roda, { passive: false });
    return () => cv.removeEventListener('wheel', roda);
  }, [desenhar]);

  const zoomBotao = (fator) => {
    cam.current = zoomEm(cam.current, fator, { x: tela.current.w / 2, y: tela.current.h / 2 });
    desenhar();
  };
  const verTudo = () => {
    if (!img) return;
    cam.current = enquadrar({ w: img.naturalWidth, h: img.naturalHeight }, tela.current);
    desenhar();
  };

  return (
    <div className="mapa-area">
      <div className="mapa-caixa" ref={caixaRef}>
        <canvas ref={canvasRef} className={`mapa-canvas ferramenta-${ferramenta}`}
          onPointerDown={aoApertar} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={aoSoltar}
          onContextMenu={(e) => e.preventDefault()}
          aria-label="Mapa da mesa. Use os botões abaixo para mover, medir e dar zoom." role="img" />
        {estado === 'carregando' && <div className="mapa-aviso"><Carregando texto="Carregando o mapa…" /></div>}
        {estado === 'erro' && (
          <p className="mapa-aviso erro">Não consegui abrir a imagem deste mapa. Confira a internet e recarregue a página; se continuar, o mestre pode enviar a imagem de novo.</p>
        )}
        {dica && estado === 'ok' && <p className="mapa-dica" aria-live="polite">{dica}</p>}
      </div>

      <div className="mapa-ferramentas" role="toolbar" aria-label="Ferramentas da mesa">
        <button aria-pressed={ferramenta === 'mover'} onClick={() => setFerramenta('mover')} title="Arrastar o mapa">✋<span>Mover</span></button>
        <button aria-pressed={ferramenta === 'regua'} onClick={() => setFerramenta('regua')} title="Medir distância">📏<span>Régua</span></button>
        {podeCalibrar && (
          <button aria-pressed={ferramenta === 'calibrar'} onClick={() => setFerramenta('calibrar')} title="Ajustar a grade marcando um quadrado">🎯<span>Grade</span></button>
        )}
        <span className="mapa-separador" />
        <button onClick={() => zoomBotao(1 / 1.3)} title="Afastar">➖<span>Afastar</span></button>
        <button onClick={() => zoomBotao(1.3)} title="Aproximar">➕<span>Aproximar</span></button>
        <button onClick={verTudo} title="Ver o mapa inteiro">⌖<span>Ver tudo</span></button>
        <button aria-pressed={cheia} onClick={() => setCheia(!cheia)} title="Tela cheia">{cheia ? '🗗' : '⛶'}<span>{cheia ? 'Sair' : 'Tela cheia'}</span></button>
      </div>
    </div>
  );
}
