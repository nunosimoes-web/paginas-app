// Cada guia trata uma tarefa distinta. Não cria outra ocorrência no calendário.
const AT = "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/";
const irc = n => AT + "CIRC_2R/Pages/irc" + n + ".aspx";
const dmr = "dmr-at-2027";
const ircDez = "irc-pagamento-por-conta-dezembro-2026";
const irsDez = "irs-pagamento-por-conta-dezembro-2026";
const ti = "trabalhadores-independentes-declaracao-trimestral-2027";
const iva = "iva-trimestral-4t-2026";
const cc = "renovacao-cartao-cidadao-regra";
const carnaval = "interrupcao-carnaval-2027";
const natal = "subsidio-de-natal-2026";
const instrucoes = ["Portaria n.º 69/2026/1, instruções da DMR", "https://files.diariodarepublica.pt/1s/2026/02/03000/0001000021.pdf"];
const entrega = ["Diário da República, DMR, artigo 2.º", "https://diariodarepublica.pt/dr/legislacao-consolidada/portaria/2024-933766749"];
const pagamento = ["Código do IRC, artigo 104.º", irc(104)];
const irs = ["Código do IRS, artigo 102.º", AT + "cirs_rep/Pages/irs102.aspx"];
const diaUtil = ["CPPT, artigo 20.º", AT + "cppt/Pages/cppt20.aspx"];
const levantamento = ["IRN, levantamento do cartão", "https://justica.gov.pt/Servicos/Levantar-o-Cartao-de-Cidadao"];
const subsidio = ["Segurança Social, guia das prestações compensatórias, pp. 4–6 e 9", "https://www.seg-social.pt/storage1/files/5004-PrestacoesCompensatoriasSubsidiosFeriasNatalOutrosSemelhantes-v4-21-h9EstyfStr_FXVsRE0oOHw.pdf#page=6"];

const faturas = "comunicacao-faturas-at-2027";
const inventarios = "comunicacao-inventarios-2027";
const titulares = "declaracao-rendimentos-titulares-2027";
const modelo10 = "modelo-10-2027";
const dl198 = "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Decreto-Lei%20n%20_198_2012_24_08.pdf";
const ajudaAT = "https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/questoes_frequentes/Pages/";
const atrasoAT = ["RGIT, artigo 117.º, n.os 1 e 9", AT + "rgit/Pages/rgit117.aspx", "constitui contraordenação grave, punível com coima"];
const semFaturas = ["AT, inexistência de faturação", "https://info.portaldasfinancas.gov.pt/pt/faturas/Pages/faqs-00993.aspx", "Comunicação mensal por inexistência de faturação"];
const ajudaInventario = ["AT, comunicação de inventários", ajudaAT + "faqs-00628.aspx", "Deverá selecionar todos os ficheiros e proceder à submissão destes de uma só vez."];
const domingo = [...diaUtil, "para o primeiro dia útil seguinte"];
const agendaAT = "A data resulta da lei em vigor e aguarda confirmação na Agenda Fiscal de 2027.";

const inscricao = "inscricao-exames-nacionais-2027";
const regulamento = "https://files.diariodarepublica.pt/2s/2026/02/037000000/0016900235.pdf";
const piepe = "https://jnepiepe.dge.mec.pt/";

