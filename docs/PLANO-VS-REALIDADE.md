# Plano vs Realidade

Comparação entre o documento *“Arquitetura Geral e Trilha de Desenvolvimento da Plataforma de RPG”* e o código atual. Versão visual: aba Plano vs Realidade em `sobre.html`.

| Bloco | Tema | Status | Nota técnica |
|---|---|---|---|
| 0 | Fundamentos | ✅ Feito (JS, não TS) | `js/regras.js` + testes `node:test` |
| 1 | Primeira interface | ✅ Feito | Login/Dashboard ficaram de fora: login sem servidor seria falso |
| 2 | React | ⏳ Futuro | `ficha.js` já faz manualmente o ciclo do React |
| 3 | API REST | ⏳ Futuro | Pages não roda Node; precisa de outra hospedagem |
| 4 | PostgreSQL | 🟡 Parcial | localStorage com o mesmo formato JSON |
| 5 | Autenticação | ⏳ Futuro | Preferir serviço pronto (Supabase Auth) a JWT caseiro em produção |
| 6 | Núcleo RPG | 🟡 Parcial | Fichas com cálculo automático ✅; campanhas/NPCs dependem de back-end |
| 7 | Tempo real | ⏳ Futuro | WebSocket exige servidor sempre ligado |
| 8 | Tabuleiro 2D | ⏳ Futuro | Dá para fazer versão local antes do multiplayer |
| 9 | WebRTC | ⏳ Futuro | TURN custa banda; malha P2P não escala acima de ~4–6 com vídeo |
| 10 | Gravação | ⏳ Futuro | Falta no plano: consentimento (LGPD) |
| 11 | IA | ❗ Correção | Diarização é feita por modelos de áudio, não de linguagem; chave de API exige back-end |
| 12 | Deploy | ✅ Antecipado | Publicar desde o dia 1 (parte estática) |

## Ajustes sugeridos ao modelo de dados do plano
- Tabela **CAMPANHA_JOGADORES** (N:M) — o Bloco 6 fala em “incluir jogadores”, mas o modelo só tem `PERSONAGENS.campanha_id`.
- Campo **template_id** em PERSONAGENS — para as temáticas de ficha.
