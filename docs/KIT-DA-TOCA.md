# Kit da Toca — peças prontas de interface

> Ideia: criar **uma vez** e reaproveitar em todo o site. Quando algo estiver carregando, esperando ou chegando, use uma destas peças em vez de inventar outra.
> O visual mora em `css/style.css` (procure **"Kit da Toca"**). Esse arquivo já é carregado em todas as páginas, inclusive em `campanhas.html` (o app em React).
> Veja todas funcionando no protótipo: `docs/prototipos/oficina.html` → botão **🧰 Kit da Toca**.

## O ratinho

O mascote é um **jerboa**, o rato do deserto do logo. A versão sozinha, sem a toca, está em `assets/jerboa.svg`. Use essa imagem sempre que precisar do ratinho (carregamento, tela vazia, enfeite).

## Peças de carregamento

| Situação | HTML (páginas comuns) | React (`app/componentes/Carregando.jsx`) |
|---|---|---|
| Uma parte da tela ainda está chegando | `<div class="carregando">Farejando…</div>` | `<Carregando texto="Farejando…" />` |
| Pequeno, ao lado de um texto | `<span class="carregando em-linha">…</span>` | `<Carregando emLinha texto="…" />` |
| A tela inteira (trocar de página, recarregar) | `<div class="cortina-carregando"><div class="carregando">…</div></div>` | `<CortinaCarregando texto="Abrindo a toca…" />` |
| Já sei o formato do que vem (lista, cartão) | `<span class="esqueleto-titulo"></span>` + `<span class="esqueleto-linha"></span>` (também `-avatar`, `-cartao`) | `<Esqueleto linhas={3} avatar />` |
| Um botão está salvando ou enviando | `<button aria-busy="true">Salvando…</button>` | `<button disabled={ocupado} aria-busy={ocupado}>` |
| Só um ícone girando | `<span class="estrela-girando"></span>` | o mesmo `className` |
| Conteúdo acabou de chegar | `class="surgir"` (sobe devagar) | o mesmo `className` |

### Regras simples

1. **Sempre com texto.** O ratinho sozinho não diz nada. Escreva o que está acontecendo: "Abrindo a mesa…", "Procurando suas fichas…".
2. **Carregando ou esqueleto?** Se você sabe o formato do que vai aparecer (uma lista, um cartão), use o esqueleto. Se não sabe, use o ratinho.
3. **Botão ocupado = `disabled` + `aria-busy`.** Assim ninguém clica duas vezes, e o leitor de tela avisa que está esperando.
4. **Acessibilidade.** As peças têm `role="status"` (no React, já vem pronto). Quem pede "menos movimento" no sistema vê tudo parado, sem animação (`prefers-reduced-motion`).
5. **Tema fantasia (claro).** O ratinho fica escuro sozinho, para aparecer no pergaminho.

## Onde já está em uso

- Lista de campanhas, Sessões, Mesa, Conversa, Diário do personagem, carregamento do mapa e "Procurando suas fichas".
- Botões: criar campanha, entrar pelo convite, salvar pacto, pedir ficha, entregar ficha, salvar ficha, rolar dados, adicionar mapa.
- Página da conta (`conta.html`).

## Ideias para depois

- Animação de troca de aba igual à da Oficina (o ratinho pula até a aba escolhida).
- Telas vazias com o ratinho ("Nenhum NPC ainda — que tal criar o primeiro?").
