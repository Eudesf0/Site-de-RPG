# 🧀 A Toca do Queijo

**Desenvolvimento: estudo aplicado para a criação de RPG, utilizando aplicações e metodologias através de qualificação e leitura com a IA Claude Pro.**

*Mais que um site. Um refúgio para suas aventuras.*

Plataforma web de RPG de mesa construída passo a passo. Identidade visual em [`docs/marca/`](docs/marca/README.md). A primeira entrega é o **sistema de fichas**, com o esqueleto da 5ª edição (6 atributos, proficiência, perícias) e três temáticas prontas:

| Temática | Destaques |
|---|---|
| **Fantasia Clássica (5e)** | 18 perícias tradicionais, ataques, magias, equipamento |
| **Arquivo 1985** (investigação anos 80) | Perícias de época (Arquivos & Microfilme, Eletrônica & Rádio, Interrogatório, Contatos de Rua), Estresse, Quadro de Pistas |
| **Neon 2099** (cyberpunk) | Humanidade calculada pelos implantes, vício cibernético com CD de abstinência, módulo Netrunner (interface neural, integridade neural, programas, profundidade de mergulho) |

Recursos: criar / editar / duplicar / excluir fichas, salvamento automático, exportar e importar `.json`, imprimir, rolar 1d20 + bônus clicando na perícia, rolador livre (`2d6+3`) na bandeja da ficha.

## Rodar localmente

```bash
npm test      # testes das regras (Node 18+)
npm install   # uma vez: baixa React e Vite (só a Sala usa)
npm run dev   # servidor em http://localhost:5173 (site inteiro + Sala)
npm run build # monta a Sala em _build/ (o robô faz isso ao publicar)
```

## Publicação (GitHub Pages)

O workflow `.github/workflows/deploy.yml` roda os testes em todo push e publica o site quando há push na branch `main`.
Configuração única no GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Documentação de estudo

- [`docs/OBJETIVO-DO-PROJETO.md`](docs/OBJETIVO-DO-PROJETO.md) — para que o projeto existe, onde cada coisa é guardada (Supabase × R2) e o plano de clean code.
- [`docs/ESTUDO-APLICADO.md`](docs/ESTUDO-APLICADO.md) — diário: o que foi feito em cada etapa e o conceito estudado.
- [`docs/MELHORIAS.md`](docs/MELHORIAS.md) — lista de melhorias da ficha: feitas, próximas e futuras.
- [`docs/PLANO-VS-REALIDADE.md`](docs/PLANO-VS-REALIDADE.md) — o plano dos 13 blocos comparado com o que existe no código.
- Aba *Plano vs Realidade* da página Sobre (`sobre.html#plano`) — a mesma comparação, em versão visual.

## Licença e direitos

Código sob MIT. Mecânicas base da 5ª edição via SRD 5.1 (CC-BY-4.0, Wizards of the Coast). Projeto de fã sem afiliação. As regras de Humanidade, Vício e Netrunner do Neon 2099 são originais deste projeto.
