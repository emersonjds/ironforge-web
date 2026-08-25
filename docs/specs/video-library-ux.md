# Spec: Biblioteca de Vídeo — UX

> **Status:** draft · **Agente dono:** ux (mobile-ui-ux-designer) + web-platform-specialist na implementação · **Prioridade:** P1 · **Lado:** web
> **Branch:** `feat/video-library` · **Specs relacionadas:** [[video-library]] [[workout-builder]] [[students-management]]
> **Contrato:** `../ironforge-api/docs/specs/video-library.md` (aprovada). Esta spec define **como a mecânica do backend vira interface** — não altera contrato.

## Problema / JTBD

O personal gerencia dezenas de alunos e a hora dele é o recurso escasso. A biblioteca de vídeo é o ativo reutilizável que ele monta uma vez e distribui para todos: cada demonstração vinculada a um exercício economiza mensagem no WhatsApp, correção de execução e ligação. A north-star é **mais alunos sem mais hora administrativa**, então cada segundo gasto nesta tela precisa se pagar em escala.

Três jobs, em ordem de frequência real:

1. **"Preciso que este exercício da ficha tenha demonstração, agora."** — está no builder, percebe o buraco, quer resolver sem perder o contexto do plano.
2. **"Acabei de gravar 6 vídeos no celular / achei 4 links bons, quero jogar tudo pra dentro."** — sessão de abastecimento, em lote.
3. **"Onde está aquele vídeo de remada que gravei?"** — recuperação por reconhecimento visual + metadado, numa biblioteca que vai de 5 para 300 itens.

O risco de produto não é a biblioteca ficar feia. É **vídeo subido e não vinculado** — custo pago (tempo de gravação, storage, upload) e valor zero, porque nenhum aluno vê. A interface é julgada por essa métrica.

## Decisão

### 1. A biblioteca é uma **tabela densa com miniatura na linha** — não um grid de cards

Vídeo é **reconhecido por imagem** e **gerenciado por metadado** (título, exercício vinculado, principal, executante, status, duração, origem). Grid de cards resolve o reconhecimento e destrói o gerenciamento: 3 colunas × card alto = 6 itens por tela em 1280×800, sem colunas ordenáveis, sem seleção múltipla, sem varredura vertical de "quais não têm exercício".

A decisão é **não escolher entre imagem e metadado**: miniatura de 96×54 px como primeira célula da linha. Reconhecimento visual preservado, 14–18 linhas visíveis em 1280×800, ordenação, filtro, seleção múltipla e ações em massa por cima.

- **5 vídeos (mês 1):** a tabela com 5 linhas não é constrangedora — é honesta, e o card de onboarding acima dela carrega a intenção.
- **300 vídeos (ano 2):** virtualização + busca + filtros + cursor pagination. Grid a 300 itens é uma parede de retângulos cinzas.

**O grid existe em um lugar só: o catálogo da plataforma.** Ali o job é *descobrir*, não *gerenciar* — o personal não é dono, não edita, não deleta; ele folheia e escolhe. Job diferente, layout diferente. Essa é a justificativa inteira, e ela não se estende à aba "Meus vídeos".

Alternativas descartadas:
- *Toggle grid/tabela na biblioteca própria* — preferência que ninguém tem opinião sobre, dois layouts para manter, dois conjuntos de estado vazio/erro. Se surgir demanda medida, é aditivo.
- *Agrupar a lista por exercício* — parece organizado, mas esconde exatamente o que importa: os vídeos **sem** exercício ficam num grupo "outros" no fim da página. O agrupamento vira filtro, não estrutura.

### 2. As duas vias de entrada: **um campo de link em primeiro plano, upload logo abaixo, com o custo declarado**

Colar link é 5 s; subir arquivo é minutos. Mesma intenção do usuário, custos de ordem de grandeza diferentes. Errar aqui significa o personal fazer upload de 500 MB de um vídeo que já existe no YouTube.

Um único CTA — **"Adicionar vídeo"** — abre um sheet com **duas vias visíveis simultaneamente, hierarquizadas**:

- **Via barata em cima:** campo de URL com foco automático ao abrir. Colar → parse imediato no cliente → preview do vídeo (thumbnail + título do oEmbed, se disponível) em menos de 1 s. Rótulo de custo: **"Pronto na hora"**.
- **Via cara embaixo:** dropzone, com o valor dito por escrito, não escondido — **"Seu vídeo, sua execução"** + "É o que diferencia você de um app genérico." Rótulo de custo: **"Alguns minutos — você pode continuar trabalhando."**

**Não usar abas.** Abas dão peso idêntico às duas vias e escondem uma delas atrás de um clique. O que precisamos é: a barata é a primeira coisa que o cursor toca, a cara é a segunda coisa que os olhos leem — e nenhuma das duas está escondida. Ordem visual = economia; tamanho da superfície = importância (a dropzone é o elemento maior da tela, o campo é o primeiro).

**Colar é global.** Um `paste` de URL do YouTube em qualquer ponto da rota `/videos` (fora de input) abre o sheet já com a URL preenchida e o preview resolvido. Custo de implementação: um listener. Ganho: a via barata fica com atrito próximo de zero na sessão de abastecimento em lote.

