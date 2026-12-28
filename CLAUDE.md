# CLAUDE.md — Hits Forró Studio

App interno de um único administrador para gerar PNGs de conteúdo de Instagram.
Ler também: `ARQUITETURA.md` (decisões travadas) e `SPEC-01-unificacao.md`.

---

## O contrato mais importante

**O PNG exportado não pode mudar.** O visual das duas ferramentas originais já foi
validado pelo dono do projeto e é o produto. Qualquer alteração que mude pixels,
proporções, quebra de linha, espaçamento ou nome de arquivo é um bug, mesmo que
pareça uma melhoria.

Antes de propor qualquer refatoração no motor de desenho, verifique se
`npm run test:visual` continua passando com diff zero.

---

## Regras invioláveis

1. **`src/engine/` não importa React.** Sem `react`, `zustand`, Tailwind ou
   qualquer coisa de `src/ui`, `src/features`, `src/app`. O motor recebe um
   `CanvasRenderingContext2D` e um objeto de config. Só isso.
2. **Nunca reimplemente cálculo de layout em componente.** Largura, altura, posição
   e quebra de linha vêm de `measureCard`, `measureSeal`, `renderCard` ou
   `renderSeal`. Se falta um valor, adicione ao engine.
3. **Não "melhore" as funções congeladas.** `rr`, `wrap`, `drawLS`, `wLS`, `txt`,
   `seg`, `nameRow`, `lines_`, `avatar`, `hq`, `seal`, `layout` devem permanecer
   equivalentes ao original, incluindo fallbacks (`?? fs*0.95`) e ordem de operações.
   Magic numbers são medidas de design: não arredonde, não aproxime, não transforme
   em variável "mais legível".
4. **Config é serializável e contém só o que muda o PNG.** Estado de prévia
   (posição do selo no palco, imagem de fundo, zoom) fica em store separada e nunca
   entra em preset.
5. **IndexedDB só é acessado via `src/storage/`.** Nenhum componente importa
   `idb-keyval` direto.
6. **UI em pt-BR.**

---

## Comandos

```bash
npm run dev          # Vite
npm run build        # build de produção
npm run test         # Vitest (unidade)
npm run test:visual  # Playwright + pixelmatch contra tests/golden/
npm run capture      # regenera golden PNGs a partir de reference/*.html
```

`npm run capture` só deve ser executado para **adicionar** casos — nunca para
"atualizar" um golden que quebrou. Golden que quebrou significa que o port regrediu.

---

## Referência congelada

`reference/card.html` e `reference/seal.html` são cópias dos originais, mantidas
apenas para gerar os golden PNGs. **Não são o produto e não devem ser editadas**
(única exceção já aplicada: uma linha `window.__ref = ...` no seal, para o teste
poder chamar o motor).

Nunca copie código novo de `reference/` para `src/` sem rodar `npm run test:visual`
depois.

---

## Estrutura

```
src/engine/     motor Canvas puro — congelado
src/features/   estúdios (card, seal), marca, presets, calendário
src/ui/         Slider, Switch, SegmentedControl, Panel, Button, Toast
src/storage/    IndexedDB, migrações, backup
src/app/        rotas e layout
```

---

## Stack

Vite + React + TypeScript + Tailwind + Zustand + `idb-keyval` + `vite-plugin-pwa`.
Sem backend. Deploy estático na Vercel.

---

## Contexto do usuário

- Um único administrador, usa no **iPhone (Safari)**. Mobile-first é o alvo real,
  desktop é secundário.
- Exporta **ou** o cartão **ou** o selo, um por vez. Não existe fluxo de pacote.
- Não são necessários, nesta fase: ZIP, banco de frases, hashtags rotativas,
  multiusuário, login.

---

## Antes de dizer que terminou

- [ ] `npm run build` limpo
- [ ] `npm run test:visual` com diff zero
- [ ] Nenhum import de React dentro de `src/engine/`
- [ ] Funciona no Safari do iPhone (quando o passo envolver UI ou canvas)
