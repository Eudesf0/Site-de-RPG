# Diário de Estudo Aplicado

> Metodologia: **Necessidade → Estudo focado → Aplicação → Teste → Correção → Avanço.**
> Cada entrada corresponde a um ou mais commits. Leia junto com `git log`.

## Sessão 1 — Fundação + fichas + site no ar

### Necessidade
Ter um site de RPG online, com uma ficha de personagem estilo 5e editável, que permita criar novas fichas, e versões temáticas (anos 80 e cyberpunk).

### Decisões técnicas (e por quê)
| Decisão | Motivo |
|---|---|
| Site **estático** (HTML/CSS/JS) | O GitHub Pages é gratuito, mas só entrega arquivos — não roda servidor. |
| **JavaScript** em vez de TypeScript, por enquanto | Sem etapa de compilação: o navegador lê os arquivos direto. TS virá com a etapa de build. |
| **localStorage** em vez de banco | Não há servidor. O formato do dado imita a tabela `PERSONAGENS` do plano para facilitar a migração. |
| Ficha gerada a partir de **templates (dados)** | Uma tela, N temáticas. Criar temática nova não exige mexer na tela. |
| Regras em **funções puras** + testes | Dá para provar no terminal que a conta está certa (Bloco 0). |
| **GitHub Actions** testa antes de publicar | Código com teste quebrado não vai para o ar. |

### Conceitos estudados
1. **Funções puras e testes** (`js/regras.js`, `tests/regras.test.js`) — `modificador(15) === 2`.
2. **Módulos ES** (`import`/`export`) — por isso o site precisa de um servidor local (`npm run dev`), e não abre por `file://`.
3. **Estado → Renderização → Evento → Estado** (`js/ficha.js`) — o ciclo que o React automatiza.
4. **Delegação de eventos** — um único `addEventListener` no formulário trata centenas de campos (`data-campo="atributos.for"`).
5. **Debounce** — salvar 400 ms depois que a pessoa para de digitar, em vez de a cada tecla.
6. **Variáveis CSS** — três temas visuais trocando só `--fundo`, `--primaria`, etc.
7. **CI/CD** — `deploy.yml`: testar em todo push, publicar só da `main`.

### Regras originais criadas (Neon 2099)
- **Humanidade** = 100 − soma do custo dos implantes. Faixas: ≥70 Estável · 40–69 Dissociação · 20–39 Crise · <20 Ciberpsicose.
- **Vício cibernético** (0–5): CD de abstinência = 10 + 2 × nível (salvaguarda de CON).
- **Integridade Neural máx.** = 6 + 2 × mod INT + nível.
- **Slots de programa** = 2 + rating da interface neural.
- **ICE a vencer** = 12 + camada de mergulho.

### Exercícios sugeridos para fixar
- [ ] Adicionar o campo **Inspiração** (checkbox) na temática Fantasia. Dica: `identidade` ou `recursos` em `templates.js`.
- [ ] Criar uma 4ª temática (ex.: faroeste) copiando um bloco de `templates.js`.
- [ ] Escrever um teste para `passiva()` em `tests/regras.test.js`.
- [ ] Mudar a cor primária do tema cyberpunk em `css/style.css`.

## Próximas sessões (sugestão)
1. **TypeScript + Vite** (fecha a pendência do Bloco 0).
2. **Mapa local em Canvas** (Bloco 8 sem multiplayer — funciona no Pages).
3. **Supabase** (banco + login prontos) para sincronizar fichas entre aparelhos — Blocos 4 e 5.