### 3. Upload longo: **navegação livre, bandeja persistente, falha nomeada, retomada com um clique**

- O upload roda numa **bandeja fixa no canto inferior direito**, fora do sheet. Fechar o sheet não cancela nada. O personal navega para `/students`, `/plans`, para o builder — a bandeja acompanha (montada no layout `(admin)`, estado em Zustand).
- **Progresso real** por arquivo (`XMLHttpRequest.upload.onprogress` no PUT pré-assinado — `fetch` não dá progresso de upload), velocidade e tempo restante estimado. Fila serial: um PUT por vez, os demais em "Na fila". Uploads paralelos competem por banda e todos ficam lentos.
- **Fechar a aba mata o upload.** PUT pré-assinado simples não é resumível. Com upload ativo, `beforeunload` avisa. Ao voltar, o vídeo aparece na tabela com status **"Envio interrompido"** e ação **"Reenviar"** — que reabre o seletor de arquivo (o browser não guarda o `File`), reaproveita o mesmo `videoId` se o `expiresAt` do presign ainda vale, e pede novo presign se expirou. O usuário não perde título, executante nem o vínculo já escolhido: esses metadados foram salvos na criação do registro.
- **Falha com dignidade:** cada falha tem causa nomeada e ação única. Rede caiu → "Reenviar". Arquivo grande demais (>500 MB) → rejeitado **antes** do presign, no cliente, com o tamanho do arquivo mostrado. Formato inválido → rejeitado no cliente. Presign expirado → renova sozinho, sem contar como erro para o usuário. Storage 503 → §5 dos estados.
- **Sem cancelamento silencioso.** Cancelar pede confirmação só se o progresso passou de 50% (acima disso, cancelar joga fora minutos reais de trabalho).

### 4. O vínculo é **o último passo do envio, não uma tarefa futura**

Vídeo sem `exercise_demo` não chega em nenhum aluno. Tratar o vínculo como "faço depois" é garantir que 40 vídeos fiquem órfãos.

**Fluxo direto (biblioteca → exercício):** o sheet de adicionar vídeo tem o campo **"Exercício"** (combobox com busca no catálogo) na mesma tela, **abaixo do título e acima do botão de confirmar**, não numa etapa 2. Ele é preenchível **enquanto o upload sobe** — o binário e o metadado são independentes. Ao confirmar, o `exercise_demos` é criado assim que o vídeo vira `ready`.

O campo **não é obrigatório** (bloquear salvamento por causa dele faz o personal abandonar o envio inteiro), mas **não vincular tem custo visível**:

- Chip fixo no topo da biblioteca: **"Sem exercício (N)"**, sempre presente quando N > 0, filtro de um clique.
- Badge âmbar na linha, com texto **"Sem exercício"** e botão **"Vincular"** inline.
- Banner de ação em massa quando N ≥ 3: *"N vídeos ainda não aparecem para nenhum aluno."* → "Vincular agora" abre um modo de vinculação em lote: uma linha por vídeo órfão, combobox de exercício em cada, salva tudo de uma vez.

**Fluxo inverso (builder → biblioteca):** cada exercício do `plan-builder` mostra um indicador de demonstração:
- tem demo do coach → miniatura 32×18 + "Sua demo";
- só tem demo do catálogo → ícone + "Catálogo";
- nada → botão **"+ Demonstração"**.

Clicar abre o **mesmo sheet**, com o exercício pré-preenchido e travado, e com a aba do catálogo pré-filtrada por aquele exercício. O personal resolve o buraco sem sair do builder e sem perder o rascunho (o rascunho já é Zustand com autosave).

**Só um `isPrimary` por exercício.** O backend demove o anterior na mesma transação; a UI diz isso **antes** de confirmar: *"Esta passa a ser a demonstração principal de Supino reto no lugar de «Supino — câmera lateral»."* Diff antes/depois, sem surpresa.

### 5. O catálogo da plataforma: **aba irmã, posicionada como ponto de partida — não como concorrente do vídeo dele**

37 demos prontos são a diferença entre um primeiro dia útil e um primeiro dia vazio. Escondê-los desperdiça o ativo; celebrá-los demais mata o motivo de gravar.

- Segmented control no topo: **`Meus vídeos (N)` | `Catálogo IronForge (37)`**. Mesma rota, `?tab=`, estado na URL (compartilhável, sobrevive a refresh).
- Copy da aba catálogo, uma linha, sem exclamação: *"Demonstrações prontas para usar enquanto você grava as suas. Gratuitas, de todos os planos."*
- Vídeo do catálogo usado = **vínculo, não cópia**. Não entra em "Meus vídeos"; aparece no exercício com chip **"Catálogo"**. O personal entende que não é dele — e continua sabendo o que falta gravar.
- **Um nudge, uma vez, sem repetição:** quando um exercício tem como principal um vídeo do catálogo e o coach abre esse exercício, uma linha discreta: *"Seu aluno segue você. Grave sua versão quando puder."* + "Gravar" (abre o sheet na via de upload). Dispensável, `localStorage`, nunca reaparece por exercício.
- Ordenação da lista de demos do exercício espelha a regra do backend: principal do coach → demais do coach → catálogo. A UI **não reordena** por conta própria.
- Zero gamificação. Sem "cobertura da sua biblioteca: 42%", sem selo, sem barra de progresso motivacional, sem comparação com outros personais. O contador "Sem exercício (N)" é um filtro operacional, não uma pontuação.

