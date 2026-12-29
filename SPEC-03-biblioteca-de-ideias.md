# SPEC-03 — Biblioteca de ideias

**Status:** pronta para execução
**Depende de:** `ARQUITETURA.md`, `SPEC-02` (concluída)

> Calendário editorial **descartado**. Não há data de postagem. O que existe é um
> acervo de ideias que podem ir ao ar mais de uma vez.
> Renumerado: instalador de vídeo continua SPEC-04.

---

## 1. A dor

Hoje a ideia de conteúdo mora em dois lugares que não se conversam:

- **Posts salvos no Instagram** — o vídeo, para editar depois. Um lugar onde nada é
  pesquisável e nada diz se já foi usado.
- **Conversa consigo mesmo no WhatsApp** — o texto base da legenda. Rola para fora do
  alcance e não tem relação nenhuma com o vídeo salvo.

Algumas ideias são só vídeo (formato lyrics, sem texto). Outras são só texto. E uma
parte importante do trabalho é **reaproveitar** ideia já publicada — o que hoje é
lembrança, não consulta.

O que o app resolve: um lugar único para a ideia, com a legenda base, o link do vídeo,
a miniatura e o **histórico de quantas vezes e quando foi ao ar**.

---

## 2. Modelo de dados

```ts
interface Idea {
  id: string;
  caption: string;              // base da legenda. Pode ser vazia (ideia só de vídeo)
  sourceUrl: string | null;     // link do post/vídeo original. Pode ser nulo
  thumbId: string | null;       // miniatura; pode ser nula
  format: Format | null;        // sem formato definido é válido
  state: 'acervo' | 'editando'; // estado de trabalho, manual
  createdAt: string;            // ISO
  uses: Use[];                  // histórico, do mais recente para o mais antigo
}

interface Use {
  id: string;
  date: string;                 // 'YYYY-MM-DD'
  postUrl: string | null;       // link do que foi publicado
  captionUsed: string | null;   // se a legenda mudou nesta publicação
  note: string;
}

type Format = 'lyrics' | 'corte' | 'trend' | 'outro';
```

### 2.1 Regras do modelo

**Uma ideia precisa de pelo menos um de `caption` ou `sourceUrl`.** Ideia sem nada é
lixo acidental; sem essa regra o acervo enche de entradas vazias.

**"Publicada" não é um estado guardado — é derivado.** `uses.length > 0` significa que
já foi ao ar. Guardar isso como campo criaria duas verdades que divergem na primeira
vez que um uso for apagado.

**`state` é só de trabalho**, não de publicação: `acervo` (nada acontecendo) ou
`editando` (estou com isso agora). Não existe "publicada" aqui.

**`uses` fica dentro da ideia.** Não é uma store separada: toda consulta que interessa
é "esta ideia e seu histórico". Uma store paralela só adicionaria junção.

**`caption` é a base canônica e nunca é sobrescrita por uma reutilização.** Ao
publicar de novo, se a legenda mudou, a versão daquela publicação vai em
`captionUsed` — a base permanece intacta, senão a ideia perde o valor de reuso. É
exatamente por isso que esse campo existe.

**`format` usa opções fixas, não tags livres.** Digitar tag no celular não acontece;
tocar num chip acontece. Se um formato novo aparecer, adiciona-se um chip.

---

## 3. Armazenamento

Seguindo a decisão de guardar **link e miniatura**, não arquivo de vídeo.

- `thumbId` aponta para a store de assets já existente (`Asset`).
- Ao escolher a miniatura da galeria: **redimensionar para 400px de largura** e
  recomprimir antes de gravar. Sem isso, uma foto de 12 MP vira 4 MB dentro do
  IndexedDB e o backup fica inviável. Alvo esperado: 20–40 KB por miniatura.
- Limite de segurança: se o total de assets passar de ~80 MB, avisar na tela de
  ajustes. Não bloquear, só avisar.
- O backup JSON existente passa a incluir as miniaturas em base64. Verificar que o
  ciclo exportar → limpar → importar preserva as imagens.
- `schemaVersion` novo, com migração que cria `ideas: []` para bases antigas.

**Risco conhecido e aceito:** o Safari pode limpar o IndexedDB sob pressão de espaço.
Por isso o botão de backup deixa de ser opcional — a tela de ajustes deve mostrar a
data do último backup e sugerir quando estiver velho.

---

## 4. Telas

Duas: **acervo** (lista) e **ideia** (detalhe/edição). Seguem a linguagem visual
definida na SPEC-02 — não introduzir componente novo de outra família.

### 4.1 Acervo

Nav nova ao lado de Cartão e Selo.

Topo: contagem com o número que importa — quantas nunca foram usadas.

