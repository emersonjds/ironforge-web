# Spec: Feedback de operação (toasts)

## Problema / JTBD

O personal executa uma operação no painel e não sabe se ela funcionou.

Hoje o painel tem 21 mutations. Nenhuma delas confirma sucesso: o modal fecha, a
lista se atualiza sozinha e pronto. Em telas com muitos itens, ou quando o item
some da listagem por mudança de status, o personal fica sem saber se a ação valeu.

No erro é pior. Só 2 das 21 mutations passam `onError`; as outras dependem de
alguém lembrar de renderizar `mutation.isError` na árvore. Duas não renderizam:

- `coach-profile-screen.tsx:49` — salvar perfil. O PATCH falha, o botão volta para
  "Salvar" e nada é dito. O personal acredita que salvou.
- `invite-athlete-modal.tsx:249` — revogar convite. Falha em silêncio; o convite
  continua na lista sem explicação.

## Decisão

**Toast para resultado de operação. Modal continua só para confirmar ação destrutiva.**

Modal de sucesso é anti-padrão: obriga um clique para dispensar algo que o usuário
já quer esquecer. Toast aparece, informa e sai sozinho.

**Sem dependência nova.** Não entra `sonner` nem `react-hot-toast`:

- a parte visual já está paga — `src/components/ui/alert/Alert.tsx` tem as classes
  das quatro variantes (`success`/`error`/`warning`/`info`) nos tokens do projeto;
- o que falta é runtime (fila, timer, `aria-live`), que é pequeno e fica sob nosso
  controle de acessibilidade;
- uma lib traria estilos próprios para brigar com o Forest sobre TailAdmin.

O ponto de uso é um hook só (`useToast`), então trocar por lib depois é barato.

**O erro inline dos modais permanece, mas vira componente.** O toast não substitui a
mensagem dentro do modal de delete: quando a ação falha e o modal segue aberto, o
erro tem que estar onde o olho já está. Toast de erro é para operação cujo contexto
sumiu da tela.

Hoje esse erro inline é o mesmo bloco copiado ~15 vezes:

```tsx
{mutation.isError && (
  <p role="alert" className="... text-error-600 ...">
    Não foi possível <verbo>. Tente novamente.
  </p>
)}
```

Vira `<InlineError>`, em `src/shared/ui/`. Um lugar só define `role="alert"`, cor,
espaçamento e tamanho — hoje cada cópia repete isso e uma já divergiu ("Erro ao
salvar" em vez de "Não foi possível salvar"). A mensagem continua vindo de quem
chama, porque cada operação tem o seu verbo.

## Dados (ref `data-model.md`)

Nenhum dado novo. O toast é estado de UI, nasce e morre no cliente.

```ts
type ToastTone = 'success' | 'error' | 'warning' | 'info';

type Toast = {
  id: string;
  tone: ToastTone;
  message: string;
  duration: number;
};
```

Estado em Zustand (`zustand` já instalado), conforme a regra do projeto: nasce no
app → Zustand; veio do servidor → TanStack Query.

## Telas / fluxo (ref `design-system.md` + `frontend-architecture.md`)

Slice novo: `src/shared/ui/toast/` (público via `index.ts`).

- `toast-store.ts` — store Zustand: `toasts`, `push(tone, message)`, `dismiss(id)`.
- `toast-viewport.tsx` — região fixa que renderiza a pilha. Montada uma vez no
  `layout.tsx`, dentro do `ThemeProvider` (precisa do tema) e fora do `SidebarProvider`.
- `toast-item.tsx` — visual por variante, reusando as classes do `Alert.tsx`.
- `use-toast.ts` — `const toast = useToast(); toast.success('Aluno removido.')`.

Posição: canto inferior direito no desktop, largura total no rodapé em telas
pequenas (o painel é usado no celular — ver SPA-193/196). Empilha até 3; o mais
antigo sai quando chega o quarto.

Duração: 4s para sucesso, 6s para erro. Timer pausa no `hover` e no `focus`.

## Acessibilidade & segurança

Requisito de merge, não "depois":

- Viewport com `role="status"` e `aria-live="polite"` para sucesso/info;
  `role="alert"` e `aria-live="assertive"` para erro.
- Botão de fechar em cada toast, com `aria-label`, alvo mínimo de 44px.
- O toast **nunca rouba foco** — o personal pode estar digitando.
- Respeita `prefers-reduced-motion`: sem animação de entrada/saída.
- Contraste AA nas quatro variantes, claro e escuro (`design-system.md:69` —
  usar `error-400` no escuro, não `error-500`).
- Mensagem de erro é texto nosso, fixo. **Nunca interpolar resposta da API no
  toast** — evita vazar detalhe de infraestrutura e fecha a porta para XSS.

## Critérios de aceite

1. Toda mutation da lista abaixo informa sucesso ou falha ao usuário.
2. As duas falhas silenciosas deixam de ser silenciosas.
3. Erro inline dos modais de confirmação continua funcionando como hoje.
4. Toast some sozinho e pode ser fechado no clique.
5. Leitor de tela anuncia o toast sem que o foco se mova.
6. Cobertura mínima de 90% nas quatro métricas, conforme regra do projeto.

## Fora de escopo

- **i18n.** O projeto não tem lib de i18n e as ~31 strings já são hardcoded em
  português. Centralizar mensagens é trabalho próprio, não entra aqui de carona.
- **Refatorar os 3 modais** que reimplementam overlay em vez de usar `Modal`
  (`assign-modal`, `switch-plan-modal`, `bulk-assign-modal`) — dívida existente.
- **Optimistic UI.** Continua como está.
- **Notificações persistentes.** O `NotificationDropdown` do header é outra coisa.

## Perguntas abertas

Nenhuma. Padrão travado com o usuário: toast para operação, modal só para confirmar.

## Plano (arquivos / tarefas)

Cinco entregas sequenciais. A primeira é dependência das outras quatro.

### 1. Primitivos de feedback
`src/shared/ui/toast/*`, `src/shared/ui/inline-error/*`, `src/app/layout.tsx`.
Nenhuma tela consome ainda — as quatro entregas seguintes dependem desta.

### 2. Alunos
| Ação | Arquivo |
|---|---|
| remover aluno | `features/students/ui/remove-athlete-modal.tsx` |
| editar aluno | `features/students/ui/student-drawer.tsx` |
| convidar aluno | `features/students/ui/invite-athlete-modal.tsx` |
| revogar convite | `features/students/ui/invite-athlete-modal.tsx:249` — falha silenciosa |

### 3. Fichas e planos
`assign-modal`, `cancel-assignment-modal`, `switch-plan-modal`, `bulk-assign-modal`,
`plan-builder` (salvar template), `delete-plan-modal`.

### 4. Vídeos
`add-video-sheet`, `edit-video-modal`, `delete-video-dialog`, `link-video-modal`,
`bulk-link-modal`, e vincular/desvincular demo de exercício.

### 5. Medidas e perfil
`measurement-form-modal`, `delete-measurement-modal`, `measurement-photos` (upload),
`coach-profile-screen` — falha silenciosa.
