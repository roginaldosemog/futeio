# Estados do website

Atualizado em 2026-12-30. Equivalente no aplicativo: [estados do aplicativo](mobile-estados.md).

Um fluxo tem estado explícito quando uma combinação ilegal tem custo: expor um link pessoal, gravar duas vezes ou mostrar conteúdo privado sem sessão confirmada. Formulários simples, com envio e erro, continuam com `useState`.

| Fluxo | Código | Estados |
| --- | --- | --- |
| Sessão das páginas privadas | `web/src/features/access/session-gate.ts` | checking, unavailable, granted |
| Link pessoal administrativo | `web/src/features/players/link-access-machine.ts` | idle, confirming, submitting, rotated, revoked, failed |
| Cadastro de jogador | `web/src/features/players/players-administration.tsx` | editing, submitting, created, rejected, uncertain, reviewed |
| Criação de sorteio | `web/src/features/draws/draw-creation.tsx` | selecting, submitting, created, rejected, uncertain |
| Resultado de escrita | `web/src/lib/write-outcome.ts` | rejected ou uncertain |

Apenas `granted` carrega uma sessão. Um 401 ou papel insuficiente redireciona; outra falha oferece nova tentativa. `Administration` e `PlayersAdministration` enviam um jogador para `/entrar`; `PrivateWorkspace` envia para `/jogadores` (`nonAdminPath`).

O link pessoal usa uma transição pura com `useMachine` (`web/src/lib/machine.ts`). A transição devolve o mesmo objeto para eventos ignorados; `send` aplica o evento sincronicamente e retorna `null` nesse caso, o que impede repetir a requisição antes de React renderizar. O link existe somente em `rotated`.

Cadastro e sorteio derivam a fase da mutação do TanStack Query, sem repetir em `useState` o que ela já sabe. Nenhum dos dois é idempotente:

- `rejected` (4xx, exceto 429): nada foi gravado; corrigir e enviar de novo.
- `uncertain` (sem resposta, 5xx ou 429): pode ter sido gravado; o formulário fica fechado. No cadastro, atualizar a lista leva a `reviewed` e reabre; no sorteio, a pessoa confere o histórico.
- `created`: o formulário fica fechado enquanto o resultado abre, para um segundo clique não gravar outro sorteio.

Os três fluxos administrativos expõem a fase em `data-state` para testes de navegador. Antes de alterá-los, execute `pnpm test:unit` e `pnpm test:e2e`.

O resgate do link pessoal (`web/src/features/access/player-access.tsx`) ainda guarda seus estados em variáveis separadas; altere-o somente com os E2E em execução.
