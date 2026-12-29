# Hits Forró Studio

App interno para gerar os PNGs de conteúdo da página **Hits Forró**: o cartão de
texto e o selo de perfil. Roda 100% no navegador, sem backend, e instala na tela
inicial do iPhone.

As decisões do projeto estão em [`ARQUITETURA.md`](./ARQUITETURA.md), a
especificação da fase 1 em [`SPEC-01-unificacao.md`](./SPEC-01-unificacao.md), a
refatoração visual em [`SPEC-02-refatoracao-visual.md`](./SPEC-02-refatoracao-visual.md), a
biblioteca de ideias em [`SPEC-03-biblioteca-de-ideias.md`](./SPEC-03-biblioteca-de-ideias.md) e
o design system aplicado em [`SPEC-04-aplicacao-design-system.md`](./SPEC-04-aplicacao-design-system.md).
As regras de trabalho estão em [`CLAUDE.md`](./CLAUDE.md).

O design system — tokens, componentes com CSS real e as telas — está em
[`design/design-system.html`](./design/design-system.html). Ele é a fonte da
verdade visual do app e **não** vai para o bundle.

## Rodar

```bash
npm install
npx playwright install chromium   # só na primeira vez, para os testes
npm run dev
```

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Type-check + build de produção |
| `npm run test` | Vitest (unidade: fórmulas, migração, pureza do engine) |
| `npm run test:visual` | Playwright + pixelmatch contra `tests/golden/` |
| `npm run capture` | Regenera os golden PNGs a partir de `reference/` |
| `npm run icons` | Regenera os ícones do PWA |

## O contrato

O PNG exportado não pode mudar. `tests/golden/` guarda 12 PNGs gerados a partir
das duas ferramentas originais congeladas em `reference/`, e o teste visual exige
diff de **zero pixels**.

Se o teste visual quebrar, o port regrediu: conserte `src/engine/`, nunca o
golden. `npm run capture` serve para **adicionar** casos, não para atualizar um
golden que passou a divergir.

## Estrutura

```
src/engine/     motor Canvas puro — congelado, não importa React
src/features/   estúdios (cartão, selo), marca, presets, ideias, ajustes
src/styles/     tokens, base, app e components — o CSS do design system
src/ui/         Button, Field, Switch, SegmentedControl, Slider, Chip, Sheet,
                Dialog, TabBar, TopBar, ActionBar, Toast, EmptyState, Icon
src/storage/    IndexedDB, migrações, sessão, backup
src/app/        entrada, rotas e casca
design/         design system (referência versionada, fora do bundle)
reference/      cópia congelada das ferramentas originais
tests/          goldens, harness do teste visual e testes
```

## Deploy

Estático na Vercel. `vercel.json` já traz o rewrite da SPA e os cabeçalhos de
cache. No iPhone: Safari → Compartilhar → “Adicionar à Tela de Início”.
