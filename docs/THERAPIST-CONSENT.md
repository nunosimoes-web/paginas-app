# C2: consentimento da ligação a terapeuta

Implementação preparada a 09/12/2026. Não é declaração de conformidade jurídica
integral nem implementa C1 (diário/humor). Não altera preços, checkout, emails,
campanhas, permissões do terapeuta ou a experiência das contas founder/antigas.

## Percurso e dados

Todas as entradas existentes convergem em `/connect`: código manual, query
`?code=`, e `/convite/[code]` após login/registo/onboarding. Para contas novas, a
primeira ação consulta o convite e mostra a identidade do terapeuta. Não ativa
nada. Só uma caixa inicialmente desmarcada e a confirmação permitem a ligação.
Recusar leva a `/today`, sem mutação nem perda da conta. A língua corresponde à
página (PT/EN). Alterar código ou idioma exige uma nova escolha desmarcada.

A edição imutável está em `src/legal/consents/therapist-link-v1.ts`. Alterar o
texto exige uma nova edição, mantendo a anterior no repo. O servidor só aceita
`accepted: true`, PT/EN e a versão atual; compara os identificadores da ligação
e do terapeuta com o convite, e obtém o utilizador da sessão. Não aceita IDs de
utilizador, finalidade ou datas do cliente. Um pedido direto sem autorização é
recusado. Founders e contas anteriores ao corte já existente mantêm a ação
anterior, sem caixa, texto novo ou prova fabricada.

O texto segue o acesso atual: nome escolhido (ou email sem nome), data de
criação do convite, temas escolhidos pelo terapeuta e última data de escolha.
Não se dá acesso ao diário, humor ou leituras. Nenhuma permissão é ampliada.

`TherapistConsent`: utilizador, ID histórico da ligação (único), ID do terapeuta, finalidade,
data de aceitação, idioma, versão e eventual `withdrawnAt`. Não guarda IP,
user-agent ou conteúdo de saúde. Não há backfill de consentimento.
`linkId` não tem FK para `ClientLink`: a retirada continua a apagar a ligação,
conservando a prova, o destinatário identificado pelo ID e a data da retirada. Apagar a conta do cliente apaga a sua
prova via FK `User` com cascade, tal como os seus outros dados.

Aceitação: transação Prisma/PostgreSQL com `SELECT ... FOR UPDATE` no convite,
ativação e prova na mesma transação. Repetir a submissão só confirma uma ligação
do próprio com prova ativa; não cria outra prova nem inventa prova para uma
ligação antiga. Convites usados por terceiros ou identidades alteradas falham.
A unicidade existente `(therapistId, clientId)` protege convites diferentes.
Retirada: `deleteMany` filtrado pelo cliente autenticado, seguido de
`withdrawnAt`, na mesma transação. Uma falha reverte ambos. O terapeuta perde a
lista, a página e a possibilidade de semear; o motor deixa de usar os temas nas
próximas peças. A peça já escolhida para hoje, a conta, o diário e o humor
mantêm-se. Religação exige código novo e nova aceitação.

## Validação reproduzível (sem credenciais reais)

```sh
npm ci --no-audit --no-fund
npm test
npm run build
npm run lint
npx tsc --noEmit
node scripts/test-http-isolated.mjs
```

Os três primeiros comandos são a sequência do publicador. `postinstall` gera
o cliente Prisma a partir do schema, sem `DATABASE_URL`, `.env` ou ligação a
uma base. `prebuild` também o gera para um build isolado sem cliente prévio;
nenhum destes passos aplica migrações. O CI usa estes hooks, sem geração manual.
Para verificar o build isolado, remover apenas `node_modules/.prisma`, `.next`
e `tsconfig.tsbuildinfo` num checkout de teste e executar `npm run build`.

A revisão de 09/12 reproduziu no HEAD `618e448` a ausência de
`.prisma/client/default` após `npm ci`; o build também falhava sem os tipos
gerados. O CI mais recente expôs ainda uma corrida no teste do foco: encontrar
a checkbox não garantia que o efeito de foco já tivesse corrido. O teste usa
`act` assíncrono para concluir a transição React antes da mesma asserção de
foco, sem retentativas, timeouts novos ou alterações ao comportamento da UI.

