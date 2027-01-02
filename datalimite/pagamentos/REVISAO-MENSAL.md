# Pagamentos da Segurança Social — revisão mensal

Fonte única: `datalimite/pagamentos/pagamentos-ss-2027.json`. O hub `/pagamentos-seguranca-social-2027/` e as 12 páginas mensais são geradas dele por `datalimite/pagamentos.mjs`. Hoje só entram no build com `PAGAMENTOS_PREVIEW=1` (noindex, fora do sitemap).

## Porque é mensal
A Segurança Social não publica calendário anual: publica um PDF por mês, no fim do mês anterior ou nos primeiros dias do mês. A 22/12/2026 só existia o de dezembro de 2026. Nunca se estimam datas.

## Onde se junta à revisão semanal dos prazos
A revisão semanal é `trabalho/datalimite/recorrente-datalimite-prazos.md` (cada=7d). Proposta de passo novo, a aplicar pela direção (este job não altera tarefas agendadas):

> 1b. **Pagamentos da Segurança Social.** Entre o dia 25 e o dia 8 de cada mês (e até aparecer), procura em https://www.seg-social.pt/ptss/pssd/pagamentos o PDF «Calendário de pagamentos da Segurança Social» do mês seguinte. Se existir, segue `datalimite/pagamentos/REVISAO-MENSAL.md`. Se não existir, só atualiza `verificado_em` dos meses por publicar. Fora dessa janela, não faz nada.

Custo: cerca de 15 min por mês, só nas semanas da janela.

## Passos quando o PDF do mês sai
1. Descarregar o PDF oficial, guardar o SHA-256 e extrair o texto: `pdftotext -layout calendario.pdf tests/fixtures/ss-calendario-<slug>.txt` (slug do mês no JSON, ex. `janeiro`).
2. No JSON, no mês correspondente: `estado: "publicado"`, `pdf_url`, `pdf_titulo`, `pdf_sha256`, `lido_em` (data de hoje), `nota_oficial` (frase do PDF sobre as pensões) e `linhas` (uma por prestação: `transferencia`, `vale_correio_a_partir` ou `null`, `citacao` copiada literalmente do PDF). Remover `verificado_em`.
3. `cd datalimite && PAGAMENTOS_PREVIEW=1 node build.mjs`; `npm test` (G0: cada data da página = JSON; cada citação existe no texto do PDF; as datas da citação = os campos).
4. Preview noindex e G1/G2 como no HANDOVER.md; PR por CI verde.

## Lançamento (decisão do Nuno)
Passar de pré-visualização a produção implica indexar o hub: tirar o `noindex`, entrar no sitemap e fazer IndexNow. Faz-se num passo separado, depois do OK do Nuno. O primeiro email de cada mês poder dar-lhe destaque é outra decisão, à parte (regra «uma marca por email»).
