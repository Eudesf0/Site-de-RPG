# Fase 3 — Mesa de Batalha (pesquisa e proposta)

> Pesquisa feita em 19/12/2026 sobre as mesas virtuais (VTTs) mais usadas e o
> brasileiro LICH RPG. O objetivo **não** é copiar nenhuma delas: é entender o
> que cada uma resolve bem, onde todas deixam a desejar, e desenhar a **nossa**
> mesa do zero, ligada às fichas e campanhas que a Toca do Queijo já tem.
> Depois desta fase vem a **Oficina do Mestre** (itens, NPCs, inimigos, cenários).

## 1. O que existe por aí

| Plataforma | Em uma frase | Pontos fortes | Pontos fracos |
| --- | --- | --- | --- |
| **LICH RPG** (Brasil, beta desde jan/2026) | Fichas + campanhas + mesa 2D no navegador, sem instalar | Tokens arrastáveis, névoa de guerra, desenho ao vivo, dados 3D; **combate em tempo real com turnos, reações e contra-ataques**; bestiário compartilhado; overlay para live (OBS); skins de dados e retratos | Acesso antecipado exige a tag "Doador" de **todos** da mesa, inclusive o mestre; ainda em beta |
| **Roll20** | O mais conhecido, tudo no navegador | Grátis para começar; muitas fichas de sistemas; motor novo (Jumpgate) mais rápido; ordem de turno que se ordena sozinha | **Luz dinâmica só no plano pago**; grátis tem 100 MB e anúncios; no celular o site é praticamente inutilizável (vira só "app de dados e ficha") |
| **Foundry VTT** | O mais poderoso, compra única, você hospeda | Paredes que bloqueiam visão e luz, régua ao arrastar o token (v13), modelos de área, rastreador de combate; milhares de módulos | Curva de aprendizado alta; precisa de servidor; no celular só com módulos extras (alguns pagos) |
| **Owlbear Rodeo** | Mapa + tokens, simples e leve | Abre rápido, fácil de explicar; névoa estática nativa e névoa dinâmica por extensão (motor na GPU desde a 2.3) | Propositalmente mínimo: sem fichas completas nem automação; grátis com 200 MB e 2 salas |
| **Alchemy** | "Cinema" e teatro da mente | Cenas com fundo animado, efeitos, som ambiente e música; núcleo grátis; mapa com grade, encaixe e névoa | Foco menor em combate tático no grid |

## 2. O que aprendemos (o "buraco" que dá para ocupar)

1. **Celular é o ponto fraco de quase todos.** Arrastar um token minúsculo com o
   dedo não funciona bem. Quem joga no celular acaba usando o VTT só para
   dados e ficha. → **A nossa mesa nasce pensando no celular.**
2. **O básico bom costuma ser pago** (luz dinâmica, espaço para imagens). → O
   nosso básico (grade, tokens, névoa, iniciativa, régua) fica no plano grátis
   do Supabase, sem anúncio.
3. **Mapa e ficha costumam ser mundos separados.** O LICH e o Foundry integram
   combate com ficha; Owlbear não. → Nós **já temos a ficha e a campanha**: o
   token É a ficha (PV, CA, condições, iniciativa vêm dela).
4. **Nem toda cena é combate.** O Alchemy mostra que "teatro da mente" (uma
   imagem, uma música, um clima) importa. → Modo **Cena** (imagem grande, sem
   grade) e modo **Batalha** (grade e tokens) no mesmo lugar.
5. **Simplicidade vence.** O Owlbear é amado por ser fácil; o Foundry assusta.
   → Poucas ferramentas por vez, explicadas na tela (como a nossa Guia de apoio).

## 3. A nossa Mesa de Batalha (proposta, feita do zero)

Fica dentro da campanha, como uma terceira aba: **💬 Sala · 🗺 Mesa · Regras e itens**.

### O que o mestre faz
- Escolhe um mapa (imagem) e ajusta a **grade** por cima: tamanho do quadrado,
  deslocamento e unidade (1 quadrado = 1,5 m, como na 5e).
- Coloca **tokens**: dos jogadores (ligados à ficha) e de NPCs/inimigos (depois
  vindos da Oficina do Mestre). Pode esconder um token dos jogadores.
