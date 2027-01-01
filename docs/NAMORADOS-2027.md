# «Perguntas para fazer a dois» — página pública do Dia dos Namorados (RASCUNHO, brief 1725)

Rota: `/namorados-2027` (só PT; `/en/namorados-2027` devolve 404). Campanha: `utm_campaign=namorados-2027`. Data-alvo: 14/02/2027.
Sem preço, sem upsell, sem email, sem campo de dados. A escolha do tema fica no ecrã (não vai ao servidor).

## Conteúdo (gate do brief)
As perguntas são 9 peças que já existem em `data/content_365.json`, copiadas letra a letra (teste `tests/namorados-2027.test.tsx`). Nenhum texto novo da app.
Contagem na fonte (24/12/2026, main da9da29): 365 peças; 41 com `theme=relationships`, mas só 5 são mesmo sobre os outros; juntando as de outros temas (gratidão, limites, ansiedade) há 10 perguntas/exercícios que servem. **Nenhuma peça diz «casal» ou «parceiro»**: a página não afirma conteúdo exclusivo para casais.
**Antes de publicar:** todas as peças têm `needs_professional_review: true` (a revisão profissional está fora deste PR).

## Estado: rascunho. Publicar só com o OK do Nuno
- `noindex, nofollow` em qualquer domínio (`robots` em `page.tsx`); fora do sitemap; sem ligação em menus, cabeçalhos ou banners (teste).
- Para publicar (PR à parte): remover `robots` de `page.tsx`, acrescentar o caminho a `PUBLIC_PATHS` do sitemap, aplicar o patch do worker (abaixo).

## Amigos (planSource=founder)
`campaignView()` passa por `seesNewExperience` (`audience.ts`): founder, conta anterior a 27/11/2026 ou data inválida → `redirect("/today")` antes de qualquer conteúdo, sem contagem e sem pedido ao servidor. A página não importa email, Stripe nem base de dados (teste). Não há envio a ninguém.

## Eventos de medição
Eventos agregados (sem URL, cookie ou IP) em D1 `cognixhub-public-metrics`, tabela `daily_counts(day, project, event, total)`, via `countPublic`:
- `namorados_view` — visita à página (só visitantes sem sessão);
- `namorados_register` — clique em «Começar grátis»;
- `register_submit_success` (já existente) — registos concluídos (globais, sem campanha).
O link de registo leva `utm_source=pagina-namorados&utm_medium=organico&utm_campaign=namorados-2027&utm_content=<tema>`.

**Pré-requisito antes de publicar:** o worker `cognixhub-public-metrics` rejeita eventos fora da lista (400, o cliente ignora). Acrescentar `namorados_view` e `namorados_register` a `mindwinkEvents` é uma alteração de produção (backup e rollback do worker) e fica para o Grok depois do OK do Nuno. Patch de 1 linha no resultado do job 1725 (`entrega/worker-allowlist.patch`); **nada foi alterado em produção**.

```sql
-- D1 cognixhub-public-metrics: visitas e cliques da campanha por dia (só leitura)
SELECT day, event, total FROM daily_counts
WHERE project='mindwink' AND event IN ('namorados_view','namorados_register','register_submit_success')
ORDER BY day, event;
```

Limite conhecido: `User` não guarda origem/UTM, por isso as contas atribuídas lêem-se por ordem de grandeza (`namorados_register` vs contas novas do mesmo dia), não por conta. Sem migração (DIREÇÃO 18/12).

## Nota de integração com o PR #162 (`/pergunta-2027`)
Os dois PR tocam `src/components/PublicCount.tsx` em linhas diferentes (tipos dos eventos); se ambos forem fundidos, pode haver um conflito trivial de texto nessa zona. Os testes de cada campanha não se tocam.

## Rollback
Antes de publicar: fechar o PR / apagar `src/app/[locale]/namorados-2027`, `src/lib/namorados-2027.ts`, `tests/namorados-2027.test.tsx` e o tipo `Namorados` em `PublicCount.tsx`. Depois de publicar: `git revert -m 1 <merge>` e, se o patch do worker foi aplicado, repor a versão anterior do worker (não é preciso mexer em D1).
