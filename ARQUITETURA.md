# Hits Forró Studio — Arquitetura

> Documento de decisões travadas. Se algo aqui conflitar com uma instrução avulsa,
> **este arquivo vence** e a mudança precisa ser registrada aqui primeiro.

---

## 1. Contexto

Administrador único da página **Hits Forró** produz conteúdo por celular (iPhone, Safari).
Hoje existem duas ferramentas HTML soltas, cada uma um arquivo único com CSS/JS/logo inline:

| Ferramenta | Função | Saída |
|---|---|---|
| Gerador de selo | Pílula com logo + nome + @ + verificado, posicionável sobre um vídeo 1080×1920 | PNG transparente |
| Cartão de texto | Cartão branco com avatar + nome + verificado + texto, 2 layouts, 10 ajustes finos | PNG transparente |

O visual de ambas **já foi validado**. Este projeto unifica as duas num app só,
preserva a saída PNG pixel a pixel e adiciona funcionalidades de rotina editorial.

**Restrição central:** a saída PNG atual é o contrato. Nenhuma mudança de código
pode alterar pixels, proporções, quebras de linha ou nomes de arquivo.

---

## 2. Decisões travadas

| Decisão | Escolha | Motivo |
|---|---|---|
| Framework | **Vite + React + TypeScript** | App 100% client-side. Sem SSR, sem hidratação, sem `'use client'`. Menos superfície de erro |
| Estilo | Tailwind + componentes próprios | O design mobile-first já existe; é portar, não reinventar |
| Estado | Zustand | Config é objeto plano; sem necessidade de Redux/Context pesado |
| Persistência | **IndexedDB (`idb-keyval`)** + export/import JSON | Local-first, offline, custo zero, sem login |
| Backend | **Nenhum na v1** | Usuário único. YAGNI |
| Deploy | Vercel (estático) | Gratuito |
| Testes | Vitest (unidade) + Playwright (regressão visual) | Protege o contrato de pixels |
| PWA | `vite-plugin-pwa` | Instala na tela inicial do iPhone e roda offline |
| Idioma da UI | **pt-BR** | Uso pessoal |
| Fonte | **Fonte do sistema** (SF Pro no iPhone) | Preserva o visual validado. Ver §6 |

### Quando reavaliar

Só migrar para Next.js se aparecer **uma** destas necessidades:
- login / múltiplos usuários;
- sincronização entre aparelhos;
- chamadas a API externa com segredo (ex.: Instagram Graph API).

Nenhuma delas está no roadmap atual.

---

## 3. Estrutura de pastas

```
hits-forro-studio/
├── public/
│   └── brand/logo.png             ← logo oficial (sai do base64)
├── reference/                     ← CÓPIA CONGELADA das 2 ferramentas originais
│   ├── card.html
│   ├── seal.html
│   └── README.md                  ← explica que é só para gerar golden PNGs
├── src/
│   ├── engine/                    ← CONGELADO. Não importa React, nunca.
│   │   ├── shared/canvas.ts         rr, txt, drawLS, wrap, seg, wLS, imageHQ
│   │   ├── shared/text.ts           medição e quebra de linha
│   │   ├── card/
│   │   │   ├── constants.ts         VS, DEF (valores medidos no Figma)
│   │   │   ├── config.ts            CardConfig + derive()
│   │   │   └── draw.ts              drawCard(ctx, cfg, scale)
│   │   ├── seal/
│   │   │   ├── constants.ts         H, P, D, G, R, M0, THEMES
│   │   │   ├── config.ts            SealConfig + layout()
│   │   │   └── draw.ts              drawSeal(ctx, cfg, scale)
│   │   └── render.ts                renderToCanvas / renderToBlob
│   ├── features/
│   │   ├── card/                    CardStudio, CardForm, useCardConfig
│   │   ├── seal/                    SealStudio, SealForm, SealPreview
│   │   ├── brand/                   BrandProvider (nome, @, logo)
│   │   ├── presets/                 salvar/carregar/aplicar
│   │   └── calendar/                (fase 2)
│   ├── ui/                          Slider, Switch, SegmentedControl, Panel, Toast
│   ├── storage/                     db.ts, migrate.ts, backup.ts
│   └── app/                         App, rotas, layout
├── tests/
│   ├── golden/                      PNGs de referência versionados
│   └── visual.spec.ts               Playwright comparando engine × reference
└── CLAUDE.md
```