### 6. Executante: **Silhueta A / Silhueta B / Ambos** — glifo + letra + texto, nunca a palavra gênero

O dado é `performerGender: male|female|all`; a UI **nunca** escreve "masculino", "feminino", "homem" ou "mulher". Isso é regra de produto (`platform-vision.md` §anti-escopo), não preferência de estilo.

- **Chip:** ícone de silhueta neutra (SVG 16×16, dois desenhos abstratos distintos — proporções diferentes, sem saia, sem cabelo longo, sem qualquer marcador cultural) + letra **A** / **B**, e o texto "Silhueta A" / "Silhueta B" / "Ambos".
- **Nunca só cor, nunca só ícone.** Forma (glifo) + letra + texto. Cor é `gray-100/brand-100`, informação zero.
- **Ajuda persistente** ao lado do rótulo do campo (`<details>` ou tooltip acessível por teclado): *"Ajuda o aluno a ver a execução em um corpo parecido com o dele. Não define para quem é o exercício."*
- Filtro na biblioteca: `Todos` · `Silhueta A` · `Silhueta B` · `Ambos`. Default do formulário: **Ambos** — a opção que não segmenta é a padrão.
- **Bug atual a corrigir:** `src/entities/video/schema.ts` exporta `PERFORMER_LABEL = { male: "Masculino", female: "Feminino", all: "Universal" }` e `video-library.tsx` renderiza esses rótulos. Viola a regra de produto hoje, em produção. Trocar para `{ male: "Silhueta A", female: "Silhueta B", all: "Ambos" }`.

### O que **NÃO** fazer

| Não fazer | Por quê |
|---|---|
| Grid de cards em "Meus vídeos" | Mata varredura, ordenação e ação em massa; a 300 itens é inutilizável |
| Abas "YouTube" / "Upload" com peso igual | Torna a via cara equivalente à barata; o personal sobe 500 MB à toa |
| Esconder o upload atrás de "opções avançadas" | O vídeo dele é o diferencial que ele vende; escondê-lo é apagar o produto |
| Bloquear o salvamento sem exercício vinculado | Abandono do envio inteiro; o custo do vínculo faltante se cobra depois, com visibilidade |
| Modal bloqueante durante o upload | Sequestra minutos da hora mais cara da plataforma |
| Copiar o vídeo do catálogo para a biblioteca do coach | Confunde propriedade e apaga o "o que ainda preciso gravar" |
| Qualquer palavra de gênero no rótulo do executante | Anti-escopo explícito do produto |
| Barra de "cobertura da biblioteca", selos, streaks, ranking entre coaches | Gamificação e comparação — anti-escopo |
| Player customizado no MVP | `<iframe>` do YouTube e `<video controls>` nativo resolvem; player próprio é dívida de a11y |

## Dados (ref `data-model.md` + contrato da API)

Entidades: `Video`, `ExerciseDemo`, `Exercise`. Endpoints exatamente como a spec do backend define — esta spec não pede rota nova.

Ajustes de schema no front (`src/entities/video/schema.ts`):
- `coachId: z.string().nullable()` — `null` = catálogo da plataforma (hoje o schema exige string e vai quebrar o parse na borda ao listar o catálogo).
- `source: z.enum(["youtube", "upload"])`, `youtubeVideoId: z.string().nullable()`, `errorReason: z.string().nullable()`.
- `PERFORMER_LABEL` → silhuetas (§6).
- `VIDEO_STATUS_LABEL`: `pending` = **"Enviando"** (o personal não sabe o que é "na fila" de um registro pendente); estado local de interrupção = **"Envio interrompido"** (derivado no cliente: `status === "pending"` sem upload ativo na bandeja).

Estado (regra de `frontend-architecture.md`):
- Lista, filtros do servidor, mutações → **TanStack Query**.
- Fila de upload (arquivos, progresso, cancelamento, erro) → **Zustand** (`useUploadQueueStore`), montada no layout `(admin)`. Progresso é estado que nasce no cliente; não pode morar em cache de query.
- Aba, busca e filtros → **URL** (`?tab=&q=&status=&performer=&unlinked=`). Filtro compartilhável e restaurável — e o botão voltar do browser faz o que o usuário espera.

## Telas / fluxo

### Tela 1 — Biblioteca, aba "Meus vídeos" (1280×800)

