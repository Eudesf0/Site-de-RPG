# Guia visual da Toca

Ler **antes** de mexer em qualquer coisa visual (CSS, tela nova, animação, mascote).
Laboratório vivo: `docs/prototipos/vitrine.html` (abrir no navegador e testar os 4 temas).

## Identidade
- Noite no deserto: lua, dunas, estrelas, padrão mourisco de 8 pontas ao fundo.
- Mascote: o **jerboa** (ratinho-canguru). Orelhas grandes, cauda longa com tufo, pula.
- Tom: aconchegante e brincalhão, "meio Tumblr". Nada de cara de painel corporativo.
- Inspiração pode; cópia de jogo, marca ou personagem existente não.

## Tokens (variáveis CSS)
Toda cor sai de variável. Nunca escrever cor solta numa tela nova.

| Variável | Toca escuro | Para quê |
|---|---|---|
| `--fundo` | `#141210` | fundo da página |
| `--cartao` | `#1d1813` | caixas e cartões |
| `--borda` | `#3a2f22` | contornos |
| `--texto` / `--texto-suave` | `#F6E9D7` / `#bba98f` | texto |
| `--primaria` | `#FFC928` | botão principal, destaque do sucesso |
| `--destaque` | `#E08B1F` | rastro de dano, chamas |
| `--areia` / `--areia-escura` | `#E9B97A` / `#B86A12` | dunas, grãos, detalhes |

Os outros temas (Fantasia, Arquivo 1985, Neon 2099) trocam só os valores, nunca o layout.

## Fontes
- Títulos: **Playfair Display**. Texto e botões: **Montserrat**. As duas moram em `fonts/` (sem Google Fonts no site).
- Fonte nova só entra depois de escolhida na vitrine, e entra como arquivo em `fonts/`.

## Movimento
- Durações: `--dur-p` 150ms (toque), `--dur-m` 260ms (troca), `--dur-g` 600ms (cena).
- Curvas: `--curva-suave` para entrar e sair; `--curva-pulo` para coisas que quicam (é o pulo do jerboa).
- Sempre respeitar `prefers-reduced-motion`.
- Efeito que espera tempo (setTimeout/setInterval) **guarda o timer e cancela** antes de começar de novo. Clique duplo não pode misturar dois resultados.

## Regras de tela
- Toque de no mínimo 44px; tudo cabe em 390px de largura sem rolar para o lado.
- Jogador nunca vê número de vida do inimigo: só `ileso`, `ferido`, `quase caindo`, `caído`.
- Cards de NPC são do mestre. O jogador vê só o que o mestre revelou.
- Carregamentos usam o Kit da Toca (`docs/KIT-DA-TOCA.md`).
- Ao levar um efeito da vitrine para o site, dar prefixo às classes (`tv-balao`, `tv-carta`…) para não colidir com o CSS que já existe.

## Mascote
- Desenho em SVG com contorno grosso (`--contorno`), cores do pelo por variável (`--pelo`, `--pelo-escuro`, `--pelo-claro`, `--rosa`).
- Poses previstas: ocioso, pulo (feliz), triste, agindo (investiga, conjura).
- Figurino por tema: chapéu de mago (Fantasia), fedora e lupa (Arquivo), visor e LED (Neon).
- No site: `app/componentes/Jerboa.jsx` (o figurino vem do `[data-tema]` mais próximo; na Toca ele fica sem adereço). Chapéus vão na testa, inclinados para a frente, na frente das orelhas (que continuam inteiras atrás).
- Reação em **toda** rolagem (`ReacaoDoD20 humor=…`, humor vem de `humorDaRolagem` em `app/logica.js`; estilos em `app/jerboa.css`): **20** = farma aura (chama, raios, óculos escuros, "+AURA"); **15–19** = dois pulinhos e brilhos; **6–14** e dano = um pulinho e pisca; **2–5** = orelhas murcham e gota de suor; **1** = o dado cai na cabeça (galo, olhos em X, estrelinhas, nuvem de chuva).
- Bolha de dados (`app/dado.css`): o d20 cai girando e quica ao entrar; o ratinho espia por trás, pisca e mexe a orelha; ao abrir ele se abaixa e a bandeja nasce do lado da bolha, com o conteúdo em cascata.
- Sons (`app/som.js`, Web Audio, sem arquivos): "plim" ao abrir, dado chacoalhando + uma notinha por humor (arpejo no 20, "uó-uó" no 1). Timbre por tema: Toca triângulo, Fantasia sino, Arquivo 8-bit, Neon serra. O jogador desliga no 🔊.
- Quando houver um desenho feito à mão, ele vira a referência e este guia é atualizado.