- Pinta e apaga a **névoa** (as áreas que os jogadores ainda não descobriram).
- Abre o **combate**: todo mundo rola iniciativa pela ficha, a ordem se monta
  sozinha e o token da vez fica destacado.

### O que o jogador faz
- Vê o mapa e move **só o próprio token** (garantido pelo banco, como nas regras).
- No celular: **toca no token e depois toca no quadrado de destino** (em vez de
  arrastar) — a régua mostra a distância e os quadrados antes de confirmar.
- Vê a própria PV/condições no token e rola ataques direto da ficha; a rolagem
  aparece na Sala para a mesa toda.

### Diferenciais nossos
- **Celular primeiro** (tocar-tocar, botões grandes, zoom com pinça).
- **Token = ficha** (nada de digitar PV duas vezes).
- **Em português**, grátis, sem instalar, sem anúncio.
- **Permissões no banco** (RLS): o jogador não consegue mover token alheio nem
  pela API, como já testamos nas regras da campanha.

## 4. Etapas (do menor para o maior)

| Etapa | Entrega | Precisa de SQL no Supabase? |
| --- | --- | --- |
| **3.1 Mapa e grade** | Mapa por imagem, grade ajustável, zoom e arrastar a visão, régua | Sim: tabela `mapas` + espaço para imagens (Storage) |
| **3.2 Tokens ao vivo** | Tokens dos jogadores e do mestre, movimento sincronizado, tocar-tocar no celular, esconder token | Sim: tabela `tokens` com regras (RLS) |
| **3.3 Combate** | Iniciativa pela ficha, ordem de turno, destaque da vez, PV e condições no token, rolagens na Sala | Sim: tabela `combates` |
| **3.4 Névoa** | Mestre pinta/revela áreas | Usa `mapas` |
| **3.5 Áreas de efeito** | Círculo, cone, linha e cubo da 5e com os quadrados atingidos | Não |
| **3.6 Paredes, visão e luz** | Cada token vê só o que a parede deixa; tochas e escuridão | Não (fica no mapa) |
| **3.7 Modo Cena** | Imagem de clima + música, sem grade (teatro da mente) | Não |

Depois: **Oficina do Mestre** (itens com mecânica, NPCs e inimigos que viram tokens,
cenários preparados) e, mais adiante, **dados 3D** e **voz**.

### Andamento

- **3.1 Mapa e grade — FEITA (19/12/2026), falta rodar o SQL 004.** Aba 🗺 Mesa na
  campanha; mapa por **arquivo JPEG** enviado do aparelho (de 900×700 até Full HD
  1920×1080, deitado ou em pé; maior é reduzido sozinho; menor é recusado; a foto
  perde os metadados/GPS ao ser preparada) guardado no Storage do Supabase num balde
  privado — o jogador só consegue baixar a imagem do mapa que está na mesa; grade com tamanho, deslocamento e
  escala; **🎯 marcar um quadrado** do desenho para a grade se encaixar sozinha;
  mapas escondidos (o mestre prepara) e **Pôr na mesa**; zoom com roda, botões e
  **pinça**; **régua por toque-toque** (ou arrastando) com quadrados e metros;
  **tela cheia** que funciona até no iPhone; painel do mestre vira gaveta no celular.

## 4b. Ideias do mestre para as próximas etapas (19/12/2026)

### Jeitos diferentes de ver a mesa
Inspiração: simuladores de mesa em 3D deixam a pessoa girar e inclinar a câmera
sobre a mesa. Para a nossa, a ideia é **testar** visualizações sem perder o 2D:
- **Vista de cima** (a atual) — a melhor para medir e mover.
- **Vista inclinada** — o mapa "deitado" em perspectiva, com os tokens em pé,
  como miniaturas na mesa. Bom para o clima, ruim para medir: alternar com um botão.
- **Foco no token** — no celular, a câmera segue o seu personagem na sua vez.
- **Modo Cena** (3.7) — sem grade, imagem e música (teatro da mente).

### Combate mais fluido e com novidades
- **Acerto na própria mesa:** escolher o alvo tocando no token; a rolagem de
  ataque já compara com a CA e mostra "acertou/errou" em cima do alvo.
- **Dano contínuo** (veneno, fogo, sangramento): o efeito fica no token com um
  contador de rodadas e aplica o dano sozinho no começo da vez.