```
┌───────────────────────────────────────────────────────────────────────────────────────┐
│ Biblioteca de vídeos                                            [ + Adicionar vídeo ] │
│ Demonstrações que seus alunos veem dentro do treino.                                  │
├───────────────────────────────────────────────────────────────────────────────────────┤
│ ┌──────────────────┬────────────────────────┐                                         │
│ │ Meus vídeos (48) │ Catálogo IronForge (37)│      ← segmented control (?tab=)         │
│ └──────────────────┴────────────────────────┘                                         │
│                                                                                       │
│ [🔍 Buscar por título ou exercício……………]  [Executante ▾] [Status ▾] [Origem ▾]        │
│ (!) Sem exercício (5)   ← chip âmbar, toggle de filtro, só aparece quando N > 0        │
├───────────────────────────────────────────────────────────────────────────────────────┤
│ ☐ │ Miniatura │ Título / Exercício              │ Exec.  │ Origem  │ Status  │ ⋯      │
├───┼───────────┼─────────────────────────────────┼────────┼─────────┼─────────┼────────┤
│ ☐ │ ┌───────┐ │ Supino reto — pegada média      │ ⬤ A    │ Enviado │ Pronto  │  ⋯     │
│   │ │▶ 0:42 │ │ ★ Principal · Supino reto       │        │         │         │        │
│   │ └───────┘ │                                 │        │         │         │        │
├───┼───────────┼─────────────────────────────────┼────────┼─────────┼─────────┼────────┤
│ ☐ │ ┌───────┐ │ Remada curvada                  │ ⬤ Ambos│ YouTube │ Pronto  │  ⋯     │
│   │ │▶ 1:15 │ │ Remada curvada com barra        │        │         │         │        │
│   │ └───────┘ │                                 │        │         │         │        │
├───┼───────────┼─────────────────────────────────┼────────┼─────────┼─────────┼────────┤
│ ☐ │ ┌───────┐ │ Agachamento livre — lateral     │ ⬤ B    │ Enviado │ Pronto  │  ⋯     │
│   │ │▶ 0:58 │ │ (!) Sem exercício   [Vincular]  │        │         │         │        │
│   │ └───────┘ │                                 │        │         │         │        │
├───┼───────────┼─────────────────────────────────┼────────┼─────────┼─────────┼────────┤
│ ☐ │ ┌───────┐ │ Levantamento terra              │ ⬤ Ambos│ Enviado │ Enviando│  ⋯     │
│   │ │  ⏳   │ │ ▓▓▓▓▓▓▓▓▓░░░░░░ 62% · ~1 min    │        │         │ 62%     │        │
│   │ └───────┘ │                                 │        │         │         │        │
└───┴───────────┴─────────────────────────────────┴────────┴─────────┴─────────┴────────┘
  ↑ altura de linha 64px · miniatura 96×54 · virtualizada acima de 60 itens
```

Com seleção ativa, o cabeçalho da tabela é substituído por uma barra de ação (não é uma barra nova empurrando conteúdo — sem layout shift):

```
├───────────────────────────────────────────────────────────────────────────────────────┤
│ 3 selecionados   [ Vincular a exercício ]  [ Executante ▾ ]  [ Excluir ]      [ ✕ ]   │
├───────────────────────────────────────────────────────────────────────────────────────┤
```

### Tela 2 — Sheet "Adicionar vídeo" (as duas vias)

```
┌──────────────────────────────────────────────────────────────┐
│  Adicionar vídeo                                        [✕]  │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Link do YouTube                          ⚡ Pronto na hora   │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ Cole o link aqui                                       │  │  ← autofocus
│  └────────────────────────────────────────────────────────┘  │
│                                                              │
│  ─────────────────────────  ou  ─────────────────────────    │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐  │
│  │                                                        │  │
│  │      Seu vídeo, sua execução                           │  │
│  │      Arraste um arquivo ou [ escolha do computador ]   │  │
│  │                                                        │  │
│  │      MP4 ou MOV · até 500 MB                           │  │
│  │      ⏱ Alguns minutos — você pode continuar            │  │
│  │        trabalhando enquanto sobe.                      │  │
│  └────────────────────────────────────────────────────────┘  │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

Depois que a via foi escolhida (link colado **ou** arquivo selecionado), o mesmo sheet mostra os metadados. O upload já começou; os campos são editáveis durante ele.

```
┌──────────────────────────────────────────────────────────────┐
│  Adicionar vídeo                                        [✕]  │
├──────────────────────────────────────────────────────────────┤
│  ┌─────────┐  agachamento-lateral.mp4 · 214 MB               │
│  │ ▶ 0:58  │  ▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░ 58% · ~1 min restante      │
│  └─────────┘  Pode fechar esta janela — o envio continua.    │
│                                                              │
│  Título *                                                    │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ Agachamento livre — câmera lateral                     │  │
│  └────────────────────────────────────────────────────────┘  │
│                                                              │
│  Exercício                                                   │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ 🔍 Agachamento livre com barra                      ▾  │  │
│  └────────────────────────────────────────────────────────┘  │
│  ☑ Usar como demonstração principal deste exercício          │
│  ⓘ Substitui «Agachamento — frontal» como principal.         │
│                                                              │
│  Nota para o aluno (opcional)                                │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ Joelho acompanha a ponta do pé, sem colapsar.          │  │
│  └────────────────────────────────────────────────────────┘  │
│                                                              │
│  Executante  ⓘ                                               │
│  ( ⬤ Silhueta A )  ( ⬤ Silhueta B )  ( ⬤ Ambos ← padrão )    │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│  Sem exercício este vídeo não aparece   [Cancelar] [ Salvar ] │
│  para nenhum aluno.  ← só quando o campo está vazio           │
└──────────────────────────────────────────────────────────────┘
```

### Tela 3 — Bandeja de upload (persiste entre rotas)

```
                                        ┌──────────────────────────────────┐
                                        │ Enviando 2 de 3          [ ⌄ ]   │
                                        ├──────────────────────────────────┤
                                        │ agachamento.mp4                  │
                                        │ ▓▓▓▓▓▓▓▓▓░░░░ 62% · ~1 min  [✕]  │
                                        ├──────────────────────────────────┤
                                        │ supino.mp4        Na fila   [✕]  │
                                        ├──────────────────────────────────┤
                                        │ (!) remada.mp4                   │
                                        │ Conexão perdida     [ Reenviar ] │
                                        └──────────────────────────────────┘
