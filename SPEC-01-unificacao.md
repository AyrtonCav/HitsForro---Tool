# SPEC-01 — Unificação dos dois geradores

**Status:** pronta para execução
**Depende de:** `ARQUITETURA.md`
**Objetivo:** um app único, com os dois estúdios, marca global, presets, sessão
restaurada e PWA — com o PNG exportado **bit a bit igual** ao das ferramentas atuais.

---

## 1. Escopo

### Entra
- Projeto Vite + React + TS novo, mobile-first, pt-BR.
- Motor dos dois geradores portado para `src/engine/` como módulos puros.
- Estúdio do cartão (v1 e v2, 10 ajustes finos) e estúdio do selo (3 temas, palco 9:16).
- Marca global (nome, @, logo) preenchida uma vez e compartilhada.
- Presets salvos, restaurar último estado, backup/restauração JSON.
- PWA instalável.
- PDF/PNG export preservado, incluindo nomes de arquivo.

### Não entra
- Calendário editorial (SPEC-02).
- Qualquer backend, login, sync.
- Mudança de layout, cor, tipografia ou espaçamento da UI existente.
- Novas opções de estilo no PNG.

---

## 2. Etapa 0 — Congelar a referência (OBRIGATÓRIA, ANTES DE QUALQUER REFATORAÇÃO)

Esta etapa vem primeiro. Se o código começar a ser reescrito antes dela, o contrato
de pixels fica sem prova e a regressão é indetectável.

### 2.1 Copiar os originais

```
reference/card.html   ← cópia de "Cartão de texto · Hits Forró.html"
reference/seal.html   ← cópia de "Gerador de selo — Hits Forró.html"
```

Não editar o código de desenho. Única alteração permitida no `seal.html`: expor o
motor no escopo global para o teste poder chamá-lo. Adicionar **uma linha** antes do
fechamento da IIFE (imediatamente antes de `})();`):

```js
window.__ref = { draw: draw, size: size, layout: layout, state: st };
```

Nada mais muda. O `card.html` não precisa de patch: `draw()` e `cv` já são acessíveis
no escopo global da página.

### 2.2 Gerar os golden PNGs

Criar `tools/capture-reference.mjs`, rodando com Playwright (Chromium headless),
com `deviceScaleFactor: 1` e viewport fixo. Para cada caso da matriz:

1. abrir `reference/card.html` (ou `seal.html`);
2. aplicar a config preenchendo os inputs / chamando o estado;
3. renderizar no tamanho real de export;
4. salvar o PNG em `tests/golden/`.

**Cartão** — avaliar no contexto da página:

```js
await page.evaluate(() => { draw(); return cv.toDataURL('image/png'); });
```

**Selo** — reproduzir o caminho de export exato:

```js
await page.evaluate(() => {
  const z = window.__ref.size(), st = window.__ref.state;
  const s = st.w * st.q / z.L.w;
  const c = document.createElement('canvas');
  c.width = Math.round(z.w * s);
  c.height = Math.round(z.h * s);
  window.__ref.draw(c.getContext('2d'), s);
  return c.toDataURL('image/png');
});
```

### 2.3 Matriz mínima (12 imagens)

| # | Ferramenta | Configuração |
|---|---|---|
| 1 | Cartão v1 | padrão, texto curto |
| 2 | Cartão v1 | texto **longo** (força 4+ linhas e quebra de linha) |
| 3 | Cartão v1 | `badge` desligado |
| 4 | Cartão v1 | `shadow` + `rounded` desligados |
| 5 | Cartão v2 | padrão com `user` preenchido |
| 6 | Cartão v2 | `user` vazio (nome sobe) |
| 7 | Cartão v2 | texto com emoji + acentuação (`🥹🎵 ção ãõ`) |
| 8 | Cartão v2 | `fullBleed` ligado (margem 0) |
| 9 | Selo | tema claro, `verified` + `shadow` ligados, q=4 |
| 10 | Selo | tema escuro, `alpha` = 0.50 |
| 11 | Selo | tema azul, `verified` desligado |
| 12 | Selo | tema claro, `shadow` desligado (`M` = 0, muda a caixa) |