---

## 4. As quatro regras de ouro

1. **`engine/` não importa React.** Nenhum componente, nenhum hook, nenhum JSX.
   O motor recebe um `CanvasRenderingContext2D` e um objeto de config. Ponto.
2. **React não calcula pixel.** Se um componente precisa saber a largura do cartão,
   ele chama `measureCard(cfg)` do engine. Nunca reimplementa a conta.
3. **Um formato de config serve para tudo.** Save, preset, backup e URL de
   compartilhamento usam o mesmo objeto serializável. Sem formatos paralelos.
4. **Config = só o que muda o PNG.** Estado de prévia (posição do selo no palco,
   imagem de fundo de teste, zoom) fica **fora** do preset, em store separada.
   Isso mantém presets limpos e comparáveis.

---

## 5. Motor de renderização

### 5.1 Contrato

```ts
// engine/render.ts
export interface RenderResult { canvas: HTMLCanvasElement; width: number; height: number }

export function renderCard(cfg: CardConfig, scale: 1|2|3): RenderResult
export function renderSeal(cfg: SealConfig, scale: 1|2|4, logo: HTMLImageElement | null): RenderResult
export function measureCard(cfg: CardConfig): { w: number; h: number }
export function measureSeal(cfg: SealConfig, logo: HTMLImageElement | null): { w: number; h: number }
export function toBlob(res: RenderResult): Promise<Blob>
```

Regra: `renderToCanvas` cria um `<canvas>` novo, aplica `setTransform(scale, ...)` e
chama a função de desenho. **Idêntico** ao que os arquivos originais fazem hoje.

### 5.2 Código congelado — não reescrever

Estas funções devem ser **copiadas literalmente**, mantendo nomes, operadores e
ordem de operações. Não "melhorar", não simplificar, não tipar de forma que mude
comportamento:

- `rr()` — caminho de retângulo arredondado
- `wrap()` — quebra de linha por palavra, respeitando `\n`
- `drawLS()` — desenho com letter-spacing por grafema
- `wLS()` — medição de texto com letter-spacing
- `txt()` — posicionamento vertical por `fontBoundingBoxAscent/Descent`
  com fallback `?? fs*0.95` / `?? fs*0.24`
- `seg()` — segmentação por `Intl.Segmenter` com fallback `Array.from`
- `nameRow()` / `lines_()` — composição do nome e do texto
- `avatar()` — recorte arredondado + desenho da logo
- `hq()` (selo) — downscaling progressivo por metades até `px`, com cache
- `seal()` (selo) — estrela de 16 pontas, raio alternando `r` e `r*0.84`
- `layout()` (selo) — largura da pílula

Toda constante numérica (magic number) é **medida de design**. Nenhuma pode ser
arredondada, aproximada ou substituída por variável "mais legível" sem que o
golden test continue passando com diff zero.

### 5.3 Schema — Cartão

```ts
type CardVersion = 1 | 2;

interface CardConfig {
  version: CardVersion;
  // conteúdo
  text: string;
  name: string;
  user: string;          // usado só na v2
  // aparência
  rounded: boolean;      // "Cantos arredondados"  (rd)
  badge: boolean;        // "Selo de verificado"    (bd)
  shadow: boolean;       // "Sombra suave"          (sh)
  fullBleed: boolean;    // "Margem branca até a borda" (fb)
  // ajuste fino
  width: number;         // w  700–1080  px
  avatar: number;        // av  60–180   px
  nameFont: number;      // nf  24–60    px
  sideMargin: number;    // sm  0–200    px
  nameSpacing: number;   // ns  -2–6     %
  textFont: number;      // tf  28–72    px
  textSpacing: number;   // ls  -2–6     %
  lineHeight: number;    // lh  100–180  %
  vPadding: number;      // pv  0–40     px
  blockGap: number;      // gp  0–40     px  (v1 → rg, v2 → gap)
}
```