- **Áreas que ficam** (fogo no chão, nuvem tóxica): quem entra ou começa o turno
  dentro sofre o efeito; o mestre só confirma.
- **Reações** (ataque de oportunidade, escudo arcano): um aviso aparece para o
  jogador certo na hora certa, com um botão "usar" — inspirado no que o LICH faz,
  mas do nosso jeito.
- **Linha do tempo da rodada:** os retratos em ordem de iniciativa no topo, com
  efeitos ativos em cada um.
- Tudo com **um toque por ação** no celular e atalhos de teclado no PC.

### Celular em primeiro lugar (regras que valem para toda a Fase 3)
1. Alvos de toque com **pelo menos 44 px**; nada depende de passar o mouse por cima.
2. **Toque-toque** em vez de arrastar para ações precisas (medir, mover, mirar).
3. Pinça para zoom e dois dedos para arrastar o mapa — em qualquer ferramenta.
4. **Tela cheia** sempre a um toque; barra de ferramentas embaixo, ao alcance do polegar.
5. Painéis viram **gavetas** que sobem de baixo; o mapa nunca fica escondido.
6. Toda tela nova é testada no navegador simulado em **celular e PC** antes de publicar.

## 5. Decisões técnicas sugeridas

- **Desenho:** `<canvas>` 2D dentro do React da página de Campanhas. Começamos sem
  biblioteca (bom para aprender coordenadas, zoom e grade). Quando chegarmos em
  luz e visão (3.6), avaliamos o PixiJS (WebGL).
- **Tempo real:** enquanto o token é arrastado, a posição vai por *broadcast* do
  Supabase Realtime (rápido, não grava); ao soltar, grava na tabela `tokens`
  (fica salvo para quem entrar depois).
- **Imagens dos mapas (feito na 3.1):** Supabase Storage (plano grátis: 1 GB), balde
  privado "mapas", só JPEG até 3 MB. Um mapa Full HD fica entre ~100 KB e ~1 MB, então
  1 GB guarda da ordem de mil mapas. Mais formatos (PNG/WebP) podem entrar depois.
- **Tamanho do quadrado:** mapas prontos para mesas virtuais costumam vir com 70 a
  140 px por quadrado. Em Full HD com 70 px cabem ~27 × 15 quadrados — bom para a
  maioria dos encontros. Se o mapa for reduzido, a grade desenhada nele encolhe junto:
  é só usar o 🎯 "marcar um quadrado" de novo.
- **Modelo de dados (rascunho):**
  - `mapas` (id, campanha_id, nome, imagem, largura, altura, grade_px, grade_x, grade_y, metros_por_quadrado, nevoa jsonb, ativo)
  - `tokens` (id, mapa_id, ficha_id?, dono_id?, nome, cor/imagem, x, y, tamanho, visivel, condicoes jsonb)
  - `combates` (id, campanha_id, mapa_id, rodada, vez, ordem jsonb, ativo)

## Fontes da pesquisa

- LICH RPG — https://lichrpg.com.br/ (lido pelos resultados de busca; o site não abriu deste ambiente)
- Roll20 Jumpgate — https://blog.roll20.net/posts/the-future-of-tabletop-gaming-jumpgate-officially-launches/ · plano grátis: https://wiki.roll20.net/Free · luz dinâmica: https://wiki.roll20.net/Plus
- Foundry VTT — https://foundryvtt.com/article/lighting/ · https://foundryvtt.com/article/measurement/ · https://foundryvtt.com/article/year-in-review-2025/
- Owlbear Rodeo — https://blog.owlbear.rodeo/owlbear-rodeo-2-3-release-week-day-3/ · https://blog.owlbear.rodeo/
- Alchemy — https://startplaying.games/blog/virtual-table-tops/the-new-players-guide-to-alchemy-rpg · https://Techraptor.net/tabletop/interviews/alchemy-rpg-vtts-and-focus-on-roleplaying
- Comparações e celular — https://www.czepeku.com/blog/choosing-your-ideal-virtual-tabletop · https://foundryvtt.com/packages/swipe-vtt · https://app.roll20.net/forum/permalink/12405851 · https://www.dndbeyond.com/forums/d-d-beyond-general/d-d-beyond-feedback/242285-availability-and-performance-issues-of-vtt-on?comment=5