Filtros: `Nunca usadas` (padrão), `Todas`, `Usadas`, `Em edição`. Busca por texto da
legenda.

Cada item da lista comunica, sem abrir:

- miniatura (ou um espaço reservado neutro, quando não houver)
- as duas primeiras linhas da legenda — ou, se não houver legenda, o domínio do link
- o chip de formato, quando houver
- o estado de uso: `nunca usada` ou `2× · última 12 mar`
- ação rápida de um toque: **registrar uso hoje**

Ordenação do filtro padrão: mais antiga primeiro. O backlog existe para ser esvaziado
de trás para frente.

### 4.2 Ideia

- miniatura grande (ou o espaço reservado), com opção de trocar/remover
- legenda base, editável, expandindo com o conteúdo
- link de origem, tocável para abrir no Instagram
- formato, como chips
- `state`, como alternador simples
- histórico de usos, do mais recente para o mais antigo, cada um com data, link e nota
- **Abrir no estúdio de cartão** — leva a legenda base para o campo de texto do cartão
- Registrar uso — abre um formulário curto: data (padrão hoje), link, legenda usada
  (opcional), nota
- Excluir ideia, com confirmação que menciona quantos usos serão perdidos

### 4.3 Captura

O caminho precisa ser curto, porque é o que decide se o acervo vai ser usado.

Um botão só: **Nova ideia**. Formulário mínimo com legenda, link e miniatura. Colar
um link de Instagram no campo de link e o form continua funcionando. Salvar com apenas
um dos dois preenchidos é válido.

Não tentar buscar título, miniatura ou metadados da URL automaticamente: o Instagram
bloqueia requisição de navegador, e uma tentativa que falha em silêncio é pior que não
tentar. Miniatura é escolhida da galeria, manualmente.

---

## 5. Fora de escopo

- Datas futuras, agenda, calendário, notificação
- Arquivo de vídeo no app
- Tags livres
- Busca por imagem, OCR, transcrição
- Importar o histórico do WhatsApp
- Métricas de alcance por publicação

---

## 6. Critérios de aceite

### Dados
- [ ] Criar ideia só com legenda; só com link; com os dois
- [ ] Salvar ideia sem legenda e sem link é bloqueado, com mensagem clara
- [ ] Registrar uso atualiza o rótulo da lista e a ordenação, sem recarregar
- [ ] Reutilizar uma ideia **não** altera `caption`; se informada, a versão daquela
      publicação fica em `captionUsed`
- [ ] Excluir uma ideia remove seus usos e sua miniatura órfã
- [ ] Filtro "nunca usadas" mostra exatamente `uses.length === 0`
- [ ] "Em edição" é independente de já ter sido publicada (uma ideia pode estar em
      edição para a terceira publicação)

### Armazenamento
- [ ] Miniatura de 12 MP é gravada com ≤ 400px de largura e ≤ 60 KB
- [ ] Backup exportado e restaurado em instalação limpa traz ideias, usos e miniaturas
- [ ] Base antiga (sem a store de ideias) migra sem erro e sem perder presets
- [ ] Ajustes mostra a data do último backup

### Integração
- [ ] "Abrir no estúdio de cartão" preenche o texto e navega
- [ ] A ideia de origem continua acessível ao voltar do estúdio

### Plataforma
- [ ] Funciona offline, como o resto do app
- [ ] Sem scroll horizontal de 360px a 430px
- [ ] Alvos de toque ≥ 44×44
- [ ] Lista com 100+ ideias rola sem engasgo (virtualizar se necessário)

### Não-regressão
- [ ] `npm run test:visual` continua com diff = 0 px
- [ ] `src/engine/` sem alterações
- [ ] Nenhuma funcionalidade dos estúdios afetada

---

## 7. Ordem de execução

1. `feat: modelo e storage` — `Idea`, `Use`, migração, CRUD, redimensionamento de
   miniatura. Sem UI ainda; validar com testes de unidade.
2. `feat: lista do acervo` — filtros, busca, item, ação rápida de uso.
3. `feat: detalhe da ideia` — edição, chips de formato, histórico.
4. `feat: captura` — formulário curto.
5. `feat: integração com o estúdio de cartão`
6. `chore: backup` — incluir miniaturas, mostrar data do último backup.

Passo 1 é onde erra mais caro: as regras da §2.1 (uso derivado, legenda base
preservada, `captionUsed`) precisam estar certas antes de qualquer tela. Um erro ali
aparece só depois de o acervo estar cheio.

---

## 8. Gancho para depois

Quando a SPEC-04 existir, ela gera a miniatura a partir do vídeo baixado. Aí o campo
`thumbId` passa a ser preenchido sozinho no fluxo de captura, em vez de exigir captura
de tela manual. O modelo já comporta isso sem mudança.
