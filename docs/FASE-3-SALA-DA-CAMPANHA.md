# Fase 3 — A sala da campanha organizada em divisões

> Proposta para discutir. A parte "✅ pronto" já está na branch e **não precisa
> de SQL novo**. A parte "🧭 proposta" precisa de uma migração 005 e só será
> feita depois da nossa conversa.

## O que o pedido trouxe

1. O jogador entrega a ficha para o mestre **ver o personagem e todas as
   mudanças**, de forma resumida (preparo antes da campanha).
2. O mestre precisa organizar: fichas dos jogadores, NPCs, cenário, itens,
   histórico do que aconteceu e **sessões separadas** (hoje o mapa é um cenário
   só, sem "intervalo" entre sessões).
3. A sala precisa de **divisões** para tudo isso.
4. Quando não há mapa, o jogador vê o estado: *abriu*, *fechou*, *preparando*.

## ✅ Pronto (na branch, sem SQL novo)

| Divisão | O que faz hoje |
|---|---|
| 💬 Sala | conversa (como antes) |
| 🗺 Mesa | mapa; agora mostra ao jogador "o mestre está preparando o mapa…", e avisos "abriu o mapa X" / "fechou o mapa" |
| 🧙 Personagens | **mestre:** cartões de todos os personagens entregues, atualizam sozinhos a cada 15 s (PV, CA, atributos, "mudou há N min"); mostra quem ainda não entregou. **jogador:** vê o próprio cartão "do jeito que o mestre vê" e entrega a ficha ali mesmo |
| 📅 Sessões | "em construção": mostra o que vai ter |
| 👹 NPCs | "em construção": mostra o que vai ter |
| 📖 Regras e itens | regras da mesa (como antes) |

Como funciona por baixo, sem mudar o banco:
- a ficha entregue já fica na nuvem; o mestre já podia ler (regra de RLS
  `compartilha_campanha`). A divisão Personagens só passou a ler e mostrar.
- "preparando" usa o canal de *broadcast* que a Mesa já tinha: o mestre manda
  um sinal a cada 10 s enquanto está na Mesa sem mapa aberto; se o sinal parar
  por 25 s, o aviso some sozinho.
- os avisos "abriu/fechou" são calculados no navegador do jogador quando o
  mapa ativo muda. **Não ficam guardados** (para guardar, precisa da 005).

No celular as abas viram uma grade 3×2 (botões grandes).

## 🧭 Proposta para a migração 005

### Sessões (o "intervalo" entre os encontros)

```
sessoes: id, campanha_id, numero, titulo, estado ('preparo'|'ao_vivo'|'encerrada'),
         data_marcada, comecou_em, terminou_em, notas_do_mestre (só mestre),
         resumo (todos veem)
```
- Ciclo: **Preparo** (mestre monta mapas, NPCs, notas) → **Ao vivo** (botão
  "Começar sessão") → **Encerrada** (mestre escreve o resumo = interlúdio).
- Mapas passam a pertencer a uma sessão (ou ficam na "biblioteca" da campanha
  para reusar). Isso resolve o "um cenário só".
- Linha do tempo: lista de sessões passadas com resumo, mapas usados e eventos.

### Diário (histórico de acontecimentos)

```
eventos: id, campanha_id, sessao_id, tipo, texto, dados jsonb, criado_em
```
- Automático: "mestre abriu o mapa X", "Rita caiu para 0 PV", "sessão começou".
- Manual: o mestre anota "o grupo encontrou a espada".
- Isso torna os avisos da Mesa permanentes.

### NPCs e itens

```
npcs:  id, campanha_id, nome, papel, notas, ficha jsonb (resumida), visivel_aos_jogadores
itens: id, campanha_id, nome, descricao, com_quem (personagem/npc/ninguém), visivel
```
- O mestre cria escondido e **revela** quando quiser (como "Mostrar imagem").
- Mais tarde viram tokens na Mesa (fase 3.2).

### Fichas em tempo real
- Hoje: atualiza a cada 15 s. Com a 005 dá para pôr `fichas` no realtime e
  ficar instantâneo — custo baixo no plano grátis.

## Perguntas para a gente decidir

1. **Mais de uma ficha por jogador:** hoje é **um personagem por jogador por
   campanha**. Quer permitir reserva/backup (ex.: personagem morreu)? Sugestão:
   1 "ativo" + outros "na reserva", o mestre vê os dois.
2. **O que o mestre vê da ficha:** hoje é resumido (nome, classe, nível, PV, CA,
   atributos). Quer incluir perícias, magias, inventário? Ou um botão "ver ficha
   completa" só de leitura?
3. **Notas do mestre por personagem** (ex.: "segredo do passado da Rita") — só
   o mestre vê. Vale?
4. **Sessões:** o mapa fica preso a uma sessão, ou numa biblioteca que qualquer
   sessão usa? (Sugestão: biblioteca + "mapas desta sessão".)
5. **Diário automático:** o que deve entrar sozinho? (mapas, início/fim de
   sessão, PV a zero, rolagens críticas…)
6. Ordem: **Sessões + Diário** primeiro, depois **NPCs/itens**, depois tokens?