No sandbox macOS, exportar `XDG_CACHE_HOME` para uma pasta temporária própria
antes da sequência, para não escrever na cache global protegida. O script HTTP cria
PostgreSQL em memória (PGlite), aplica as migrações e inicia a app em
`localhost:3109`. O preload de teste simula apenas Turnstile para tokens
sintéticos e bloqueia os restantes fetches externos; não há bypass no produto.
A app recebe uma allowlist de variáveis, sem segredos ou serviços reais.
Os testes HTTP antigos estavam desatualizados face ao guard de formulários:
agora enviam Origin e tokens de desafio independentes; as asserções de estado,
registo duplicado, sessão e redirecionamentos foram conservadas. Um servidor
explicitamente pedido mas indisponível faz falhar os testes, em vez de skip.

PGlite executa SQL PostgreSQL real e o Prisma usa o adapter `pg` real; as
migrações, constraints, gravações e rollback são executados, não mocks.
PGlite serializa numa conexão: não comprova o escalonamento de locks entre
várias conexões de um PostgreSQL nativo. A publicação deverá repetir o smoke
com a versão nativa de PostgreSQL usada pelo serviço.

## Migração e publicação futura (não executadas nesta tarefa)

1. O orquestrador importa o bundle, faz push para o **PR #40 existente** e
   confirma o CI verde antes de o marcar pronto para revisão.
   Este repo está fora dos três autorizados: não fazer merge/deploy automático.
   Não integrar nem alterar o PR #39 (checkout); não operar o PR #35.
2. Depois dos checks e da autorização de publicação, confirmar migrations já
   aplicadas e obter backup recuperável da base e do artefacto em produção.
   Guardar os identificadores no registo operacional, sem copiar credenciais.
3. Aplicar `npx prisma migrate deploy` apenas à base explicitamente verificada.
   A única migração nova é `20261209180000_therapist_link_consent`: adiciona
   tabela, índices e FK. Não edita linhas antigas. Não executar migrações
   históricas inesperadamente pendentes (incluindo Plus) sem resolver o drift.
4. Gerar Prisma e publicar o artefacto validado. Smoke PT/EN, mobile 390,
   tablet 820, teclado, recusa/aceitação/retirada, founder, prova única e sem
   acesso do terapeuta após retirada. Sem convites reais nem emails de teste.
5. Comparar `/terapeutas` e `/en/terapeutas` com o baseline de 09/12: só mudam
   explicação do consentimento, datas visíveis, prova de retirada e limite C1.
   Previews devem continuar noindex; o domínio canónico mantém indexação.

## Rollback sem perda de registos

Não apagar a tabela, prova ou migração; não usar reset/down migration. A mudança
é aditiva e os leitores anteriores são compatíveis, mas uma reversão integral
reabriria a aceitação sem C2 e deixaria de gravar a retirada. Preferir corrigir
para a frente. Se for necessário recuar a UI, manter as ações seguras de
aceitação/retirada desta versão; se isso não for possível, suspender novas
ligações de contas novas ao nível da ação antes de reverter, mantendo a
retirada transacional. Não reativar links apagados nem limpar `withdrawnAt`.
Conservar a experiência dos founders e o acesso à conta/diário/humor. Testar
recusa de novos pedidos sem C2 e preservação dos registos antes de reabrir.

## Limites e entrega

A leitura live de 09/12 confirmou que a página ainda dizia que não existia o
passo C2. Este PR só prepara a mudança; commit, PR ou merge não provam deploy.
O browser MCP local falhou por perfil já em uso; ver nota da tarefa para
verificação de teclado e tamanhos de ecrã. Não terminar browsers de terceiros.
Zero contactos qualificados novos, pedidos de demonstração/proposta e vendas
verificados nesta tarefa técnica. Não foram feitos contactos, envios ou gastos.