Fixe `q` em cada caso (o padrão do selo é 4) e registre a config exata em
`tests/golden/cases.json` para que o teste do port use os mesmos valores.

### 2.4 Teste de regressão do port

`tests/visual.spec.ts` deve, para cada caso:

1. montar a `CardConfig` / `SealConfig` equivalente;
2. chamar `renderCard` / `renderSeal` do engine;
3. comparar com o golden via `pixelmatch`, **diff máximo = 0 pixels**;
4. em caso de falha, salvar `actual`, `expected` e `diff` em `tests/golden/out/`
   para inspeção visual.

Se algum caso não fechar em diff zero, o port está errado — **corrigir o port, nunca
o golden**.

> Emojis e fonte diferem do iPhone porque o Chromium do teste roda em outro ambiente.
> Isso é esperado e não invalida o teste: nesta etapa ele prova fidelidade do código,
> não paridade com o aparelho.

---

## 3. Estrutura mínima entregável

Ver `ARQUITETURA.md` §3. Nesta fase existem obrigatoriamente:

```
src/engine/shared/{canvas,text}.ts
src/engine/card/{constants,config,draw}.ts
src/engine/seal/{constants,config,draw}.ts
src/engine/render.ts
src/features/card/CardStudio.tsx
src/features/seal/{SealStudio,SealPreview}.tsx
src/features/brand/BrandProvider.tsx
src/features/presets/{PresetsPanel,usePresets}.ts
src/storage/{db,migrate,backup,session}.ts
src/ui/{Slider,Switch,SegmentedControl,Panel,Toast,Button}.tsx
src/app/{App,routes}.tsx
```

O motor não tem import de `react`, `zustand`, `tailwind` nem de nada em `src/ui`.

---

## 4. UI — regras de porte

O layout atual é a referência. Portar, não redesenhar.

**Cartão:** cabeçalho fixo com seletor de versão + prévia em xadrez + dimensão em px;
grupos "Conteúdo" / "Aparência" / "Ajuste fino"; barra inferior fixa com seletor de
qualidade e botão "Salvar PNG". `prefers-color-scheme` respeitado, incluindo
`data-theme` manual.

**Selo:** grade de duas colunas a partir de 300px; coluna 1 com prévia ampliada,
nome, @, estilo, troca de logo, transparência, verificado, sombra, largura, qualidade
e botão de export; coluna 2 com o palco 9:16 arrastável (pointer events, `touch-action:
none`, limites 0–1).

Os 10 sliders de ajuste fino devem ser **gerados a partir de uma spec**, não escritos
um a um:

```ts
const CARD_SLIDERS = [
  { id: 'width',       label: 'Largura do cartão',            min: 700, max: 1080, step: 1,   unit: 'px' },
  { id: 'avatar',      label: 'Tamanho da logo',              min: 60,  max: 180,  step: 1,   unit: 'px' },
  { id: 'nameFont',    label: 'Fonte do nome',                min: 24,  max: 60,   step: 1,   unit: 'px' },
  { id: 'sideMargin',  label: 'Margem branca lateral',        min: 0,   max: 200,  step: 1,   unit: 'px' },
  { id: 'nameSpacing', label: 'Espaço entre letras do nome',  min: -2,  max: 6,    step: 0.5, unit: '%'  },
  { id: 'textFont',    label: 'Fonte do texto',               min: 28,  max: 72,   step: 1,   unit: 'px' },
  { id: 'textSpacing', label: 'Espaço entre letras do texto', min: -2,  max: 6,    step: 0.5, unit: '%'  },
  { id: 'lineHeight',  label: 'Altura da linha do texto',     min: 100, max: 180,  step: 1,   unit: '%'  },
  { id: 'vPadding',    label: 'Margem superior e inferior',   min: 0,   max: 40,   step: 1,   unit: 'px' },
  { id: 'blockGap',    label: 'Espaço entre perfil e texto',  min: 0,   max: 40,   step: 1,   unit: 'px' },
];
```

Cada slider tem botão `−`/`+` de passo, e o grupo tem "Restaurar padrão" que reaplica
`DEF[version]`. Trocar de versão recalcula os sliders com `DEF` (comportamento atual).

---