export const guias = [
  {
    id: "corrigir-declaracao-remuneracoes-seguranca-social",
    prazo: "confirmacao-remuneracoes-seguranca-social-dia-20-2027",
    sector: "empresas",
    verificado: "2026-12-30",
    pergunta: "Como substituir a declaração de remunerações na Segurança Social?",
    resposta: "Se já declara dezembro pelo novo modelo, comunique o valor total correto de cada remuneração até 20 de janeiro de 2027. Só precisa de substituir os registos com erro.",
    contexto: "Por exemplo, se o portal mostra 80 € de comissões e o trabalhador recebeu 110 € de comissões nesse mês, indique 110 €. Se escrever 30 €, é esse o valor que ficará registado.",
    fontes: [
      ["Código Contributivo, artigo 40.º, n.os 7 a 9", "https://files.diariodarepublica.pt/1s/2025/12/23600/0000200005.pdf#page=3", "até ao dia 20 do mês seguinte"],
      ["Segurança Social, guia da Simplificação do Ciclo Contributivo (SCC), C13 e C14", "https://www.seg-social.pt/ptss/pssd/documento/cmwwd1jfw0dhzeu3zglmwm1oz#page=12", "o valor a comunicar é o valor total devido naquela natureza e naquele mês"],
      ["Decreto Regulamentar n.º 1-A/2011, artigos 22.º, 25.º e 26.º, na redação de 2025", "https://files.diariodarepublica.pt/1s/2025/12/23600/0000600012.pdf#page=4", "nos dois meses seguintes ao mês da declaração"],
    ],
    tarefa: "Como corrigir uma remuneração no novo modelo?",
    passos: [
      "Abra o apuramento no programa de salários ligado à Segurança Social. Se a empresa tiver menos de 10 trabalhadores, pode usar o Portal da Segurança Social.",
      "Selecione o trabalhador e o mês a que respeita o erro. Compare os dias e cada tipo de remuneração com o recibo.",
      "Na linha que precisa de corrigir, comunique o total devido nesse mês para esse tipo de remuneração. Mantenha os restantes registos se estiverem certos.",
      "Confira o novo apuramento e guarde o comprovativo. Se receber uma mensagem de rejeição, verifique o motivo e volte a comunicar o valor corrigido.",
    ],
    faq: [
      ["E se a empresa só entrou na SCC em janeiro de 2027?", "Nesse caso, ainda entrega dezembro pelo modelo anterior. Verifique a data de adesão antes de aplicar estes passos."],
      ["Como anular um registo lançado por engano?", "Se o registo não devia existir, substitua os dias e o valor desse registo por zero. Se só o montante estiver errado, indique o total correto."],
      ["Posso corrigir depois do dia 20?", "Sim. Sem intervenção, o sistema aceita os valores apurados. Pode corrigir nos dois meses seguintes ao mês da declaração. Para uma declaração de janeiro de 2027, são fevereiro e março. Depois, a correção conta como tardia e pode exigir um pedido com prova."],
      ["Esta correção altera a DMR das Finanças?", "Não. Confira em separado a declaração mensal de remunerações entregue à Autoridade Tributária."],
    ],
    relacionados: ["simplificacao-ciclo-contributivo-obrigatorio-2027", "pagamento-contribuicoes-seguranca-social-empresas-2027", dmr],
  },
  {
    id: "como-fazer-inscricao-exames-nacionais",
    prazo: inscricao,
    sector: "estudantes",
    verificado: "2026-12-26",
    pergunta: "Como fazer a inscrição nos exames nacionais?",
    resposta: "De 5 a 18 de março de 2027, faça a inscrição na 1.ª fase dos exames nacionais do secundário na PIEPE e aguarde a validação da escola.",
    contexto: "O quadro II fixa o prazo geral de 2027. Se mudou de curso ou está noutra situação especial, confirme a linha que se aplica ao seu caso. Os passos seguem o manual de 2025/26. Confira as instruções na plataforma quando as inscrições abrirem.",
    fontes: [
      ["Diário da República, Despacho Normativo n.º 3/2026, quadro II, coluna de 2027", regulamento + "#page=54", "De 5 a 18 de março"],
      ["Júri Nacional de Exames, entrar na PIEPE", piepe, "PLATAFORMA DE INSCRIÇÃO ELETRÓNICA EM PROVAS E EXAMES"],
      ["Manual da PIEPE de 2025/26, registo e inscrição no secundário", piepe + "files/Manual_PIEPE_2026.pdf", "Inscrição Entregue e Aceite"],
      ["Regulamento, artigos 3.º e 4.º, documentos e escolha da escola", regulamento + "#page=3", "Não é permitida a inscrição em provas e exames em mais do que uma escola."],
      ["Regulamento, artigo 51.º, n.º 2", regulamento, "podem ainda ser autorizadas pelo diretor da escola"],
    ],
    tarefa: "Preencher e confirmar a inscrição na PIEPE",
    passos: [
      "Abra a Plataforma de Inscrição Eletrónica em Provas e Exames (PIEPE). Se o aluno for menor, o encarregado de educação entra na sua conta e associa o aluno. Se já tiver 18 anos, o aluno usa uma conta própria.",
      "Escolha o ensino secundário e confirme a escola de inscrição. Use uma única escola para todas as provas.",
      "Confira o código de cada exame. Indique se o faz para aprovação, melhoria da nota ou como prova de ingresso. Se precisar do exame para entrar no ensino superior, verifique se assinalou essa opção.",
      "Anexe os documentos pedidos, reveja as disciplinas e submeta a inscrição. Guarde o comprovativo em PDF.",
      "Consulte o email até receber a confirmação da escola. Se a escola pedir correções, volte à PIEPE, corrija os campos indicados e submeta de novo.",
    ],
    faq: [
      ["O comprovativo em PDF significa que a escola aceitou a inscrição?", "O PDF comprova o envio. A escola ainda tem de verificar os dados e comunicar a aceitação."],
      ["Não tenho processo individual na escola. Que documentos junto?", "Junte uma cópia do Cartão de Cidadão ou de outro documento de identificação que o substitua e um comprovativo das habilitações académicas. Guarde os originais para o caso de a escola os pedir."],
      ["Deixei passar 18 de março. Ainda posso inscrever-me?", "Contacte de imediato a escola. O diretor pode autorizar o pedido até à véspera do início da fase se houver condições para realizar a prova sem alterar a requisição de enunciados."],
    ],
    relacionados: ["exames-nacionais-2027-1-fase", "candidatura-ensino-superior-2027-1-fase"],
  },
  {
    id: "enviar-saft-financas",
    prazo: faturas,
    sector: "empresas",
    verificado: "2027-01-01",
    pergunta: "Como enviar o SAF-T para as Finanças?",
    resposta: "Até 7 de janeiro de 2027, envie no e-Fatura o ficheiro de faturação de dezembro de 2026, na área do emitente.",
    contexto: "Este procedimento serve para comunicar documentos por ficheiro. Se o programa já os comunicou em tempo real, confira o registo antes de voltar a enviar. " + agendaAT,
    fontes: [
      ["Lei n.º 71-D/2026, artigo 123.º (Diário da República)", "https://diariodarepublica.pt/dr/detalhe/lei/71-d-2026-1208661855", "até ao dia 7 do mês seguinte ao da emissão da fatura"],
      ["e-Fatura, área do emitente", "https://faturas.portaldasfinancas.gov.pt/home.action", "Na área do emitente poderá enviar e consultar ficheiros"],
      ["AT, ficheiro incompleto, pergunta 4954", ajudaAT + "faqs-00624.aspx", "não é necessária a eliminação do ficheiro anteriormente comunicado"],
      semFaturas, atrasoAT,
    ],
    tarefa: "Enviar e conferir o ficheiro de faturação",
    passos: [
      "No programa de faturação, escolha dezembro de 2026. Exporte o ficheiro de comunicação de documentos com base no SAF-T (PT) de faturação.",
      "Entre no e-Fatura pelo Portal das Finanças. Em «Faturação», abra «Emitente» e escolha «Enviar ficheiro».",
      "Selecione o ficheiro exportado, confirme o mês e o contribuinte e submeta. Guarde o comprovativo.",
      "Depois do processamento, abra «Consultar documentos» na área do emitente. Compare os documentos comunicados com os que emitiu nesse mês.",
    ],
    faq: [
      ["Falta uma fatura. Apago o primeiro envio?", "Pode reenviar o ficheiro completo do mês com o documento em falta. O e-Fatura reconhece os duplicados e só recolhe os documentos novos ou com alteração de estado."],
      ["E se não emiti documentos?", "Se está obrigado a comunicar e não emitiu documentos em nenhuma atividade, escolha «Comunicação mensal por inexistência de faturação» na área do emitente. O prazo é o mesmo."],
      ["O que acontece se enviar fora do prazo?", "A falta ou o atraso na comunicação pode dar origem a uma coima. Verifique o que já consta do e-Fatura e comunique os documentos em falta."],
    ],
    relacionados: [inventarios, dmr],
  },
  {
    id: "como-comunicar-inventarios",
    prazo: inventarios,
    sector: "empresas",
    verificado: "2026-12-22",
    pergunta: "Como comunicar inventários?",
    resposta: "Até 1 de fevereiro de 2027, abra «Inventários» no e-Fatura e envie de uma só vez os ficheiros de todos os estabelecimentos relativos a 31 de dezembro de 2026.",
    contexto: "Para quem encerra o exercício em dezembro, o prazo legal termina a 31 de janeiro. Em 2027 é domingo e passa para segunda-feira. " + agendaAT,
    fontes: [
      ["Decreto-Lei n.º 198/2012, artigo 3.º-A", dl198, "até ao dia 31 de janeiro, por transmissão eletrónica de dados"],
      domingo, ajudaInventario, atrasoAT,
    ],
    tarefa: "Comunicar o inventário de uma ou mais lojas",
    passos: [
      "Confirme com a contabilidade se tem de comunicar o inventário e se deve incluir os valores. Reúna os ficheiros de todos os estabelecimentos antes de começar.",
      "No Portal das Finanças, escolha «e-Fatura», «Inventários» e «Enviar ficheiro». Selecione 2026 em «Período Tributação» e indique 2026/12/31 em «Data Fim Período».",
      "Clique em «Adicionar», selecione todos os ficheiros em simultâneo e clique em «Submeter». Se tem de comunicar mas não tem existências, assinale «Não possuo existências».",
      "Guarde o comprovativo e consulte o estado do envio. A indicação «Integrado com sucesso» pode demorar a aparecer.",
    ],
    faq: [
      ["Enviei só a segunda loja. A primeira continua registada?", "A última submissão substitui a anterior para o mesmo período e data de fim. Volte a enviar os ficheiros das duas lojas em conjunto."],
      ["E se o prazo já passou?", "A falta ou o atraso na comunicação pode dar origem a uma coima. Confira a última submissão e regularize o período em falta."],
    ],
    relacionados: [faturas, modelo10],
  },
  {
    id: "preencher-ficha-autoavaliacao-siadap-3",
    prazo: "siadap-autoavaliacao-2027",
    sector: "funcao-publica",
    verificado: "2026-12-20",
    pergunta: "Como preencher a ficha de autoavaliação do SIADAP 3?",
    resposta: "Em regra, até 15 de janeiro de 2027, preencha a ficha de 2026 com os resultados de cada objetivo e exemplos dos comportamentos que demonstrou. Confirme a data de entrega no seu serviço.",
    contexto: "Use o anexo IV para trabalhadores. Tenha à mão a ficha de avaliação onde ficaram registados os objetivos, os indicadores e as competências acordadas.",
    fontes: [
      ["Lei n.º 66-B/2007, artigo 63.º, n.º 5", "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2007-34446375", "A autoavaliação e a avaliação devem, em regra, decorrer na 1.ª quinzena de janeiro"],
      ["DGAEP, ficha para preencher (anexo IV, PDF)", "https://www.dgaep.gov.pt/upload/SIADAP_2014/SIADAP_3/2024/Anexo_IV_ficha_autoavaliacao_trabalhadores.pdf", "Para cada objetivo fixado em que nível considera que se situou o seu desempenho?"],
      ["DGAEP, instruções (anexo IX, PDF)", "https://www.dgaep.gov.pt/upload/SIADAP_2014/SIADAP_3/2024/Anexo_IX_Instrucoes_de_preenchimento_fichas_de_avaliacao.pdf", "No preenchimento das fichas referentes ao SIADAP 2 e ao SIADAP 3 podem ser utilizadas folhas anexas"],
    ],
    tarefa: "Preencher o anexo IV",
    passos: [
      "Identifique o serviço, a unidade orgânica, a carreira e o período em avaliação.",
      "No ponto 2.1, siga a numeração do ponto 4.1 da ficha de avaliação. Assinale se superou, atingiu ou não atingiu cada objetivo.",
      "No ponto 2.2, compare o resultado com a meta. Por exemplo, se o objetivo era responder em cinco dias e respondeu em quatro, indique os prazos e o registo que os comprova.",
      "No ponto 3.1, siga a ordem das competências do ponto 4.2 da ficha de avaliação. Assinale o nível de cada comportamento e justifique no ponto 3.2 com um exemplo concreto.",
      "Reveja os fatores que influenciaram o desempenho e registe as propostas de melhoria. Entregue a ficha pelo meio indicado pelo serviço e guarde uma cópia.",
    ],
    faq: [
      ["E se a fundamentação não couber?", "Pode juntar folhas. Identifique em cada uma o objetivo ou a competência a que se refere."],
      ["A minha autoavaliação determina a nota?", "A ficha é obrigatória, mas não vincula o avaliador. Se falhou a data interna, contacte de imediato o serviço para saber como entregar a ficha."],
    ],
    relacionados: ["siadap-comissao-paritaria-prazo", "siadap-homologacao-2027"],
  },
  {
    id: "pagar-seguranca-social-servico-domestico",
    prazo: "pagamento-contribuicoes-seguranca-social-empresas-2027",
    sector: "empresas",
    verificado: "2026-12-29",
    pergunta: "Como pagar a Segurança Social do serviço doméstico?",
    resposta: "Pague as contribuições de dezembro até 25 de janeiro de 2027, no Multibanco ou por MB WAY.",
    contexto: "O pagamento decorre entre os dias 1 e 25 do mês seguinte ao do trabalho. Se o dia 25 for sábado, domingo ou feriado, pode pagar no dia útil seguinte.",
    fontes: [
      ["Segurança Social, guia do serviço doméstico, p. 14 (PDF)", "https://www.seg-social.pt/ptss/pssd/documento/cmc1xnoen00dakl2y9vd3tedj", "O pagamento das contribuições e das quotizações é mensal e é efetuado entre o dia 1 e o dia 25 do mês seguinte àquele a que as contribuições e as quotizações dizem respeito."],
    ],
    tarefa: "Pagar por MB WAY na Segurança Social Direta",
    passos: [
      "Em «Pagamentos e Dívidas», escolha «Consultar na Posição Atual» e autentique-se.",
      "Abra «Obter documentos já emitidos» e confira o mês e o valor do documento.",
      "Em «Ações», selecione «Pagar por MBWay». Indique o número associado à aplicação, autorize no telemóvel e confirme o pagamento.",
    ],
    faq: [
      ["Posso pagar no Multibanco sem referência?", "Sim. Escolha «Serviço Especial» e confira o valor apresentado. Guarde o talão como comprovativo."],
      ["O que acontece se pagar tarde?", "Há juros de mora. No Multibanco pode pagar as contribuições e os juros em conjunto."],
      ["E se o prazo terminar em agosto?", "Pode pagar até ao último dia de agosto, mesmo que não seja útil. Para o trabalho de julho de 2027, o limite é 31 de agosto de 2027."],
    ],
    relacionados: ["trabalhadores-independentes-pagamento-contribuicoes-2027"],
  },
  {
    id: "renovar-cartao-cidadao-online",
    prazo: cc,
    sector: "particulares",
    verificado: "2026-12-18",
    pergunta: "Como renovar o Cartão de Cidadão online?",
    resposta: "Nos seis meses antes do fim da validade, pode pedir a renovação no gov.pt se tiver pelo menos 25 anos e um cartão com validade de cinco anos. Se já caducou, só pode usar esta via se tiverem passado menos de 30 dias.",
    contexto: "Este procedimento é para renovar o seu próprio cartão por fim de validade. Se já recebeu uma carta PIN com referência para pagamento, verifique primeiro se tem uma renovação automática em curso.",
    fontes: [
      ["IRN, renovação pela internet", "https://justica.gov.pt/Servicos/Renovar-online-o-Cartao-de-Cidadao", "o Cartão de Cidadão ainda estiver válido ou caducado há menos de 30 dias"],
      ["gov.pt, pedir a renovação", "https://www.gov.pt/servicos/renovar-o-cartao-de-cidadao", "pode renovar a partir de 6 meses antes do fim da validade"],
    ],
    tarefa: "Pedir o cartão no gov.pt",
    passos: [
      "Abra o serviço «Renovar o Cartão de Cidadão» e autentique-se com a Chave Móvel Digital. Em alternativa, use um cartão válido, o leitor e o PIN de autenticação.",
      "Preencha o formulário. Escolha entre correio registado e levantamento ao balcão. Só o titular pode receber o cartão renovado online.",
      "Confirme o pedido e siga as instruções de pagamento. Guarde a carta PIN que receber pelo correio.",
    ],
    faq: [
      ["E se o cartão caducou há 30 dias?", "O limite indicado pelo IRN é inferior a 30 dias. Nesse caso, marque atendimento presencial."],
      ["Recebi duas cartas PIN. Qual uso?", "Se fez o pedido online durante a renovação automática, use a carta sem referência Multibanco."],
    ],
    relacionados: ["revalidacao-carta-conducao-regra"],
  },
  {
    id: "revalidar-carta-conducao-online",
    prazo: "revalidacao-carta-conducao-regra",
    sector: "particulares",
    verificado: "2026-12-18",
    pergunta: "Como revalidar a carta de condução online?",
    resposta: "Nos seis meses antes de a carta caducar, entre no IMT Online e escolha «Condutores», «Carta de Condução» e «Revalidação». Finalize o pedido na área de pagamentos.",
    contexto: "Se conduz um carro particular da categoria B e vai revalidar aos 60 anos ou depois, trate primeiro do atestado médico. O médico envia-o eletronicamente ao IMT.",
    fontes: [
      ["gov.pt, revalidar a carta", "https://www.gov.pt/servicos/revalidar-a-carta-de-conducao", "O prazo para tratar da revalidação começa 6 meses antes."],
      ["IMT, manual dos serviços online, pp. 10–16", "https://www.imt-ip.pt/wp-content/uploads/2025/07/Manual-de-apoio-ao-utilizador-IMTOnline11.pdf#page=12", "Deverá efetuar o pagamento no prazo de 10 dias seguidos"],
      ["IMT, acesso ao serviço e documentos necessários", "https://www.imt-ip.pt/condutores/informacoes-gerais/quero-ser-condutor/revalidacao-da-carta-de-conducao/", "Se tiver 60 ou mais anos"],
    ],
    tarefa: "Concluir o pedido no IMT Online",
    passos: [
      "Confira as categorias selecionadas. Se faltar uma categoria que devia constar do atestado, contacte o médico que o emitiu.",
      "Confirme a morada de envio. Antes de concluir, reveja as categorias e as restrições no resumo.",
      "Guarde o número do pedido. Na área de pagamentos, escolha a opção de finalizar para obter a referência Multibanco.",
      "Pague no prazo de 10 dias seguidos e guarde o comprovativo. O manual do IMT indica que a referência só fica disponível para pagamento após 24 horas.",
    ],
    faq: [
      ["O que acontece se não pagar a tempo?", "O pedido é cancelado automaticamente. Verifique o estado no IMT Online antes de iniciar outro pedido."],
      ["Posso avançar sem o atestado?", "Quando o atestado é obrigatório, o pedido só avança depois de o médico emitir o atestado eletrónico."],
    ],
    relacionados: ["inspecao-periodica-automovel-regra", "registo-automovel-compra-prazo"],
  },
  {
    id: "atualizacao-rendas-anos-anteriores",
    prazo: "atualizacao-rendas-2027",
    sector: "particulares",
    verificado: "2026-12-18",
    pergunta: "Posso atualizar a renda dos três anos anteriores?",
    resposta: "Pode aplicar um coeficiente em falta à renda futura se ainda não passaram mais de três anos desde a primeira data em que o podia aplicar. Não pode cobrar retroativamente as diferenças das rendas anteriores.",
    contexto: "A regra do Código Civil aplica-se na falta de estipulação contratual. Conte o prazo de cada coeficiente em separado. O início de um novo ano civil não reinicia a contagem.",
    fontes: [
      ["Código Civil, artigo 1077.º, n.º 2, alínea d)", "https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/1966-34509075-66152691", "desde que não tenham passado mais de três anos"],
      ["NRAU, artigo 9.º", "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2006-34578375-45338775", "carta registada com aviso de recepção"],
    ],
    tarefa: "Verificar se ainda pode aplicar um coeficiente",
    passos: [
      "Leia a cláusula de atualização e reúna as comunicações de aumentos anteriores.",
      "Identifique a primeira data possível para cada atualização. Na regra geral, a primeira só pode ser exigida um ano depois do início do contrato e as seguintes um ano após a atualização anterior.",
      "Exclua os coeficientes cujo prazo de três anos já passou. Comunique por escrito os coeficientes usados e o novo valor com pelo menos 30 dias de antecedência.",
    ],
    faq: [
      ["Como se contam os três anos?", "Se um coeficiente podia ser aplicado pela primeira vez em 1 de março de 2024, em 2 de março de 2027 já passaram mais de três anos."],
      ["Posso pedir ao inquilino a diferença dos meses passados?", "Não. A possibilidade de usar o coeficiente na próxima atualização não cria uma dívida pelos meses anteriores."],
    ],
    relacionados: ["irs-modelo-44-rendas-2027"],
  },
  {
    id: "inscricao-exames-fora-do-prazo",
    prazo: "inscricao-exames-nacionais-2027",
    sector: "estudantes",
    verificado: "2026-12-16",
    pergunta: "Posso inscrever-me nos exames nacionais fora do prazo?",
    resposta: "Depois de 18 de março de 2027, pode pedir autorização ao diretor da escola até à véspera do início da primeira fase. A aceitação depende das condições da escola.",
    contexto: "O limite conta a partir do início da fase, mesmo que o seu exame seja vários dias depois. Há um suplemento de 25 € para inscrições tardias, além de eventual propina.",
    fontes: [
      ["Despacho Normativo n.º 3/2026, artigos 51.º e 52.º", "https://files.diariodarepublica.pt/2s/2026/02/037000000/0016900235.pdf", "tendo como limite a véspera do início de cada fase"],
    ],
    tarefa: "Pedir a inscrição tardia",
    passos: [
      "Identifique a disciplina, o código da prova e a fase pretendida.",
      "Contacte a escola de inscrição e dirija o pedido ao diretor.",
      "Aguarde a decisão e confirme com a escola o registo da inscrição e o pagamento.",
    ],
    faq: [["O pagamento garante a vaga?", "Não. A escola precisa de poder realizar a prova sem alterar a requisição de enunciados."]],
    relacionados: ["exames-nacionais-2027-1-fase"],
  },
  {
    id: "custos-inscricao-exames-nacionais",
    prazo: "inscricao-exames-nacionais-2027",
    sector: "estudantes",
    verificado: "2026-12-16",
    pergunta: "Quanto custa a inscrição nos exames nacionais?",
    resposta: "De 5 a 18 de março de 2027, os alunos abrangidos pela escolaridade obrigatória estão isentos para aprovação ou prova de ingresso. Um autoproposto fora da escolaridade obrigatória paga 3 € por disciplina.",
    contexto: "A finalidade conta. Um autoproposto que faça melhoria paga 3 € por disciplina. Por exemplo, duas melhorias custam 6 € dentro do prazo.",
    fontes: [
      ["Despacho Normativo n.º 3/2026, artigo 52.º e quadro II", "https://files.diariodarepublica.pt/2s/2026/02/037000000/0016900235.pdf", "por disciplina, no ato da inscrição"],
    ],
    tarefa: "Conferir o valor antes de pagar",
    passos: [
      "Verifique com a escola se está inscrito como interno ou autoproposto.",
      "Separe as inscrições para aprovação das que servem para melhorar a nota.",
      "Confirme o total e o meio de pagamento com a escola no ato da inscrição.",
    ],
    faq: [["O suplemento por atraso multiplica-se pelas disciplinas?", "Não. São 25 € pelo atraso, independentemente do número de disciplinas, mais as propinas aplicáveis."]],
    relacionados: ["exames-nacionais-2027-1-fase"],
  },
  {
    id: "alterar-disciplinas-exames-nacionais",
    prazo: "inscricao-exames-nacionais-2027",
    sector: "estudantes",
    verificado: "2026-12-16",
    pergunta: "Até quando posso mudar as disciplinas de exame obrigatório?",
    resposta: "Após 18 de março de 2027, os alunos do 11.º e 12.º anos abrangidos podem mudar a opção até ao último dia útil do terceiro período, com autorização prévia do diretor.",
    contexto: "Esta alteração diz respeito aos exames que contam para a classificação final nos cursos científico-humanísticos, exceto recorrente, e nos planos próprios da via científica. Tem um custo adicional de 25 €.",
    fontes: [
      ["Despacho Normativo n.º 3/2026, artigos 51.º e 52.º", "https://files.diariodarepublica.pt/2s/2026/02/037000000/0016900235.pdf", "até ao último dia útil do 3.º período"],
    ],
    tarefa: "Alterar a opção indicada na inscrição",
    passos: [
      "Confira na inscrição da primeira fase as disciplinas escolhidas para classificação final.",
      "Indique à direção da escola qual quer substituir e por qual disciplina.",
      "Obtenha autorização antes de alterar a opção e confirme o registo final.",
    ],
    faq: [["É o mesmo prazo para uma primeira inscrição em atraso?", "Não. A inscrição tardia tem como limite a véspera do início da fase e depende de autorização."]],
    relacionados: ["fim-aulas-9-11-12-ano-2027"],
  },
  {
    id: "inscricao-exames-segunda-fase",
    prazo: "inscricao-exames-nacionais-2027",
    sector: "estudantes",
    verificado: "2026-12-16",
    pergunta: "Quando são as inscrições na segunda fase dos exames nacionais de 2027?",
    resposta: "O prazo geral de inscrição na segunda fase vai de 16 a 19 de julho de 2027. É preciso inscrever-se mesmo que tenha feito a primeira fase.",
    contexto: "Pode voltar a exame, por exemplo, se não obteve aprovação na disciplina na primeira fase ou se pretende melhorar o resultado de um exame que realizou nessa fase.",
    fontes: [
      ["Despacho Normativo n.º 3/2026, quadro II e artigo 54.º", "https://files.diariodarepublica.pt/2s/2026/02/037000000/0016900235.pdf", "De 16 a 19 de julho"],
    ],
    tarefa: "Preparar a segunda fase",
    passos: [
      "Confira os resultados da primeira fase e identifique as provas que pretende repetir.",
      "Verifique no quadro II a condição de admissão que se aplica ao seu caso.",
      "Faça a inscrição online e guarde o comprovativo até confirmar os dados com a escola.",
    ],
    faq: [["Posso guardar a prova de ingresso para julho?", "Em regra a primeira fase é obrigatória. Para melhorar apenas a prova de ingresso, tem de ter feito o exame na primeira fase do mesmo ano escolar."]],
    relacionados: ["exames-nacionais-2027-2-fase"],
  },
  {
    id: "imi-segunda-via-nota-cobranca",
    prazo: "imi-pagamento-2027",
    sector: "particulares",
    verificado: "2026-12-16",
    pergunta: "Não recebi a nota de cobrança do IMI. Quando peço uma segunda via?",
    resposta: "Para o pagamento de maio de 2027, a AT deve enviar a nota até 30 de abril. Se não a receber, peça uma segunda via em qualquer serviço de finanças.",
    contexto: "O prazo de envio é o fim do mês anterior ao pagamento. Para uma prestação de novembro, a referência é o fim de outubro.",
    fontes: [
      ["Código do IMI, artigo 119.º", "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cimi/Pages/cimi119.aspx", "até ao fim do mês anterior ao do pagamento"],
      ["Código do IMI, artigo 120.º", "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cimi/Pages/cimi120.aspx"],
    ],
    tarefa: "Conferir a segunda via",
    passos: [
      "Confirme qual a prestação em causa e o mês em que vence.",
      "Peça a segunda via num serviço de finanças se o documento faltar.",
      "Compare os prédios indicados, o valor patrimonial e a coleta por município com os seus registos.",
    ],
    faq: [["Também devo esperar uma nota em julho?", "No calendário normal, só há uma prestação de agosto quando o IMI ultrapassa 500 €."]],
    relacionados: ["aimi-pagamento-2027"],
  },
  {
    id: "imi-prestacao-em-atraso",
    prazo: "imi-pagamento-2027",
    sector: "particulares",
    verificado: "2026-12-16",
    pergunta: "O que acontece se pagar uma prestação do IMI em atraso?",
    resposta: "Se falhar o pagamento de maio de 2027, as restantes prestações desse IMI vencem-se imediatamente. Não espere pela próxima referência.",
    contexto: "Por exemplo, com 600 € de IMI no calendário normal, o plano tem pagamentos em maio, agosto e novembro. Se falhar maio, também fica a dever as parcelas de agosto e novembro.",
    fontes: [
      ["Código do IMI, artigo 120.º, n.os 1 e 4", "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cimi/Pages/cimi120.aspx", "implica o imediato vencimento das restantes"],
    ],
    tarefa: "Verificar o que ficou por pagar",
    passos: [
      "Localize a nota de cobrança do ano em causa.",
      "Confira o total e as prestações que já pagou.",
      "Peça à AT o valor em dívida atualizado e os dados para regularizar o pagamento.",
    ],
    faq: [["E se o imposto for exatamente 500 €?", "O calendário normal tem duas prestações. Se falhar maio, a de novembro também se vence."]],
    relacionados: ["aimi-pagamento-2027"],
  },
  {
    id: "irs-jovem-opcao-declaracao",
    prazo: "irs-entrega-2027",
    sector: "particulares",
    verificado: "2026-12-16",
    pergunta: "Até quando posso optar pelo IRS Jovem na declaração de 2027?",
    resposta: "Para os rendimentos de 2026, faça a opção na declaração de IRS entre 1 de abril e 30 de junho de 2027, se preencher os requisitos.",
    contexto: "A regra abrange rendimentos das categorias A e B de quem tem até 35 anos e não é dependente. A idade por si só não garante a isenção.",
    fontes: [
      ["Código do IRS, artigo 12.º-B", "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs12b.aspx", "mediante opção na declaração de rendimentos"],
      ["Código do IRS, artigo 60.º", "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs60.aspx"],
    ],
    tarefa: "Verificar a opção antes de entregar",
    passos: [
      "Identifique os anos em que recebeu rendimentos das categorias A ou B. Há um limite de dez anos de benefício.",
      "Confira as exclusões do n.º 9, incluindo dívidas fiscais por regularizar e regimes fiscais incompatíveis.",
      "Reveja a informação da AT e confirme a opção na declaração antes de a submeter.",
    ],
    faq: [["Um ano sem rendimentos dessas categorias conta?", "A aplicação interrompe-se nesse ano e pode ser retomada pelos anos que restarem, dentro do limite de idade."]],
    relacionados: ["irs-pagamento-reembolso-2027"],
  },
  {
    id: "irs-substituicao-facto-novo",
    prazo: "irs-entrega-2027",
    sector: "particulares",
    verificado: "2026-12-16",
    pergunta: "Qual é o prazo para substituir a declaração de IRS se os rendimentos mudarem?",
    resposta: "Se um facto posterior alterar os rendimentos já declarados, apresente a declaração nos 30 dias seguintes ao facto, salvo se o Código do IRS fixar outro prazo.",
    contexto: "Uma alteração posterior e um erro que já existia no preenchimento são situações diferentes. Antes de contar os dias, identifique o que mudou e quando aconteceu.",
    fontes: [
      ["Código do IRS, artigo 60.º, n.º 2", "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs60.aspx", "nos 30 dias imediatos à ocorrência de qualquer facto"],
    ],
    tarefa: "Determinar o início da contagem",
    passos: [
      "Guarde o documento que demonstra a alteração e a respetiva data.",
      "Identifique os anos afetados e verifique com a AT se existe um prazo específico.",
      "Apresente a declaração correspondente e conserve o comprovativo com o documento que motivou a alteração.",
    ],
    faq: [["Também se aplica quando não apresentei declaração nesse ano?", "A regra também abrange um facto que crie a obrigação de declarar rendimentos de anos anteriores."]],
    relacionados: ["irs-pagamento-reembolso-2027"],
  },
  {
    id: "iva-mudar-trimestral-mensal",
    prazo: "iva-declaracao-periodica-mensal-2027",
    sector: "empresas",
    verificado: "2026-12-16",
    pergunta: "Quando posso passar do IVA trimestral para o mensal?",
    resposta: "Se já está no regime normal trimestral e quer optar pelo mensal em 2027, apresente a declaração de alterações em janeiro de 2027. A opção produz efeitos desde 1 de janeiro.",
    contexto: "Se atingiu 650 000 € de volume de negócios no ano civil anterior, a passagem de trimestral para mensal é obrigatória. Se trabalhou só parte do ano, use o volume anualizado.",
    fontes: [
      ["Código do IVA, artigo 41.º, n.os 2 a 7", "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/civa_rep/Pages/iva41.aspx", "só pode ser apresentada durante o mês de Janeiro"],
    ],
    tarefa: "Confirmar a mudança de periodicidade",
    passos: [
      "Apure o volume de negócios do ano anterior e confira as exclusões do regime trimestral no n.º 6.",
      "Indique a periodicidade mensal na declaração de alterações durante janeiro.",
      "Separe a última declaração trimestral do ano anterior da primeira mensal do novo ano.",
    ],
    faq: [["E se estiver a abrir atividade?", "Pode optar pelo regime mensal na declaração de início de atividade, com efeitos a partir da apresentação."]],
    relacionados: ["iva-trimestral-4t-2026"],
  },
  {
    id: "confirmar-declaracoes-trimestrais-ano-anterior",
    prazo: "trabalhadores-independentes-declaracao-trimestral-2027",
    sector: "independentes",
    verificado: "2026-12-16",
    pergunta: "Como confirmar as declarações trimestrais do ano anterior na Segurança Social?",
    resposta: "Em janeiro de 2027, se entregou pelo menos uma declaração trimestral em 2026, confira os valores declarados nesse ano. Os pensionistas estão dispensados desta confirmação anual.",
    contexto: "A revisão anual permite detetar trimestres em falta. É distinta da entrega dos rendimentos de outubro a dezembro, mesmo quando faz as duas tarefas no mesmo acesso.",
    fontes: [
      ["Segurança Social, guia dos trabalhadores independentes, secção F4", "https://www.seg-social.pt/storage1/files/1009---Novo-Regime-dos-Trabalhadores-Independentes-v1-09-8TvHiLaPC6okosI9oUn9_A.pdf", "sem necessidade de clicar em mais nada para confirmar"],
    ],
    tarefa: "Rever os valores no portal",
    passos: [
      "Em Trabalho, procure Regime Declaração Trimestral na área de remunerações e contribuições.",
      "Abra «Consultar Declaração» para cada trimestre entregue e compare os montantes com os seus registos.",
      "Se os valores estiverem certos, clique em «Voltar». Se faltar uma declaração, aproveite janeiro para a entregar.",
    ],
    faq: [["O que acontece se a revisão gerar um crédito?", "O crédito pode abater contribuições futuras. Também pode pedir a restituição com o requerimento RC 3041."]],
    relacionados: ["trabalhadores-independentes-pagamento-contribuicoes-2027"],
  },
  {
    id: "calcular-pagamentos-por-conta-irc",
    prazo: ircDez, sector: "empresas", verificado: "2026-12-14",
    pergunta: "Como se calculam os pagamentos por conta de IRC?",
    resposta: "Para o pagamento de 15 de dezembro de 2026, aplique 80% ou 95% à base de 2025, divida por três e arredonde cada prestação para cima, ao euro.",
    contexto: "Esta é a regra geral para empresas com exercício igual ao ano civil. O cálculo da derrama estadual é separado. Se o imposto do período de referência for inferior a 200 €, há dispensa dos pagamentos por conta.",
    fontes: [
      ["Código do IRC, artigo 105.º", irc(105), "repartido por três montantes iguais, arredondados, por excesso, para euros"],
      pagamento, ["Código do IRC, artigo 90.º, n.º 2, alínea e)", irc(90)],
      ["Código do IRC, artigo 107.º", irc(107)],
    ],
    tarefa: "Calcular a prestação de dezembro",
    passos: [
      "Consulte o IRC liquidado no período anterior. Desconte as retenções na fonte que não possam ser compensadas ou reembolsadas, previstas no artigo 90.º, n.º 2, alínea e).",
      "Veja o volume de negócios desse período. Até 500 000 €, inclusive, multiplique a base por 0,80. Acima desse valor, multiplique por 0,95.",
      "Divida o resultado por três. Se houver cêntimos, passe ao euro seguinte. Com uma base de 10 000 € e um volume de negócios de 400 000 €, cada prestação é de 2 667 € (8 000 € a dividir por três).",
      "Antes de pagar, compare as duas entregas anteriores com o imposto estimado para 2026. Confirme com o contabilista se pode limitar a terceira entrega e guarde o cálculo.",
    ],
    faq: [
      ["O que são pagamentos por conta de IRC?", "São adiantamentos do imposto do exercício. No acerto final, a empresa desconta o que já entregou."],
      ["Posso reduzir o terceiro pagamento?", "Se as entregas anteriores já cobrirem o imposto estimado, pode dispensar a terceira. Se faltar menos do que a prestação calculada, pode limitar o pagamento à diferença."],
      ["E se pagar tarde ou reduzir demasiado?", "O atraso num pagamento devido gera juros compensatórios. Uma redução ou suspensão que deixe por pagar mais de 20% da entrega normal também pode gerar juros."],
    ],
    relacionados: ["irc-pagamentos-por-conta-2027", "irc-modelo-22-2027"],
  },
  {
    id: "corrigir-declaracao-mensal-remuneracoes-at",
    prazo: dmr, sector: "empresas", verificado: "2026-12-14",
    pergunta: "Como corrigir a declaração mensal de remunerações?",
    resposta: "Na DMR dos salários de dezembro, a entregar até 11 de janeiro de 2027, assinale o campo 02 do quadro 6 para substituir uma declaração já entregue à AT.",
    contexto: "O dia 10 de janeiro é domingo, pelo que a entrega passa para segunda-feira. Se a submissão tiver erros, tem 30 dias para os corrigir e manter a data de entrega. Este prazo não prolonga o da primeira entrega.",
    fontes: [
      [...entrega, "sob condição da correção de eventuais erros no prazo de 30 dias"],
      [...instrucoes, "Caso se trate de declaração de substituição deve assinalar o campo 02."],
      ["Código do IRS, artigo 119.º", AT + "cirs_rep/Pages/irs119.aspx"], diaUtil,
    ],
    tarefa: "Substituir uma DMR já entregue à AT",
    passos: [
      "Abra a declaração do mês a corrigir no Portal das Finanças e compare o ano, o mês e o NIF do declarante com o comprovativo anterior.",
      "Confira os valores de cada trabalhador com o processamento de salários. Corrija os rendimentos, retenções ou contribuições e verifique os totais do quadro 4.",
      "No quadro 6, marque o campo 02 para substituir a declaração. Se um facto posterior mudou os rendimentos, veja primeiro a regra do campo 03.",
      "Envie a declaração, guarde o comprovativo e consulte o resultado da validação. Resolva os erros assinalados dentro do prazo.",
    ],
    faq: [
      ["Quando uso o campo 03?", "Se um facto posterior mudar rendimentos já declarados ou criar a obrigação de declarar um período anterior, assinale o campo 03 e indique a data desse facto. Neste caso, os 30 dias contam a partir do acontecimento."],
      ["O que acontece se não corrigir erros de submissão em 30 dias?", "A declaração fica sem efeito. Consulte o estado da entrega e regularize a situação junto da AT."],
      ["Esta correção também altera as remunerações na Segurança Social?", "Este procedimento diz respeito à DMR fiscal. Confira separadamente os valores na Segurança Social."],
    ],
    relacionados: ["retencoes-na-fonte-pagamento-2027", "confirmacao-remuneracoes-seguranca-social-dia-20-2027"],
  },
  {
    id: "pedir-subsidio-natal-seguranca-social",
    prazo: natal, sector: "particulares", verificado: "2027-01-01",
    pergunta: "Como pedir o pagamento do subsídio de Natal à Segurança Social?",
    resposta: "Se o contrato continuar em vigor, pode pedir a compensação do subsídio de Natal de 2026 no Portal da Segurança Social a partir de 1 de janeiro de 2027, durante seis meses.",
    contexto: "O guia da Segurança Social dá 30 de junho de 2027 como exemplo de limite para um pedido relativo a 2026. Se o contrato terminou, os seis meses contam a partir da data de cessação. Não espere por janeiro nesse caso.",
    fontes: [[...subsidio, "de 1 de janeiro do ano seguinte àquele em que os subsídios de Natal e férias deviam ter sido pagos pela entidade empregadora"], ["Segurança Social, formulário RP 5003 (PDF)", "https://www.seg-social.pt/storage1/files/RP-5003-EMMyE1_YrC1QyhJQ9QAT1A.pdf", "Valores declarados pela entidade empregadora"], ["Portal da Segurança Social", "https://www.seg-social.pt/"]],
    tarefa: "Pedir a prestação compensatória",
    passos: [
      "Compare o recibo do subsídio de Natal com o período de baixa ou licença parental. Confirme com o empregador que não tinha obrigação de pagar a parte em falta.",
      "Entre no Portal da Segurança Social. Em «Doença» ou «Trabalho», abra «Cuidados na doença» e escolha «Prestação Compensatória dos Subsídios de Férias e Natal».",
      "Confira o valor antes de enviar. Se concordar, conclua o pedido no portal e guarde o comprovativo. Se discordar, preencha o RP 5003 com a entidade empregadora.",
    ],
    faq: [
      ["O que é o formulário RP 5003?", "É o requerimento para pedir a compensação de subsídios de férias ou de Natal por doença ou parentalidade. Se pedir no portal e concordar com o valor, dispensa o formulário."],
      ["Como preencher o RP 5003 em papel?", "No quadro 1, assinale o subsídio em falta e indique o ano a que diz respeito. Identifique-se no quadro 2 e indique o empregador no 3. Peça à empresa que declare o total e a parte por pagar no quadro 4 e que assine o quadro 5. Leia e assine a declaração do beneficiário e confira os documentos pedidos no quadro 7."],
      ["Onde entregar o RP 5003?", "Pode entregá-lo num serviço de atendimento da Segurança Social ou enviá-lo pelo correio para o centro distrital da sua área de residência. Guarde uma cópia e o comprovativo de entrega."],
      ["Basta ter estado de baixa médica?", "Não. É preciso ter recebido subsídio de doença e a baixa ter dado lugar à suspensão do contrato. Em regra, são pelo menos 30 dias seguidos. Pode haver suspensão antes se for previsível que a baixa dure mais de um mês."],
      ["E se estive de licença parental?", "A licença subsidiada tem de abranger pelo menos 30 dias seguidos nesse ano. Só pode pedir a compensação da parte que o empregador não pagou e não tinha de pagar."],
      ["A empresa atrasou o pagamento. Posso pedir esta prestação?", "O simples atraso do empregador não dá acesso à compensação. Confirme o que lhe é devido com a empresa e consulte o prazo de pagamento do subsídio de Natal."],
      ["E se deixar passar os seis meses?", "O pedido fica fora do prazo previsto no guia. Confirme com a Segurança Social qual a data de início aplicável ao seu contrato."],
    ],
    relacionados: ["feriados-nacionais-2027", "irs-entrega-2027"],
  },
  {
    id: "tempo-renovacao-cartao-cidadao",
    prazo: cc, sector: "particulares", verificado: "2027-01-01",
    pergunta: "Quanto tempo demora a renovação do Cartão de Cidadão?",
    resposta: "Na renovação automática, o cartão chega a casa, em média, 10 dias úteis depois do pagamento. A referência da carta PIN é válida durante 60 dias.",
    contexto: "Os 10 dias úteis são uma estimativa para a renovação automática. Se fez o pedido online ou ao balcão, confirme a modalidade escolhida. Se precisa do cartão para viajar, pergunte pelo pedido urgente antes de confirmar a renovação.",
    fontes: [
      ["IRN, renovação automática com entrega em casa", "https://justica.gov.pt/Servicos/Renovacao-automatica-do-Cartao-de-Cidadao-com-entrega-em-casa", "Após o pagamento, o cartão demora, em média, 10 dias úteis a chegar à morada."],
      ["gov.pt, renovar o cartão", "https://www.gov.pt/servicos/renovar-o-cartao-de-cidadao", "O processo de renovação do Cartão de Cidadão demora vários dias"],
      ["IRN, pedido urgente", "https://justica.gov.pt/Registos/Identificacao/Cartao-de-Cidadao"],
    ],
    tarefa: "Como usar a carta PIN da renovação automática?",
    passos: [
      "Confirme se recebeu a carta com referência bancária e se quer manter a fotografia, a morada e os restantes dados. Se já renovou por outra via, ignore esta referência.",
      "Antes de pagar, verifique a referência no serviço do IRN indicado acima. Escolha «Pagamento de serviços» no Multibanco ou no banco online e use os dados da carta dentro dos 60 dias.",
      "Guarde a carta PIN. Para receber o cartão em casa, apresente ao distribuidor dos CTT a carta com o código QR e um documento oficial com fotografia.",
    ],
    faq: [
      ["Quem pode usar a renovação automática?", "Destina-se a cidadãos portugueses com pelo menos 25 anos, residentes em Portugal, que receberam a carta com referência e atualizaram a fotografia e as impressões digitais na última renovação. Não se aplica a quem esteja no regime do maior acompanhado ou precise de alterar dados."],
      ["O que acontece se não pagar nos 60 dias?", "A referência expira e o cartão não é emitido. Pode pedir a renovação ao balcão ou, se reunir as condições, pela internet."],
      ["E se não estiver em casa na entrega?", "Os CTT deixam um aviso na caixa do correio. Siga as instruções do aviso para levantar o cartão na loja indicada."],
      ["Preciso do cartão antes de viajar. Posso pedir urgência?", "Pode pedir urgência ao fazer o pedido online ou ao balcão. O IRN indica 3 dias úteis no continente e 4 ou 5 nas ilhas, consoante o local. Consulte os prazos por ilha na página da renovação."],
    ],
    relacionados: ["alterar-morada-cartao-cidadao", "feriados-nacionais-2027"],
  },
  {
    id: "agendar-renovacao-cartao-cidadao",
    prazo: cc, sector: "particulares", verificado: "2027-01-01",
    pergunta: "Como agendar a renovação do Cartão de Cidadão?",
    resposta: "No portal Siga ou na sigaApp, escolha uma data a partir de seis meses antes do fim da validade do cartão.",
    contexto: "Se o cartão caducar a 15 de julho de 2027, por exemplo, pode pedir a renovação a partir de 15 de janeiro de 2027. A marcação reserva um horário. O pedido de renovação é feito no balcão nesse dia.",
    fontes: [
      ["IRN, agendar Cartão de Cidadão", "https://justica.gov.pt/Servicos/Agendar-Cartao-de-Cidadao", "escolha a entidade “Registo”"],
      ["gov.pt, renovar o cartão", "https://www.gov.pt/servicos/renovar-o-cartao-de-cidadao", "pode renovar a partir de 6 meses antes do fim da validade"], ["Siga, marcar atendimento", "https://siga.marcacaodeatendimento.pt/Marcacao/marcacaoInicio"], levantamento,
    ],
    tarefa: "Marcar o atendimento presencial",
    passos: [
      "No portal Siga ou na sigaApp, escolha «Marcar atendimento» e a entidade «Registo».",
      "Escolha o tema «Cidadão», o subtema «Cartão de Cidadão» e o serviço de renovação.",
      "Selecione o balcão, o dia e a hora. Preencha os seus dados e confirme a marcação.",
      "Guarde o código que receber por SMS ou email. Verifique a morada do balcão antes de se deslocar.",
    ],
    faq: [
      ["Não posso ir no dia escolhido. Como cancelo?", "Na área «Cancelar marcação» do Siga ou da aplicação, introduza o código que recebeu. Escolha depois outro horário disponível."],
      ["Posso tratar da renovação no próprio dia?", "Pode tentar obter uma senha do dia na sigaApp. A disponibilidade depende do balcão."],
      ["Como fazer marcação para levantar o Cartão de Cidadão?", "No Siga, escolha «Registo», «Cidadão» e «Cartão de Cidadão». Selecione o levantamento no balcão indicado na carta PIN. Leve a carta consigo. Tem um ano desde o pedido para levantar o cartão. Se deixar passar esse prazo, terá de pedir outro."],
      ["Outra pessoa pode levantar o cartão que renovei online?", "Não. Só o titular pode levantar o cartão renovado online. Se não puder ir no dia marcado, cancele a marcação e escolha outro dia dentro do prazo."],
    ],
    relacionados: ["revalidacao-carta-conducao-regra", "feriados-nacionais-2027"],
  },
];

