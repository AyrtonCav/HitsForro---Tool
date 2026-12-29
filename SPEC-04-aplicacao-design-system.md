# SPEC-04 — Aplicar o design system ao projeto

**Status:** pronta para execução
**Depende de:** `SPEC-01` (motores), `SPEC-02` (casca existente), `SPEC-03` (biblioteca)
**Fonte da verdade:** `design/design-system.html`

> **Mudança de regime.** A SPEC-02 era aberta de propósito: não havia direção visual.
> Agora há. **Este documento é prescritivo** — não é hora de explorar direção, é hora
> de seguir a que foi desenhada.
>
> **Renumerado:** instalador de vídeo passa a ser SPEC-05.

---

## 1. Objetivo

O design system está aprovado e completo: tokens, componentes com CSS real, estados,
padrões e as telas. O trabalho agora é fazer o app existente usar **exatamente** essa
linguagem, sem quebrar o motor nem perder funcionalidade.

Não há explorar, propor ou reinterpretar. Há portar.

---

## 2. A fonte da verdade

O arquivo `hits-forro-design-system.html` entra no repositório como
**`design/design-system.html`**.

- Ele **não é código de produção**. Não é importado pelo app, não vai para o bundle.
- É referência versionada e consultável.
- Contém CSS real, não descrição. **O CSS dele é o valor exato a ser usado** — não
  arredondar, não aproximar, não "melhorar" cores ou medidas.

### 2.1 O que ignorar dentro do arquivo

O documento tem **dois conjuntos de tokens**, e confundi-los é o erro mais provável
desta implementação:

| Família | Para que serve | Usar? |
|---|---|---|
| `--page`, `--page-2`, `--panel*`, `--p-ink`, `--p-ink2`, `--p-ink3` | Vestem **a página de documentação** (o site que exibe o DS) | **Não** |
| `--paper`, `--surface*`, `--line*`, `--ink*`, `--muted`, `--brand*`, `--danger*`, `--success`, `--warn`, `--check*`, `--switch-off`, `--blue`, `--shadow-*`, `--font`, `--mono` | Vestem **o app** (os frames de celular) | **Sim** |

Só a segunda família vira `src/styles/tokens.css`.

Também ignorar: todo o CSS das seções 2, 3, 4, 5, 6 na parte que estiliza o documento
(`.wrap`, `.site`, `.kicker`, `.tok-card`, `.comp`, `.sw-item`, `.typey`, `.mini-table`,
`.section-head`, `.index`), e todo o `<script>` do documento (é só demonstração
interativa).

---

## 3. Tokens a portar

`src/styles/tokens.css` — copiar literalmente:

```css
:root{
  --paper:#131010;
  --surface:#1C1817;
  --surface-2:#181413;
  --surface-3:#241F1D;
  --line:#2E2927;
  --line-strong:#7A6C63;
  --ink:#F4EDE7;
  --ink2:#B8ADA5;
  --ink3:#93877F;
  --muted:#6E625B;
  --brand:#E8835A;
  --brand-soft:#2A1B14;
  --brand-ink:#131010;
  --danger:#F2867C;
  --danger-ink:#131010;
  --danger-soft:#2C1817;
  --success:#5FC79B;
  --warn:#E9C46A;
  --check:#211C1A;
  --check-2:#191514;
  --switch-off:#3B3331;
  --blue:#0095F6;

  --shadow-float:0 2px 8px rgba(0,0,0,.55), 0 16px 40px -12px rgba(0,0,0,.75);
  --shadow-sheet:0 -1px 0 rgba(255,255,255,.05), 0 -24px 64px rgba(0,0,0,.7);
  --shadow-dialog:0 0 0 1px rgba(255,255,255,.06), 0 24px 64px rgba(0,0,0,.8);

  --font:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,sans-serif;
  --mono:ui-monospace,"SF Mono",SFMono-Regular,Menlo,Consolas,monospace;
}
```

**`--blue` é exceção.** `#0095F6` não é cor de interface: é a cor do selo de verificado
dentro do PNG. Na interface ela só pode aparecer onde estiver desenhando o próprio
cartão ou selo.

**O contraste foi medido par a par no escuro.** Não alterar nenhum token de cor. Se
algo parecer com contraste insuficiente, o problema está no uso, não na paleta.

---

## 4. Como portar

**Não traduzir para Tailwind.** O DS é CSS final. Reescrever em classes utilitárias
introduz desvio silencioso e é trabalho sem retorno.

Estrutura:

```
src/styles/
  tokens.css      §3 — literal
  base.css        reset, body, ::selection — do DS
  app.css         estrutura: .app, .topbar, .scroll, .tabbar, .actionbar, .group,
                  .sheet, .backdrop, .field, .switch-row, .collapse, .linkrow,
                  .action-row, .banner, .docked
  components.css  .btn, .input, .switch, .segmented, .slider-row, .chip, .list,
                  .item, .thumb, .usage, .quick, .sechead, .toast, .empty
```

O Tailwind pode continuar instalado, mas **nenhum componente novo usa utilitário para
o que já existe em `components.css`**.

Importar em `src/main.tsx` nesta ordem: `tokens → base → app → components`.

### 4.1 Ajustes obrigatórios ao portar

Quatro coisas do DS são de mockup e precisam de tradução para o app real:

1. **Áreas seguras.** `.statusbar{height:44px}` e `.tabbar{padding-bottom:30px}` são
   medidas de moldura de celular. No app:
   - topo: `padding-top: env(safe-area-inset-top)`, sem barra de status falsa
     (o iPhone desenha a dele)
   - base: `padding-bottom: env(safe-area-inset-bottom)`
   - o `.app` deixa de ser `position:absolute;inset:0` e passa a
     `height:100dvh` (não `100vh` — a barra do Safari muda de altura)

2. **`.docked`** (prévia que ancora no topo ao rolar) usa `height` animado no mockup.
   No app, usar `env()` somado e `position:sticky`.

3. **Slider.** O preenchimento do trilho depende de `--pct`, que no documento é
   calculado por JS. No React: `style={{ '--pct': `${(v-min)/(max-min)*100}%` }}` em
   cada `input[type=range]`. Sem isso, todo slider aparece meio preenchido.

4. **`prefers-reduced-motion`.** O DS não traz essa regra; adicionar em `base.css`
   desligando as transições. É requisito da plataforma.

---

## 5. Mapa de componentes

Cada componente do DS substitui um do projeto. Nomes à esquerda são os do documento.

| DS | Vira | Observação |
|---|---|---|
| `.btn.primary` | `Button variant="primary"` | uma única por tela |
| `.btn.secondary` | `Button variant="secondary"` | |
| `.btn.destructive` | `Button variant="destructive"` | exclusão |
| `.btn.ghost` / `.iconbtn` | `Button variant="ghost"` | |
| `.input` / `.input.multiline` | `Field`, `TextField` | |
| `.flabel` / `.hint` / `.err-msg` | partes do `Field` | |
| `.switch` / `.switch-row` | `Switch` | `role="switch"` + `aria-checked` |
| `.segmented` | `SegmentedControl` | `aria-pressed` |
| `.slider-row` | `Slider` | inclui `--pct`, ver §4.1 |
| `.chip` / `.chip.static` | `Chip` | |
| `.list` / `.item` / `.thumb` / `.usage` / `.quick` | `IdeaListItem` | |
| `.sechead` | `SectionHead` | |
| `.actionbar` / `.btn-primary` / `.quality` | `ActionBar` | |
| `.sheet` / `.backdrop` / `.sheet-body` | `Sheet` | |
| `.toast` | `Toast` | |
| `.empty` | `EmptyState` | |
| `.banner` | `Banner` | backup velho, avisos |
| `.collapse` | `Collapse` | ajuste fino |
| `.linkrow` / `.action-row` | `LinkRow`, `ActionRow` | |
| `.tabbar` / `.tab` | `TabBar` | 3 abas: Cartão, Selo, Acervo |
| `.card-mock`, `.pill` | **não portar** | são desenhos do resultado, não UI |

Componentes da SPEC-02 que não existem no DS (PreviewStage, PrimaryBar) são
**substituídos** pelos equivalentes acima, não mantidos em paralelo.

---

## 6. Telas

O DS desenha 9 telas e 10 estados. Elas são o alvo, tela por tela:

| Tela | Estado no projeto | Ação |
|---|---|---|
| Cartão | existe (SPEC-02) | reestilizar |
| Selo | existe (SPEC-02) | reestilizar |
| Acervo | depende da SPEC-03 | reestilizar **ou** construir já neste desenho |
| Ideia | depende da SPEC-03 | idem |
| Ajustes | existe | reestilizar |
| Nova ideia, Registrar uso, Salvar preset, Seletor de qualidade, Excluir | folhas/diálogo | construir neste desenho |

### 6.1 O que muda em relação ao que existe

- **Tema claro sai.** O DS é escuro por decisão. Remover a alternância de tema do app
  e a linha "Tema" dos Ajustes. Nenhum `prefers-color-scheme` no código.