```

Colapsada (`⌄`), vira uma pílula: `⬆ 2 enviando · 62%`. Some sozinha 5 s depois do último sucesso; **não some** se houver falha pendente.

### Tela 4 — Catálogo IronForge (grid, porque o job é descobrir)

```
│ ┌──────────────────┬────────────────────────┐                                        │
│ │ Meus vídeos (48) │ Catálogo IronForge (37)│                                        │
│ └──────────────────┴────────────────────────┘                                        │
│ Demonstrações prontas para usar enquanto você grava as suas. Gratuitas.              │
│ [🔍 Buscar…]  [Executante ▾]                                                          │
│ ┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌───────────────┐              │
│ │ ▶  miniatura  │ │ ▶  miniatura  │ │ ▶  miniatura  │ │ ▶  miniatura  │              │
│ ├───────────────┤ ├───────────────┤ ├───────────────┤ ├───────────────┤              │
│ │ Supino reto   │ │ Agachamento   │ │ Terra         │ │ Remada        │              │
│ │ ⬤ Ambos       │ │ ⬤ A           │ │ ⬤ Ambos       │ │ ⬤ B           │              │
│ │ [ Usar ]      │ │ ✓ Em uso      │ │ [ Usar ]      │ │ [ Usar ]      │              │
│ └───────────────┘ └───────────────┘ └───────────────┘ └───────────────┘              │
```

"Usar" abre o mesmo combobox de exercício + nota + principal. Nada é copiado para "Meus vídeos".

### Tela 5 — Mobile (360×780)

O painel é desktop-first, mas o personal abre no celular para conferir e para subir vídeo gravado ali mesmo. A tabela **não vira grid**: vira lista de linhas empilhadas de 2 níveis, mantendo miniatura.

```
┌──────────────────────────────────┐
│ Biblioteca de vídeos             │
│ [Meus (48)] [Catálogo (37)]      │
│ [🔍 Buscar………………………]  [Filtros ▾]│
│ (!) Sem exercício (5)            │
├──────────────────────────────────┤
│ ┌──────┐ Supino reto — média     │
│ │▶ 0:42│ ★ Supino reto           │
│ └──────┘ ⬤A · Enviado · Pronto ⋯ │
├──────────────────────────────────┤
│ ┌──────┐ Agachamento lateral     │
│ │▶ 0:58│ (!) Sem exercício       │
│ └──────┘ [ Vincular ]          ⋯ │
├──────────────────────────────────┤
│              …                   │
└──────────────────────────────────┘
│                                  │
│      [ + Adicionar vídeo ]       │  ← barra fixa, zona do polegar,
└──────────────────────────────────┘     min-h-[44px], safe-area-inset-bottom
```

O sheet vira **full-screen** com barra de ação fixa acima do teclado. A bandeja de upload vira uma faixa acima da barra de ação, altura 48 px.

### Componentes / arquivos (FSD-lite)

| Camada | Arquivo | Papel |
|---|---|---|
| `entities/video` | `schema.ts` | `coachId` nullable, `source`, `youtubeVideoId`, `errorReason`, rótulos de silhueta |
| `entities/video` | `lib/parse-youtube-url.ts` | Aceita `watch?v=`, `youtu.be/`, `/embed/`, `/shorts/` — mesmas formas do backend (+ teste unitário) |
| `entities/exercise-demo` | `schema.ts` | `ExerciseDemo` |
| `features/videos/model` | `use-upload-queue-store.ts` | Zustand: fila, progresso, cancelar, reenviar |
| `features/videos/api` | `use-videos.ts` · `use-create-youtube-video.ts` · `use-upload-video.ts` · `use-link-demo.ts` · `use-delete-video.ts` | TanStack Query |
| `features/videos/ui` | `video-library.tsx` (screen) · `videos-table.tsx` · `catalog-grid.tsx` · `add-video-sheet.tsx` · `link-exercise-field.tsx` · `bulk-link-modal.tsx` · `performer-chip.tsx` | — |
| `widgets` | `upload-tray.tsx` | Montado em `app/(admin)/layout.tsx` |
| `features/plans/ui` | `plan-builder.tsx` | Indicador de demo + `+ Demonstração` reusando `add-video-sheet` |

Reaproveitar `shared/ui/card`, o padrão de tabela de `students-table.tsx` (seleção, menu `⋯`, teclado), o padrão de modal de `invite-athlete-modal.tsx`. `react-dropzone` já está no projeto — não adicionar dependência de upload.

## Estados

Todos os estados abaixo são requisito de merge, não polimento.

### Biblioteca vazia (mês 1, dia 1) — aba "Meus vídeos"

Estado vazio que **ensina e converte**, com as duas vias e o catálogo como rede de segurança.

```
┌───────────────────────────────────────────────────────────────┐
│                                                               │
│                     [ ícone de vídeo ]                        │
│                                                               │
│           Sua biblioteca começa com um link                   │
│   Cole o link de um vídeo do YouTube (5 segundos) ou grave    │
│   sua própria execução — é o que diferencia o seu trabalho.   │
│                                                               │
│         [ + Adicionar vídeo ]   [ Ver os 37 do catálogo ]     │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

