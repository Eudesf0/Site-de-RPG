// =====================================================================
// imagem.js — As regras da imagem de um mapa e o preparo antes de enviar.
//
// REGRAS (valem também no banco: migração 004):
//   • Só JPEG (.jpg / .jpeg). Conferimos o "carimbo" do arquivo
//     (os primeiros bytes FF D8 FF), não só o nome — renomear um .png
//     para .jpg não engana.
//   • Mínimo: 900 × 700 (lado maior ≥ 900 e lado menor ≥ 700),
//     deitado ou em pé.
//   • Máximo: Full HD — 1920 × 1080 (deitado) ou 1080 × 1920 (em pé).
//     Imagem maior NÃO é recusada: o site reduz sozinho, mantendo a
//     proporção. Assim um mapa grande do computador ou uma foto do
//     celular entram sem a pessoa precisar editar nada.
//
// ESTUDO APLICADO: a imagem é sempre redesenhada num <canvas> e salva de
// novo em JPEG. Isso (1) aplica o tamanho máximo, (2) deixa o arquivo
// leve para o plano grátis e (3) APAGA os metadados da foto — inclusive
// a localização GPS que o celular grava. Privacidade de graça.
// =====================================================================

export const LIMITES = {
  maxLongo: 1920, maxCurto: 1080,     // Full HD
  minLongo: 900, minCurto: 700,
  bytesEntrada: 25 * 1024 * 1024,     // o arquivo escolhido (antes de reduzir)
  bytesEnvio: 3 * 1024 * 1024,        // o que sobe para o Supabase (o banco também limita)
  qualidade: 0.88,
};

export const TEXTO_DOS_LIMITES = 'JPEG · de 900 × 700 até 1920 × 1080 (Full HD), deitado ou em pé';

/** Os 3 primeiros bytes de todo JPEG são FF D8 FF. */
export function ehJpeg(bytes) {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

const px = (w, h) => `${w} × ${h}`;

/**
 * Confere o tamanho e diz para quanto a imagem vai ficar.
 * Devolve { ok: true, largura, altura, reduzida } ou { ok: false, motivo }.
 */
export function avaliarTamanho(w, h) {
  if (!(w > 0 && h > 0)) return { ok: false, motivo: 'Não consegui ler o tamanho da imagem.' };
  const longo = Math.max(w, h);
  const curto = Math.min(w, h);
  if (longo < LIMITES.minLongo || curto < LIMITES.minCurto) {
    return { ok: false, motivo: `Imagem pequena demais (${px(w, h)}). O mínimo é ${px(LIMITES.minLongo, LIMITES.minCurto)}, deitado ou em pé.` };
  }
  const escala = Math.min(1, LIMITES.maxLongo / longo, LIMITES.maxCurto / curto);
  const largura = Math.round(w * escala);
  const altura = Math.round(h * escala);
  // Mapas muito compridos (ex.: 4000 × 800) ficariam abaixo do mínimo depois de reduzidos
  if (Math.min(largura, altura) < LIMITES.minCurto) {
    return { ok: false, motivo: `Imagem comprida demais (${px(w, h)}): reduzida para caber em Full HD, ficaria com ${px(largura, altura)}, abaixo do mínimo.` };
  }
  return { ok: true, largura, altura, reduzida: escala < 1 };
}

/** Nome do arquivo sem extensão, para sugerir o nome do mapa. */
export function nomeDoArquivo(nome = '') {
  return String(nome).replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 80);
}

/**
 * (Só no navegador) Recebe o arquivo escolhido e devolve
 * { blob, largura, altura, original: {largura, altura}, reduzida, previa }.
 * Lança Error com uma mensagem amigável se o arquivo não servir.
 */
export async function prepararImagem(arquivo) {
  if (!arquivo) throw new Error('Escolha um arquivo.');
  if (arquivo.size > LIMITES.bytesEntrada) throw new Error('Arquivo grande demais (mais de 25 MB).');
  const cabeca = new Uint8Array(await arquivo.slice(0, 3).arrayBuffer());
  if (!ehJpeg(cabeca)) throw new Error('Por enquanto só aceitamos imagens JPEG (.jpg ou .jpeg).');

  let bitmap;
  try { bitmap = await createImageBitmap(arquivo); } catch { throw new Error('Não consegui abrir essa imagem. Ela pode estar corrompida.'); }
  const original = { largura: bitmap.width, altura: bitmap.height };
  const av = avaliarTamanho(bitmap.width, bitmap.height);
  if (!av.ok) { bitmap.close?.(); throw new Error(av.motivo); }

  const canvas = document.createElement('canvas');
  canvas.width = av.largura;
  canvas.height = av.altura;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, av.largura, av.altura);
  bitmap.close?.();
  let qualidade = LIMITES.qualidade;
  let blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', qualidade));
  // Se ainda ficou pesado (mapa muito detalhado), aperta a compressão
  while (blob && blob.size > LIMITES.bytesEnvio && qualidade > 0.5) {
    qualidade -= 0.1;
    blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', qualidade));
  }
  if (!blob) throw new Error('Não consegui preparar a imagem neste navegador.');
  if (blob.size > LIMITES.bytesEnvio) throw new Error('Mesmo reduzida, a imagem passou de 3 MB. Tente uma versão mais simples do mapa.');
  return { blob, largura: av.largura, altura: av.altura, original, reduzida: av.reduzida, previa: URL.createObjectURL(blob) };
}