Derivados calculados pelo engine a cada render, **nunca salvos**:
`nl`, `bs`, `bg`, `avr`, `uf`, `ul`, `tlh`, `tl`, `pad`, `gap`, `rg`.
Fórmulas em `derive(cfg)` — tradução direta de `cur()` no arquivo original.

Base de design (`VS`) — copiar exatamente:

```ts
export const VS = {
  1: { w:1001, pad:[18,14,18,15], gap:15, av:142, avr:63, r:28, nf:41, nl:51,
       ns:0, bs:38, bg:12, rg:5, tf:45, tl:.03, tlh:53 },
  2: { w:968, pad:[15,22,15,22], gap:12, av:110, avr:55, r:28, ag:13, nf:34,
       nl:38, ns:.04, bs:33, bg:8, uf:32, ul:38, us:.03, tf:45, tl:.03, tlh:55 },
};
```

Padrões dos sliders (`DEF`) — copiar exatamente:

```ts
export const DEF = {
  1: { w:980, av:142, nf:43, tf:48, ls:3.5, pv:14, gp:5,  lh:117, ns:0,   sm:0 },
  2: { w:900, av:95,  nf:35, tf:47, ls:3.5, pv:8,  gp:10, lh:118, ns:1.5, sm:0 },
};
```

### 5.4 Schema — Selo

```ts
type SealTheme = 'claro' | 'escuro' | 'azul';

interface SealConfig {
  name: string;
  handle: string;
  verified: boolean;     // ver  — selo azul
  shadow: boolean;       // shd
  theme: SealTheme;
  alpha: number;         // 0.50–1.00
  width: number;         // w 160–700 — largura da pílula num vídeo de 1080
  quality: 1 | 2 | 4;    // q
  clip: boolean;         // recorte circular da logo
  logoAssetId: string | null;
}
```

Constantes — copiar exatamente:

```ts
const H = 64, P = 8, D = 48, G = 11, R = 9, M0 = 16;
const NF = '700 21px ' + FONT;
const HF = '400 14px ' + FONT;

const THEMES = {
  claro: { r:244, g:244, b:246, n:'#111216', h:'#6c6c74' },
  escuro:{ r:18,  g:18,  b:24,  n:'#ffffff', h:'#b4b4c0' },
  azul:  { r:10,  g:26,  b:130, n:'#ffffff', h:'#c6d0ff' },
};
```

Fórmulas de layout (absolutas, em unidades base — o `scale` é aplicado por fora):

```
tw = max(nameWidth + (verified ? 6 + 2R : 0), handleWidth)
w  = P + D + G + tw + 20
M  = shadow ? M0 : 0
```

### 5.5 Escala de export

- Cartão: `sc = quality` (1, 2, 3)
- Selo: `s = width * quality / layoutW`

Nomenclatura de arquivo **inalterada**:
- `cartao-hits-forro-v{1|2}.png`
- `selo-{slug-do-nome}-{largura}px.png`

---

## 6. Fontes, emojis e fidelidade por dispositivo

O código atual usa `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro", system-ui, "Helvetica Neue", Arial, sans-serif`.

Consequência: no **iPhone** resolve para SF Pro, que é a referência validada.
No desktop (Windows/Android/Chrome) resolve para outra fonte, e como o motor mede
texto para quebrar linha e posicionar o badge, **o PNG muda**.

Decisão: manter fonte do sistema como padrão (é o ambiente real de uso). O campo
`fonte: 'sistema' | 'inter'` existe no config interno para permitir travar em Inter
no futuro, **sem UI na v1**. Não implementar antes de ser necessário.

Emojis seguem a mesma lógica: o iPhone usa Apple Color Emoji. Em outro ambiente o
glifo muda de desenho e, às vezes, de largura.

**Implicação para os testes automáticos:** os golden PNGs são gerados em Chromium
(headless, Linux), onde a fonte é outra. Eles provam que o **port não alterou o
código**, não que o resultado é igual ao do iPhone. A verificação no iPhone é
etapa manual obrigatória antes de considerar a v1 pronta.

