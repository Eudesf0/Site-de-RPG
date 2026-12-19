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

## ✅ Pronto na rodada 2 — Pacto da mesa e fichas (migração 005)

Decisões do DM MASTERS (19/12):
- **Mais de uma ficha:** quem libera é o mestre. O jogador **pede** (com um
  motivo) e o mestre **libera ou recusa**. O mestre também pode mudar o limite
  direto (− / +). Cada jogador começa com 1.
- **O mestre vê tudo** da ficha. O que ele pode **mudar** é combinado num
  **pacto**, escolhido na criação da campanha: vida (PV), equipamento e/ou
  atributos, mais "outros combinados" escritos.
- **Consentimento:** o jogador lê o pacto no convite e só entra se marcar
  "Li e concordo". Se o mestre mudar o pacto depois, a versão sobe e o jogador
  vê um aviso: **Concordo** ou **Não concordo — sair da campanha**. Até aceitar,
  o mestre só vê a ficha dele.

| Parte | Como ficou |
|---|---|
| Criar campanha | seção "🤝 Pacto da mesa" com as 3 permissões + combinados |
| Convite | o pacto aparece (pode / não pode / combinados) + caixa "Li e concordo" |
| Personagens (mestre) | pacto (ver, mudar, quantos aceitaram) · pedidos 🙋 · por jogador: "X de Y fichas" com − / +, fichas ⭐ em jogo e 🗃 na reserva, **📖 Ver ficha completa** (identidade, atributos, combate, recursos, perícias, ataques, equipamento, grimório, textos) com edição só do que o pacto deixa · 📜 histórico |
| Personagens (jogador) | meus personagens (⭐ em jogo / 🗃 reserva, "Pôr em jogo"), ver como o mestre vê, entregar/trocar, pedir mais uma ficha, o que o mestre mudou |
| Banco (005) | o **gatilho** confere cada edição do mestre: fora do pacto, recusa — mesmo pela API. Toda edição vira uma linha no histórico ("O mestre mudou Rita: PV 21/21→16/21; equipamento: 2→1 item(ns)") |
| Sincronia | corrigido: o aparelho do mestre baixava as fichas dos jogadores como se fossem dele |

Base para o futuro (o "roubo com a perícia de ladino"): o mestre já consegue
tirar um item da ficha do jogador quando o pacto permite. Falta o **momento**:
o jogador rola a perícia → o mestre abre a "janela de roubo" → mostra o que pode
ser levado → o item muda de ficha (e vice-versa com NPCs). Isso depende dos
NPCs com ficha (próximas rodadas).

## 🧭 Próxima rodada — Sessões e Diário (migração 006)

Decisões do DM MASTERS:
- **Mapa preso à sessão:** ao criar o mapa, o mestre escolhe a sessão. Se não
  escolher, vai para a sessão atual (ou a próxima). Dá para ligar o mesmo mapa a
  mais de uma sessão.
- **O diário é da CAMPANHA**, não só de mapa/PV/rolagem. Ele é repartido em abas:

```
📔 Diário da campanha
├─ 🛠 Criações do mestre      (NPCs, itens, mapas e cenários criados ou alterados)
└─ 📅 Sessões
   └─ Sessão 3 — "A ponte"   (preparo → ao vivo → encerrada + resumo)
      ├─ 🗺 Mapas             (quais foram usados, abriu/fechou)
      ├─ 🛠 Criações e alterações durante a sessão
      ├─ 🎭 Cenários e momentos (o mestre registra para os jogadores reverem depois)
      └─ 🎲 Rolagens          (as rolagens da sessão)
```

Rascunho das tabelas:

```
sessoes:        id, campanha_id, numero, titulo, estado ('preparo'|'ao_vivo'|'encerrada'),
                data_marcada, comecou_em, terminou_em, notas_do_mestre (só mestre), resumo (todos)
mapas_sessoes:  mapa_id, sessao_id                       (um mapa em várias sessões)
diario:         id, campanha_id, sessao_id (ou nulo = da campanha), aba
                ('criacoes'|'mapas'|'momentos'|'rolagens'), tipo, texto, dados jsonb,
                visivel_aos_jogadores, autor_id, criado_em
```

- O que já é anotado hoje (alterações de ficha, pedidos) passa a aparecer no
  diário, na sessão em que aconteceu.
- "Mestre abriu/fechou o mapa" deixa de ser só um aviso e fica guardado.

### ✅ Pronto na rodada 3 (migração 006)

Respostas do DM MASTERS (19/12) e como ficaram:

| Decisão | Como ficou |
|---|---|
| **Registro só com a sessão iniciada**; o preparo é à parte | Sessão nasce 🛠 *Em preparo* (o jogador nem vê; nada é registrado). **▶ Começar sessão** → 🔴 *Ao vivo*: daí em diante mapas abertos/fechados, mapas criados, alterações nas fichas, momentos e rolagens ficam guardados na sessão. **■ Encerrar** pede o resumo (o grupo vê). Só uma sessão ao vivo por campanha. |
| **Cenários e momentos anexados ao histórico** | Aba 🎭 da sessão: o mestre registra o momento e escolhe se os jogadores podem ver (dá para esconder/mostrar depois). |
| **Rolagens oficiais × não oficiais** | Botão 🎲 em todas as abas. **Quem rola é o banco** (não dá para inventar o resultado). Jogador com "📢 Para a mesa" = oficial: todos veem e entra na sessão. Desligado = só ele vê. |
| **Rolagens secretas do mestre** | O mestre sempre rola oficial; "🤫 Em segredo" fica no histórico, mas os jogadores só veem quando ele clica **Revelar**. |
| **Diário do personagem** (controle do jogador) | 📓 em cada personagem: pergunta uma vez "quer guardar suas rolagens aqui?"; anotações carimbadas com a sessão; **números do personagem** (rolagens, oficiais, média no d20, 20 e 1 naturais, maior total) — a base para a tabela e o ranking da campanha. O mestre lê; só o jogador escreve. As rolagens "só para mim" o mestre não vê. |
| **Mapa preso à sessão** | Ao criar o mapa, escolhe a sessão (padrão: a ao vivo, senão a próxima em preparo). No painel do mapa, "Sessões deste mapa" liga a outras. Abrir um mapa durante a sessão liga sozinho. |

Corrigido também: um mapa que carregava antes de a caixa ter tamanho ficava fora de enquadro.

### Perguntas para a próxima conversa
1. **Ranking:** que números importam para vocês? (mais 20 naturais, mais dano causado, mais
   sessões presentes, mais anotações…) — o diário já guarda a base.
2. **Rolagens da ficha** (a página da ficha) devem poder ir "para a mesa" também, com o mesmo
   botão 📢? (Hoje a mesa rola pela bandeja 🎲 da campanha.)
3. **NPCs:** é a próxima divisão vazia — começamos por ela (ficha resumida, esconder/revelar,
   itens que podem ser roubados)?