### Filtro sem resultado
Distinto do vazio: *"Nenhum vídeo corresponde aos filtros."* + "Limpar filtros" (mesmo padrão de `students-screen.tsx`).

### Upload falhado
Linha da tabela com badge `error` **e** ícone **e** o texto da causa — nunca só cor:

```
│ ☐ │ ┌───────┐ │ agachamento.mp4                 │ ⬤ A    │ Enviado │ (!) Falhou   │
│   │ │  (!)  │ │ Conexão perdida aos 62%.        │        │         │ [Reenviar]   │
│   │ └───────┘ │ Seus dados foram salvos.        │        │         │              │
```

Mapa causa → ação, uma ação por causa:

| Causa | Texto | Ação |
|---|---|---|
| Rede caiu / aba fechada | "Envio interrompido. Seus dados foram salvos." | **Reenviar** (reabre seletor de arquivo) |
| Presign expirado | — (silencioso) | Renova e continua |
| Arquivo > 500 MB | "Arquivo de 780 MB. O limite é 500 MB." | **Escolher outro** |
| Formato inválido | "Envie MP4 ou MOV." | **Escolher outro** |
| `409 UPLOAD_NOT_FOUND` no complete | "O arquivo não chegou completo." | **Reenviar** |
| Link do YouTube inválido | "Não reconheci esse link. Cole o endereço completo do vídeo." | inline, sob o campo |

### Vídeo indisponível (playback)
- YouTube removido/privado: no lugar do embed, *"Este vídeo não está mais disponível no YouTube."* + `[ Substituir ]` + `[ Remover da biblioteca ]`. **Aviso adicional se o vídeo é demo principal de algum exercício:** *"É a demonstração principal de 3 exercícios — seus alunos estão vendo este erro."* — essa frase existe porque o custo do erro é do aluno, não do coach, e o coach precisa saber.
- Upload com URL assinada expirada/404: *"Não consegui carregar este vídeo."* + `[ Tentar de novo ]`.

### Storage fora do ar (`503 STORAGE_UNAVAILABLE`)
Degradação parcial explícita — YouTube continua funcionando integralmente.

```
┌──────────────────────────────────────────────────────────────┐
│  Adicionar vídeo                                        [✕]  │
├──────────────────────────────────────────────────────────────┤
│  Link do YouTube                          ⚡ Pronto na hora   │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ Cole o link aqui                                       │  │
│  └────────────────────────────────────────────────────────┘  │
│  ─────────────────────────  ou  ─────────────────────────    │
│  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐  │
│    (!) Envio de arquivo indisponível no momento              │
│    Estamos com um problema no armazenamento. Links do        │
│    YouTube continuam funcionando normalmente.                │
│    [ Tentar de novo ]                                        │
│  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘  │
└──────────────────────────────────────────────────────────────┘
```

A dropzone fica desabilitada (`aria-disabled`, opacidade reduzida) e **continua no lugar** — não some. Sumir esconde a existência da funcionalidade; ficar cinza comunica indisponibilidade temporária. `role="status"` no aviso.

### Loading
Skeleton de **linhas de tabela** (mesma altura de 64 px, sem layout shift), não spinner. `<p role="status" class="sr-only">Carregando vídeos…</p>`.

### Erro ao listar
`Card variant="alert"` + "Tentar de novo" — padrão já existente em `students-screen.tsx`.

### Offline
Banner no topo: *"Você está sem conexão. Os envios continuam quando a conexão voltar."* A fila pausa; não falha imediatamente.

## Acessibilidade (WCAG 2.2 AA) & segurança

