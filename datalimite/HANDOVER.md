# Handover — datalimite.pt (teste dos 50 €)

Estado a 13/12/2026, 14:30 (Lisboa). Escrito para o agente que continua o trabalho.

## 1. Objetivo

Teste com orçamento fechado de **50 € no total**, aprovado pelo Nuno. É uma exceção à decisão `zz_decisao_sem_pago_2026_11_16`, válida só para este projeto.

O teste é um alerta semanal gratuito, por email, com os prazos oficiais em Portugal (fiscais, Segurança Social, educação, justiça e outros), organizados por sector. O site é feito para aparecer bem no Google e nos assistentes de IA. Os anúncios na Meta servem para medir quanto custa cada inscrição.

- **Hipótese:** 50 ou mais inscritos em 14 dias, a menos de 1 € por inscrição.
- **Critério de paragem:** se cada inscrição custar mais de 2 €, encerrar o teste e escrever o que se aprendeu.

## 2. O que já está no ar

**Site estático: https://datalimite.pages.dev**
- **Conteúdo:** 106 prazos verificados, cada um com a fonte oficial e a citação do texto que fixa a data. Ao todo são 138 páginas: uma por prazo, uma por sector (11 sectores), uma por mês, mais `/proximos/`, `/sobre/`, `/privacidade/`, `/cancelar/` e 404.
- **Marcação para o Google:** JSON-LD com FAQPage, BreadcrumbList, Dataset e ItemList.
- **Ficheiros públicos:** `llms.txt`, `llms-full.txt`, um `robots.txt` que deixa entrar os robôs de IA, `sitemap.xml`, `prazos.json` (CC BY 4.0), `calendario.ics` e um `.ics` por prazo e por sector.
- **Endereço principal:** em todas as páginas já é `https://www.datalimite.pt`, para quando o domínio estiver ativo.
- **PageSpeed em telemóvel:** 100 em performance, 96–97 em acessibilidade, 100 em boas práticas, 100 em SEO.

**Funções do site (Cloudflare Pages Functions)**
- `functions/api/subscribe.js`: guarda a inscrição e envia as boas-vindas.
- `functions/api/unsubscribe.js`: cancelamento. Funciona por POST com o token, e também como "one-click" a partir do cabeçalho List-Unsubscribe do email.
- `functions/api/hit.js`: medição sem cookies.
- `functions/api/feedback.js`: formulário de erros.
- `functions/_middleware.js`: regista as visitas de robôs (Googlebot, GPTBot, ClaudeBot…).

**Emails**
- `lib/mail.js` monta os emails (boas-vindas e alerta semanal) e envia-os.
- `mailer/` é o Worker `datalimite-mailer`. Corre à segunda-feira às 07:15 UTC, envia o alerta e apaga os inscritos que cancelaram há mais de 30 dias.
  - Corre à mão com `POST /run` e o cabeçalho `x-admin-key`. A chave está no cofre, em `datalimite_mailer_admin_key`.
  - Opções: `?dry=1` só conta os emails sem enviar; `?only=email` envia só a esse inscrito.
