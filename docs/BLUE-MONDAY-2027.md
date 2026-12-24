# «Blue Monday: o dia mais triste do ano?» — página pública (RASCUNHO, brief 1766)

Rotas: `/blue-monday-2027` (PT) e `/en/blue-monday-2027` (EN). Data-alvo: segunda-feira 18/01/2027. Campanha: `utm_campaign=blue-monday-2027`.
Sem preço, sem upsell, sem email, sem campo de dados. Nada do que se lê é guardado ou enviado.

## O que a página diz (e só isto)
Duas afirmações, ambas de páginas lidas a 24/12/2026 (job 1766, `intel.md`):
- **Origem em 2005, campanha da agência de viagens Sky Travel; «sem base científica sólida»** — Pplware, 19/01/2026.
- **Um psicólogo diz que não há evidências de um dia mais triste, mas segundas-feiras e inverno também são difíceis; estar triste é normal** — Observador, 15/01/2018 (Jesús Matos).
Não há percentagens, estudos nem alegações clínicas; o teste `não promete tratar, curar nem diagnosticar` falha se aparecerem «depressão», «ansiedade», «terapia», «%», etc.
**Não verificado:** posição oficial de Mind UK / Mental Health Foundation / Samaritans (página não lida), por isso não é citada.

## Exercício
Peça que já existe: `pc_e1d10ce5c83f` (EXERCISE, `self_criticism`, depth 1, mood `low`), copiada **letra a letra** em PT e EN (teste compara com `data/content_365.json`). Nenhum texto novo da app. **Antes de publicar:** a peça tem `needs_professional_review: true` (a revisão profissional está fora deste PR).

## Estado: rascunho. Publicar só com o OK do Nuno
- `noindex, nofollow` em qualquer domínio e idioma (`robots` em `page.tsx`); fora do sitemap; sem ligação em menus, cabeçalhos, banners ou mensagens (teste).
- Para publicar (PR à parte): remover `robots` de `page.tsx`, acrescentar o caminho a `PUBLIC_PATHS` em `src/app/sitemap.ts`. **Não fundir** antes: a fusão em `main` dispara o deploy do Coolify.

## Amigos (planSource=founder)
`campaignView()` passa por `seesNewExperience` (`audience.ts`): founder, conta anterior a 27/11/2026 ou data inválida → `redirect("/today")` antes de qualquer conteúdo. Conta nova com sessão vê a página com «Ir para o meu diário» em vez de «Começar grátis». A página é um Server Component: sem `"use client"`, sem `fetch`, sem armazenamento local, sem importar email, Stripe nem base de dados (teste).

## Medição
Só pelos parâmetros `utm_source=pagina-blue-monday&utm_medium=organico&utm_campaign=blue-monday-2027&utm_content=exercicio-1-minuto` no link de registo. **Não** acrescentei eventos de contagem (`PublicCount`): exigiriam alterar o worker `cognixhub-public-metrics` em produção e tocariam em `PublicCount.tsx`, onde os PR #162 e #166 já mexem. Se o Nuno quiser contagem, é um PR à parte depois destes. `User` não guarda origem/UTM: as contas atribuídas só se leem por ordem de grandeza.

## Rollback
Antes de publicar: fechar o PR / apagar `src/app/[locale]/blue-monday-2027`, `src/lib/blue-monday-2027.ts`, `tests/blue-monday-2027.test.tsx`, este ficheiro. Depois de publicar: `git revert -m 1 <merge>`. Sem migrações, sem worker, sem D1.