**Tabela**
- `<table>` semântica, `<th scope="col">`, `<caption class="sr-only">`. Ordenação com `aria-sort`.
- Seleção múltipla: checkbox por linha com `<label>` sr-only ("Selecionar Supino reto"); checkbox do cabeçalho com estado indeterminado; contagem anunciada via `aria-live="polite"`.
- Menu `⋯`: `aria-haspopup="menu"`, `aria-expanded`, setas/Home/End/Esc, foco volta ao gatilho ao fechar (mesmo padrão de `students-table.tsx`).
- Linha **não é** clicável inteira; o alvo é o título (`<button>`), para não roubar o clique dos checkboxes.
- Virtualização com `aria-rowcount`/`aria-rowindex` — leitor de tela precisa saber o total, não só o que está no DOM.

**Sheet / modal**
- `role="dialog"` + `aria-modal`, foco preso, Esc fecha, foco retorna ao gatilho. Se há upload ativo, Esc **fecha o sheet e mantém o upload** (não cancela) — e o sheet diz isso antes.
- Combobox de exercício segue o padrão APG: `role="combobox"`, `aria-expanded`, `aria-activedescendant`, `aria-controls`; resultados em `aria-live="polite"` ("12 exercícios encontrados").

**Progresso**
- `role="progressbar"` com `aria-valuenow/min/max` e `aria-valuetext="62 por cento, cerca de 1 minuto restante"`.
- **Anúncio limitado:** `aria-live` só em marcos (25/50/75/100 %) e em falha. Anunciar cada tick é ruído que inviabiliza leitor de tela.
- `prefers-reduced-motion`: barra sem animação de listra, atualização discreta.

**Cor e forma**
- Status = ícone + texto + cor. Executante = glifo + letra + texto. Nunca cor sozinha.
- Contraste AA em light e dark. Em dark usar `dark:text-brand-accent` (`#74c69d`, 7.76:1) e `dark:text-error-400` — nunca `brand-400`/`error-500` sobre `gray-800` (reprovam AA).
- Chip "Sem exercício": âmbar `warning-*`, com ícone `(!)` e a palavra escrita.

**WCAG 2.2 especificamente**
- **2.4.11 Focus Not Obscured:** a bandeja de upload é `position: fixed` no canto inferior direito — não pode cobrir elemento focado. Quando o foco entra na última linha da tabela ou na barra de ação mobile, a bandeja colapsa. Reservar `scroll-padding-bottom` equivalente à altura da bandeja.
- **2.5.7 Dragging Movements:** arrastar arquivo para a dropzone **sempre** tem o equivalente "escolha do computador" (`<input type="file">`) — nunca só drag.
- **2.5.8 Target Size (Minimum):** todo alvo ≥ 24×24 px; em mobile os alvos primários ≥ 44×44 px (`min-h-[44px]`). Botão `[✕]` de cancelar item na bandeja: 44×44 em mobile.
- **3.2.6 Consistent Help:** a ajuda "ⓘ" do campo Executante usa o mesmo componente e a mesma posição em todas as telas onde o campo aparece (sheet, edição em linha, ação em massa).
- **3.3.7 Redundant Entry:** no reenvio após falha, título, exercício, nota e executante vêm preenchidos — o personal só reescolhe o arquivo.

**Teclado**
- `/` foca a busca. `Esc` limpa a busca. Tab percorre: tabs → busca → filtros → tabela → bandeja. Sem armadilha de foco na bandeja (ela é um `<aside aria-label="Envios em andamento">`, não um dialog).
- Foco visível: anel verde (`shadow-focus-ring` / `shadow-focus-ring-dark`).

**Segurança / tenant**
- URL assinada com TTL curto; nunca logar, nunca colocar em `href` compartilhável, nunca em query string persistida.
- Vídeo de outro coach → 404 (backend). A UI não expõe `storageKey` nem bucket.
- Vídeo da plataforma: ações de editar/excluir **não renderizadas** (não apenas desabilitadas) — não sugerir o que retorna 403.
- Validar mime e tamanho no cliente **antes** do presign (economiza a chamada e o constrangimento).
- `<iframe>` do YouTube com `sandbox`/`allow` mínimos e `youtube-nocookie.com`.

## Critérios de aceite

**Biblioteca**
- [ ] "Meus vídeos" é tabela com miniatura 96×54; virtualizada acima de 60 itens; 14+ linhas visíveis em 1280×800.
- [ ] Busca, filtros (executante, status, origem, sem-exercício) e aba refletidos na URL e restaurados no refresh e no botão voltar.
- [ ] Seleção múltipla com barra de ação que substitui o cabeçalho sem layout shift; vincular, mudar executante e excluir em lote.
- [ ] "Catálogo IronForge" é grid; nenhum vídeo do catálogo tem ação de editar ou excluir renderizada.
- [ ] Usar vídeo do catálogo cria `exercise_demo` e **não** adiciona linha em "Meus vídeos".

**Duas vias**
- [ ] Um único CTA "Adicionar vídeo"; o sheet mostra as duas vias simultaneamente, com o campo de link em foco ao abrir.
- [ ] Colar link do YouTube resolve preview em < 1 s e aceita `watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`.
- [ ] Colar URL do YouTube em qualquer lugar de `/videos` (fora de input) abre o sheet preenchido.
- [ ] Cada via mostra seu custo em tempo ("Pronto na hora" / "Alguns minutos").
- [ ] Arquivo > 500 MB ou mime inválido é rejeitado **antes** de chamar `POST /videos/uploads`.

