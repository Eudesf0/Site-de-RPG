# Campanhas e Sala da Mesa — desenho para as próximas fases

> Estudo aplicado: este documento registra a **ideia do mestre/dono do projeto** e
> traduz cada parte em **dados** e **tecnologia**, separando o que já existe do que
> precisa de servidor.

## 1. O que já existe (Rodada 4)

| Peça | Onde | Como funciona |
|---|---|---|
| Camada base SRD 5.1 | `js/srd/` | Classes, equipamento, XP, espaços de magia. Ninguém edita. |
| Camada de temática | `js/temas/pacotes.js` | Fantasia, Noir anos 80 e Cyberpunk trocam **nomes e descrições**. A mecânica continua a do SRD. |
| Camada de campanha | `js/campanha.js` + `campanhas.html` | O mestre libera classes, renomeia classes/itens e cria itens próprios vinculados a um item base. |
| Resolução das camadas | `js/catalogo.js` | `resolverCatalogo({ pacoteId, campanha })`: função pura e testada. |
| Ficha ligada à campanha | `ficha.campanhaId`, `ficha.classeId` | A Guia de apoio usa o catálogo da campanha. |
| Distribuição | arquivo `.campanha.json` | O mestre exporta; o jogador importa. |

**Limite real:** tudo vive no navegador de cada pessoa (localStorage). Não há
login, nem “sala” compartilhada, nem sincronização.

## 2. A ideia da sala (o que foi pedido)

- Uma **sala** por campanha, onde os jogadores veem as informações do mundo e
  criam os personagens dentro das regras liberadas pelo mestre.
- **Momentos** (“quadrados de momentos”): o mestre abre e fecha trechos da
  campanha, por exemplo **Casa Abandonada**. Cada momento tem:
  - itens que podem ser descobertos, registrando **quem descobriu**;
  - batalhas e mini-eventos;
  - o histórico de rolagens daquele trecho, ligado automaticamente aos personagens.
- **Estatísticas de batalha**: maior dano numa sessão, quantas vezes alguém
  caiu ou morreu, dano total causado em inimigos…
- **Ficha livre** (sem campanha): continua com o histórico solto de rolagens,
  como hoje.

## 3. Modelo de dados proposto

```
CAMPANHA     (id, nome, pacote, mestre_id, overrides JSON, classes_liberadas, itens_custom JSON)
MEMBRO       (campanha_id, usuario_id, papel: mestre|jogador)
PERSONAGEM   (id, campanha_id NULL, dono_id, dados JSON)        ← a ficha de hoje
SESSAO       (id, campanha_id, numero, data)
MOMENTO      (id, campanha_id, sessao_id NULL, titulo, descricao, ordem,
              estado: rascunho|aberto|fechado, aberto_em, fechado_em)
ITEM_MOMENTO (id, momento_id, item_id/base_id, nome, oculto: bool,
              descoberto_por: personagem_id NULL, descoberto_em)
EVENTO       (id, campanha_id, momento_id NULL, personagem_id NULL, tipo, dados JSON, criado_em)
```

`EVENTO` é o **diário de tudo**: rolagem, dano causado, dano sofrido, cura,
queda a 0 PV, morte, item descoberto, magia conjurada. As estatísticas não são
salvas prontas: são **consultas** sobre os eventos.

```sql
-- Maior dano causado num momento
SELECT personagem_id, MAX((dados->>'valor')::int) AS maior_dano
FROM evento WHERE tipo = 'dano_causado' AND momento_id = $1
GROUP BY personagem_id;
```

### Preparação já possível sem servidor

A ficha pode passar a registrar as rolagens como **eventos** com o formato
acima (`tipo`, `dados`, `criado_em`, `momento_id: null`). Quando a sala existir,
basta enviar esses eventos ao banco, sem mudar a ficha.

## 4. Tecnologia necessária

| Necessidade | Opção recomendada | Por quê |
|---|---|---|
| Login | Supabase Auth (e-mail / Google) | Grátis para começar, sem servidor próprio |
| Banco | Supabase (PostgreSQL) | O modelo acima é relacional; JSON para a ficha |
| Tempo real (mestre abre o momento → todos veem) | Supabase Realtime | Assinatura por campanha |
| Regras de acesso | Row Level Security | Jogador só edita a própria ficha; só o mestre abre e fecha momentos |
| Mapa (tabletop) | Canvas/SVG no cliente + posições no banco | Fase própria, depois da sala |

O site continua no GitHub Pages; só os **dados** vão para o Supabase. A
`resolverCatalogo` roda igual no navegador e, se preciso, no servidor.

## 5. Ordem sugerida (por partes)

1. **Ficha + Guia** (agora): classes, equipamento, temáticas. ✅
2. **Eventos locais**: rolagens e dano viram eventos guardados na ficha (sem servidor).
3. **Login + campanha no banco**: o mestre cria e convida jogadores por link.
4. **Momentos**: o mestre abre e fecha; os eventos ganham `momento_id`.
5. **Itens descobertos** e **estatísticas** por momento, sessão e campanha.
6. **Mapa** (tabletop) ao lado da ficha recolhida.
7. **Celular**: a ficha ligada à sala mostra o momento atual no topo, a Guia vira
   uma folha que sobe de baixo e o histórico fica separado por momento.