- **Navegação vira tab bar inferior** com três abas. A SPEC-02 usava segmented no topo.
- **A prévia ancora no topo ao rolar** (`.docked`), em vez de ser sempre sticky com
  altura fixa. Seguir o comportamento do documento.
- **Ajuste fino nasce colapsado**, com o contador de valores alterados (`.collapse`).

---

## 7. O que não muda

- `src/engine/` — intocado, zero no diff
- `npm run test:visual` — diff = 0 px
- Nome, dimensão e conteúdo dos PNGs exportados
- Toda funcionalidade: 2 versões do cartão, 10 ajustes com faixas reais, `Restaurar`,
  3 temas do selo, palco 9:16 arrastável, presets, sessão, backup

---

## 8. Sequenciamento

**Fase A — fundação e casca (não depende da biblioteca)**
1. `chore: design system no repo` — `design/design-system.html` versionado;
   `tokens.css`, `base.css`, aplicados. Nada visível muda ainda.
2. `feat: componentes base` — Button, Field, Switch, SegmentedControl, Slider, Chip,
   SectionHead, Toast, EmptyState, Sheet.
3. `feat: shell` — TabBar, TopBar, Scroll, ActionBar, SafeArea.
4. `feat: estúdio do cartão` — reestilizar.
5. `feat: estúdio do selo` — reestilizar.
6. `feat: ajustes` — reestilizar, sem a linha de tema.

**Fase B — biblioteca**
7. SPEC-03 (modelo e storage) se ainda não existir.
8. Acervo, Ideia, Nova ideia, Registrar uso — já no desenho final.

Fazer a Fase A primeiro mesmo que a Fase B esteja pendente: o app fica usável e você
valida a linguagem no celular antes de construir telas novas em cima dela.

Depois de **cada** passo: `npm run test:visual`.

---

## 9. Critérios de aceite

### Não-regressão
- [ ] `npm run test:visual` com diff = 0 px
- [ ] `src/engine/` sem nenhuma alteração
- [ ] Export idêntico em nome, dimensão e conteúdo

### Fidelidade ao DS
- [ ] Nenhum valor de cor literal em componente — só token
- [ ] Nenhum token de cor alterado em relação ao DS
- [ ] `--ink`, `--brand` etc. sem duplicação sob outro nome
- [ ] `--blue` aparece apenas no conteúdo do cartão/selo, nunca em UI
- [ ] Nenhum `prefers-color-scheme` no código
- [ ] Nenhum utilitário Tailwind onde existe classe em `components.css`

### Comportamento
- [ ] Prévia ancora no topo ao rolar os ajustes
- [ ] Ajuste fino nasce colapsado e mostra o contador de alterados
- [ ] Trilho do slider preenche corretamente em todos os valores (testar min, meio, max)
- [ ] Todo slider respeita `min`/`max`/`step` originais
- [ ] Estado desabilitado de "Margem branca lateral" quando "Margem até a borda" liga
- [ ] Folhas modais sobem com backdrop e fecham por arraste/backdrop

### iPhone
- [ ] Área segura respeitada em cima e embaixo, com e sem a barra do Safari
- [ ] Nenhum scroll horizontal de 360 a 430 px
- [ ] Alvos de toque ≥ 44×44
- [ ] Teclado aberto não esconde campo nem quebra a prévia
- [ ] Export 3×/4× sem travar
- [ ] `prefers-reduced-motion` desliga transições

---

## 10. Riscos desta etapa

| Risco | Mitigação |
|---|---|
| Confundir os dois conjuntos de tokens | §2.1 é explícita: só `--paper`, `--surface*`, `--ink*`, `--brand*` |
| Traduzir o CSS para Tailwind | §4 proíbe; usar as classes do DS |
| Copiar medidas de moldura (44px de status, 30px de base) | §4.1 manda trocar por `env(safe-area-inset-*)` |
| Reescrever o motor para "caber" no novo layout | Regra de parada: se precisar tocar em `src/engine/`, parar e perguntar |
| Reintroduzir tema claro por reflexo | §6.1: escuro apenas |
| Manter componentes da SPEC-02 em paralelo | §5: substituir, não acumular |

---

## 11. Regra de parada

Se em qualquer momento for necessário alterar `src/engine/` para a interface
funcionar, o trabalho saiu do escopo. **Parar e perguntar.**

Se o design system não cobrir alguma situação real do app (um estado que não foi
desenhado), **não improvisar**: descrever a lacuna e perguntar. O DS cobre 20
componentes e 10 estados, mas a implementação vai encontrar casos de borda.
