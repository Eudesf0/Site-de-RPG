// =====================================================================
// regras.js — O "motor de regras" do sistema (Bloco 0 do roadmap).
//
// ESTUDO APLICADO: tudo aqui são FUNÇÕES PURAS — recebem valores e
// devolvem valores, sem mexer na tela nem no armazenamento. Isso permite
// testá-las direto no terminal (ver tests/regras.test.js) exatamente como
// o Bloco 0 propõe: "lógica de RPG no terminal, sem telas".
// =====================================================================

/** Limita um número entre mínimo e máximo. */
export const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

/**
 * Modificador de atributo da 5ª edição: piso((valor - 10) / 2).
 * 10 → +0 | 15 → +2 | 8 → -1 | 20 → +5
 */
export function modificador(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n)) return 0;
  return Math.floor((n - 10) / 2);
}

/** Formata um modificador com sinal: 3 → "+3", -1 → "-1". */
export const comSinal = (m) => (m >= 0 ? `+${m}` : `${m}`);

/**
 * Bônus de proficiência por nível (tabela da 5e):
 * níveis 1–4 → +2, 5–8 → +3, 9–12 → +4, 13–16 → +5, 17–20 → +6.
 */
export function bonusProficiencia(nivel) {
  const n = limitar(Math.floor(Number(nivel) || 1), 1, 20);
  return 2 + Math.floor((n - 1) / 4);
}

/**
 * Valor de uma perícia: mod do atributo + proficiência (se treinado)
 * + proficiência de novo (se tiver especialização).
 */
export function valorPericia({ valorAtributo, nivel, proficiente, especialista }) {
  const pb = bonusProficiencia(nivel);
  let total = modificador(valorAtributo);
  if (proficiente) total += pb;
  if (proficiente && especialista) total += pb;
  return total;
}

/** Percepção (ou qualquer sentido) passiva = 10 + valor da perícia. */
export const passiva = (valorDaPericia) => 10 + valorDaPericia;

// ---------------------------------------------------------------------
// DADOS
// ---------------------------------------------------------------------

/** Rola UM dado de `lados` faces. `rng` é injetável para testes. */
export function rolarDado(lados, rng = Math.random) {
  return 1 + Math.floor(rng() * lados);
}

/**
 * Interpreta e rola expressões como "d20", "1d20+5", "2d6-1", "4d6".
 * Retorna { expressao, rolagens, modificador, total }.
 * Lança erro se a expressão for inválida.
 */
export function rolar(expressao, rng = Math.random) {
  const limpa = String(expressao).replace(/\s+/g, '').toLowerCase();
  const m = limpa.match(/^(\d*)d(\d+)([+-]\d+)?$/);
  if (!m) throw new Error(`Expressão de dado inválida: "${expressao}"`);
  const qtd = m[1] === '' ? 1 : Number(m[1]);
  const lados = Number(m[2]);
  const mod = m[3] ? Number(m[3]) : 0;
  if (qtd < 1 || qtd > 100 || lados < 2 || lados > 1000) {
    throw new Error('Use entre 1 e 100 dados, de 2 a 1000 faces.');
  }
  const rolagens = Array.from({ length: qtd }, () => rolarDado(lados, rng));
  const total = rolagens.reduce((a, b) => a + b, 0) + mod;
  return { expressao: limpa, rolagens, modificador: mod, total };
}

/** Método clássico de gerar atributo: 4d6, descarta o menor. */
export function gerarAtributo4d6(rng = Math.random) {
  const r = [1, 2, 3, 4].map(() => rolarDado(6, rng)).sort((a, b) => a - b);
  return r[1] + r[2] + r[3];
}

// ---------------------------------------------------------------------
// MÓDULO CYBERPUNK — mecânicas originais deste projeto (não copiadas de
// nenhum jogo comercial). Pensadas para "encaixar" no esqueleto da 5e.
// ---------------------------------------------------------------------

/** Humanidade atual = 100 - soma dos custos dos implantes (mín. 0). */
export function humanidadeAtual(implantes = []) {
  const custo = implantes.reduce((s, i) => s + (Number(i?.custo) || 0), 0);
  return limitar(100 - custo, 0, 100);
}

/** Faixa narrativa da humanidade. */
export function estadoHumanidade(valor) {
  if (valor >= 70) return 'Estável';
  if (valor >= 40) return 'Dissociação';
  if (valor >= 20) return 'Crise';
  return 'Ciberpsicose';
}

/** CD do teste de resistência de CON para resistir à abstinência. */
export const cdAbstinencia = (nivelVicio) =>
  10 + 2 * limitar(Number(nivelVicio) || 0, 0, 5);

/** Integridade Neural máxima (o "PV da mente" na rede). */
export function integridadeNeuralMax(valorInt, nivel) {
  return Math.max(1, 6 + 2 * modificador(valorInt) + limitar(Number(nivel) || 1, 1, 20));
}

/** Quantos programas o deck consegue carregar ao mesmo tempo. */
export const slotsDePrograma = (ratingInterface) =>
  2 + limitar(Number(ratingInterface) || 0, 0, 10);

// ---------------------------------------------------------------------
// VIDA — dano e cura (Ficha v3)
// ---------------------------------------------------------------------

/**
 * Aplica dano: os PV temporários absorvem primeiro, o resto sai dos PV.
 * Retorna { atual, temp }. PV não ficam abaixo de 0.
 */
export function aplicarDano({ atual, temp = 0 }, dano) {
  let d = Math.max(0, Math.floor(Number(dano) || 0));
  const absorvido = Math.min(Number(temp) || 0, d);
  d -= absorvido;
  return { atual: Math.max(0, (Number(atual) || 0) - d), temp: (Number(temp) || 0) - absorvido };
}

/** Cura: soma aos PV, sem passar do máximo. PV temporários não mudam. */
export function aplicarCura({ atual, max }, cura) {
  const c = Math.max(0, Math.floor(Number(cura) || 0));
  const a = Number(atual) || 0;
  // Cura nunca diminui a vida: se os PV já estão acima do máximo
  // (ex.: o máximo foi editado para baixo), ficam como estão.
  return Math.max(a, Math.min(Number(max) || 0, a + c));
}

/** Faixa de cor da barra de vida. */
export function faixaVida(atual, max) {
  if (!(max > 0)) return 'vazia';
  const f = atual / max;
  if (atual <= 0) return 'caido';
  if (f <= 0.25) return 'critica';
  if (f <= 0.5) return 'ferida';
  return 'saudavel';
}

// ---------------------------------------------------------------------
// MAGIA (SRD 5.1)
// ---------------------------------------------------------------------

/** CD para resistir às suas magias = 8 + proficiência + mod do atributo de conjuração. */
export const cdMagia = (valorAtributo, nivel) => 8 + bonusProficiencia(nivel) + modificador(valorAtributo);

/** Bônus de ataque mágico = proficiência + mod do atributo de conjuração. */
export const ataqueMagico = (valorAtributo, nivel) => bonusProficiencia(nivel) + modificador(valorAtributo);

/**
 * Tira a expressão de dados de um texto de dano.
 * "1d8+3 cortante" → "1d8+3" | "2d6 fogo" → "2d6" | "veneno" → null
 */
export function extrairDado(texto) {
  const m = String(texto || '').replace(/\s+/g, '').match(/\d*d\d+([+-]\d+)?/i);
  return m ? m[0].toLowerCase() : null;
}
