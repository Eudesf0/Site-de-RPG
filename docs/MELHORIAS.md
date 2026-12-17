# Lista de Melhorias da Ficha

Etiquetas: **Agora** = só front-end, funciona no GitHub Pages · **Depois** = precisa de servidor/banco/login.
Cada item vira um commit comentado quando for feito.

## ✅ Rodada 1 — Usabilidade (feito)

| # | Pedido | O que foi feito |
|---|---|---|
| 1 | Rolar clicando no **nome** era pequeno, achatado e nada intuitivo (pior no celular) | Botão explícito com dado + bônus (`🎲 +5`) em cada perícia/resistência e “Rolar” em cada atributo. Área de toque ≥ 40 px. O nome deixou de ser “link”. |
| 2 | Resultado da rolagem não aparecia no celular (histórico fica lá embaixo) | Aviso flutuante com o total, destaque para crítico (20) e falha (1). |
| 3 | Dois quadradinhos “treinada / especializada” confusos | Um único botão por perícia que alterna **○ sem treino → ● Treinada → ★ Especialista**, com legenda visível e explicação no ⓘ. (Especialização existe na 5e — *Expertise* do Ladino e do Bardo.) |
| 4 | Explicar o que é cada atributo, perícia e campo | Botão **ⓘ** em atributos, perícias, campos, recursos, tabelas e textos. Funciona com toque (não depende de passar o mouse). Textos em `js/descricoes.js`, com variação por temática. Teste automático garante que nada fica sem explicação. |
| 5 | Caixas de identidade desalinhadas (rótulos longos quebrando linha) | Rótulos curtos de uma linha; o exemplo virou texto-guia dentro da caixa (“Detetive…”) e a explicação foi para o ⓘ. |
| 6 | Tabelas vazias: “Nada aqui ainda” colado no cabeçalho, sem separação | Estado vazio em caixa tracejada com frase própria (“Nenhuma pista anotada ainda.”) e botão “+ Adicionar pista”. Com itens: cabeçalho marcado, linhas zebradas, botão de adicionar embaixo. |
| 7 | Poder esconder seções / deixar a ficha mais “clean” (pensando no mapa de batalha) | Toda seção recolhe (▾) e mostra um resumo (“PV 8/10 · CA 14”, “3 pistas”). Botões **Recolher tudo** e **Compacto** (esconde notas, aproxima campos). A escolha fica salva. |
| 8 | Estresse começava cheio (6/6) | Agora começa em 0. |
| 9 | Barra do topo ocupava 3 linhas no celular | Uma linha rolável, não fica mais presa na tela no celular. |

## ✅ Rodada 3 — Recolher com sentido, vida, ataques e Grimório (feito)

| # | Ponto (quadrado) | O que foi feito |
|---|---|---|
| R3.1 | 🟥 Atributos: recolher escondia o que mais importa | Recolhido vira **6 caixinhas** (sigla, modificador, valor) + linha com Proficiência, Iniciativa e Percepção passiva. Sem rolar — para rolar, abre. |
| R3.2 | 🟩 Resistências: caixa grande e vazia ao recolher | Aberta: **caixas iguais às dos atributos** (bônus = botão de rolar, ○/● no canto). Recolhida: 6 caixinhas, as proficientes em destaque. |
| R3.3 | 🟦 Textos/ataques/equipamento: resumo grudado no título | Resumo de texto removido. Listas mostram só um **contador** (some quando vazio). Textos livres viraram **um caderno com abas** (Características, Personalidade, História) com caixa maior. |
| R3.4 | 🟦 Diferenciar ataque físico x mágico | **Estilo de combate** (Marcial / Mágico / Híbrido) + cada ataque é ⚔ físico ou ✦ mágico (cor e ícone). Botões **Acerto** e **Dano** em cada ataque. Ataque mágico sem bônus usa o ataque mágico calculado. |
| R3.5 | 🟦 Magias em cards, consultáveis com a ficha aberta | **Grimório** numa gaveta lateral: cards por magia (nível, escola com cor, tempo, alcance, componentes, duração, concentração/ritual, descrição), CD e ataque mágico automáticos, espaços de magia 1º–9º com bolinhas, Conjurar gasta o espaço, Descanso longo recupera, filtro por nível e busca. |
| R3.6 | 🩷 Combate: barra de vida “paia” | **Escudo** desenhado para a CA; barra de vida grossa com número dentro, cor muda (verde → amarelo → vermelho pulsando), PV temporários listrados em azul; campo **Dano/Cura** (dano gasta temporários primeiro). Recolhido: escudo + barra + deslocamento e dados de vida numa linha. |
| R3.7 | 🩷 Sanidade nos anos 80 | Barra de **Sanidade** (0–10) e Estresse virou **caixinhas** clicáveis. |
| R3.8 | 🟪 Nome e identidade | Nome sempre visível; “Detalhes” recolhe os campos e mostra **etiquetas** (Nível, classe, raça…). |

