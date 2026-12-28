# reference/ — cópia congelada

Estes dois arquivos são **cópias** das ferramentas originais, guardadas apenas para
gerar os golden PNGs em `tests/golden/`. Não são o produto, não recebem manutenção e
**não devem ser editadas**.

| Arquivo | Original |
|---|---|
| `card.html` | `Cartão de texto · Hits Forró.html` |
| `seal.html` | `Gerador de selo — Hits Forró.html` |

O `card.html` é uma cópia byte a byte do original.

O `seal.html` tem **uma única linha** adicionada, imediatamente antes do fechamento
da IIFE, para que o teste consiga chamar o motor de fora:

```js
window.__ref = { draw: draw, size: size, layout: layout, state: st };
```

Se você for tentado a "consertar" alguma coisa aqui: não. Um golden que quebrou
significa que o port em `src/engine/` regrediu — conserte o port.

## Regenerar os goldens

```bash
npm run capture
```

Isso reescreve `tests/golden/*.png`, `tests/golden/cases.json` e os logos em
`tests/fixtures/`. Os PNGs são determinísticos para a mesma versão do Chromium.
Só rode este comando para **adicionar** casos, nunca para "atualizar" um golden
que passou a divergir.
