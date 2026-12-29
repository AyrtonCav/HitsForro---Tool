# SPEC-02 — Refatoração visual

**Status:** aberta — decisões visuais a cargo de quem executa
**Depende de:** `ARQUITETURA.md`, `SPEC-01` (concluída, diff zero)

> **Renumerado:** calendário passa a ser SPEC-03. Instalador de vídeo passa a ser SPEC-04.

---

## 1. Situação

A SPEC-01 foi cumprida: o motor é fiel ao original e o PNG não mudou. Junto com o
motor, veio a casca — e a casca é ruim. Isto não é bug de execução, é escopo que não
foi definido.

Este documento é deliberadamente **menos prescritivo** que a SPEC-01. Ele define o
problema, os limites e os critérios de aceite. Não define cor, tipografia, escala,
raio nem estrutura de componente — essas são decisões de design, e a expectativa é
que sejam tomadas com critério, não herdadas.

---

## 2. O que é inegociável

### 2.1 O motor não muda
- `src/engine/` não aparece no diff.
- `npm run test:visual` continua com **diff = 0 px** nos 12 casos.
- Nome, dimensões e conteúdo dos PNGs exportados não mudam.
- Se a interface precisar de um valor que o motor não expõe, **parar e perguntar** —
  não calcular no componente, não alterar o motor.

### 2.2 O que a interface precisa continuar fazendo
Todos os controles da SPEC-01 continuam existindo e funcionando: 2 versões do cartão,
10 ajustes finos com `min`/`max`/`step` reais, `Restaurar` que reaplica `DEF[versão]`,
3 temas do selo, palco 9:16 arrastável, presets, sessão restaurada, backup.

Nada de funcionalidade sai nesta spec. Se algo não couber no novo desenho, é sinal de
que o desenho está errado.

### 2.3 Plataforma
- iPhone Safari, iOS 16+, mobile-first. Desktop é secundário.
- Todo alvo de toque ≥ 44×44.
- `env(safe-area-inset-*)` respeitado.
- Modo escuro do sistema + alternância manual.
- `prefers-reduced-motion` desliga transições.
- Nenhum scroll horizontal entre 360px e 430px.

---

## 3. O que é livre

Cor, paleta, tipografia, escala, espaçamento, raio, sombra, estrutura de navegação,
linguagem dos componentes, densidade, modo padrão (claro ou escuro), uso ou não de
ícones.

**Diretriz, não regra:** o app produz cartões brancos com texto quase preto e um selo
azul. A interface não deve competir com isso. A prévia é a única coisa que merece peso
visual. Todo o resto existe para servir a ela.

---

## 4. Anti-padrões

Estes são os defeitos concretos de hoje. Reintroduzi-los é falhar, mesmo que o
resultado pareça "moderno".

| Defeito | Por que é problema |
|---|---|
| Painéis brancos arredondados empilhados | Lê como formulário genérico; cria hierarquia falsa |
| Rótulo de seção em CAIXA ALTA com `letter-spacing` | Recurso de template, não de design |
| Prévia pequena, limitada a `max-height: 26vh`, espremida entre barras fixas | O objeto do trabalho é a menor coisa da tela |
| Barra inferior fixa com seletor + botão | Rouba altura útil no celular |
| Azul em `accent-color` de slider | Cor vira decoração |
| Campos com caixa e borda em tudo | Ruído visual; some com a hierarquia |
| Dois conjuntos divergentes de variáveis de cor | Os dois estúdios parecem produtos diferentes |
| Mais de uma ação primária na mesma tela | Nenhuma se destaca |

Também evitar, por serem genéricos e não escolhidos: fundo creme com serifa e acento
terracota; preto com acento verde-ácido; o kit de cartões SaaS com o mesmo raio em tudo
e a mesma sombra suave; rótulo minúsculo em mono acima de cada seção; números
decorativos 01/02/03 fora de sequência real; seta "→" no fim de botão.

---

## 5. Ponto de partida

