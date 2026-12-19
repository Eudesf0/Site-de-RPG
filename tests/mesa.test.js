import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  telaParaMapa, mapaParaTela, enquadrar, zoomEm, quadradoDe, centroDoQuadrado, distanciaEmQuadrados,
  textoDaDistancia, calibrarGrade, linhasDaGrade, linkDeImagemValido, gradeDoMapa, ZOOM_MAX,
} from '../app/mesa/geometria.js';
import { lerRota, endereco } from '../app/logica.js';

const ID = '11111111-0000-4000-8000-000000000000';

test('câmera: tela ↔ mapa ida e volta', () => {
  const cam = { x: 40, y: -20, zoom: 2 };
  assert.deepEqual(telaParaMapa({ x: 240, y: 180 }, cam), { x: 100, y: 100 });
  assert.deepEqual(mapaParaTela({ x: 100, y: 100 }, cam), { x: 240, y: 180 });
});

test('enquadrar: imagem inteira e centralizada', () => {
  const cam = enquadrar({ w: 2000, h: 1000 }, { w: 1000, h: 800 }, 1);
  assert.equal(cam.zoom, 0.5);
  assert.deepEqual([cam.x, cam.y], [0, 150]);
});

test('zoom em volta do dedo: o ponto debaixo dele não foge', () => {
  const cam = { x: 10, y: 10, zoom: 1 };
  const dedo = { x: 300, y: 200 };
  const antes = telaParaMapa(dedo, cam);
  const depois = telaParaMapa(dedo, zoomEm(cam, 2.5, dedo));
  assert.ok(Math.abs(antes.x - depois.x) < 1e-9 && Math.abs(antes.y - depois.y) < 1e-9);
  assert.equal(zoomEm(cam, 1000, dedo).zoom, ZOOM_MAX, 'zoom tem limite');
});

test('grade: quadrado, centro e deslocamento', () => {
  const g = { tamanho: 50, x: 10, y: -40 };     // -40 equivale a 10
  assert.deepEqual(quadradoDe({ x: 9, y: 9 }, g), { col: -1, lin: -1 });
  assert.deepEqual(quadradoDe({ x: 10, y: 10 }, g), { col: 0, lin: 0 });
  assert.deepEqual(quadradoDe({ x: 125, y: 61 }, g), { col: 2, lin: 1 });
  assert.deepEqual(centroDoQuadrado({ col: 2, lin: 1 }, g), { x: 135, y: 85 });
});

test('distância 5e: diagonal padrão e alternada', () => {
  const a = { col: 0, lin: 0 };
  assert.equal(distanciaEmQuadrados(a, { col: 3, lin: 0 }), 3);
  assert.equal(distanciaEmQuadrados(a, { col: 4, lin: 4 }), 4, 'padrão: diagonal = 1');
  assert.equal(distanciaEmQuadrados(a, { col: 4, lin: 4 }, 'alternada'), 6, '1+2+1+2');
  assert.equal(distanciaEmQuadrados(a, { col: 5, lin: 1 }, 'alternada'), 5);
  assert.equal(textoDaDistancia(4, 1.5), '4 quadrados · 6 m');
  assert.equal(textoDaDistancia(1, 1.5), '1 quadrado · 1,5 m');
});

test('calibrar: um quadrado marcado ajusta tamanho e deslocamento', () => {
  assert.deepEqual(calibrarGrade({ x: 215, y: 160 }, { x: 285, y: 230 }), { tamanho: 70, x: 5, y: 20 });
  assert.deepEqual(calibrarGrade({ x: 285, y: 230 }, { x: 215, y: 160 }), { tamanho: 70, x: 5, y: 20 }, 'qualquer direção');
  assert.equal(calibrarGrade({ x: 0, y: 0 }, { x: 3, y: 2 }), null, 'toque sem arrastar não calibra');
});

test('linhas da grade: só as visíveis e com limite', () => {
  const { verticais, horizontais } = linhasDaGrade({ tamanho: 100, x: 0, y: 0 }, { x: 150, y: 0, w: 300, h: 100 });
  assert.deepEqual(verticais, [200, 300, 400]);
  assert.deepEqual(horizontais, [0, 100]);
  assert.equal(linhasDaGrade({ tamanho: 8, x: 0, y: 0 }, { x: 0, y: 0, w: 100000, h: 10 }).verticais.length, 0);
});

test('link de imagem e dados do banco', () => {
  assert.ok(linkDeImagemValido('https://i.imgur.com/abc.jpg'));
  assert.ok(!linkDeImagemValido('http://inseguro.com/a.jpg'));
  assert.ok(!linkDeImagemValido('javascript:alert(1)'));
  assert.ok(!linkDeImagemValido('não é link'));
  assert.deepEqual(gradeDoMapa({ grade_tamanho: '64', grade_x: 12, grade_y: null }), { tamanho: 64, x: 12, y: 0 });
});

test('rota: aba da Mesa', () => {
  assert.equal(lerRota(`?c=${ID}&aba=mesa`).aba, 'mesa');
  assert.equal(endereco({ tela: 'campanha', campanhaId: ID, aba: 'mesa' }), `?c=${ID}&aba=mesa`);
});
