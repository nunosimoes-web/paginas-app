# «A tua pergunta para 2027» — página pública de Ano Novo (RASCUNHO, brief 1702)

Rota: `/pergunta-2027` (só PT; `/en/pergunta-2027` devolve 404). Campanha: `utm_campaign=ano-novo-2027`.
Sem preço, sem upsell, sem email, sem campo de dados. A escolha da pergunta fica no ecrã (não vai ao servidor).

## Estado: rascunho. Publicar só com o OK do Nuno
- `noindex, nofollow` em qualquer domínio (`robots` em `page.tsx`); fora do sitemap; sem ligação em menus, cabeçalhos ou banners (teste `tests/pergunta-2027.test.tsx`).
- Para publicar (PR à parte): remover `robots` de `page.tsx`, acrescentar o caminho a `PUBLIC_PATHS` do sitemap, aplicar o patch do worker de contagem (abaixo).

## Amigos (planSource=founder)
`campaignView()` (em `src/lib/ano-novo-2027.ts`) passa por `seesNewExperience` (`audience.ts`): founder, conta anterior a 27/11/2026 ou data inválida → `redirect("/today")` antes de qualquer conteúdo, sem contagem e sem pedido ao servidor. A página não importa email, Stripe nem base de dados (teste). Não há envio a ninguém.

## Medição (onde o Mindwink já conta registos)
Eventos agregados (sem URL, cookie ou IP) em D1 `cognixhub-public-metrics`, tabela `daily_counts(day, project, event, total)`, via `countPublic`:
- `ano_novo_view` — visita à página (só visitantes sem sessão);
- `ano_novo_register` — clique em «Começar grátis»;
- `register_submit_success` (já existente) — registos concluídos (globais, sem campanha).
O link de registo leva `utm_source=pagina-pergunta&utm_medium=organico&utm_campaign=ano-novo-2027&utm_content=<tema>`.

**Pré-requisito antes de publicar:** o worker `cognixhub-public-metrics` rejeita eventos fora da lista (400, o cliente ignora). Aplicar `ano_novo_view` e `ano_novo_register` a `mindwinkEvents` (patch no resultado do job 1702) é uma alteração de produção, com backup e rollback do worker, e fica para o Grok depois do OK do Nuno.

Consultas (só leitura):

```sql
-- D1 cognixhub-public-metrics: visitas e cliques da campanha por dia
SELECT day, event, total FROM daily_counts
WHERE project='mindwink' AND event IN ('ano_novo_view','ano_novo_register','register_submit_success')
ORDER BY day, event;
```

```sql
-- PostgreSQL paginas (transação só de leitura): contas novas (sem founder) por dia desde o arranque
SELECT "createdAt"::date AS dia, count(*) AS contas_novas
FROM "User"
WHERE "planSource" IS DISTINCT FROM 'founder'
  AND "createdAt" >= timestamp '2026-11-27 14:00:00'   -- EXISTING_ACCOUNTS_BEFORE
  AND "createdAt" >= :arranque
GROUP BY 1 ORDER BY 1;
```

Limite conhecido: `User` não guarda origem/UTM (recomendação já registada em `trabalho/sala-mindwink/c13-medicao`), por isso as contas atribuídas à campanha lêem-se por diferença/ordem de grandeza entre `ano_novo_register` e as contas novas do mesmo dia, não por conta. Não se acrescenta coluna nem migração neste PR (a DIREÇÃO de 18/12 proíbe mexer no funil).

## Rollback
Antes de publicar: fechar o PR / apagar a pasta `src/app/[locale]/pergunta-2027`, `src/lib/ano-novo-2027.ts` e os dois tipos em `PublicCount.tsx`. Depois de publicar: `git revert -m 1 <merge>` e, se o patch do worker foi aplicado, repor a versão anterior do worker (não é preciso mexer em D1).