### Pendente desta rodada
- **Catálogo de magias do SRD 5.1** para buscar e adicionar ao grimório com 1 toque (licença CC-BY-4.0 permite; o *Livro do Jogador* em si é protegido e não pode ser embutido). Precisa traduzir/organizar ~300 magias — próxima rodada.
- Adaptar ataques e grimório (ex.: “programas” como cards) às temáticas Anos 80 e Cyberpunk, quando você definir.

## ✅ Rodada 4 — Guia de apoio, classes do SRD e campanhas do mestre (feito)

| # | Pedido | O que foi feito |
|---|---|---|
| R4.1 | Número da CA torto no escudo aberto | O campo numérico reservava espaço para as setinhas do navegador. Setinhas removidas e número centralizado no eixo do escudo. |
| R4.2 | Guia de apoio em tempo real na criação | Gaveta **📘 Guia** com abas Classe, Atributos, Resistências, Perícias, Nível & XP, Equipamento e Pessoal. Cada seção da ficha tem um botão 📘 que abre a aba certa. Tudo reage às escolhas (classe, nível, atributos). |
| R4.3 | Classes conforme as regras | As **12 classes do SRD 5.1**: dado de vida, atributos principais (★), resistências, proficiências, perícias para escolher, conjuração, evolução 1–20 e equipamento inicial com opções (a)/(b). “Aplicar à ficha” preenche resistências, dados de vida, PV e espaços de magia. |
| R4.4 | Magias só para quem conjura | A seção **Magias** aparece só para classes conjuradoras (ou sem classe ainda). Guerreiro, Bárbaro, Ladino e Monge não a veem. |
| R4.5 | Tabela de XP e proficiência | Aba Nível & XP: barra até o próximo nível, botão “Subir para o nível X”, tabela com o que a classe ganha em cada nível. |
| R4.6 | Equipamento ligado à classe | Escolhas (a)/(b) → inventário; armas viram ataques com acerto e dano calculados; armadura e escudo calculam a CA. |
| R4.7 | Camadas SRD → temática → campanha | `js/srd/` (base imutável) → `js/temas/pacotes.js` (anos 80 e cyberpunk renomeiam classes, itens e perícias) → campanha do mestre (renomear, liberar/bloquear classes, itens próprios vinculados a um item base). Função pura testada em `tests/catalogo.test.js`. |
| R4.8 | Mestre libera recursos para uma campanha | Página **Campanhas**: criar, escolher temática, liberar classes, renomear, itens próprios, exportar/importar, “Criar ficha nesta campanha”. |
| R4.9 | Atribuição CC-BY-4.0 | Texto de atribuição exigido no rodapé de todas as páginas e seção “Créditos e licenças” no Estudo Aplicado. |
| R4.10 | Ocultar o histórico de rolagens | Botão **Ocultar** na bandeja de rolagens (lembrado entre visitas). |

### Pendente desta rodada
- **Sala de campanha** (mundo, mapa, momentos, histórico por momento, estatísticas de batalha): precisa de servidor — ver `docs/CAMPANHAS.md`.
- Grimório nas outras temáticas (Rituais do Ocultista, Programas do Mergulhador de Rede).
- Classes e subclasses **próprias** do mestre (hoje: renomear e itens próprios; classe nova exige editor de evolução).
- Celular: revisão completa de textos pequenos e da ficha (rodada própria).

## 🎨 Rodada 2 — Visual (próxima, a definir junto)

| # | Pedido | Ideias para discutir | Quando |
|---|---|---|---|
| 10 | Combate, vida e barras | ✅ Feito na Rodada 3 (falta: testes contra a morte) | Agora |
| 11 | Ficha anos 80 noir: “dá pra pensar algo melhor” | Opções: (a) dossiê policial — pasta, carimbos, foto 3×4 presa por clipe, papel datilografado; (b) VHS/neon synthwave; (c) mistura: dossiê + etiquetas neon | Agora |
| 12 | Ficha fantasia mais bonita | Pergaminho com textura, molduras ornamentadas, iniciais capitulares, atributos em brasões, divisórias decorativas | Agora |
| 13 | Aplicar os mesmos cuidados nas 3 temáticas | Já vale para tudo da Rodada 1; a Rodada 2 cria a identidade de cada uma | Agora |

## 🗂️ Outros pontos já levantados

| # | Tema | Ideia | Quando |
|---|---|---|---|
| 14 | Imprimir | Layout A4 próprio, cara de ficha de papel | Agora |
| 15 | Exportar | PDF | Agora |
| 16 | Rolagens | Vantagem/desvantagem, rolar ataque e dano da tabela, histórico salvo | Agora |
| 17 | Salvamento | Backup de todas as fichas de uma vez, desfazer | Agora |
| 18 | Salvamento | Sincronizar entre aparelhos | Depois |
| 19 | Rolagens | Mestre e grupo veem as rolagens | Depois |
