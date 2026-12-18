// =====================================================================
// sobre.js — As duas abas da página Sobre: Estudo Aplicado e Plano vs
// Realidade. O endereço guarda a aba (sobre.html#plano), então os links
// antigos (roadmap.html, sobre.html#creditos) continuam caindo no lugar certo.
// =====================================================================
const abas = [...document.querySelectorAll('.abas-pagina [role="tab"]')];

function mostrar(id, { rolar = false } = {}) {
  for (const b of abas) {
    const ativa = b.dataset.aba === id;
    b.setAttribute('aria-selected', String(ativa));
    document.getElementById(b.dataset.aba).hidden = !ativa;
  }
  if (rolar) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

// Qual aba mostrar para o endereço atual? (#plano, #estudo, ou uma seção dentro de uma delas)
function abaDoEndereco() {
  const alvo = location.hash ? document.getElementById(location.hash.slice(1)) : null;
  const painel = alvo?.closest('[role="tabpanel"]');
  return painel?.id || 'estudo';
}

for (const b of abas) {
  b.addEventListener('click', () => { history.replaceState(null, '', `#${b.dataset.aba}`); mostrar(b.dataset.aba); });
}
addEventListener('hashchange', () => mostrar(abaDoEndereco(), { rolar: true }));
mostrar(abaDoEndereco(), { rolar: !['', '#estudo', '#plano'].includes(location.hash) });
