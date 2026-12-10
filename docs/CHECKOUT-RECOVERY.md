# Checkout recovery — PR #39

Revisão de 10/12/2026 (fecho, cl/Opus). **Desenho final: sem recovery URL da
Stripe; a recuperação de um checkout expirado passa sempre pelo handler.**
Não há envio/agendamento de emails neste PR.

## Decisão de desenho (10/12/2026) e porquê

Problema: com `after_expiration.recovery.enabled=true`, visitar o URL de
recuperação cria **dentro da Stripe** uma cópia da sessão expirada, sem passar
por `POST /api/stripe/checkout`. Esse caminho escapa ao lock por conta, à
recusa de subscrições existentes e à reutilização de sessões abertas: S1 expira
→ a app cria S2 → o cliente assina → o link de S1 ainda abre um checkout que
pode criar uma 2.ª subscrição. Os testes locais não podiam provar o contrário.

Opções avaliadas:

1. **Desligar `after_expiration.recovery` e recuperar pelo handler — escolhida.**
   Remove o caminho externo em vez de o vigiar. Toda a sessão de subscrição é
   criada pelo handler, sob `pg_advisory_xact_lock`, só quando o cliente não tem
   subscrição viva (active, trialing, past_due, unpaid, incomplete, paused) nem
   outra sessão de subscrição aberta. Logo há no máximo uma sessão de subscrição
   completável por cliente, e só quando não existe subscrição: a duplicação
   deixa de ter caminho. Custo: perde-se o link da Stripe, que **ninguém
   enviava** (a app não tem remetente nem trata `checkout.session.expired`).
   Recuperar = voltar a `/precos` e carregar no botão (nova geração com chave
   idempotente `mw-checkout-<user>-<plan>-<sessão anterior>`).
2. Guarda no webhook que cancela/reembolsa a 2.ª subscrição — rejeitada como
   mecanismo principal: o cliente seria cobrado primeiro e corrigido depois
   (regra fixa do dinheiro; um reembolso é movimento real), e há janela entre a
   cobrança e o webhook. Fica apenas a **deteção** (abaixo), sem dinheiro.
3. Limitar subscrições na configuração da conta Stripe — depende da conta e do
   portal, não cobre trialing/incomplete e não é testável aqui. Não usada.

Sem exposição herdada: o código em produção (main até f1e81f3) nunca pediu
`after_expiration`, por isso **não existem links de recuperação emitidos** que
precisem de ser revogados.

Defesa em profundidade (`src/lib/stripe-sync.ts`): se um
`checkout.session.completed` de subscrição chegar para uma conta que já tem
outra subscrição ativa registada, o webhook regista
`[stripe] duplicate_subscription_detected user=… kept=… new=… session=…`,
mantém o plano e não cancela, reembolsa nem altera nada na Stripe. Tratar à mão
pela direção, com OK do Nuno para qualquer reembolso.

Provas determinísticas:

- `src/app/api/stripe/checkout/route.test.ts`: igualdade exata dos parâmetros
  (sem `after_expiration`) nos 3 planos × PT/EN; «never asks Stripe for a
  recovery URL»; S1 expirada → S2 pelo handler → subscrição ativa → 409.
  Contra o desenho antigo: 11 testes falham.
- `tests/stripe-mock.integration.ts`: o corpo form-encoded que chega ao
  stripe-mock não tem nenhuma chave `after_expiration*`.
- `tests/stripe-webhook-order.test.ts`: 2.ª subscrição é detetada e registada
  sem chamadas de dinheiro; subscrição nova depois de cancelada não é alarme.

## Contrato e correções

- Nova sessão: `pt-PT`, `pt` ou idioma ausente/desconhecido usam Stripe `pt`;
  `en` usa `en`. URLs de sucesso/cancelamento conservam `/en` ou o caminho PT.
- Sem `after_expiration` (ver decisão acima); a resposta do handler continua
  só com `url`.
- O SDK instalado é `stripe@23.2.0`; `SessionCreateParams` aceita esses idiomas
  e opções. A API efetiva continua fixada em `2024-06-20` em `src/lib/stripe.ts`;
  O teste com stripe-mock confirma o header emitido, mas não valida essa
  versão histórica: o simulador usa o schema que acompanha a release fixada.
  Validar a combinação em G3 real; tipos recentes não são prova remota.
- `allow_promotion_codes=true` mantém-se na sessão. Não se cria cupão nem se
  muda preço, moeda, país, plano, quantidade ou metadados.
- JSON null/não objeto passa a devolver 400 `bad_request` antes da transação,
  em vez de erro no acesso a `body.plan`. JSON malformado continua recusado.
- Founders continuam bloqueados antes de qualquer chamada Stripe; sessões
  abertas são reutilizadas com idioma/configuração originais, sem atualização
  retroativa. Mantidos autenticação, allowlist de planos, lock transacional,
  recusa de subscrições existentes, chave idempotente por cliente/geração.
- `/precos` e `/en/precos` passam a ter metadata noindex/nofollow fora do
  domínio canónico configurado, coerente com `robots.txt`. Conteúdo/preços
  públicos e metadata do domínio canónico não mudam.

## Limite da recuperação (histórico)

O bloqueio de 10/12 (link da Stripe fora do handler) foi resolvido pela
decisão acima: o link deixou de ser pedido. A [documentação oficial](https://docs.stripe.com/payments/checkout/abandoned-carts)
confirma que a cópia é feita pela Stripe; por isso a solução é não a ativar.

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

## G3 real (compra com cupão 100 %, caminho preferido do Nuno, OK 10/12 12:19)

O stripe-mock fica para o que uma compra real não reproduz (eventos repetidos ou
fora de ordem). A compra de ponta a ponta faz-se em produção, no Chrome, com um
cupão de 100 % criado pelo Grok (máx. 3 usos, 48 h, só emails internos,
desativado no fim). Pedido e sequência exata:
`~/agentes/quadro/grok/` (ficheiro `*-mindwink-cupao-100-pedido.md`) e
`~/agentes/trabalho/dir-mindwink-checkout/g3-sequencia.md`. Não comprar antes de
o cupão existir; nunca com conta founder.

## Rollback

Antes de publicar: backup da base (`pg_dump -Fc`, `pg_restore --list`, SHA-256)
e imagem atual preservada com tag de backup. Se a app partir depois do deploy:
repor o commit anterior no Coolify (`git_commit_sha` = SHA da main antes do
merge) ou a imagem de backup. A migração `20261210130000_stripe_subscription_order`
é aditiva (4 colunas opcionais em "User"): com o código revertido ficam sem uso
e não se apagam. Não restaurar o dump por cima de atividade posterior. Como o
desenho final não pede recovery URLs, o rollback não deixa links pendentes.
Não tocar em #35 ou #40 para fazer rollback. Founders: contagem e hash antes e
depois, só leitura.