- O envio passa pela API transacional do Listmonk (https://email.parentclasses.org), com o template **96**, em modo `subscriber_mode: "external"`. Os inscritos não são guardados no Listmonk e os emails não levam links nem rastreio dele. Remetente: `datalimite.pt <alertas@datalimite.pt>`.
- **O envio está DESLIGADO** (`SEND_ENABLED=0`, tanto no Pages como no Worker). Quando é preciso um email, o sistema só regista `desligado` na tabela `sends`.
- Testes feitos em produção: inscrição, boas-vindas registadas como `desligado` e cancelamento. Os dados de teste foram apagados.

**Base de dados D1 `datalimite`** (id `7c6513f9-d2f2-4a8d-8ea0-5abb4727428d`, binding `DB`)
- `subscribers`: email UNIQUE, sectors, utm_*, page, consent_at, token, welcomed_at, unsubscribed_at.
- `sends`: subscriber_id, kind (`welcome`/`weekly`), week, ok, status, info.
- `hits`: path, ref, utm_*, ev, country, ua_bot, vid.
- `feedback`.

**Código**
- Repositório `nunosimoes-web/paginas-app`, pasta `datalimite/`, ramo `claude/focused-goldberg-ecgmf7`, **PR #49** (rascunho, CI verde).
- Gerar o site: `cd datalimite && node build.mjs` (variáveis opcionais: `BUILD_DATE`, `BASE_URL`). O resultado fica em `dist/`.
- Publicar o site: `wrangler pages deploy dist --project-name datalimite --branch main`.
- Publicar o Worker: `cd mailer && wrangler deploy`. Segredos do Worker: `LM_TOKEN`, `ADMIN_KEY`.
- Conta Cloudflare: `6557c80ce116e6b15e064bf7e9a11e3c`. Token de Pages/Workers/D1/DNS na skill infra-init. **Esse token não cria zonas nem mexe no registrar.**

## 3. Bloqueio principal: o domínio datalimite.pt

- **Compra:** feita na Hostinger, conta Páginas e Metáforas, chave do cofre `hostinger_api_token_paginasemetaforas`.
  - Encomenda **67566989**, subscrição **16A32zVdgOcEWBNH4**.
  - 129,14 BRL com IVA, cerca de 20,5 €.
- **Perfil WHOIS correto:** **17004472** (NIPC 517469111 com 9 dígitos). O perfil 17004316 está errado: tem o prefixo PT e o .pt rejeita-o.
- **Estado na Hostinger:** `failed`. O pedido `POST /api/domains/v1/portfolio/datalimite.pt/setup`, com owner, admin, billing e tech = 17004472, devolve sempre:
  > [Domains:2025] The domain owner's .pt registry account (PERR-284674-ADNS) must complete NIS2 verification first.
- **A verificação NIS2 está feita.** O Nuno concluiu-a hoje às 12:57 no registo.pt.pt. A entidade PÁGINAS E METÁFORAS - UNIPESSOAL LDA., identificador PERR-284674-ADNS, aparece como "Verified (Valid until 2029-12-13)", com email (nsimoes00@gmail.com) e telefone verificados.
- **A Hostinger continua a recusar.** Houve tentativas de 10 em 10 minutos desde então e todas falharam. A repetição automática termina por volta das 15:00.
- **Próximo passo: o suporte da Hostinger** (chat do hPanel, sessão do Nuno no Chrome do M2). É preciso pedir-lhes que atualizem o estado NIS2 do lado deles e concluam o registo. Mensagem pronta:
  > Olá. Encomenda 67566989, domínio datalimite.pt (subscrição 16A32zVdgOcEWBNH4). O registo falha com "[Domains:2025] The domain owner's .pt registry account (PERR-284674-ADNS) must complete NIS2 verification first". A entidade PERR-284674-ADNS (Páginas e Metáforas Unipessoal Lda, NIPC 517469111) já tem a verificação NIS2 concluída no registo.pt.pt, válida até 13/12/2029, com email e telefone verificados (captura em anexo). Podem atualizar o estado do lado da Hostinger e concluir o registo? Obrigado.
- **Anexo para o suporte:** uma captura de https://registo.pt.pt/Domain.aspx, que está aberto no Chrome do M2. O Nuno também tem uma fotografia do ecrã.
- **Porque não fiz eu este passo pelo Mac:** o Claude Code a correr no M2 não conseguiu controlar o Chrome.
  - O Chrome tem desligado "Permitir JavaScript de eventos Apple".
  - O `osascript` não tem Acessibilidade. Quem o macOS considera responsável é o `claude.app` interno em `~/Library/Application Support/Claude/claude-code/…`, por causa do helper `disclaimer`, e não o Claude.app.
  - Mesmo com o `swift`, que aparece como `AXIsProcessTrusted() = true`, a barra de menus do Chrome não respondeu pela API de acessibilidade.
  - O Codex também tentou duas vezes e falhou: a extensão do Chrome estava "indisponível" e o controlo do ecrã esgotou o tempo. Os registos estão em `~/Downloads/datalimite/` no M2: `codex-log.txt`, `codex-log2.txt` e `resultado-codex.md`.
  - Não houve nenhuma submissão, pagamento ou alteração de conta.

## 4. Depois de o domínio estar ativo

1. **DNS na Hostinger** (API `/api/dns/v1/zones/datalimite.pt`):
   - `CNAME www → datalimite.pages.dev`.
   - Reencaminhar o domínio sem www para `https://www.datalimite.pt` (`POST /api/domains/v1/forwarding`).
   - O domínio personalizado `www.datalimite.pt` já está adicionado ao projeto Pages, com validação por HTTP. Confirmar que fica ativo e com SSL.
2. **Email:**
   - Autenticar `datalimite.pt` na **Brevo**: Remetentes, domínios e IPs → Domínios. A API da Brevo só aceita IPs autorizados, por isso este passo faz-se no painel.
   - Pôr na Hostinger os registos DKIM, brevo-code, SPF (`include:spf.brevo.com`) e DMARC.
   - Mudar `SEND_ENABLED` para `1` no Pages (deployment_configs) e no `mailer/wrangler.toml`, e publicar.
   - Testar com `POST /run?only=<email do Nuno>`. Isto também envia as boas-vindas que ficaram por enviar.
3. **Indexação:** verificar o domínio no Google Search Console (registo TXT), submeter `sitemap.xml` e avisar o Bing pelo IndexNow.
4. **Anúncios Meta:**
   - Conta **309145709945243** (conta pessoal do Nuno), página **126250560458044** (Páginas e Metáforas).
   - **Não usar contas de clientes:** Santander 566274345418870, ANFT 841644552922829, Fledge.
   - Orçamento **total** (lifetime) de até cerca de 29 €, durante cerca de 10 dias, com objetivo de tráfego ou de visualizações da página de destino.
   - Links com UTM para www.datalimite.pt.
   - Criativos prontos (1080×1080): geral, empresas e estudantes. Estão na scratchpad da sessão anterior; refazer a partir das datas abaixo se não estiverem acessíveis.
     - Geral: 21 dez, contribuições dos independentes · 31 dez, IUC das matrículas de dezembro · 1 mar, validar faturas no e-Fatura.
     - Empresas: 20 jan, IVA mensal · 31 jan, declaração trimestral · 31 mar, aprovação de contas.
     - Estudantes: 18 fev, Erasmus KA1 · 19 mar, inscrição nos exames · 6 ago, 1.ª fase do ensino superior.
   - Registar cada gasto no cofre, em `datalimite_orcamento`.
5. **Acompanhamento:** relatório aos 7 e aos 14 dias com custo por inscrição, inscritos por sector, visitas orgânicas e de robôs, e a decisão de continuar ou encerrar.

## 5. Orçamento (cofre: `datalimite_orcamento`)

| Item | Valor |
|---|---|
| Domínio .pt, 1 ano | cerca de 20,5 € (gasto) |
| Disponível para anúncios | cerca de 29,5 € |
| Teto total | 50 € (não ultrapassar) |

## 6. Regras

- Nunca escrever segredos no chat nem no repositório. Usar sempre as chaves do cofre D1 `claude-secrets` (`b5e74e8e-b8c8-4c90-b4e5-529be3ea33d8`).
- Não partilhar nem pedir códigos de verificação.
- Não usar os créditos de domínio grátis da ANFT na Hostinger.
- Nada da marca Parent Classes nos emails nem no site. O datalimite.pt tem identidade própria.

## 7. Calendários em PDF 2027 (pré-visualização, 22/12/2026)

Dois PDF A4 de uma página, gerados no build a partir de `prazos.json` (a mesma lista, por isso nunca diferem das datas do site):
`calendario-forense-2027.pdf` (férias judiciais, feriados nacionais, regra de contagem, calendário do ano) e `calendario-fiscal-2027.pdf` (empresas e independentes, todas as datas de 2027 com a ligação de cada prazo). Licença CC BY 4.0, «datalimite.pt» e a data de verificação no rodapé, descarga direta sem formulário. Página `/calendarios-pdf/`, `noindex` e fora do sitemap.

- **Ligado por variável:** `CALENDARIOS_PDF=1 node build.mjs`. Sem a variável a build é byte a byte igual à anterior (produção intacta; teste G0 `tests/datalimite-calendarios-pdf.test.ts`). `DIST_DIR=/caminho` muda a pasta de saída (usado pelos testes).
- **Código:** `datalimite/calendarios-pdf.mjs` (PDF escrito à mão, sem dependências, reprodutível); chamado em `main()` de `build.mjs`, logo a seguir a escrever `prazos.json`.
- **Revisão semanal dos prazos:** o passo 4 da recorrente (`node build.mjs`) já regenera os PDF sempre que a variável está ligada; não há nada para correr à parte. Quando se ligar em produção, acrescentar `CALENDARIOS_PDF=1` ao comando de build do deploy e ao passo 4 da recorrente (não está feito: a direção decide). O G0 falha se uma data do PDF deixar de ser a de `prazos.json` ou se um prazo novo de empresas/independentes (Autoridade Tributária, Segurança Social, ACT, RCBE, sociedades) ficar fora do calendário fiscal.
- **Para publicar** (decisão da direção, não feita): tirar `noindex: true` e o cabeçalho `X-Robots-Tag` em `build.mjs`, pôr `/calendarios-pdf/` em `urls` (sitemap) e ligar a página a partir de `/sectores/`, `/sector/juristas/` e `/sector/empresas/`; depois G1, G2 e G6 como em qualquer página nova.
- **Limites conhecidos:** a regra de contagem do PDF forense espelha a da ferramenta `/contar-prazo-judicial/` (processo civil: CPC art. 138.º, n.os 1 e 2; Código Civil art. 279.º; LOSJ art. 28.º). Se essa regra mudar, mudar também `REGRAS` em `calendarios-pdf.mjs`. O PDF não é «tagged» (sem estrutura para leitores de ecrã); o texto é selecionável e as ligações são clicáveis.

## 8. Calendário escolar 2026/27 (23/12/2026)

Página `/calendario-escolar-2026-27/`, PDF de 1 página A4, `.ics` e `.json`, a partir de **`datalimite/calendario-escolar.json`**: uma linha por data, com artigo do despacho, ligação ao Diário da República e data de leitura. Só fontes oficiais: Despacho n.º 8368/2024 (calendário, Anexos I a IV), n.º 10430/2026 (2.ª alteração: início do 1.º período dos cursos científico-humanísticos a 21/09/2026) e n.º 15113-A/2026 (exames, publicado a 15/12/2026; o n.º 6 do 8368/2024 remete a avaliação externa para regulamentação própria).

- A compilação normal inclui a página no sitemap e permite a indexação. Para reproduzir a prévia sem indexação usar `CALENDARIO_ESCOLAR=1`. O valor `0` exclui a página e as descargas nos testes de isolamento.
- **Código:** `calendario-escolar.mjs` (carrega, valida e gera o `.ics`), `gerarEscolar` em `calendarios-pdf.mjs` (mesmo gerador de PDF dos calendários 2027), `pageCalendarioEscolar` em `build.mjs`.
- **G0:** o teste lê a página, o PDF e o `.ics` de forma independente e compara cada data com o JSON; compara também com os prazos que já existem (`fim-1-periodo-ferias-natal-2026`, `interrupcao-carnaval-2027`, `fim-2-periodo-ferias-pascoa-2027`, `fim-aulas-*`, `fim-ano-letivo-pre-escolar-1-ciclo-2027`).
- **Manter:** o despacho 8368/2024 cobre ainda 2027/28; para o ano seguinte, acrescentar as linhas e a data de leitura. Se o ministério voltar a alterar o anexo (como fez em 21/08/2026), reler o Diário da República e mudar só o JSON.

## 9. Datas de alteração no sitemap (27/12/2026)

A build usa a data válida mais recente entre a fonte daquele URL e `lastmod.json`. Este ficheiro foi inicializado a partir do histórico Git, comparando o título, a descrição e o conteúdo principal de cada URL com uma data de build fixa. Fica na árvore para funcionar também em `git archive`.

Ao alterar conteúdo numa ficha de prazo, registar a data em `atualizado` na ficha. Nos restantes URLs, atualizar a data de conteúdo na própria fonte quando esta a fornece ou na entrada desse URL em `lastmod.json`. Incluir os índices ou agregados cujo conteúdo tenha mudado de forma relevante. Preservar as datas dos restantes URLs. Quando nenhuma data está documentada, a entrada do sitemap contém apenas `loc`.
