# Estados do website

Atualizado em 2027-01-01. Equivalente no aplicativo: [estados do aplicativo](mobile-estados.md).

## Páginas

| Endereço | Uso |
| --- | --- |
| `/jogadores` | Lista com busca, ordem por nome ou nota e a nota de quem está usando. O administrador também cadastra aqui. É o destino do login. |
| `/jogadores/[id]` | Perfil, avaliações recebidas, foto e link de acesso. |
| `/sortear` | O administrador marca os 20 jogadores e sorteia. |
| `/sorteios`, `/sorteios/[id]` | Histórico e resultado, com envio pelo WhatsApp ou cópia do texto. |

`/administracao` e suas subpáginas redirecionam (`web/next.config.ts`). O aplicativo mantém as próprias rotas.

A ordem por nota usa os valores de quando foi escolhida: corrigir uma nota não tira a linha do lugar. Escolher a ordem de novo aplica os valores atuais.

## Aparência

Cores e fonte ficam em `web/src/app/globals.css`; os componentes usam os nomes (`bg-pitch`, `text-muted`, `font-display`), sem valores soltos. Cada time tem uma cor de colete (`team-1` a `team-4`) e o número sempre escrito, para a cor não ser o único sinal. Em superfície escura, `on-pitch` troca a cor do foco. A fonte Archivo é baixada no build e servida pelo próprio site.

- Ícones: `web/src/components/icons.tsx`, um traço só e sempre ao lado de texto.
- Carregamento: `web/src/components/skeleton.tsx` guarda o lugar do conteúdo; o texto continua anunciado. O da sessão espera 200 ms, para uma verificação rápida não piscar.
- Botões usam `pressable`, que responde ao toque e respeita movimento reduzido. `dangerClass` fica só no passo que não tem volta.

## Fluxos

Um fluxo tem estado explícito quando uma combinação ilegal tem custo: expor um link pessoal, gravar duas vezes ou mostrar conteúdo privado sem sessão confirmada. Formulários simples, com envio e erro, continuam com `useState`.

| Fluxo | Código | Estados |
| --- | --- | --- |
| Sessão das páginas privadas | `web/src/features/access/session-gate.ts` | checking, unavailable, granted |
| Link pessoal administrativo | `web/src/features/players/link-access-machine.ts` | idle, confirming, submitting, rotated, revoked, failed |
| Cadastro de jogador | `web/src/features/players/player-registration.tsx` | editing, submitting, created, rejected, uncertain, reviewed |
| Criação de sorteio | `web/src/features/draws/draw-creation.tsx` | selecting, submitting, created, rejected, uncertain |
| Resultado de escrita | `web/src/lib/write-outcome.ts` | rejected ou uncertain |

Apenas `granted` carrega uma sessão. Um 401 vai para `/entrar`; um jogador em página administrativa vai para `/jogadores`; outra falha oferece nova tentativa. Todas as páginas privadas passam por `PrivateWorkspace`.

O link pessoal usa uma transição pura com `useMachine` (`web/src/lib/machine.ts`). A transição devolve o mesmo objeto para eventos ignorados; `send` aplica o evento sincronicamente e retorna `null` nesse caso, o que impede repetir a requisição antes de React renderizar. O link existe somente em `rotated`.

Cadastro e sorteio derivam a fase da mutação do TanStack Query, sem repetir em `useState` o que ela já sabe. Nenhum dos dois é idempotente:

- `rejected` (4xx, exceto 429): nada foi gravado; corrigir e enviar de novo.
- `uncertain` (sem resposta, 5xx ou 429): pode ter sido gravado; o formulário fica fechado. No cadastro, atualizar a lista leva a `reviewed` e reabre; no sorteio, a pessoa confere o histórico.
- `created`: no sorteio, o formulário fica fechado enquanto o resultado abre, para um segundo clique não gravar outro. No cadastro, os campos voltam vazios para o próximo jogador, e o link pessoal fica visível até o envio seguinte.

A nota dada na lista é idempotente: cada linha grava ao escolher, em ordem, e volta ao valor anterior se falhar.

Os três fluxos administrativos expõem a fase em `data-state` para testes de navegador. Antes de alterá-los, execute `pnpm test:unit` e `pnpm test:e2e`.

O resgate do link pessoal (`web/src/features/access/player-access.tsx`) ainda guarda seus estados em variáveis separadas; altere-o somente com os E2E em execução.