Em `design/referencias/direcoes.html` estão duas direções desenvolvidas e **não
aprovadas** — uma escura e instrumental, uma clara e editorial. Elas não são o alvo.
São o **piso**: representam o esforço mínimo aceitável, e existem para mostrar o tipo
de decisão que se espera (hierarquia invertida nos ajustes, prévia com marcas de corte
da margem de 36px, uma única cor saturada vinda do próprio PNG, campos sem caixa).

Se o resultado final for igual a uma delas, o trabalho foi burocrático. É esperado
superá-las.

---

## 6. Processo obrigatório

Não implementar a refatoração inteira de primeira. O caminho é:

**Passo 1 — Três direções, antes de qualquer código de produção.**
Criar uma rota `/lab` (fora do app, removível) que renderize **três direções
distintas** da mesma tela — o estúdio de cartão — cada uma em 390px de largura, com
conteúdo real do projeto ("A nova geração nunca vai entender a sensação de ouvir uma
música como essa.", "HITS FORRÓ", `@hitsforro`).

Distintas de verdade: se as três diferirem só na cor, não são três direções.

Para cada uma, uma frase explicando a intenção e o que ela prioriza. Nada de
adjetivos: o que a direção faz, não como ela "se sente".

**Passo 2 — Esperar a escolha.**
O dono do projeto escolhe uma, ou pede uma mistura. Não avançar sem essa resposta.

**Passo 3 — Implementar a escolhida nas duas telas.**
Cartão e selo, com todos os controles da SPEC-01. Ajustes e presets seguem a mesma
linguagem.

**Passo 4 — Autocrítica com captura.**
Rodar o app, capturar as telas com Playwright em 390×844, olhar as imagens e listar
por escrito o que está fraco. Corrigir. Repetir ao menos uma vez. A segunda rodada é
onde o desenho costuma melhorar de fato; não pular.

**Passo 5 — Limpeza.**
Remover `/lab` (ou deixá-la atrás de `import.meta.env.DEV`), apagar o CSS e os
componentes mortos.

---

## 7. Critérios de aceite

### Bloqueante
- [ ] `npm run test:visual` com diff = 0 px
- [ ] `git diff --stat` com **zero** alterações em `src/engine/`
- [ ] PNGs exportados idênticos em nome, dimensão e conteúdo
- [ ] Nenhuma funcionalidade da SPEC-01 perdida

### Verificáveis por inspeção
- [ ] Nenhum `text-transform: uppercase` no código
- [ ] Nenhum valor de cor literal fora do arquivo de tokens (`grep '#[0-9a-fA-F]'` limpo nos componentes)
- [ ] Nenhum painel de fundo branco arredondado envolvendo grupo de controles
- [ ] Exatamente uma ação primária por tela
- [ ] A prévia permanece visível enquanto os controles rolam
- [ ] A margem transparente do PNG é visível de algum modo na interface

### Verificáveis por uso, no iPhone
- [ ] Nenhum scroll horizontal de 360px a 430px
- [ ] Todo alvo de toque ≥ 44×44 (conferir segurando com o polegar, não no devtools)
- [ ] Teclado não esconde o campo em edição nem quebra o layout da prévia
- [ ] Modo escuro correto em ambos os sentidos de alternância
- [ ] Export 3× do cartão e 4× do selo concluem sem travar
- [ ] Instalado como PWA, abre em `standalone` com a cor de tema certa

### Subjetivo, decidido pelo dono
- [ ] O resultado é melhor que as referências de `design/referencias/`
- [ ] Não parece um template

---

## 8. Ordem de execução

1. `chore: tokens e base` — fundação de estilo. Nada visível muda ainda.
2. `feat(lab): três direções` — rota isolada, três telas. **Parar aqui.**
3. `feat: componentes` — a linguagem de UI escolhida, cada um inspecionável na `/lab`.
4. `feat: casca do cartão`
5. `feat: casca do selo`
6. `feat: navegação e ajustes`
7. `chore: limpeza`

Depois de cada passo: `npm run test:visual`. Os passos 4 e 5 são os únicos com risco
real de encostar no motor por descuido.

**Regra de parada:** se em qualquer momento for necessário alterar `src/engine/` para
a interface funcionar, o trabalho saiu do escopo. Parar e perguntar.
