# Fase 2 — Perfis, Mesa do Mestre e histórico com sentido

> Estudo aplicado: antes de programar, fixamos o **vocabulário** e **onde os
> dados moram**. Um nome errado aqui vira bagunça no banco depois.

## 1. Vocabulário (para não confundir campanha com sessão)

| Termo | O que é | Exemplo | Pertence a |
|---|---|---|---|
| **Campanha** | A história inteira, com mundo, regras liberadas e jogadores | “Arquivo Augusta” | — |
| **Sessão** | Um capítulo: uma noite de jogo. Uma campanha tem 1, 10, 50 sessões | “Sessão 3 — 12/12” | Campanha |
| **Cenário** | Um lugar ou situação **preparado** pelo mestre, com itens e encontros. Pode ser visitado em mais de uma sessão | “Casa Abandonada” | Campanha |
| **Momento** | Quando o mestre **abre** um cenário dentro de uma sessão e depois **fecha** | “Casa Abandonada, aberta às 21h10 na Sessão 3” | Sessão + Cenário |
| **Encontro** | Uma batalha ou desafio dentro de um cenário | “Os cães no porão” | Cenário |
| **Evento** | Cada coisa registrada: rolagem, dano, cura, queda, morte, item achado | “Elara causou 14 de dano (combate)” | Momento (ou ficha livre) |

Regra de ouro: **o cenário é preparado uma vez; o momento acontece na sessão**.
Assim, voltar à Casa Abandonada na Sessão 5 gera um **novo momento**, e o
histórico da Sessão 3 continua separado.

## 2. Histórico com contexto (o que hoje falta)

Hoje a rolagem diz só “d20+5 = 17”. Cada **evento** passa a carregar:

```js
{
  tipo: 'rolagem' | 'dano_causado' | 'dano_sofrido' | 'cura' | 'queda' | 'morte' | 'item_achado' | 'nota',
  contexto: 'combate' | 'investigacao' | 'social' | 'exploracao' | 'descanso',
  rotulo: 'Ataque — Espada longa',
  valor: 17,
  detalhe: { expressao: '1d20+5', dados: [12] },
  personagemId, campanhaId, sessaoId, momentoId, encontroId,   // null numa ficha livre
  alvo: 'Cão do porão',                                         // opcional
  criadoEm: '2026-12-17T21:14:00Z'
}
```

- O **contexto** segue o momento: se o mestre abriu um encontro, as rolagens
  são “combate”; numa conversa, “social”. O jogador pode trocar.
- As **estatísticas** (maior dano, quedas, mortes, dano total) não são
  guardadas prontas: são calculadas a partir dos eventos.
- **Ficha livre** (sem campanha): os eventos ficam só na ficha, sem momento.

## 3. Onde guardar (a decisão que destrava tudo)

GitHub Pages só serve arquivos; não guarda dados de ninguém. Para perfis,
campanha compartilhada e histórico, precisamos de um **backend**:

| Opção | Prós | Contras |
|---|---|---|
| **Supabase** (recomendado) | PostgreSQL de verdade (o modelo relacional do plano), login pronto, tempo real, regras de acesso por linha (RLS), plano gratuito | Conta e projeto criados pelo dono; chave pública no site (isso é normal e seguro com RLS) |
| Firebase | Login e tempo real fáceis | Banco de documentos: consultas de estatística ficam mais difíceis |
| Servidor próprio (Node + Postgres) | Controle total | Hospedagem paga, manutenção, segurança por nossa conta |

O site continua no GitHub Pages; só os **dados** vão para o Supabase.

## 4. Perfis e papéis

- **Conta** (pessoa): e-mail/Google, apelido, avatar.
- **Papel é por campanha**, não global: a mesma pessoa é **mestre** numa e
  **jogadora** em outra. Tabela `membro (campanha_id, usuario_id, papel)`.
