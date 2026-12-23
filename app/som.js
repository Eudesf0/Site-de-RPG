// Sons curtos da bandeja de dados, feitos na hora com Web Audio (sem arquivo para baixar).
// O timbre segue a temática; o jogador desliga no 🔊 da bandeja (fica guardado em toca.som).

const CHAVE = 'toca.som';
const TIMBRE = {
  toca: { tipo: 'triangle', volume: .2 },
  fantasia: { tipo: 'sine', volume: .24 },
  oitentista: { tipo: 'square', volume: .06 },
  cyberpunk: { tipo: 'sawtooth', volume: .06 },
};
const DO = 523.25;
const semitom = (n) => DO * 2 ** (n / 12);

let contexto = null;

export const somLigado = () => localStorage.getItem(CHAVE) !== '0';
export const guardarSom = (ligado) => localStorage.setItem(CHAVE, ligado ? '1' : '0');

function audio() {
  const Contexto = window.AudioContext || window.webkitAudioContext;
  if (!Contexto) return null;
  contexto ||= new Contexto();
  if (contexto.state === 'suspended') contexto.resume();
  return contexto;
}

function nota(c, { freq, inicio, duracao, tipo, volume, ate }) {
  const osc = c.createOscillator();
  const ganho = c.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, inicio);
  if (ate) osc.frequency.exponentialRampToValueAtTime(ate, inicio + duracao);
  ganho.gain.setValueAtTime(0.0001, inicio);
  ganho.gain.exponentialRampToValueAtTime(volume, inicio + .015);
  ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
  osc.connect(ganho).connect(c.destination);
  osc.start(inicio);
  osc.stop(inicio + duracao + .02);
}

function chacoalhar(c, inicio) {
  const tamanho = Math.floor(c.sampleRate * .03);
  const ruido = c.createBuffer(1, tamanho, c.sampleRate);
  const canal = ruido.getChannelData(0);
  for (let i = 0; i < tamanho; i++) canal[i] = (Math.random() * 2 - 1) * (1 - i / tamanho);
  for (let i = 0; i < 5; i++) {
    const fonte = c.createBufferSource();
    const filtro = c.createBiquadFilter();
    const ganho = c.createGain();
    fonte.buffer = ruido;
    filtro.type = 'bandpass';
    filtro.frequency.value = 1800 + Math.random() * 1600;
    ganho.gain.value = .35;
    fonte.connect(filtro).connect(ganho).connect(c.destination);
    fonte.start(inicio + i * .055 + Math.random() * .02);
  }
}

const MELODIAS = {
  abrir: [[0, 0, .12], [7, .08, .2]],
  fechar: [[7, 0, .1], [0, .07, .14]],
  critico: [[0, 0, .14], [4, .09, .14], [7, .18, .14], [12, .27, .5], [19, .36, .4]],
  alto: [[4, 0, .12], [9, .1, .28]],
  medio: [[5, 0, .18]],
  baixo: [[2, 0, .16], [-3, .13, .3]],
};

/** Toca um som: abrir, fechar, ou o humor de uma rolagem (critico, alto, medio, baixo, falha). */
export function tocarSom(nome, tema = 'toca') {
  if (!somLigado()) return;
  const c = audio();
  if (!c) return;
  const { tipo, volume } = TIMBRE[tema] || TIMBRE.toca;
  let t = c.currentTime + .01;
  if (nome !== 'abrir' && nome !== 'fechar') { chacoalhar(c, t); t += .32; }
  if (nome === 'falha') {
    nota(c, { freq: semitom(-5), inicio: t, duracao: .28, tipo: 'sawtooth', volume: .07, ate: semitom(-7) });
    nota(c, { freq: semitom(-7), inicio: t + .3, duracao: .55, tipo: 'sawtooth', volume: .07, ate: semitom(-14) });
    return;
  }
  for (const [n, atraso, duracao] of MELODIAS[nome] || []) nota(c, { freq: semitom(n), inicio: t + atraso, duracao, tipo, volume });
}