**Upload**
- [ ] Progresso real de bytes (não indeterminado nem simulado) via `XHR.upload.onprogress`.
- [ ] Navegar para outra rota do painel não interrompe o upload; a bandeja persiste.
- [ ] Fila serial: um PUT por vez.
- [ ] `beforeunload` avisa com upload ativo.
- [ ] Após interrupção, o vídeo aparece como "Envio interrompido" com "Reenviar" que preserva título, exercício, nota e executante.
- [ ] Cancelar acima de 50 % pede confirmação.

**Vínculo**
- [ ] O campo Exercício está no mesmo passo do envio e é editável durante o upload.
- [ ] Salvar sem exercício é permitido, e o vídeo entra em "Sem exercício (N)".
- [ ] Chip "Sem exercício (N)" aparece sempre que N > 0 e filtra em um clique.
- [ ] Banner de vinculação em massa quando N ≥ 3, com modal que vincula vários de uma vez.
- [ ] Marcar "principal" mostra o nome da demo que será demovida **antes** de confirmar.
- [ ] No `plan-builder`, exercício sem demo mostra "+ Demonstração" e abre o sheet com o exercício travado, sem perder o rascunho.

**Executante**
- [ ] Nenhuma string de gênero na UI (`grep -riE "masculin|feminin|homem|mulher" src/` retorna zero em código de UI de vídeo).
- [ ] Executante renderizado como glifo + letra + texto; padrão "Ambos".
- [ ] Ajuda do campo acessível por teclado e presente em toda ocorrência do campo.

**Estados**
- [ ] Vazio, filtro-sem-resultado, loading (skeleton de linha), erro de lista, upload falhado (6 causas), vídeo indisponível, offline e `503 STORAGE_UNAVAILABLE` implementados e cobertos por teste MSW.
- [ ] Com 503, a via YouTube continua 100 % funcional e a dropzone fica visível e desabilitada.

**A11y**
- [ ] Fluxo completo (adicionar YouTube → vincular → marcar principal) operável só por teclado.
- [ ] axe-core sem violação nas duas telas, em light e dark.
- [ ] Progresso anunciado por marco, não por tick.
- [ ] Bandeja de upload nunca obscurece o elemento focado (2.4.11).
- [ ] Alvos ≥ 24×24 px; primários mobile ≥ 44×44 px.

**Testes**
- [ ] MSW: listar (própria + catálogo), criar YouTube, ciclo presign → PUT → complete, 503, 409 no complete, vincular/demover principal, vinculação em lote.
- [ ] Unit: `parse-youtube-url` (4 formas + inválidas), reducer da fila de upload.
- [ ] Playwright: adicionar vídeo do YouTube, vincular a exercício e ver a demo aparecer no builder.

## Fora de escopo

Player customizado, edição/corte no browser, upload resumível multipart, legendas automáticas, capítulos, seleção de thumbnail, reordenação de demos por drag, tags livres, pastas/coleções, compartilhamento de biblioteca entre coaches, analytics de visualização por aluno. Transcode/HLS é infra e chega aditivamente (o status `processing` já é renderizado).

## Perguntas abertas

- **Resolver `videoPerformerPref: same`** exige um dado no `AthleteProfile` que hoje não existe. Enquanto não existir, o app do aluno recebe tudo e o coach não deve ver promessa de segmentação automática na UI — só o filtro explícito. Handoff: `fitness-market-product-owner` + `backend-architect`.
- **Limite de storage por plano SaaS.** Se existir, o gate precisa aparecer *antes* do upload (não depois de 4 minutos subindo) e reusar o padrão de paywall de [[billing]]. Handoff: `fitness-market-product-owner`.
- **Título automático a partir do nome do arquivo** (`agachamento-lateral.mp4` → "Agachamento lateral"): economiza digitação em lote, mas pode gerar títulos ruins em massa. Sugestão: pré-preencher e deixar editável.

## Plano (arquivos / tarefas)

- [ ] `src/entities/video/schema.ts` — `coachId` nullable, `source`, `youtubeVideoId`, `errorReason`, rótulos de silhueta
- [ ] `src/entities/video/lib/parse-youtube-url.ts` (+ unit)
- [ ] `src/entities/exercise-demo/{schema.ts,index.ts}`
- [ ] `src/features/videos/model/use-upload-queue-store.ts` (+ unit do reducer)
- [ ] `src/features/videos/api/{use-videos,use-create-youtube-video,use-upload-video,use-link-demo,use-delete-video}.ts`
- [ ] `src/features/videos/ui/{video-library,videos-table,catalog-grid,add-video-sheet,link-exercise-field,bulk-link-modal,performer-chip}.tsx`
- [ ] `src/widgets/upload-tray/upload-tray.tsx` + montagem em `src/app/(admin)/layout.tsx`
- [ ] `src/features/plans/ui/plan-builder.tsx` — indicador de demo + "+ Demonstração"
- [ ] `src/test/video-library.test.tsx` (MSW) · `e2e/video-library.spec.ts`
