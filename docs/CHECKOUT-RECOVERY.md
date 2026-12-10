# Checkout recovery — PR #39

Revisão de 10/12/2026. **Não publicar até concluir G3 e resolver a proteção do
caminho externo de recuperação.** Não há envio/agendamento de emails neste PR.

## Contrato e correções

- Nova sessão: `pt-PT`, `pt` ou idioma ausente/desconhecido usam Stripe `pt`;
  `en` usa `en`. URLs de sucesso/cancelamento conservam `/en` ou o caminho PT.
- `after_expiration.recovery.enabled=true` só configura novas sessões. O URL
  aparece depois da expiração; a resposta do handler continua só com `url`.
- O SDK instalado é `stripe@23.2.0`; `SessionCreateParams` aceita esses idiomas
  e opções. A API efetiva continua fixada em `2024-06-20` em `src/lib/stripe.ts`;
  O teste com stripe-mock confirma o header emitido, mas não valida essa
  versão histórica: o simulador usa o schema que acompanha a release fixada.
  Validar a combinação em G3 real; tipos recentes não são prova remota.
- Corrigido `recovery.allow_promotion_codes=true`: o default é false, o que
  retirava à sessão recuperada a opção já permitida na original. Não se cria
  cupão nem se muda preço, moeda, país, plano, quantidade ou metadados.
- JSON null/não objeto passa a devolver 400 `bad_request` antes da transação,
  em vez de erro no acesso a `body.plan`. JSON malformado continua recusado.
- Founders continuam bloqueados antes de qualquer chamada Stripe; sessões
  abertas são reutilizadas com idioma/configuração originais, sem atualização
  retroativa. Mantidos autenticação, allowlist de planos, lock transacional,
  recusa de subscrições existentes, chave idempotente por cliente/geração.
- `/precos` e `/en/precos` passam a ter metadata noindex/nofollow fora do
  domínio canónico configurado, coerente com `robots.txt`. Conteúdo/preços
  públicos e metadata do domínio canónico não mudam.

## Limite da recuperação: bloqueio de publicação

