# Checkout recovery — PR #39

Revisão de 09/12/2026. **Não publicar até concluir G3 e resolver a proteção do
caminho externo de recuperação.** Não há envio/agendamento de emails neste PR.

## Contrato e correções

- Nova sessão: `pt-PT`, `pt` ou idioma ausente/desconhecido usam Stripe `pt`;
  `en` usa `en`. URLs de sucesso/cancelamento conservam `/en` ou o caminho PT.
- `after_expiration.recovery.enabled=true` só configura novas sessões. O URL
  aparece depois da expiração; a resposta do handler continua só com `url`.
- O SDK instalado é `stripe@23.2.0`; `SessionCreateParams` aceita esses idiomas
  e opções. A API efetiva continua fixada em `2024-06-20` em `src/lib/stripe.ts`;
  validar essa combinação em G3, não confundir tipos recentes com prova remota.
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

## G3 pendente (sem cobrança)

Nenhuma chave de teste foi disponibilizada ao ambiente/clone desta execução.
Com identidade sintética e credenciais explicitamente de teste, a direção deve:

1. Criar uma sessão PT e outra EN, sem compra nem contactos; confirmar preço
   aprovado, EUR, modo, idioma, URLs e opções de promoção/recuperação.
2. Expirar as sessões de teste e recuperar os objetos para confirmar
   `after_expiration.recovery.url`, validade e `livemode=false`.
3. Validar o bypass descrito acima com fixtures de conta de teste e documentar
   os estados cobertos; não criar subscrições/cobranças reais para esse efeito.
4. Confirmar no CI do HEAD entregue todos os checks obrigatórios verdes.

Preço/moeda observados apenas nas páginas públicas em 09/12/2026: Plus
4,99 EUR/mês ou 39 EUR/ano e relatório 9 EUR. Fonte:
[/precos](https://mindwink.cognixhub.com/precos) e
[/en/precos](https://mindwink.cognixhub.com/en/precos).
Esses textos não comprovam que os price IDs de teste correspondam a esses valores.

## Rollback para uma publicação futura

Sem deploy nesta tarefa. Antes de publicar, registar versão/imagem live e checksum
e guardar baseline novo. Se necessário, restaurar a versão anterior ou reverter
os commits de checkout do PR #39 no fluxo normal; não executar migrações nem
apagar clientes/subscrições/registos. Não tocar em #35 ou #40 para fazer rollback.
Isso impede novos checkouts com recovery mas **não revoga URLs já emitidos**:
inventariar os IDs afetados na conta autorizada e escalar a resolução desses
links, sem enviar emails. Smoke PT/EN e diff ao live após rollback. Nenhuma
publicação/merge/alteração remota é autorizada automaticamente para este repo.
