// =====================================================================
// geometria.js — A matemática da Mesa de Batalha (sem tela, sem React).
//
// ESTUDO APLICADO — três "sistemas de coordenadas":
//   • TELA: pixels do canvas (onde o dedo/mouse está).
//   • MAPA: pixels da imagem do mapa (onde as coisas estão de verdade).
//   • GRADE: coluna e linha do quadrado (para medir e, depois, andar).
// A "câmera" ({ x, y, zoom }) diz onde o canto da imagem aparece na tela
// e com qual zoom:   tela = mapa × zoom + (x, y)
// Separar isso aqui deixa testar tudo com node:test (tests/mesa.test.js).
// =====================================================================

export const ZOOM_MIN = 0.1;
export const ZOOM_MAX = 6;

const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

export function telaParaMapa(p, cam) {
  return { x: (p.x - cam.x) / cam.zoom, y: (p.y - cam.y) / cam.zoom };
}

export function mapaParaTela(p, cam) {
  return { x: p.x * cam.zoom + cam.x, y: p.y * cam.zoom + cam.y };
}

/** Câmera que mostra a imagem inteira, centralizada, com uma folga. */
export function enquadrar(img, tela, folga = 0.95) {
  if (!img.w || !img.h || !tela.w || !tela.h) return { x: 0, y: 0, zoom: 1 };
  const zoom = limitar(Math.min(tela.w / img.w, tela.h / img.h) * folga, ZOOM_MIN, ZOOM_MAX);
  return { x: (tela.w - img.w * zoom) / 2, y: (tela.h - img.h * zoom) / 2, zoom };
}

/**
 * Zoom "em volta de um ponto": o pedaço do mapa que está debaixo do dedo
 * (ou do mouse) continua debaixo dele depois do zoom.
 */
export function zoomEm(cam, fator, pTela) {
  const zoom = limitar(cam.zoom * fator, ZOOM_MIN, ZOOM_MAX);
  const k = zoom / cam.zoom;
  return { zoom, x: pTela.x - (pTela.x - cam.x) * k, y: pTela.y - (pTela.y - cam.y) * k };
}

/** Normaliza o deslocamento da grade para ficar entre 0 e o tamanho do quadrado. */
function origem(grade) {
  const t = grade.tamanho;
  return { t, ox: ((grade.x % t) + t) % t, oy: ((grade.y % t) + t) % t };
}

/** Qual quadrado contém este ponto do mapa. */
export function quadradoDe(p, grade) {
  const { t, ox, oy } = origem(grade);
  return { col: Math.floor((p.x - ox) / t), lin: Math.floor((p.y - oy) / t) };
}

/** Centro de um quadrado, em pixels do mapa. */
export function centroDoQuadrado(q, grade) {
  const { t, ox, oy } = origem(grade);
  return { x: ox + (q.col + 0.5) * t, y: oy + (q.lin + 0.5) * t };
}

/**
 * Distância em quadrados entre dois quadrados.
 *   • 'padrao' (regra padrão da 5e): diagonal conta 1 → o maior dos dois lados.
 *   • 'alternada' (regra opcional): diagonais alternam 1, 2, 1, 2…
 */
export function distanciaEmQuadrados(a, b, regra = 'padrao') {
  const dc = Math.abs(a.col - b.col);
  const dl = Math.abs(a.lin - b.lin);
  if (regra === 'alternada') {
    // cada 2 diagonais custam 3: o caminho reto + metade das diagonais
    return Math.max(dc, dl) + Math.floor(Math.min(dc, dl) / 2);
  }
  return Math.max(dc, dl);
}

/** Texto da régua: "4 quadrados · 6 m". */
export function textoDaDistancia(quadrados, metrosPorQuadrado) {
  const metros = Math.round(quadrados * metrosPorQuadrado * 10) / 10;
  const q = quadrados === 1 ? '1 quadrado' : `${quadrados} quadrados`;
  return `${q} · ${String(metros).replace('.', ',')} m`;
}

/**
 * "Calibrar": o mestre marca UM quadrado do desenho do mapa (de um canto ao
 * outro) e a grade se ajusta a ele. Devolve { tamanho, x, y } ou null se a
 * marcação for pequena demais para ser um quadrado.
 */
export function calibrarGrade(a, b) {
  const lado = (Math.abs(b.x - a.x) + Math.abs(b.y - a.y)) / 2;
  if (lado < 8) return null;
  const tamanho = Math.round(lado * 10) / 10;
  const x = Math.min(a.x, b.x) % tamanho;
  const y = Math.min(a.y, b.y) % tamanho;
  return { tamanho, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

/** Linhas da grade que aparecem na área visível (em pixels do mapa). */
export function linhasDaGrade(grade, area) {
  const { t, ox, oy } = origem(grade);
  const verticais = [];
  const horizontais = [];
  // Proteção: zoom muito afastado com quadrado pequeno = milhares de linhas
  if ((area.w / t) > 400 || (area.h / t) > 400) return { verticais, horizontais };
  for (let x = ox + Math.ceil((area.x - ox) / t) * t; x <= area.x + area.w; x += t) verticais.push(x);
  for (let y = oy + Math.ceil((area.y - oy) / t) * t; y <= area.y + area.h; y += t) horizontais.push(y);
  return { verticais, horizontais };
}

/** Distância entre dois dedos (para a pinça) e o ponto do meio deles. */
export function pinca(p1, p2) {
  return { dist: Math.hypot(p2.x - p1.x, p2.y - p1.y), meio: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 } };
}

/** Link aceitável para imagem de mapa (o banco confere de novo). */
export function linkDeImagemValido(url) {
  try {
    const u = new URL(String(url).trim());
    return u.protocol === 'https:' && String(url).length <= 2000;
  } catch { return false; }
}

/** Mapa do banco → grade usada no desenho. */
export function gradeDoMapa(m) {
  return { tamanho: Number(m.grade_tamanho) || 70, x: Number(m.grade_x) || 0, y: Number(m.grade_y) || 0 };
}
