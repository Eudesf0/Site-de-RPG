# Prompt de revisão de estilo — A Toca do Queijo

> Copie tudo a partir de "Você é…" e cole na IA. Se der, anexe junto os prints da Oficina e da visão do jogador.

---

Você é um designer de interface (UI/UX) com experiência em jogos de mesa digitais e em sites com identidade
forte. Quero **ideias novas para o frontend** do meu site, **sem perder a identidade que já existe**. Leia tudo
antes de sugerir.

## O projeto

**A Toca do Queijo** é um site gratuito para jogar RPG de mesa online, no navegador do PC e do celular.
Ele tem fichas de personagem, campanhas com convite, conversa em tempo real, mapa de batalha com grade,
sessões com diário e a **Oficina do Mestre**, onde o mestre prepara a sessão. É um projeto de estudo
(faculdade de ADS), feito por uma pessoa com ajuda de IA. A tecnologia é HTML, CSS e JavaScript puro nas
páginas simples, mais React 19 com Vite na área de campanhas. O banco é o Supabase, e o site fica no GitHub Pages.

## A identidade visual que já temos (e que eu gosto)

**Clima:** deserto à noite, aconchegante, um pouco místico. Toca de um bicho pequeno. Estética "meio Tumblr":
ilustrações simples, detalhes fofos e animações pequenas.

**Mascote:** um **ratinho-do-deserto (jerboa)** de orelhas grandes. Ele aparece:
- na abertura do site (sai da toca, corre, derrapa e mergulha de volta, ~14 s, só uma vez por visita);
- pulando no carregamento (o padrão de "carregando" do site inteiro);
- pulando até a aba escolhida no topo da Oficina.

**Fundo:** padrão **mourisco de estrela de 8 pontas**, discreto, por trás de todas as páginas.
Não quero perder esse fundo.

**Tema principal ("toca", escuro):**

| Papel | Cor |
| --- | --- |
| Fundo | `#141210` / `#1f1a14` |
| Cartões | `#1d1813` |
| Texto | `#F6E9D7` (creme) · suave `#bba98f` |
| Bordas | `#3a2f22` |
| Principal (botões, destaque) | `#FFC928` (amarelo-queijo) |
| Destaque | `#E08B1F` (laranja) |
| Areia (detalhes do deserto) | `#E9B97A` · escura `#B86A12` |

**Fontes:** **Playfair Display** nos títulos (serifada, elegante) e **Montserrat** no texto.

**Cada campanha tem uma temática**, com um tema de cores próprio que troca só as variáveis do CSS:
- **Fantasia Clássica:** pergaminho claro (`#f3ead8`), vinho `#8b1e1e`, dourado `#b8862b`;
- **Arquivo 1985 (investigação anos 80):** pasta de arquivo bege, carimbo vermelho `#c4282f`, verde-água `#14857e`;
- **Neon 2099 (cyberpunk):** azul-noite `#07080f`, rosa neon `#ff2a6d`, ciano `#05d9e8`.

**A Oficina do Mestre** usa sempre o tema da Toca, com um cabeçalho ilustrado de deserto: dunas, lua,
estrelas piscando, uma torre de areia, uma palmeira e um **camelo atravessando devagar**.

## Peças de interface que eu aprovei

1. **Menu lateral esquerdo estilo Notion** na Oficina, com grupos: *Sessões · Mundo (cenários, NPCs, itens) · Mesa
   (jogadores, histórico, campanha)*. No celular ele vira um menu ☰.
2. **A sessão como página de livro**, de cima para baixo: título, resumo, data, horário, "notificar jogadores" e a
   lista de cenas numeradas.
3. **Cenas abrindo em guias, como num navegador.** A guia da Sessão é fixa; as das cenas têm nome curto
   ("🎬 Cena 2", "⚔ Cena 3") e podem fechar.
4. **Modelos de cena:** normal, combate e final.
5. **Combate em tabuleiro:** mapa com grade no meio e, à direita, a **ordem dos turnos com barras de vida**.
   Para o jogador, os inimigos aparecem como "ileso / ferido / quase caindo". Os alvos ao alcance acendem.
   O resultado aparece como **balão de quadrinho**: **"TCHAK!"** no acerto, **"PLÃO…"** no erro e **"CRÍTICO!"** no 20.
6. **Teste com resultado grande** ("SUCESSO! 17+4 = 21"). Um item escondido **surge no mapa com brilho** e vai para a mochila.
7. **Cartas de NPC estilo card game** (só para o mestre). A moldura tem a cor do papel: verde aliado, areia neutro,
   vermelho inimigo, roxo chefe. A animação liga e desliga (respirar, flutuar, aura). Há dois lados: 🎭 Encenação e ⚔ Luta.
8. **Jogador com 5 lugares:** Sessão · Personagem · Diário · Mundo · Conversa. No celular é uma **barra fixa embaixo**.
9. **Diário com relações** e afinidade em corações (❤️❤️🤍), como nos jogos de romance. O **Mundo** mostra só
   as cartas que o mestre liberou; o resto aparece como "❔ ???".
10. **Kit de carregamento padrão:** ratinho pulando, "esqueleto" com brilho de areia, botão esperando com uma estrela
    girando e um "surgir" suave nas coisas novas.

## Regras que não mudam

- **Original:** inspiração pode, cópia não. Nada de marca, personagem, arte ou layout de jogos e sites existentes.
- **Celular primeiro:** a maioria dos jogadores usa o telefone. Botões grandes, ações perto do polegar.
- **Leve:** animações em CSS, sem bibliotecas pesadas. Quem pede "reduzir movimento" vê tudo parado.
- **Acessível:** contraste bom nos 4 temas, foco visível e textos alternativos.
- **Ferramentas, não trilhos:** o mestre escreve a campanha; a interface ajuda, não decide por ele.
- **Tudo por variáveis de CSS** (`--fundo`, `--cartao`, `--texto`, `--primaria`…), para funcionar nos 4 temas.

## O que eu quero de você

1. **Uma leitura rápida** do que já funciona bem nessa identidade e do que pode estar inconsistente.
2. **De 8 a 12 ideias novas para o frontend**, em ordem do que daria mais resultado com menos esforço. Para cada ideia:
   - **nome e onde entra** (Oficina, visão do jogador, combate, diário, abertura…);
   - **como fica** (descreva a tela ou o movimento);
   - **por que combina** com o deserto, o ratinho e o mourisco;
   - **esforço** (pequeno, médio ou grande) e **como faria** (só CSS? SVG? React?).
3. **Microinterações** com a cara da Toca: o que acontece ao rolar um dado, subir de nível, receber uma carta nova, abrir
   uma sessão ao vivo, perder vida…
4. **Como cada temática** (Fantasia, 1985, Neon 2099) poderia ganhar personalidade **sem mudar o layout**, só com
   textura, moldura, ícones e som opcional.
5. **Um mini guia de estilo** para manter tudo coerente: espaçamentos, cantos arredondados, sombras, tamanhos de
   título e regras de ícone.

Responda em **português do Brasil**, com linguagem simples (sou estudante e sei programação básica). Quando der,
mostre trechos curtos de CSS de exemplo usando as variáveis acima.
