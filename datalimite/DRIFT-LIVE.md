# datalimite.pt: deriva live vs main (G2) — regra antes de qualquer deploy

O live de datalimite.pt não é um build completo do main: foi feito por «sync do live → alteração → deploy» (remendos sobre exportações antigas). Por isso o `dist/` não está no git e um deploy completo a partir do main publica tudo o que o main tem à frente.

**Antes de publicar:**
1. `BUILD_DATE=$(date +%F) DIST_DIR=/tmp/dl-hoje node datalimite/build.mjs` e, com a data do último build do live, `DIST_DIR=/tmp/dl-antes`.
2. `node datalimite/scripts/drift-live.mjs --dist /tmp/dl-hoje --dist /tmp/dl-antes --out /tmp/dl-live` (só GET ao live; ver o cabeçalho do script para as classes).
3. Há ficheiros `so-live`? Parar: um deploy completo apagava-os; trazer a fonte para o main primeiro. `diferente` tem de ser lido um a um (main à frente, ou edição do live em falta no main).

## Medição de 23/12/2026 (job 1682, origin/main da9da29, live 463 ficheiros)
| Classe | Ficheiros |
|---|---|
| idêntico ao main de 23/12 | 93 |
| build (só datas de construção; build de 22/12) | 118 |
| feed-link (só faltam as 2 ligações RSS/JSON Feed, f016e64) | 229 |
| diferente | 23 |
| só no live | **0** |

Os 23 «diferente» são todos o main à frente do live, nenhum o contrário (cada um reproduzido byte a byte por um build do main com a alteração revertida):
- PR #151 (d401c27): datas de exames/ModA e fontes. 21 ficheiros: `/2027/04/`, `/proximos/`, `/sector/{estudantes,pais,professores}/`, `/concurso-professores-2027-2028/`, `/matriculas-pre-escolar-1-ano-2027-2028/`, `/imprensa/`, `/sobre/`, 5 `.ics`, 3 `feed.xml` de sector, `calendario.ics`, `prazos.json`, `llms.txt`, `llms-full.txt`.
- a3e1ad8 + 27dd13b: `/parcerias/` (descrição «14 dias», ligação absoluta a `prazos.json`).
- `sitemap.xml`: mesmas URLs; muda a posição da entrada do calendário escolar e os `lastmod`.

Limites: `functions/`, o Worker `datalimite-mailer` e `_redirects` não se leem de fora.