A [documentação oficial de recuperação](https://docs.stripe.com/payments/checkout/abandoned-carts)
diz que visitar o URL cria uma cópia da sessão expirada na Stripe, com validade
do link até 30 dias. Não chama este endpoint. Gerar o URL não implementa um
remetente de email; o evento `checkout.session.expired` continua ignorado.

Sequência de risco: S1 expira com recovery URL; a app cria S2 e o cliente assina;
uma visita posterior ao link de S1 cria um checkout fora do nosso lock e das
consultas `subscriptions.list`. O teste de geração demonstra que o handler não
invalida o link antigo; os testes de subscrições demonstram a recusa apenas
quando o pedido entra no handler. Não demonstram que a Stripe rejeite a cópia.
Uma sessão recuperada já aberta pode ser encontrada/reutilizada pelo handler,
mas isso não serializa a criação externa com pedidos concorrentes.

A [limitação de subscrições da Stripe](https://docs.stripe.com/payments/checkout/limit-subscriptions)
depende de configuração da conta/portal; não foi inspecionada nem alterada.
Os estados documentados são active, past_due, unpaid e paused; a proteção local
também recusa trialing e incomplete. Não assumir equivalência das proteções.
O risco de bypass está sustentado pelo contrato e código; **não foi realizada
nem alegada uma cobrança duplicada**. Resolver/validar em Stripe de teste antes
de publicar ou distribuir links. Não foi acrescentado um sistema de recuperação,
retentativas, cancelamentos/reembolsos tardios ou migração para encobrir o risco.

Sessões já existentes não ganham recovery/locale automaticamente. Reverter o
código também não revoga links já emitidos. A validade, conteúdo e unicidade das
sessões criadas diretamente pela Stripe ficam fora dos mocks locais.

## Verificação reproduzível

Node 24. Num checkout limpo, sem `.env` nem base de produção:

```sh
npm ci --no-audit --no-fund
npm test
npm run build
npm run lint
npx tsc --noEmit
node scripts/test-http-isolated.mjs
npm run setup:stripe-mock # uma vez, download oficial com checksum
npm run test:stripe-mock  # sem download, apenas loopback
git diff origin/main...HEAD --check
```

`postinstall` e `prebuild` geram Prisma sem ligar à base. Hooks e suporte de
smoke são reutilizados do trabalho existente em #40 sem integrar o PR nem o
consentimento. No sandbox do Mac, apontar `XDG_CACHE_HOME` para uma pasta própria
gravável: o cache global Prisma recusa `utime`. Não alterar HOME nem usar segredos.

A execução final usa ambiente com allowlist, PGlite em memória, migrações locais
e Turnstile simulado; recusa fetch externo e não fornece credenciais Stripe/email.
O smoke antigo faltava Origin e token exigidos pelo formulário existente; as
fixtures foram corrigidas, mantendo as asserções. Os 7 testes HTTP executam
quando o servidor isolado está ativo, e servidor explícito indisponível é erro.
PGlite não demonstra concorrência de conexões PostgreSQL real. O mock da
paginação reproduz ApiListPromise/async iterator, não contactos ao Stripe.
O workflow `App checks / app` executa a mesma sequência no PR; só o CI do novo
HEAD publicado pelo orquestrador pode validar G0 remoto.

## Integração stripe-mock: contrato local, sem conta Stripe

A direção dispensou a chave de teste para este portão local em 10/12. O comando
`npm run test:stripe-mock` é obrigatório no CI `App checks / app`. Usa o SDK real
resolvido pelo lockfile (23.2.0) e o servidor oficial **stripe-mock 0.197.0**.
O setup descarrega exclusivamente o arquivo da release oficial; os SHA-256 de
macOS/Linux arm64/amd64 estão fixados em `scripts/stripe-mock-artifact.mjs`.
Cada execução verifica de novo o arquivo e extrai o executável. Não usa Docker,
serviço pago, chave de conta ou binário global. A cache `.cache/stripe-mock` é
regenerável e não é versionada; a falta de cache falha com instrução de setup.

O processo de teste recebe apenas uma allowlist de ambiente. O SDK aponta para
um gravador HTTP em `127.0.0.1`, que encaminha os bytes sem alterações para o
stripe-mock, também ligado só a `127.0.0.1` (HTTP e HTTPS). Um preload de teste
recusa TCP/fetch fora dos IPs loopback antes de DNS; há uma prova negativa dessa
recusa. Os endpoints são configurados exclusivamente nos testes via injeção de
`getStripe`; **não há alteração em src/lib/stripe.ts, flag de produção nem URL
controlável pelo pedido**. A fixture `rk_test_FAKEcheckout` é um literal curto,
manifestamente fictício, aceite pelo contrato de autenticação do simulador
(três componentes, tipo restricted test); não tem conta nem permissões.
Substitui o literal fictício anterior que acionava o scanner do publicador.
Não se codificou/dividiu um segredo nem se alterou o scanner/proteções live.

Os 10 testes verificam:

- Seis percursos: três planos × PT/EN, executando o handler com auth/DB e listas
  de estado explicitamente simuladas, mas `sessions.create` pelo SDK e HTTP reais.
  O ID devolvido na criação é lido e enviado a `sessions.expire`, no mesmo mock.
- Corpo form-encoded exato, modo, plano, quantidade, cliente, metadados, URLs,
  locale, promoção, recuperação e chave de idempotência efetivamente recebidos.
  Valores/preços/endpoints enviados pelo chamador não substituem a configuração.
- Pedidos reais separados para as listas de subscrições/sessões e leitura de
  preço. Nenhum POST/PUT/PATCH de preço é permitido no registo dos pedidos.
- Dois controlos negativos: campo desconhecido e quantidade com tipo inválido
  têm de devolver HTTP 400 / StripeInvalidRequestError; aceitar esses pedidos
  ou falhar qualquer chamada válida faz a suíte falhar.
- Todas as respostas vêm da versão fixada; o header de API enviado é o mesmo
  da app. A recusa de rede externa também é testada, sem contacto externo.

As fixtures explícitas em `tests/fixtures/checkout-prices.ts` associam IDs
sintéticos a **499 EUR cents/mês, 3900 EUR cents/ano e 900 EUR cents/relatório**,
preços já aprovados e observados no baseline público de 09/12/2026
([PT](https://mindwink.cognixhub.com/precos),
[EN](https://mindwink.cognixhub.com/en/precos)). O pedido referencia o ID da
fixture e quantidade 1; não envia novos valores/moeda nem cria/altera preços.
A verificação resolve esse ID contra a fixture explícita. **Isso não confirma
os IDs nem os valores do catálogo da conta Stripe.** A resposta genérica de
`prices.retrieve` é usada apenas para validar estrutura/endpoint, nunca valores.

Segundo o [README oficial](https://github.com/stripe/stripe-mock/tree/v0.197.0),
o simulador valida schemas e devolve fixtures, sem reproduzir comportamento ou
persistir estados. Não valida todas as restrições de negócio ou versões antigas
da API. Os controlos negativos acima provam as duas rejeições suportadas, não
uma validação integral da API histórica. Por isso, os testes determinísticos
`route.test.ts` continuam a cobrir sessão aberta/reutilização, sessão expirada,
subscrição existente (incluindo os seis estados locais), founder, autenticação,
lock e idempotência. O cenário S1 expirada → S2 → subscrição ativa prova que o
handler recusa uma terceira chamada **mas não invalida a recovery URL de S1**.
A abertura direta desse URL não executa o handler; a aceitação pela Stripe
continua por verificar. Não se apresenta um mock como compra, expiração real,
revogação ou garantia de unicidade/concorrência PostgreSQL.

Fontes técnicas adicionais: [autenticação do simulador](https://github.com/stripe/stripe-mock/blob/v0.197.0/server/server.go),
[flags de binding](https://github.com/stripe/stripe-mock/blob/v0.197.0/main.go),
[release e checksums](https://github.com/stripe/stripe-mock/releases/tag/v0.197.0).

## Ordem dos eventos do webhook (correção de 10/12/2026)

Bug reproduzido: um `customer.subscription.deleted` de uma subscrição antiga,
entregue depois de uma subscrição nova ativa, punha a conta em FREE; um
`updated`/`created` atrasado reativava uma subscrição já cancelada.

Correção (`src/lib/stripe-sync.ts`): o `User` guarda a subscrição que decide o
plano (`stripeSubscriptionId`, `…Status`, `…CreatedAt` = `subscription.created`,
`…EventAt` = `event.created` do último evento aplicado). Regras, em
`subscriptionEventApplies()`:

- mesma subscrição: evento com `event.created` anterior ao último aplicado é
  ignorado; uma cancelada (`canceled`/`incomplete_expired`) nunca volta a ativa;
- outra subscrição: só uma mais recente (`created`) muda o estado, e uma que não
  está ativa nunca tira o acesso dado por uma ativa;
- ao cancelar a subscrição atual, lista as subscrições do cliente na Stripe e
  adota outra ainda ativa (ex.: criada pelo link de recuperação, fora do lock);
- cada evento corre numa transação com `pg_advisory_xact_lock` por cliente:
  uma falha a meio devolve 500 sem escrita parcial e a repetição é idempotente;
- `subscription.created` antes de `checkout.session.completed` liga o cliente
  pelo `metadata.userId`, só se essa conta ainda não tem cliente Stripe;
- founder: nenhum caminho escreve (regra fixa).

Migração aditiva `20261210130000_stripe_subscription_order` (4 colunas
opcionais; não altera dados). Provas: `tests/stripe-webhook-order.test.ts`
(falha no código anterior) e `tests/stripe-webhook.stripe-mock.integration.ts`
(stripe-mock 0.197.0 + assinatura real + PostgreSQL PGlite com todas as
migrações): mesmo evento 2x, fora de ordem, falha a meio, cancelamento antigo
depois de subscrição nova, e founders iguais antes/depois da migração.
Limite: o stripe-mock não guarda estado; status/created/customer de cada
objeto são definidos pelo cenário. Não prova nada sobre uma conta Stripe real.

## G3 real e recuperação externa: pendentes da direção

**G3 real não aprovado. Sem publicação nem distribuição de links recovery.**
O mock resolve a validação de contrato sem chave; não resolve a configuração
da conta nem o bypass externo. Não repetir a tarefa local à procura dessa prova.
Com uma conta exclusivamente de teste e identidades sintéticas, a direção deve:

1. Registar o HEAD, versão API e configuração efetiva de limitação de subscrições
   e portal, sem alterar configuração live. Verificar os IDs de preços de teste
   contra os valores aprovados, EUR e periodicidade; nunca inferir do mock.
2. Criar uma sessão PT e outra EN, sem compra/contactos; registar IDs, modo,
   moeda/valores, idiomas, URLs, promoção/recuperação e `livemode=false`.
3. Expirar S1 por API e ler novamente. Confirmar status expired, recovery URL e
   expires_at na conta de teste; guardar prova privada, sem distribuir o link.
4. Com o mesmo cliente sintético e fixtures de subscrição de teste, visitar
   diretamente o recovery URL de S1 após S2/subscrição existente, sem passar pelo
   handler. Verificar active/past_due/unpaid/paused e, separadamente, trialing/
   incomplete: o handler protege os seis estados, a documentação da configuração
   Stripe não promete os mesmos seis. Confirmar também a sessão recuperada já
   aberta e a corrida com novo checkout no handler. Não comprar/cobrar em live.
5. Registar se o checkout externo é recusado/redirecionado e se mantém apenas a
   subscrição esperada. Se algum caso não estiver protegido ou não puder ser
   provado, manter bloqueio e decidir a correção antes de publicar; não mascarar
   com cancelamento/reembolso tardio. Confirmar CI verde do HEAD importado.

Esta tarefa não altera conta Stripe, consentimentos, founders, preços, PR #40,
remetentes ou campanhas. Eventos comerciais novos comprovados: **zero contactos,
zero demonstrações, zero propostas e zero vendas**.

## Rollback para uma publicação futura

Sem deploy nesta tarefa. Antes de publicar, registar versão/imagem live e checksum
e guardar baseline novo. Se necessário, restaurar a versão anterior ou reverter
os commits de checkout do PR #39 no fluxo normal; não apagar clientes/
subscrições/registos. A migração `20261210130000_stripe_subscription_order` é
aditiva: com o código revertido as 4 colunas ficam sem uso e podem ficar; só se
for preciso removê-las, `ALTER TABLE "User" DROP COLUMN …` (ver o ficheiro). Não tocar em #35 ou #40 para fazer rollback.
Isso impede novos checkouts com recovery mas **não revoga URLs já emitidos**:
inventariar os IDs afetados na conta autorizada e escalar a resolução desses
links, sem enviar emails. Smoke PT/EN e diff ao live após rollback. Nenhuma
publicação/merge/alteração remota é autorizada automaticamente para este repo.
