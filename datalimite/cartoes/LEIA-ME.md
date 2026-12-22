# Cartões «Prazos desta semana» (1080×1350)

Gerados a partir do `prazos.json` do build. **Não são publicados nem agendados**: ficam só neste repositório (não entram em `dist/`).

- Gerar: `BUILD_DATE=AAAA-MM-DD node build.mjs && node cartoes.mjs --semanas 2027-01-04,2027-01-11 --out cartoes/2027-01`
- Cada semana vai de segunda a domingo e usa a mesma regra de ocorrências do email semanal (`lib/mail.js`). Mostra no máximo 5 datas; o resto aparece como «+ N prazos».
- Por semana: `.html` (texto que se rasteriza), `.json` (itens e datas) e `.png`. O PNG é feito com o Chrome (`CHROME_BIN` se não estiver no sítio habitual).
- G0: `tests/datalimite-cartoes.test.ts` confirma que cada data, título e fonte do cartão existem no `prazos.json`, que a contagem «+ N» fecha com o total da semana, que o texto cabe (estimativa + medição no Chrome) e que o cartão não ficou desatualizado face aos dados. Se um prazo mudar, o teste falha até se regenerar a pasta.
- Sem CTA de venda, sem preços. A data «Verificado a» é a mais antiga entre as datas verificadas dos prazos mostrados.