## 5. Marca, presets e sessão

**Marca** — nome, @ e logo salvos uma vez. Os dois estúdios leem daqui. Na primeira
execução, "Hits Forró" / `@hitsforro` / `public/brand/logo.png`.

**Presets** — "Salvar como preset" pede um nome e grava `{kind, name, config}`.
A lista mostra por tipo, com aplicar e excluir. Aplicar troca a config inteira do
estúdio, com aviso se houver alterações não salvas em preset.

**Sessão** — autosave da config ativa de cada estúdio (debounce 500 ms). Ao abrir,
restaura. Botão "Resetar estúdio" volta ao `DEF`.

**Backup** — exporta tudo em JSON (com blobs de asset em base64); importar substitui
ou mescla (perguntar qual).

---

## 6. Critérios de aceite

Todos verificáveis. A v1 só é "pronta" quando todos passarem.

### Fidelidade (bloqueante)
- [ ] `tests/visual.spec.ts` passa com **diff = 0 px** nos 12 casos da matriz.
- [ ] Nome de arquivo exportado idêntico ao original em ambos os geradores.
- [ ] Dimensões em px do PNG idênticas em todos os `q` (1×/2×/3× no cartão, 1×/2×/4× no selo).
- [ ] Troca de versão do cartão (1↔2) reaplica exatamente os `DEF` originais.

### Funcional
- [ ] Todo controle atualiza a prévia em tempo real.
- [ ] "Salvar PNG" no iPhone: baixa o arquivo **ou** abre o compartilhamento;
      se nenhum dos dois for possível, mostra a imagem com instrução de segurar para salvar.
- [ ] "Margem branca até a borda do vídeo" desabilita o slider de margem lateral,
      como no original.
- [ ] Arrastar o selo no palco limita a posição a 0–1 em x e y.
- [ ] Preset salvo sobrevive a reload e a fechar o app.
- [ ] Último estado restaurado ao abrir.
- [ ] Backup exportado pode ser restaurado em outra instalação e reproduz o mesmo PNG.
- [ ] Presets não guardam estado de prévia (posição do selo, fundo de teste).

### Plataforma
- [ ] Funciona no Safari do iPhone (iOS 16+) sem scroll horizontal.
- [ ] Instalável na tela inicial, abre em `standalone`, tema escuro correto.
- [ ] Export 3× (cartão) e 4× (selo) conclui sem estourar memória em iPhone real.
- [ ] Deploy na Vercel: rotas diretas funcionam após reload (rewrite SPA).

### Qualidade de código
- [ ] Nenhum arquivo em `src/engine/` importa de `src/features`, `src/ui` ou `react`.
- [ ] Nenhum componente reimplementa cálculo de layout; tudo vem de `measure*/render*`.
- [ ] `npm run build` sem erro e sem aviso de bundle acima de 500 kB.

---

## 7. Ordem de execução sugerida

Executar em commits separados — cada um verificável sozinho.

1. **`chore: referência congelada`** — criar `reference/`, patch de 1 linha no seal,
   `tools/capture-reference.mjs`, gerar os 12 golden PNGs, commitar.
2. **`feat: engine do cartão`** — port do motor + teste visual dos casos 1–8.
3. **`feat: engine do selo`** — port do motor + teste visual dos casos 9–12.
4. **`feat: estúdio do cartão`** — UI, sliders gerados por spec, export.
5. **`feat: estúdio do selo`** — UI, palco arrastável, export.
6. **`feat: marca e presets`** — store, IndexedDB, painel de presets.
7. **`feat: sessão e backup`** — autosave, reset, export/import JSON.
8. **`chore: vercel + pwa`** — `vercel.json`, manifest, ícones, rewrite.

Passos 2 e 3 não podem avançar sem o passo 1.

---

## 8. Fora de escopo, mas preparado

O motor expõe `measureCard` / `measureSeal` desde o início. É o que permite, na fase 3,
compor cartão + selo sobre o frame do vídeo sem reescrever nada do desenho.

O campo `SealConfig.width` já é "largura no vídeo de 1080" — ou seja, o cálculo de
posicionamento em pixel real de vídeo já está resolvido no motor, só não tem UI de
composição ainda.
