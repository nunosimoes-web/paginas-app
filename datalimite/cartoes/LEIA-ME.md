# Cartões «Prazos desta semana» (1080×1350)

Gerados a partir do `prazos.json` do build. **Não são publicados nem agendados**: ficam só neste repositório (não entram em `dist/`).

- Gerar: `BUILD_DATE=AAAA-MM-DD node build.mjs && node cartoes.mjs --semanas 2027-01-04,2027-01-11 --out cartoes/2027-01`
- Cada semana vai de segunda a domingo e usa a mesma regra de ocorrências do email semanal (`lib/mail.js`). Mostra no máximo 5 datas; o resto aparece como «+ N prazos».
- Por semana: `.html` (texto que se rasteriza), `.json` (itens e datas) e `.png`. O PNG é feito com o Chrome (`CHROME_BIN` se não estiver no sítio habitual).
- G0: `tests/datalimite-cartoes.test.ts` confirma que cada data, título e fonte do cartão existem no `prazos.json`, que a contagem «+ N» fecha com o total da semana, que o texto cabe (estimativa + medição no Chrome) e que o cartão não ficou desatualizado face aos dados. Se um prazo mudar, o teste falha até se regenerar a pasta.
- Sem CTA de venda, sem preços. A data «Verificado a» é a mais antiga entre as datas verificadas dos prazos mostrados.
- **Rótulo por data (23/12/2026):** quando um prazo tem várias datas, o cartão só usa a descrição da data (em vez do título geral do prazo) se essa data tiver `descricao` **e** `ambito` em `data/*.json`. Exemplo: 4 de janeiro de 2027 aparece como «Início do 2.º período letivo · escolas públicas do continente, calendário de três períodos» (Despacho n.º 8368/2024, anexo I, 2026-2027: 2.º período começa a 4 de janeiro de 2027; a interrupção do Natal, anexo II, é de 16 a 31 de dezembro de 2026). O `id` do prazo não muda (é o endereço público da página). O `.json` do cartão guarda `titulo` (o que aparece), `titulo_prazo` (o título geral), `fonte_url` e `citacao`.
- **Exclusões:** `excluidos.json` retira uma ocorrência do cartão enquanto a sua regra de dia útil não estiver verificada em fonte oficial. A comunicação à Segurança Social «dia 10» (11 de janeiro de 2027) está fora por esse motivo; a DMR-AT fica porque o prazo cita o CPPT, art. 20.º. As exclusões constam do `.json` (`excluidos`) e não contam para «+ N prazos».

## Março de 2027 (job 1694, 23/12/2026)

- Semanas de 01, 08, 15, 22 e 29/03 (a última vai até 04/04), retrato e quadrado: `node cartoes.mjs --versao 2 --semanas 2027-03-01,2027-03-08,2027-03-15,2027-03-22,2027-03-29 --out cartoes/2027-03`.
- **Rastreio independente:** `node scripts/rastrear-cartoes.mjs --pasta cartoes/2027-03 --prazos <prazos.json do live> --prazos-build dist/prazos.json --ocr <binário de scripts/ocr-png.swift> [--fontes]`. Para cada PNG faz OCR ao próprio PNG (macOS Vision) e confirma que cada data e cada rótulo visíveis têm linha no `prazos.json` (ocorrência, rótulo, entidade, ligação, verificação, fonte e citação) e que cada item do `.json` está no PNG; o `.json` e o PNG não podem ter datas de mais nem de menos. Sem `--ocr` corre só a parte de dados (é o que o teste faz). `--fontes` abre as ligações oficiais (HTTP e citação literal).
- Compilar o OCR: `swiftc -O scripts/ocr-png.swift -o /tmp/ocr-png`.
- **Prazos que ainda não estão no `prazos.json`** (PR #158, pré-visualização noindex) não entram nos cartões. Quando o #158 for publicado, regerar março: o teste «cartão desatualizado» falha até lá, por desenho. Entrariam, entre outros, 31/03 «opção pela contabilidade organizada» e «consignação do IRS», e 01/03 «Modelo 25», «IRS: interior» e «IRS: comprovativo do estudante».

## Abril de 2027 (job 1710, 23/12/2026)

- Semanas de 05, 12, 19 e 26/04 (a última vai até 02/05), retrato e quadrado, mesmo gerador sem alterações: `node cartoes.mjs --versao 2 --semanas 2027-04-05,2027-04-12,2027-04-19,2027-04-26 --out cartoes/2027-04`. A semana de 29/03 a 04/04 já está em `2027-03`.
- Rastreio: `node scripts/rastrear-cartoes.mjs --pasta cartoes/2027-04 --prazos dist/prazos.json --ocr <binário de scripts/ocr-png.swift> [--fontes]` → 8 PNG, 28 itens, 0 órfãos. O verificador passou a tratar o sinal de grau «°» que o OCR devolve no lugar do ordinal «º» («4.º» lido «4.°»); sem isto, «Provas ModA 2027 (4.º e 6.º anos)» dava 4 falsos órfãos.
- **Prazos do PR #160 (pré-visualização noindex, ainda não publicado) não entram:** entram quando o #160 for publicado e o abril for regerado (o teste «cartão desatualizado» falha até lá, por desenho): 20/04 IVA: declaração recapitulativa (semana 19/04); 30/04 AIMI: declaração dos herdeiros da herança indivisa (semana 26/04). Os outros dois do #160 acabam em maio (20/05 e 31/05).
- **Provas ModA:** o cartão mostra o título do prazo em 27/04 e em 30/04. A data de 30/04 é o fim do período das provas práticas, não um dia de prova; a descrição por data só entra no cartão com `ambito` em `data/*.json`. Corrigir no `prazos.json` (fora do âmbito deste job) e regerar.