// Conteúdo integrado no prazo-mãe. A FAQ e os passos alimentam também o JSON-LD.
export const reforcos = {
  "simplificacao-ciclo-contributivo-obrigatorio-2027": {
    periodo: true,
    tarefa: "Como saber que modelo usar para os salários de dezembro?",
    passos: [
      "Veja quando a empresa aderiu à SCC. No Portal da Segurança Social, procure «Trabalho», «Remunerações e contribuições» e «Entidades empregadoras».",
      "Se aderiu em dezembro de 2026 ou antes, confira dezembro no novo modelo. Se a entrada foi automática a 1 de janeiro de 2027, entregue dezembro pelo modelo anterior.",
      "Para os salários de janeiro, abra o painel das obrigações contributivas em fevereiro. Compare os valores calculados com os recibos antes de confirmar.",
    ],
    faq: [
      ["O que é o novo modelo contributivo da Segurança Social?", "A Segurança Social parte dos valores permanentes já comunicados. A empresa verifica os dias de trabalho e acrescenta os valores variáveis em falta, como comissões ou horas extra."],
      ["Sou trabalhador independente. A mudança também se aplica a mim?", "Se tiver trabalhadores contratados, aplica-se às remunerações deles. Para pagar a sua própria contribuição como independente, consulte o prazo dos recibos verdes."],
    ],
    links: ["confirmacao-remuneracoes-seguranca-social-dia-20-2027", "trabalhadores-independentes-pagamento-contribuicoes-2027"],
  },
  "confirmacao-remuneracoes-seguranca-social-dia-20-2027": {
    periodo: true,
    tarefa: "Como confirmar as remunerações na Segurança Social?",
    passos: [
      "Escolha o mês de trabalho no painel das obrigações contributivas e compare a lista de trabalhadores com a folha de salários.",
      "Confira os dias e a remuneração de cada pessoa. Se houve horas extra ou comissões, verifique se já estão incluídas e comunique os valores em falta.",
      "Confirme o apuramento e guarde o comprovativo. Consulte depois o documento de pagamento para conferir o montante a pagar.",
    ],
    faq: [
      ["O que acontece se não confirmar até ao dia 20?", "A Segurança Social considera aceites os valores que apurou. Se detetar um erro depois dessa data, consulte o procedimento de correção."],
      ["Confirmar os salários também paga as contribuições?", "Não. Para dezembro no novo modelo, a confirmação termina a 20 de janeiro de 2027 e o pagamento da empresa termina a 25 de janeiro."],
    ],
    fontes: [["Código Contributivo, artigo 43.º", "https://files.diariodarepublica.pt/1s/2025/12/23600/0000200005.pdf#page=3", "entre o dia 1 e o dia 25"]],
    links: ["simplificacao-ciclo-contributivo-obrigatorio-2027", "pagamento-contribuicoes-seguranca-social-empresas-2027"],
  },
  "trabalhadores-independentes-pagamento-contribuicoes-2027": {
    periodo: true,
    tarefa: "Como pagar a contribuição no Multibanco?",
    passos: [
      "Se tiver débito direto, verifique primeiro se a cobrança já foi feita. Abra a área de mensagens da Segurança Social Direta. Procure os dados de pagamento do mês que quer liquidar.",
      "No Multibanco, introduza a entidade, a referência e o montante da mensagem. Confira o valor antes de confirmar.",
      "Guarde o talão com os documentos do mês.",
    ],
    faq: [
      ["Posso pagar sem referência?", "Sim. No Multibanco, escolha «Serviço Especial». Confira o montante apresentado e guarde o talão."],
      ["O novo prazo até dia 25 também vale para recibos verdes?", "O dia 25 é o prazo das entidades empregadoras. Para a sua contribuição de dezembro como independente, pague entre 10 e 20 de janeiro de 2027."],
      ["A declaração trimestral substitui o pagamento mensal?", "Não. A declaração comunica os rendimentos à Segurança Social. O pagamento liquida a contribuição de cada mês."],
    ],
    links: [ti, "pagamento-contribuicoes-seguranca-social-empresas-2027"],
  },
  "retencoes-na-fonte-pagamento-2027": {
    periodo: true,
    tarefa: "Como confirmar a data e pagar o IRS retido nos salários?",
    passos: [
      "Confira no recibo o mês do pagamento e o valor retido. Se pagou o salário em dezembro, procure dezembro na DMR.",
      "Entregue a DMR no Portal das Finanças e guarde o comprovativo. Para dezembro de 2026, o dia 10 de janeiro é domingo e a entrega passa para segunda-feira, dia 11.",
      "Confira o período e o montante na guia. Use a referência para pagar até 20 de janeiro e guarde o comprovativo do pagamento junto ao da declaração.",
    ],
    faq: [
      ["A entrega da DMR paga o IRS?", "Não. A declaração comunica os valores à AT. Se só tem o comprovativo de entrega da DMR, verifique se o pagamento também saiu da conta antes de repetir a operação."],
      ["E se o salário de dezembro só foi pago em janeiro?", "Se o salário só ficou à disposição do trabalhador em janeiro e a retenção foi feita nesse mês, entregue a DMR até 10 de fevereiro de 2027. O dia 20 é sábado, pelo que o pagamento passa para segunda-feira, 22 de fevereiro."],
      ["A prorrogação de dezembro aplica-se às retenções de dezembro?", "Não. O prazo de 24 de dezembro de 2026 dizia respeito às retenções de novembro. Para as retenções de dezembro, conte a partir do mês em que descontou o imposto."],
    ],
    links: [dmr, "modelo-10-2027"],
  },
  "fim-2-periodo-ferias-pascoa-2027": {
    periodo: true, pausa: true,
    tarefa: "Como confirmar os dias de férias na escola do seu filho?",
    passos: [
      "Abra o calendário de 2026/2027 do agrupamento. Veja se a escola organiza o ano por períodos ou por semestres.",
      "Se houver três períodos, procure o fim do 2.º período, previsto para sexta-feira, 19 de março. Veja se a escola transferiu algum dia da pausa da Páscoa para outra data.",
      "Confirme o primeiro dia de aulas depois das férias. No calendário nacional de três períodos, a pausa acaba na sexta-feira, 2 de abril, e o 3.º período começa depois do fim de semana.",
    ],
    faq: [
      ["As férias começam a 22 ou a 25 de março?", "O anexo II prevê 22 de março para o ensino público no continente. Nos estabelecimentos particulares de ensino especial, o anexo IV fixa a pausa de 25 de março a 2 de abril de 2027."],
      ["Quando é a Páscoa em 2027?", "O domingo de Páscoa é 28 de março de 2027, durante a interrupção letiva."],
    ],
    links: [carnaval, "fim-aulas-9-11-12-ano-2027", "fim-ano-letivo-pre-escolar-1-ciclo-2027"],
  },
  "ferias-judiciais-pascoa-2027": {
    periodo: true, pausa: true,
    tarefa: "Como contar um prazo civil que atravessa a Páscoa?",
    passos: [
      "Verifique se o ato pertence a um processo que a lei considera urgente ou se o prazo dura seis meses ou mais. Em qualquer destes casos, continue a contar durante as férias.",
      "Se o prazo se suspende, conte os dias decorridos até sábado, 20 de março, inclusive. Anote quantos faltam e deixe de fora os dias 21 a 29.",
      "Conte 30 de março como o primeiro dia que faltava. Se o prazo terminar num dia em que os tribunais estejam encerrados, passe o termo para o primeiro dia útil seguinte.",
    ],
    faq: [
      ["A segunda-feira de Páscoa conta para o prazo suspenso?", "Não. O dia 29 de março ainda faz parte das férias judiciais. A contagem retoma a 30 de março."],
      ["Se faltavam três dias no fim de 20 de março, quando termina o prazo?", "Num prazo civil suspenso, conte 30 e 31 de março e depois 1 de abril de 2027. Esse é o terceiro dia, se o tribunal estiver aberto."],
    ],
    links: ["ferias-judiciais-natal-2026-2027", "ferias-judiciais-verao-2027"],
  },
  [inscricao]: {
    tarefa: "Confirmar o prazo que se aplica ao aluno",
    passos: [
      "No quadro II, procure a sua situação na coluna da esquerda. Para a inscrição como aluno interno, consulte a primeira linha.",
      "Siga essa linha até 2027 e leia a coluna da 1.ª fase. Para os alunos internos da primeira linha, o prazo termina a 18 de março.",
      "Se vai fazer o exame apenas como prova de ingresso, veja o ponto 13 do mesmo quadro. O prazo da primeira fase também vai de 5 a 18 de março.",
    ],
    fontes: [["Despacho Normativo n.º 3/2026, quadro II, ponto 13", regulamento + "#page=56", "para provas de ingresso"]],
    faq: [["Qual é o prazo se mudar de curso no 12.º ano?", "Se pediu a mudança até ao 5.º dia útil do 3.º período e o pedido foi aceite, tem os dois dias úteis seguintes à aprovação do pedido para se inscrever. Consulte o ponto 12 do quadro II."]],
  },
  "oa-quotas-pagamento-antecipado-2027": {
    tarefa: "Escolher a referência para pagar as quotas",
    passos: [
      "Entre na área reservada do portal da Ordem e abra «Quotas». Confira o que já pagou e o que ainda tem a pagar.",
      "Escolha o ano completo ou o primeiro semestre. Se em 2027 completar quatro ou seis anos de inscrição, consulte a tabela correspondente no comunicado da Ordem.",
      "Confirme o período e use a referência Multibanco indicada para essa opção. Guarde o comprovativo e confira o registo em «Quotas».",
    ],
    links: ["oa-quotas-mensais-2027"],
    faq: [
      ["Completo quatro ou seis anos de inscrição em 2027. Que tabela consulto?", "No comunicado da Ordem, abra a ligação «4 anos» ou «6 anos», conforme o aniversário da inscrição. Consulte essa tabela antes de escolher o pagamento antecipado."],
      ["Onde vejo se a Ordem já registou o pagamento?", "A área «Quotas» mostra as quotas pagas e por pagar. Se o pagamento ainda não aparecer, confira o período e a referência no comprovativo antes de repetir a operação."],
    ],
  },
  "modelo-30-2027": {
    tarefa: "Calcular a data de entrega da Modelo 30",
    passos: [
      "Identifique o mês que conta para a declaração. Conforme o rendimento, pode ser o do pagamento, do vencimento, da colocação à disposição, da liquidação ou do apuramento do valor.",
      "Conte os dois meses seguintes. Se pagou em novembro de 2026 e é o pagamento que conta, o primeiro mês é dezembro e o segundo é janeiro.",
      "Veja o último dia desse segundo mês. Como 31 de janeiro de 2027 é domingo, o prazo passa para segunda-feira, 1 de fevereiro. Entregue a declaração no Portal das Finanças e guarde o comprovativo.",
    ],
    links: [modelo10, dmr],
    fontes: [["RGIT, artigo 117.º, n.º 1", AT + "rgit/Pages/rgit117.aspx", "A falta ou atraso na apresentação"]],
    faq: [
      ["Paguei em dezembro de 2026. A declaração é entregue em fevereiro?", "Se a data relevante é a do pagamento, o prazo termina a 1 de março de 2027. O último dia de fevereiro, dia 28, é domingo."],
      ["E se pagar em janeiro de 2027?", "Se o pagamento determina o mês a declarar, entregue até 31 de março de 2027, quarta-feira. O prazo conta-se em meses de calendário, mesmo quando fevereiro só tem 28 dias."],
      ["O que faço se o prazo já passou?", "Confirme se tem comprovativo de entrega para esse mês. Se faltar a declaração, regularize a situação no Portal das Finanças. O atraso pode dar origem a uma coima."],
    ],
  },
  [faturas]: {
    tarefa: "Como comunicar a não emissão de faturas?",
    passos: [
      "Verifique se emitiu algum documento que tenha de comunicar à AT em qualquer das suas atividades. Se emitiu, comunique os documentos desse mês.",
      "Se está obrigado a comunicar e não emitiu nenhum documento, abra «Faturação» e «Emitente» no e-Fatura.",
      "Em «Comunicação mensal por inexistência de faturação», escolha «Comunicar», selecione o mês sem documentos e confirme. Use «Consultar» para verificar o registo.",
    ],
    faq: [
      ["Comuniquei um mês sem faturação por engano. Como corrijo?", "Volte a «Comunicar», escolha o mês, clique em «Anular» e confirme com «OK». Verifique depois se falta comunicar algum documento."],
      ["Tenho duas atividades e só faturei numa. Declaro a outra sem faturação?", "Não. A comunicação abrange todas as atividades do mesmo contribuinte."],
    ],
    fontes: [semFaturas, atrasoAT],
  },
  [inventarios]: {
    faq: [
      ["O meu exercício termina a 31 de março. Aplica-se a data de janeiro?", "Não. Se o exercício terminar a 31 de março de 2027, comunique até 30 de abril de 2027. O prazo termina no fim do primeiro mês seguinte ao encerramento."],
      ["Como sei se a AT aceitou o inventário?", "Consulte o estado da comunicação no e-Fatura. «Integrado com sucesso» indica que a AT validou e integrou o ficheiro. A validação pode demorar."],
    ],
    fontes: [ajudaInventario, atrasoAT],
  },
  [titulares]: {
    tarefa: "Como conferir a declaração entregue pela entidade patronal?",
    passos: [
      "Reúna os recibos de vencimento de 2026 de cada empregador.",
      "Compare os totais por empregador com a respetiva declaração. Inclua os rendimentos em espécie, quando existam, e confira o IRS retido e as deduções.",
      "Se faltar a declaração ou encontrar uma diferença, peça ao empregador o documento ou a revisão dos valores. Identifique o mês e a rubrica em causa.",
    ],
    faq: [
      ["E se os rendimentos mudarem depois da entrega?", "Se ocorrer um facto que altere os rendimentos ou obrigue a declará-los, a entidade tem 15 dias a contar desse facto para entregar o comprovativo ao titular."],
      ["A declaração que recebo é a Modelo 10?", "Não. O comprovativo é entregue a cada titular. A Modelo 10 é enviada à AT e abrange rendimentos que não devam ser declarados na declaração mensal de remunerações."],
    ],
    links: [modelo10, dmr],
  },
  [modelo10]: {
    tarefa: "Como entregar a Modelo 10?",
    passos: [
      "Separe os rendimentos de 2026 por titular e categoria. Exclua os que declarou ou devia declarar na declaração mensal de remunerações (DMR).",
      "No Portal das Finanças, procure «Modelo 10». Escolha o ano dos rendimentos, 2026, e confira o NIF de cada titular, os montantes e as retenções.",
      "Indique se é a primeira declaração do ano ou uma substituição. Valide os dados, envie a declaração por via eletrónica e guarde o comprovativo.",
    ],
    faq: [
      ["Porque aparece 10 de fevereiro nas instruções antigas?", "O Decreto-Lei n.º 49/2025 alterou o artigo 119.º do Código do IRS. O prazo passou para o fim de fevereiro. Em 2027, o dia 28 é domingo, pelo que a entrega passa para 1 de março."],
      ["Já declarei os salários na DMR. Repito-os na Modelo 10?", "Não. Se a única questão é um erro nos salários declarados na DMR, corrija a DMR."],
      ["Ao substituir a Modelo 10, envio só a linha corrigida?", "Inclua todos os registos, mesmo os que não mudaram. A declaração de substituição toma o lugar da anterior."],
    ],
    fontes: [
      domingo,
      ["AT, instruções da Modelo 10 para preenchimento (prazo entretanto alterado)", "https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/modelos_formularios/irs_irc/Documents/Modelo_10_IRS_IRC.pdf", "que não sejam ou não devam ser declarados na declaração mensal de remunerações (DMR)"],
      ["RGIT, artigo 117.º, n.º 1", AT + "rgit/Pages/rgit117.aspx", "A falta ou atraso na apresentação"],
    ],
    links: [titulares, dmr],
  },
  "ferias-judiciais-natal-2026-2027": {
    periodo: true,
    tarefa: "Como contar os dias que faltam num processo civil",
    passos: [
      "Confirme se a lei considera o processo urgente ou se o prazo dura pelo menos seis meses. Nesses casos, continue a contar durante as férias.",
      "Se o prazo se suspende, conte os dias decorridos até 21 de dezembro, inclusive. Guarde o número de dias em falta.",
      "Retome a contagem a 4 de janeiro. Se o último dia coincidir com o encerramento dos tribunais, passe para o primeiro dia útil seguinte.",
    ],
    faq: [
      ["Se faltavam dois dias no fim de 21 de dezembro, quando termina o prazo?", "Se o prazo civil se suspendeu, o primeiro dia restante é 4 de janeiro e o segundo é 5 de janeiro de 2027. A contagem não recomeça do zero."],
    ],
    fontes: [["Código de Processo Civil, artigo 138.º", "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-34580575-53370775", "salvo se a sua duração for igual ou superior a seis meses"]],
  },
  "siadap-autoavaliacao-2027": {
    faq: [
      ["O que é a autoavaliação no SIADAP 3?", "É a apreciação que o trabalhador faz do seu desempenho antes de o avaliador atribuir a classificação. É obrigatória e não fixa a nota final."],
      ["Que notas correspondem às menções do SIADAP 3?", "Na escala geral, de 1 a 1,999 corresponde a Inadequado, de 2 a 3,499 a Regular, de 3,500 a 3,999 a Bom e de 4 a 5 a Muito bom."],
    ],
    fontes: [["Lei n.º 66-B/2007, artigo 50.º, n.º 6", "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2007-34446375", "Bom - Correspondendo a uma avaliação final de 3,500 a 3,999"]],
  },
  "pagamento-contribuicoes-seguranca-social-empresas-2027": {
    faq: [
      ["O novo prazo também vale para o serviço doméstico?", "Sim. O dia 25 substituiu o dia 20 também para quem emprega uma pessoa em casa. Os trabalhadores independentes têm um calendário próprio."],
      ["Que mês se paga em janeiro?", "As contribuições relativas ao trabalho de dezembro de 2026 pagam-se de 1 a 25 de janeiro de 2027."],
    ],
    links: ["trabalhadores-independentes-pagamento-contribuicoes-2027"],
    fontes: [["gov.pt, alargamento do prazo", "https://www.gov.pt/noticias/prazo-de-pagamento-das-contribuicoes-das-entidades-empregadoras-alargado-ate-ao-dia-25", "incluindo o serviço doméstico, foi prolongado até ao dia 25 de cada mês"]],
  },
  "efatura-validar-faturas-agregado-2027": {
    tarefa: "Como comunicar o agregado familiar no Portal das Finanças",
    passos: [
      "Confirme quem fazia parte do agregado a 31 de dezembro de 2026. Tenha disponíveis os dados de autenticação de cada membro.",
      "Em «Serviços», procure «Comunicação de Agregado Familiar». Autentique todos os elementos e confira os dados, incluindo os dependentes.",
      "Corrija o que mudou, confirme a comunicação e guarde o comprovativo. Valide as faturas em separado no e-Fatura.",
    ],
    faq: [
      ["Que alterações devo comunicar?", "Por exemplo, um casamento, o nascimento de um filho ou a saída de um dependente. Verifique também a residência alternada prevista no acordo de responsabilidades parentais."],
      ["Porque é que o prazo termina em março?", "O último dia de fevereiro de 2027 é domingo. O prazo passa para segunda-feira, 1 de março."],
      ["O que faço às faturas pendentes?", "Escolha o setor da despesa no site ou na aplicação e-Fatura. Se trabalha por conta própria, indique também se a despesa está ligada à atividade profissional."],
    ],
    links: ["irs-entrega-2027"],
    fontes: [
      ["AT, perguntas 5941 e 5818", "https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/questoes_frequentes/pages/faqs-00267.aspx", "necessita do NIF e senhas de acesso de todos os elementos que compõem o agregado familiar"],
      ["AT, e-Fatura", "https://info.portaldasfinancas.gov.pt/pt/apoio_ao_contribuinte/Cidadaos/Rendimentos/Declaracao/e_Fatura/Paginas/default.aspx", "A validação das faturas do ano deve ser feita até ao final do mês de fevereiro"],
    ],
  },
  "inspecao-periodica-automovel-regra": {
    tarefa: "Como calcular o prazo da inspeção",
    passos: [
      "Veja no certificado de matrícula a data da primeira matrícula do veículo.",
      "Para um ligeiro particular de passageiros, conte quatro anos. As inspeções seguintes são aos seis e aos oito anos e depois todos os anos.",
      "Marque a inspeção num centro autorizado para o dia limite ou para um dos três meses anteriores.",
    ],
    faq: [
      ["Tenho até ao fim do mês da matrícula?", "O limite é o próprio dia e mês da matrícula inicial. Para uma primeira matrícula a 12 de fevereiro de 2023, pode fazer a inspeção de 12 de novembro de 2026 a 12 de fevereiro de 2027."],
      ["E se comprei o carro usado?", "Conte a idade do carro desde a primeira matrícula. A data da compra não inicia outro prazo de quatro anos."],
    ],
    links: ["registo-automovel-compra-prazo", "revalidacao-carta-conducao-regra"],
    fontes: [
      ["Decreto-Lei n.º 144/2012, artigo 7.º", "https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/2012-75437532-114279214", "durante os três meses anteriores à data prevista"],
      ["Artigo 14.º, n.º 2, alínea a)", "https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/2012-75437532-114279265", "A utilização de veículo sem inspeção de acordo com a periodicidade definida no artigo 7.º"],
    ],
  },
  "fim-1-periodo-ferias-natal-2026": {
    tarefa: "Confirmar o regresso às aulas",
    passos: [
      "Veja se o agrupamento organiza o ano em três períodos ou em dois semestres.",
      "No calendário de três períodos, procure o início do 2.º período no anexo I do despacho. A interrupção do Natal termina a 31 de dezembro, mas as aulas só recomeçam na segunda-feira seguinte.",
      "Se a escola adotar semestres, consulte o calendário publicado pelo agrupamento antes de marcar o regresso.",
    ],
    fontes: [["Despacho n.º 8368/2024, n.º 4", "https://files.diariodarepublica.pt/2s/2024/07/143000000/0016600171.pdf#page=2", "As escolas podem adotar uma organização semestral do ano letivo"]],
    faq: [["Quando começa a escola depois do Natal?", "Na escola pública do continente com três períodos, as aulas recomeçam na segunda-feira, 4 de janeiro de 2027."]],
    links: ["interrupcao-carnaval-2027", "fim-2-periodo-ferias-pascoa-2027"],
  },
  "atualizacao-rendas-2027": {
    tarefa: "Como escrever a carta de atualização da renda",
    passos: [
      "Consulte o contrato e a data do último aumento. Na regra geral, espere um ano desde o início do contrato ou desde a atualização anterior.",
      "Indique a morada do imóvel, a renda atual, o coeficiente, a nova renda e a data em que começa a ser devida.",
      "Assine a carta e envie-a por correio registado com aviso de receção. Reserve tempo para a entrega e guarde o comprovativo.",
    ],
    fontes: [["NRAU, artigo 9.º", "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2006-34578375-45338775", "carta registada com aviso de recepção"]],
    faq: [
      ["Que minuta posso usar para o aumento da renda em 2027?", "Exemplo para adaptar ao contrato — «Comunico que, a partir de [data], a renda mensal do imóvel em [morada] passa de [valor atual] para [novo valor], por aplicação do coeficiente de 1,0256. [Local, data e assinatura do senhorio]»."],
      ["Como calculo a nova renda?", "Se apenas se aplicar o coeficiente de 2027, multiplique a renda atual por 1,0256. Por exemplo, uma renda de 500 € passa a 512,80 €."],
    ],
  },
  "revalidacao-carta-conducao-regra": {
    tarefa: "Encontrar a próxima data de revalidação do grupo 1",
    passos: [
      "Veja a data em que obteve a categoria. A emissão de uma segunda via não marca o início da habilitação.",
      "Consulte a tabela do IMT para essa data e confira a última carta emitida no serviço «A Minha Carta de Condução».",
      "Se precisar de atestado médico, marque a consulta antes de iniciar o pedido.",
    ],
    faq: [
      ["O que é a revalidação da carta de condução?", "É a renovação da validade das categorias que pode conduzir. Confira a data de cada categoria, sobretudo se tirou a carta de carro e a de mota em anos diferentes."],
      ["Tirei a carta antes de 2 de janeiro de 2013. Quando renovo?", "No grupo 1, antes de completar 50, 60, 65 e 70 anos. Depois, de dois em dois anos."],
      ["E entre 2 de janeiro de 2013 e 29 de julho de 2016?", "A primeira data está na carta. Depois, renove de 15 em 15 anos até aos 60. Seguem-se os 60, 65 e 70 anos e, a partir daí, a renovação de dois em dois anos."],
      ["E a partir de 30 de julho de 2016?", "De 15 em 15 anos desde a habilitação até aos 60 e depois aos 60, 65 e 70 anos. A partir dos 70, de dois em dois anos. Se obteve a primeira habilitação com 58 anos ou mais, a primeira revalidação é aos 65."],
    ],
    links: ["inspecao-periodica-automovel-regra"],
  },
  "registo-automovel-compra-prazo": {
    tarefa: "Como mudar o registo de propriedade automóvel",
    passos: [
      "Confira a matrícula e a data da venda. É a partir da venda que se contam os 60 dias.",
      "No Automóvel Online, escolha a transferência de propriedade. Se tiver de juntar documentos digitalizados, recorra a um advogado, notário ou solicitador para o pedido online.",
      "Para pedir ao balcão ou por correio, preencha o Requerimento de Registo Automóvel e junte o comprovativo da venda quando aplicável. Guarde o comprovativo do pedido.",
    ],
    faq: [["Posso entregar o requerimento em papel?", "Sim. Pode entregá-lo num registo automóvel ou numa Loja de Cidadão, ou enviá-lo por correio. O IRN recomenda imprimir o requerimento numa só folha, frente e verso."]],
  },
  [ircDez]: {
    fontes: [pagamento],
    faq: [
      ["Quantos pagamentos por conta de IRC há em 2026?", "São três para as empresas com exercício coincidente com o ano civil. Os prazos de 2026 são 31 de julho, 30 de setembro e 15 de dezembro."],
      ["Há dispensa se o IRC for baixo?", "Há dispensa se o imposto do período de referência for inferior a 200 €. Antes de pagar, verifique a liquidação do período anterior."],
    ],
  },
  "irs-pagamentos-por-conta-2027": { links: [irsDez] },
  [irsDez]: {
    links: ["irs-pagamentos-por-conta-2027"],
    fontes: [irs, ["AT, Início de atividade, p. 7", "https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/folhetos_informativos/documents/inicio_atividade.pdf", "Pode consultar os pagamentos por conta em: Movimentos Financeiros > Informação Financeira."], ["RGIT, artigo 114.º", AT + "rgit/Pages/rgit114.aspx"]],
    tarefa: "Como consultar os pagamentos por conta de IRS?",
    passos: [
      "Entre no Portal das Finanças e abra «Movimentos Financeiros» e depois «Informação Financeira».",
      "Identifique o pagamento por conta de IRS de dezembro de 2026. Compare o valor com a nota de liquidação de 2024, o penúltimo ano.",
      "Confirme se ainda há valor a pagar. Use os dados do documento de pagamento enviado pela AT e guarde o comprovativo.",
    ],
    faq: [
      ["O que são pagamentos por conta de IRS?", "São adiantamentos do IRS que será apurado no final. Em 2026, os dois primeiros prazos foram 20 de julho e 21 de setembro. A AT prorrogou o prazo de dezembro."],
      ["Quem tem de fazer pagamentos por conta de IRS?", "Em regra, quem recebe rendimentos da categoria B e tem pagamentos calculados pela AT. Uma prestação inferior a 50 € não é exigível."],
      ["Quando deixa de ser obrigatório pagar?", "Se deixar de obter rendimentos da categoria B ou se as retenções dessa categoria e os pagamentos por conta do ano já cobrirem o imposto total devido. Uma redução injustificada pode gerar juros compensatórios."],
    ],
  },
  [dmr]: {
    fontes: [instrucoes, entrega, diaUtil, ["Lei Geral Tributária, artigo 57.º-A", AT + "lgt/Pages/lgt57a.aspx"]],
    tarefa: "Como entregar a declaração mensal de remunerações?",
    passos: [
      "Reúna os recibos dos rendimentos pagos ou postos à disposição no mês. Abra a DMR da AT no Portal das Finanças.",
      "Nos quadros 1 a 3, confira o serviço de Finanças, o NIF do declarante, o ano e o mês. Para salários pagos em dezembro de 2026, indique dezembro de 2026.",
      "Confira os rendimentos e descontos por trabalhador e os totais do quadro 4. Inclua os rendimentos isentos que tenham de ser declarados.",
      "Para a primeira entrega, assinale o campo 01 do quadro 6. Envie, guarde o comprovativo e verifique se a declaração foi aceite.",
    ],
    faq: [
      ["O que é a declaração mensal de remunerações?", "A DMR comunica à AT os rendimentos de trabalho dependente dos residentes em Portugal, as retenções e os descontos. A comunicação à Segurança Social tem regras próprias."],
      ["Entregar a DMR também paga o IRS retido?", "Não. A entrega comunica os valores. Consulte em separado o prazo de pagamento das retenções na fonte."],
    ],
    links: ["retencoes-na-fonte-pagamento-2027", "confirmacao-remuneracoes-seguranca-social-dia-20-2027"],
  },
  [ti]: {
    tarefa: "Como fazer a declaração trimestral dos trabalhadores independentes?",
    passos: [
      "Para a declaração de janeiro de 2027, reúna os valores de outubro, novembro e dezembro de 2026. Separe as vendas de bens das prestações de serviços.",
      "No Portal da Segurança Social, abra «Trabalho», «Relações de trabalho», «Trabalhadores» e «Regime Declaração Trimestral».",
      "Escolha o trimestre e indique os totais de cada mês por tipo de rendimento. Inclua os outros rendimentos relevantes para as contribuições.",
      "Confira os valores com os seus registos, submeta e guarde o comprovativo. Em janeiro, verifique também se tem de confirmar os valores do ano anterior.",
    ],
    faq: [
      ["Quais são os meses a declarar em cada entrega?", "Em janeiro declare outubro a dezembro. Em abril declare janeiro a março. Em julho declare abril a junho. Em outubro declare julho a setembro."],
      ["E se me enganar ou deixar passar janeiro?", "Pode corrigir a declaração nos 15 dias seguintes ao fim do prazo. Se ainda não a entregou, o portal admite a entrega tardia até ao fim de março, com a indicação «Fora de Prazo». Pode haver coima."],
      ["A declaração trimestral entrega-se nas Finanças?", "Esta declaração serve para calcular contribuições e é entregue à Segurança Social. A declaração de IVA, para quem está no regime trimestral, é entregue à AT e tem outro prazo."],
    ],
    links: [iva, "trabalhadores-independentes-pagamento-contribuicoes-2027"],
  },
  [iva]: {
    fontes: [["Código do IVA, artigo 27.º", AT + "civa_rep/Pages/iva27.aspx", "Até ao dia 25 do 2.º mês seguinte ao trimestre do ano civil"], diaUtil, ["RGIT, artigo 116.º", AT + "rgit/Pages/rgit116.aspx"]],
    faq: [
      ["Por que motivo a entrega passa para 22 de fevereiro?", "O dia 20 de fevereiro de 2027 é sábado. Pela regra do primeiro dia útil seguinte, a entrega passa para segunda-feira, dia 22. O pagamento mantém-se na quinta-feira, dia 25."],
      ["Quem trabalha a recibos verdes tem de entregar duas declarações?", "Depende do enquadramento. Se estiver no regime trimestral de IVA e tiver de declarar rendimentos à Segurança Social, a entrega de janeiro à Segurança Social não substitui a de fevereiro à AT."],
    ],
    links: [ti],
  },
  [cc]: {
    tarefa: "Levantar o cartão ao balcão",
    passos: [
      "Conte um ano a partir da data em que pediu o cartão. A chegada da carta PIN não reinicia esse prazo.",
      "Veja na carta PIN qual é o balcão de levantamento. Se pedir para mudar de balcão, aguarde a confirmação antes de se deslocar.",
      "Leve a carta PIN e apresente-a ao balcão. Se escolheu a entrega ao domicílio, aguarde o correio registado.",
    ],
    links: ["revalidacao-carta-conducao-regra"],
    fontes: [["IRN, prazos do Cartão de Cidadão por região", "https://justica.gov.pt/Registos/Identificacao/Cartao-de-Cidadao/-digital", "Pedido urgente para maiores de 25 anos (3 dias úteis)"], [...levantamento, "Tem 1 ano a contar da data do pedido para levantar o Cartão de Cidadão"]],
    faq: [
      ["Qual é a validade do Cartão de Cidadão?", "Para cidadãos portugueses, a regra é de 5 anos se ainda não tiverem 25 anos na emissão e de 10 anos a partir dos 25. Confira a data no cartão. Os emitidos entre 13 de agosto de 2021 e 9 de junho de 2024 têm como limite 3 de agosto de 2031."],
      ["Quanto tempo tenho para levantar o Cartão de Cidadão?", "Tem um ano desde o pedido. Depois desse prazo, perde a possibilidade de levantar o cartão e tem de pedir outro."],
      ["Quanto tempo demora a renovação urgente do Cartão de Cidadão?", "O IRN indica 3 dias úteis no continente, incluindo Lisboa e Porto. Conte com 4 na Madeira e nas ilhas de São Miguel, Terceira, Faial, Pico e Santa Maria. Na Graciosa, no Corvo, em São Jorge e nas Flores são 5 dias úteis. Estes prazos referem-se ao pedido urgente."],
      ["E se precisar do cartão no próprio dia?", "O serviço extremamente urgente prevê levantamento no próprio dia ou no dia seguinte no Campus de Justiça de Lisboa ou na Loja de Cidadão do Porto. Confirme a hora de levantamento com o balcão antes de viajar."],
      ["Posso renovar o cartão de uma criança de 5 anos pela internet?", "Para menores de 12 anos, o representante legal tem de fazer o pedido presencialmente e levar a criança."],
    ],
  },
  [carnaval]: {
    periodo: true, pausa: true,
    tarefa: "Como planear o regresso às aulas depois do Carnaval?",
    passos: [
      "Procure a segunda interrupção no calendário escolar de 2026/2027. A pausa inclui a segunda, a terça e a quarta-feira.",
      "Confirme com a escola se há acolhimento nesses dias e em que horário. Verifique à parte se tem folga na terça-feira, 9 de fevereiro.",
      "No calendário de três períodos, conte com o regresso na quinta-feira, 11 de fevereiro. Se o agrupamento seguir semestres, veja o dia de regresso no calendário local.",
    ],
    faq: [
      ["A interrupção é igual em todas as escolas?", "O calendário do despacho abrange as escolas públicas do continente. Se a escola funcionar por semestres, consulte o calendário que publicou antes de marcar férias."],
      ["A terça-feira de Carnaval também é feriado para os pais?", "Não é feriado nacional obrigatório. Verifique se o contrato de trabalho ou a convenção coletiva prevê esse dia."],
    ],
    fontes: [["Código do Trabalho, artigos 234.º e 235.º", "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2009-34546475", "mediante instrumento de regulamentação colectiva de trabalho ou contrato de trabalho, a terça-feira de Carnaval"]],
    links: ["feriados-nacionais-2027", "fim-2-periodo-ferias-pascoa-2027"],
  },
  "feriados-nacionais-2027": {
    faq: [
      ["Quantos feriados nacionais tem Portugal em 2027?", "São 13. Dez têm data fixa. A Sexta-Feira Santa, o Domingo de Páscoa e o Corpo de Deus mudam de data com a Páscoa."],
      ["Quais são os feriados que dão fim de semana prolongado em 2027?", "Para quem descansa ao sábado e ao domingo, 1 de janeiro e 26 de março são sextas-feiras e 1 de novembro é segunda-feira."],
      ["Os feriados nacionais mudam entre Lisboa e o Porto?", "O calendário nacional é o mesmo. O feriado municipal é facultativo e depende da localidade e das regras aplicáveis ao trabalhador."],
    ],
    links: [carnaval],
  },
  [natal]: {
    faq: [
      ["O subsídio de Natal é sempre um mês completo?", "No ano de entrada ou de saída da empresa e em caso de suspensão do contrato por facto relativo ao trabalhador, o montante é proporcional ao tempo de serviço nesse ano."],
    ],
  },
};
