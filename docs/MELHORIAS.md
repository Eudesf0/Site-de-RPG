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

## 🎨 Rodada 2 — Visual (próxima, a definir junto)

| # | Pedido | Ideias para discutir | Quando |
|---|---|---|---|
| 10 | Combate, vida e barras: “tá bonitinho, dá pra melhorar” | Escudo desenhado para a CA, coração/frasco para PV, barra segmentada, campo de dano/cura rápido (“−7”), testes contra a morte | Agora |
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