---

## 7. Persistência

IndexedDB via `idb-keyval`, três stores lógicas:

```ts
interface Brand {
  name: string;
  handle: string;
  logoAssetId: string | null;
}

interface Preset {
  id: string;
  kind: 'card' | 'seal';
  name: string;
  config: CardConfig | SealConfig;
  createdAt: string;   // ISO
}

interface Asset {
  id: string;
  name: string;
  blob: Blob;
  w: number;
  h: number;
}
```

Regras:
- Toda leitura/escrita passa por `storage/db.ts`. Componente nunca toca `idb-keyval` direto.
- Cada registro tem `schemaVersion`. `migrate.ts` roda na inicialização e é
  responsável por campos novos com default. Nunca quebrar backup antigo.
- `backup.ts` exporta/importa **tudo** em um `.json` (assets em base64).
  Botão "Baixar backup" e "Restaurar backup" na tela de ajustes.
- "Restaurar último estado": a última config de cada estúdio é salva automaticamente
  (debounce de 500 ms) numa store `session`.

---

## 8. Roadmap

### Fase 1 — Unificação (SPEC-01)
Dois estúdios no mesmo app, marca global, presets, restaurar sessão, PWA, export idêntico.

### Fase 2 — Biblioteca de ideias (SPEC-03)

O calendário editorial foi descartado: não há data de postagem. O que existe é um
acervo de ideias que podem ir ao ar mais de uma vez, com legenda base, link,
miniatura e histórico de usos (`uses` dentro da própria ideia). Ver
`SPEC-03-biblioteca-de-ideias.md`.

~~Calendário editorial~~ — mantido abaixo só como registro da decisão anterior:
Calendário mensal com entradas de postagem. Modelo previsto:

```ts
interface CalendarEntry {
  id: string;
  date: string;                                  // 'YYYY-MM-DD'
  title: string;
  notes: string;
  status: 'ideia' | 'roteiro' | 'pronto' | 'publicado';
  postType: 'reels' | 'feed' | 'carrossel' | 'story';
  cardPresetId?: string;
  sealPresetId?: string;
  exportIds?: string[];                          // PNGs gerados para essa entrada
}
```

Sem notificações na v1 (PWA no iOS só notifica instalado na tela inicial,
iOS 16.4+, e é frágil). Fica como ideia futura.

### Fase 3 — só se doer
Compor card + selo sobre o frame do vídeo exportando 1080×1920 pronto.
Histórico navegável de PNGs gerados. Índice A–Z de hashtags/legendas.

### Fora de escopo (decidido)
- Exportar pacote ZIP
- Banco de ganchos/frases
- Hashtags rotativas
- Multiusuário, login, sincronização

---

## 9. Deploy

1. Repositório no GitHub → import na Vercel.
2. Framework preset: **Vite**. Build: `npm run build`. Output: `dist`.
3. `vercel.json` com rewrite SPA (todas as rotas → `/index.html`).
4. PWA no iOS: sem prompt de instalação. Instrução na UI: Compartilhar → Adicionar
   à Tela de Início. Exige `apple-touch-icon` e `display: standalone` no manifest.

Nota: o plano Hobby da Vercel é para uso pessoal/não comercial. Uso interno de uma
página própria se encaixa; se virar infraestrutura comercial, o plano passa a ser Pro.

---

## 10. Riscos conhecidos

| Risco | Mitigação |
|---|---|
| Port alterar pixels | Golden PNGs capturados **antes** de qualquer mudança (SPEC-01 §2) |
| Fonte diferente no desktop | Documentado; campo interno preparado; verificação manual no iPhone |
| `fontBoundingBoxAscent` indisponível | Manter o fallback existente, não remover |
| Canvas muito grande em iPhone | Testar export 3× (cartão) e 4× (selo) num iPhone real |
| Perda de dados ao trocar de aparelho | Backup JSON + botão explícito |
| Logo base64 inflando o bundle | Migrar para `/public/brand/logo.png` |
