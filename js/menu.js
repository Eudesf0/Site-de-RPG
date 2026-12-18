// =====================================================================
// menu.js — O menu da conta no topo (todas as páginas).
//
// ESTUDO APLICADO: o menu é um <details>/<summary> do próprio HTML —
// abre e fecha sem JavaScript nenhum. Este arquivo só dá os acabamentos:
//   • mostra o apelido guardado no aparelho (sem carregar a biblioteca
//     da nuvem só para isso);
//   • fecha o menu ao clicar fora, ao apertar Esc ou ao escolher um item.
// =====================================================================
const CHAVE_APELIDO = 'toca.apelido';
const CHAVE_ATIVA = 'toca.nuvem.ativa';

export function lembrarApelido(apelido) {
  if (apelido) localStorage.setItem(CHAVE_APELIDO, apelido); else localStorage.removeItem(CHAVE_APELIDO);
  mostrarApelido();
}

function mostrarApelido() {
  const rotulo = document.querySelector('.menu-conta .link-conta');
  if (!rotulo) return;
  const logado = localStorage.getItem(CHAVE_ATIVA) === '1';
  rotulo.textContent = logado ? (localStorage.getItem(CHAVE_APELIDO) || 'Minha conta') : 'Entrar';
  rotulo.closest('.menu-conta').dataset.logado = logado ? 'sim' : 'nao';
}

function iniciarMenu() {
  const menu = document.querySelector('.menu-conta');
  if (!menu) return;
  mostrarApelido();
  document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
  // Outra aba entrou/saiu da conta: atualiza aqui também
  addEventListener('storage', (e) => { if (e.key === CHAVE_APELIDO || e.key === CHAVE_ATIVA) mostrarApelido(); });
}

iniciarMenu();