- Papéis: `mestre` (edita tudo da campanha, abre e fecha momentos),
  `jogador` (edita só as próprias fichas, vê o que o mestre revelou),
  `espectador` (só vê).
- Entrada na campanha por **link de convite**.

## 5. Mapa de batalha (tabletop)

- Grade quadrada (1,5 m por quadrado), imagem de fundo enviada pelo mestre.
- **Tokens** ligados às fichas (PV e condições aparecem no token) e aos inimigos
  do encontro.
- **Iniciativa**: ordem de turnos e destaque de quem age.
- **Névoa de guerra**: o mestre revela áreas.
- Cada ação no mapa gera **eventos** (seção 2), já ligados ao momento.
- Tecnologia: Canvas com Konva ou PixiJS; posições sincronizadas pelo tempo real.
- Ordem: só depois de perfis e momentos, porque o mapa depende dos dois.

## 6. React — o que muda (e o que não muda)

- React **não deixa o site bonito sozinho**. O visual vem do design (temas,
  componentes, animações). React ajuda a **organizar telas muito interativas**:
  a Mesa do Mestre, o mapa e as atualizações em tempo real.
- Plano: **Vite + React** dentro do mesmo repositório, com uma etapa de build no
  GitHub Actions. As regras (`regras.js`, `catalogo.js`, `js/srd/`) são
  reaproveitadas sem mudança, porque são funções puras.
- Primeiro em React: **Mesa do Mestre**. A ficha migra depois, tela por tela.

## 7. Sistema — pendências levantadas

- **Antecedentes**: o SRD 5.1 libera só **um** (Acólito). O plano é incluí-lo e
  permitir que o mestre crie antecedentes próprios na camada de campanha
  (perícias, ferramentas, idiomas, equipamento, característica).
- **Raças** (SRD: 9) com bônus de atributo, deslocamento e traços.
- **Alinhar anos 80 e cyberpunk** ao que a fantasia ganhou: classe e
  equipamento na guia, ataques ⚔/✦, Rituais e Programas no lugar do Grimório.

## 8. Ordem proposta

| Etapa | Precisa de servidor? | Entrega |
|---|---|---|
| A. Eventos com contexto na ficha (local) | Não | Histórico diz “combate/investigação/social”; estatísticas da ficha |
| B. Supabase + login + perfis ✅ código pronto | Sim | Conta, apelido, minhas fichas na nuvem |
| C. Campanha online + convite + papéis | Sim | Mestre e jogadores na mesma campanha |
| D. Sessões, cenários e momentos (Mesa do Mestre, em React) | Sim | Mestre abre e fecha momentos; eventos ligados |
| E. Itens descobertos e estatísticas | Sim | “Quem achou”, maior dano, mortes por sessão |
| F. Mapa de batalha + iniciativa | Sim | Tokens ligados às fichas, eventos automáticos |

## 9. Etapa B — como ficou

- Projeto Supabase criado pelo dono do projeto (região us-east-1, plano Free).
- `supabase/migrations/001_perfis_e_fichas.sql`: tabelas `perfis` e `fichas`, RLS
  (cada pessoa só vê e edita o que é seu) e o gatilho que cria o perfil no cadastro.
  É rodado à mão no **SQL Editor** do Supabase.
- `js/nuvem.js`: cliente do Supabase, login por link mágico, perfil e fichas.
  A URL e a *publishable key* ficam no código; são públicas por design.
- `js/sincronia.js` + `js/mesclagem.js`: local-first. A ficha continua no
  navegador; logado, ela sobe para a nuvem 2 s depois da última alteração e,
  ao abrir o site, as versões mais novas descem. Exclusões também sincronizam.
- `conta.html`: entrar, apelido, sincronizar e sair. O ☁ no menu mostra o estado.
- Limitação conhecida: a mesma ficha editada ao mesmo tempo em dois aparelhos
  fica com a alteração mais recente ("last write wins").
