// Company deadlines. Keep the date of review separate from the build date.
export const ACESSO = "2026-12-23";
const DR_DL70 = "https://diariodarepublica.pt/dr/detalhe/decreto-lei/70-2025-916268331";
const DR_L93 = "https://diariodarepublica.pt/dr/detalhe/lei/93-2021-176147929";
const DR_DL125 = "https://files.diariodarepublica.pt/1s/2025/12/23400/0000400068.pdf";
const DR_REG756 = "https://files.diariodarepublica.pt/2s/2026/06/118000000/0003200120.pdf";
const CNCS_RJC = "https://www.cncs.gov.pt/pt/regime-juridico/";
const EL_EUDR = "https://eur-lex.europa.eu/legal-content/PT/TXT/HTML/?uri=OJ:L_202502650";
const CE_EUDR = "https://environment.ec.europa.eu/topics/forests/eu-deforestation-regulation-eudr_en";
const EL_825 = "https://eur-lex.europa.eu/legal-content/PT/TXT/HTML/?uri=OJ:L_202400825";
const EL_825_NIM = "https://eur-lex.europa.eu/legal-content/PT/NIM/?uri=CELEX:32024L0825";
const EL_AI = "https://eur-lex.europa.eu/legal-content/PT/TXT/HTML/?uri=OJ:L_202401689";
const EL_AI_OMNIBUS = "https://eur-lex.europa.eu/legal-content/PT/TXT/HTML/?uri=OJ:L_202601744";
const EL_970 = "https://eur-lex.europa.eu/eli/dir/2023/970/oj?locale=pt";
const EL_970_NIM = "https://eur-lex.europa.eu/legal-content/PT/NIM/?uri=CELEX%3A32023L0970";
const BTE_SEP26 = "https://bte.dgcp.mtsss.gov.pt/separatas/sep26_2026.pdf";
const MENAC = "https://mec-anticorrupcao.pt/wp-content/uploads/2026/02/Guia-para-o-Responsavel-de-Cumprimento-Normativo-Final.pdf";
const CNCS_PRAZO = "https://dyn.cncs.gov.pt/pt/detalhe/art/136077/prazo-de-autoidentificacao-e-registo-termina-a-15-de-setembro";

export const conformidade = [
  {
    id: "relatorio-anual-rgpc-2027-prazo",
    titulo: "Relatório anual do RGPC: até quando é preciso fazê-lo em 2027?",
    descricao: "Em abril de 2027, as empresas com 50 ou mais trabalhadores elaboram o relatório anual do RGPC. Veja o que incluir e as coimas previstas.",
    resposta: "Em abril de 2027, as empresas abrangidas pelo RGPC têm de avaliar a execução do plano de prevenção de riscos de corrupção em 2026.",
    quem: "Pessoas coletivas com sede em Portugal e sucursais de empresas estrangeiras que empreguem 50 ou mais trabalhadores.",
    quando: "Até 30 de abril de 2027. Se houver situações de risco elevado ou máximo, há também um relatório intercalar em outubro.",
    consequencia: "A falta do relatório é contraordenação: coima de 1 000 € a 25 000 € para pessoa coletiva, reduzida a metade se for por negligência.",
    intro: "O regime geral da prevenção da corrupção (RGPC) exige que a empresa indique quanto já executou do plano de prevenção de riscos (PPR) e quando prevê concluir as medidas em falta.",
    fazer: [
      "Reunir os registos das medidas preventivas e corretivas previstas para 2026.",
      "Em abril de 2027, quantificar a execução de cada medida e indicar quando ficará concluída.",
      "Dar a conhecer o relatório aos trabalhadores nos 10 dias seguintes à elaboração. Usar a intranet e o sítio da empresa, se existirem.",
    ],
    fontes: [
      { nome: "Diário da República: Decreto-Lei n.º 70/2025, que republica o RGPC (artigo 2.º, n.º 1)", url: DR_DL70, citacao: "50 ou mais trabalhadores" },
      { nome: "Diário da República: RGPC, artigo 6.º, n.º 4", url: DR_DL70, citacao: "no mês de abril do ano seguinte a que respeita a execução" },
      { nome: "Diário da República: RGPC, artigo 6.º, n.º 6", url: DR_DL70, citacao: "no prazo de 10 dias" },
      { nome: "Diário da República: RGPC, artigo 20.º, n.os 3, 4 e 5", url: DR_DL70, citacao: "€ 25 000,00, tratando-se de pessoa coletiva" },
      { nome: "MENAC, Guia para o Responsável de Cumprimento Normativo", url: MENAC, citacao: "assegurar a elaboração e entrega ao MENAC dos relatórios intercalares" },
    ],
    faq: [
      ["Quem trata da entrega ao MENAC?", "O guia do Mecanismo Nacional Anticorrupção (MENAC) atribui essa tarefa ao responsável pelo cumprimento normativo. O artigo 6.º, n.os 7 e 8, prevê comunicações específicas para as entidades públicas."],
      ["Quantos trabalhadores contam para o limite de 50?", "A lei diz «50 ou mais trabalhadores» e não explica a contagem no artigo 2.º. Se a empresa estiver perto do limite, confirme com o MENAC."],
      ["E o plano de prevenção de riscos, quando se revê?", "De três em três anos ou quando uma mudança nas atribuições ou na estrutura da entidade justificar a revisão (artigo 6.º, n.º 5)."],
    ],
    relacionadas: ["canal-de-denuncias-obrigatorio-empresas-50-trabalhadores"],
  },
  {
    id: "canal-de-denuncias-obrigatorio-empresas-50-trabalhadores",
    titulo: "Que empresas são obrigadas a ter um canal de denúncias interno?",
    descricao: "Desde junho de 2022, as empresas com 50 ou mais trabalhadores têm de ter canal de denúncias interno (Lei 93/2021). Exceções e coimas, com a fonte.",
    resposta: "Desde 18 de junho de 2022, as pessoas coletivas com 50 ou mais trabalhadores têm de ter um canal interno de denúncias. Em certos setores, a obrigação também se aplica abaixo desse limite.",
    quem: "Empresas e outras pessoas coletivas, incluindo sucursais em Portugal de empresas estrangeiras. O limite de 50 trabalhadores não se aplica às entidades abrangidas pelos atos da União referidos nas partes I.B e II do anexo da Diretiva (UE) 2019/1937.",
    quando: "A Lei n.º 93/2021 foi publicada a 20 de dezembro de 2021 e entrou em vigor 180 dias depois. A obrigação mantém-se em 2027.",
    consequencia: "Não ter canal interno é contraordenação grave: coima de 1 000 € a 125 000 € para pessoa coletiva, com o máximo reduzido a metade se for por negligência.",
    intro: "O canal deve proteger a identidade do denunciante e permitir denúncias anónimas ou identificadas. Uma empresa privada com 50 a 249 trabalhadores pode partilhar recursos para receber e acompanhar denúncias.",
    fazer: [
      "Confirmar o número de trabalhadores e verificar se a atividade está abrangida mesmo abaixo dos 50.",
      "Definir quem recebe as denúncias por escrito, por via oral ou de ambas as formas e como protege a confidencialidade.",
      "Confirmar a receção em sete dias. Em três meses, no máximo, comunicar as medidas previstas ou adotadas e justificar a decisão. Ambos os prazos contam da receção.",
    ],
    fontes: [
      { nome: "Diário da República: Lei n.º 93/2021, artigo 8.º, n.º 1", url: DR_L93, citacao: "50 ou mais trabalhadores" },
      { nome: "Diário da República: Lei n.º 93/2021, artigo 8.º, n.º 2", url: DR_L93, citacao: "podem partilhar recursos" },
      { nome: "Lei n.º 93/2021, artigos 9.º a 11.º", url: DR_L93, citacao: "no prazo de sete dias" },
      { nome: "Lei n.º 93/2021, artigo 27.º, n.os 3, 4 e 6", url: DR_L93, citacao: "Não dispor de canal de denúncia interno" },
      { nome: "Diário da República: Lei n.º 93/2021, artigo 31.º", url: DR_L93, citacao: "180 dias após a sua publicação" },
    ],
    faq: [
      ["O que acontece se o denunciante pedir o resultado?", "A entidade tem de comunicar o resultado da análise no prazo de 15 dias após a conclusão, se o denunciante o pedir (artigo 11.º, n.º 4)."],
      ["O canal pode ser gerido por fora da empresa?", "Sim. O artigo 9.º, n.º 3, diz que os canais podem ser operados externamente para a receção das denúncias, com independência, imparcialidade, confidencialidade e ausência de conflitos de interesses."],
      ["As autarquias também estão obrigadas?", "As autarquias com menos de 10 000 habitantes estão dispensadas, mesmo que tenham 50 ou mais trabalhadores (artigo 8.º, n.º 6)."],
    ],
    relacionadas: ["relatorio-anual-rgpc-2027-prazo"],
  },
  {
    id: "nis2-portugal-myciber-medidas-minimas-prazo",
    titulo: "NIS2 em Portugal: quais são os prazos do MyCiber e das medidas mínimas?",
    descricao: "15 de setembro de 2026 foi o prazo inicial do MyCiber. Veja como contar os 30 dias para novas empresas e os 24 meses para as medidas de segurança.",
    resposta: "O prazo inicial de registo no MyCiber terminou a 15 de setembro de 2026. As novas empresas abrangidas têm 30 dias após o início da atividade para se identificar.",
    quem: "Em regra, médias e grandes empresas dos setores dos anexos I e II do regime jurídico da cibersegurança. O artigo 3.º também prevê casos em que a dimensão é indiferente.",
    quando: "Para as medidas dos n.os 1 e 2 do artigo 27.º e dos artigos 28.º a 30.º e 33.º, contam-se 24 meses desde a publicação do Regulamento n.º 756/2026, a 22 de junho de 2026. A data calculada é 22 de junho de 2028.",
    consequencia: "A falta de registo é uma contraordenação grave. O prazo de 24 meses não adia a identificação no MyCiber.",
    intro: "O Decreto-Lei n.º 125/2025 transpôs a diretiva NIS2 e entrou em vigor a 3 de abril de 2026. Para as entidades já em atividade, a lei previa 60 dias após a disponibilização da plataforma. O Centro Nacional de Cibersegurança (CNCS) confirmou a data final de setembro.",
    fazer: [
      "Verificar a atividade, a dimensão e as exceções do artigo 3.º do regime anexo ao decreto-lei.",
      "Pedir ao representante legal ou a quem tenha poderes para o efeito que faça o registo em myciber.gov.pt. Se o prazo passou, contactar o CNCS de imediato.",
      "Guardar o comprovativo e preparar a análise de riscos, a resposta a incidentes e o plano de continuidade da atividade.",
    ],
    fontes: [
      { nome: "CNCS, aviso às entidades abrangidas pela NIS2", url: CNCS_PRAZO, citacao: "O prazo termina no dia 15 de setembro de 2026" },
      { nome: "Decreto-Lei n.º 125/2025, anexo, artigos 3.º, 8.º, 61.º e 62.º", url: DR_DL125, citacao: "30 dias após o início da sua atividade" },
      { nome: "Diário da República: Decreto-Lei n.º 125/2025, artigo 10.º, n.º 2", url: DR_DL125, citacao: "24 meses após a publicação da regulamentação" },
      { nome: "Diário da República: Decreto-Lei n.º 125/2025, artigo 11.º", url: DR_DL125, citacao: "120 dias após a sua publicação" },
      { nome: "Diário da República: Regulamento n.º 756/2026 do CNCS, artigo 34.º", url: DR_REG756, citacao: "no dia seguinte após a sua publicação" },
      { nome: "CNCS: página do regime jurídico (atualizada a 23/07/2026)", url: CNCS_RJC, citacao: "03 de abril de 2026" },
    ],
    faq: [
      ["Os 24 meses contam da entrada em vigor do regulamento?", "Não. O artigo 10.º, n.º 2, manda contar a partir da publicação, a 22 de junho de 2026. O regulamento entrou em vigor no dia seguinte, a 23 de junho de 2026."],
      ["Quem decide se a entidade é essencial ou importante?", "O registo dá início à qualificação. A entidade recebe depois uma notificação do CNCS ou da autoridade setorial competente."],
      ["A coima máxima de 10 milhões de euros é a do registo?", "Não. O artigo 61.º prevê esse máximo ou 2 % do volume de negócios anual mundial do exercício anterior, se superior, para infrações muito graves de pessoas coletivas qualificadas como entidades essenciais. A falta de registo está no artigo 62.º."],
    ],
    relacionadas: ["relatorio-anual-rgpc-2027-prazo"],
  },
  {
    id: "eudr-30-junho-2027-micro-pequenas-empresas",
    titulo: "EUDR: a partir de quando é que as micro e pequenas empresas têm de cumprir?",
    descricao: "30 de junho de 2027 é a data do EUDR para parte das micro e pequenas empresas. Veja como a data de criação e o tipo de produto alteram o prazo.",
    resposta: "A partir de 30 de junho de 2027 para micro e pequenos operadores criados até 31 de dezembro de 2024, salvo para os produtos abrangidos pelo anexo do Regulamento (UE) n.º 995/2010.",
    quem: "Operadores que coloquem no mercado da União Europeia ou exportem produtos do anexo I ligados a bovinos, cacau, café, óleo de palma, borracha, soja ou madeira. O prazo especial inclui também pessoas singulares nas condições do artigo 38.º, n.º 3.",
    quando: "A data geral é 30 de dezembro de 2026. A exceção que mantém essa data para certos produtos de madeira depende do produto indicado no anexo, mesmo numa microempresa.",
    consequencia: "O operador não pode colocar no mercado nem exportar um produto abrangido sem cumprir as condições do regulamento.",
    intro: "O Regulamento (UE) 2023/1115, conhecido por EUDR, exige que os produtos abrangidos não estejam ligados à desflorestação e respeitem a legislação do país de produção.",
    fazer: [
      "Procurar o código pautal de cada produto no anexo I do EUDR. Para madeira, consultar também o anexo do Regulamento (UE) n.º 995/2010.",
      "Confirmar a dimensão da empresa, a data de criação e se atua como operador em cada transação.",
      "Reunir os dados de origem e de localização das parcelas e verificar que declaração deve apresentar antes de colocar o produto no mercado ou de o exportar.",
    ],
    fontes: [
      { nome: "Jornal Oficial da UE: Regulamento (UE) 2025/2650, que altera o artigo 38.º do EUDR", url: EL_EUDR, citacao: "são aplicáveis a partir de 30 de junho de 2027" },
      { nome: "Regulamento (UE) 2023/1115, artigo 38.º, n.º 2, na redação de 2025", url: EL_EUDR, citacao: "são aplicáveis a partir de 30 de dezembro de 2026" },
      { nome: "Comissão Europeia, calendário do EUDR", url: CE_EUDR, citacao: "30 December 2026" },
    ],
    faq: [
      ["O prazo é igual para todos os produtos de uma empresa?", "Não. Uma microempresa criada em 2024 pode beneficiar do prazo de junho para o café e ter de cumprir a data geral para um produto de madeira incluído no anexo do Regulamento (UE) n.º 995/2010."],
      ["Uma empresa criada em 2025 beneficia do prazo especial?", "Não. O artigo 38.º, n.º 3, limita esse prazo a operadores criados até 31 de dezembro de 2024."],
    ],
    relacionadas: ["alegacoes-ambientais-vagas-proibidas-diretiva-2024-825"],
  },
  {
    id: "alegacoes-ambientais-vagas-proibidas-diretiva-2024-825",
    titulo: "Alegações ambientais vagas: que data fixa a diretiva e o que se sabe em Portugal?",
    descricao: "A diretiva prevê 27 de setembro de 2026 para aplicar as regras sobre alegações ambientais. Consulte o estado da transposição em Portugal e o que rever.",
    resposta: "A diretiva manda aplicar as medidas nacionais a partir de 27 de setembro de 2026. Em 23 de dezembro de 2026, o EUR-Lex não indicava medidas comunicadas por Portugal.",
    quem: "Empresas que anunciam ou vendem a consumidores, em loja física ou online, e usam alegações ambientais ou rótulos de sustentabilidade.",
    quando: "Os Estados-Membros tinham até 27 de março de 2026 para adotar e publicar as medidas de transposição. A data prevista para as aplicar era 27 de setembro de 2026.",
    consequencia: "A diretiva inclui certas alegações genéricas na lista de práticas desleais. Para avaliar um caso em Portugal, confirme a legislação nacional aplicável.",
    intro: "Uma promessa genérica como «verde» exige um excelente desempenho ambiental reconhecido e relevante para essa promessa. Se a vantagem diz respeito apenas à embalagem, indique isso junto da alegação.",
    fazer: [
      "Localizar expressões como «eco» ou «verde» nos anúncios, nos rótulos e na loja em linha.",
      "Especificar o benefício no mesmo suporte. Por exemplo, se apenas a caixa usa cartão reciclado, identificar a caixa e guardar a prova.",
      "Confirmar que cada rótulo de sustentabilidade assenta num sistema de certificação ou foi estabelecido por uma autoridade pública.",
    ],
    fontes: [
      { nome: "Jornal Oficial da UE: Diretiva (UE) 2024/825, artigo 4.º, n.º 1", url: EL_825, citacao: "a partir de 27 de setembro de 2026" },
      { nome: "Jornal Oficial da UE: Diretiva (UE) 2024/825, ponto 4-A do anexo I da Diretiva 2005/29/CE", url: EL_825, citacao: "um excelente desempenho ambiental reconhecido" },
      { nome: "Jornal Oficial da UE: Diretiva (UE) 2024/825, ponto 2-A do anexo I da Diretiva 2005/29/CE", url: EL_825, citacao: "Exibir um rótulo de sustentabilidade" },
      { nome: "EUR-Lex, medidas comunicadas por Portugal para a Diretiva (UE) 2024/825", url: EL_825_NIM, citacao: "Number of measures: 0" },
    ],
    faq: [
      ["Portugal já transpôs a diretiva?", "Não foi possível confirmar a transposição. A ausência de medidas comunicadas no EUR-Lex não prova que não exista legislação nacional. Confirme no Diário da República antes de alterar uma campanha."],
      ["Exemplos de alegações vagas?", "O considerando 9 da diretiva dá como exemplos «respeitador do ambiente», «amigo do ambiente», «verde», «amigo da natureza» e «ecológico»."],
      ["Posso estender uma vantagem da embalagem ao produto inteiro?", "Não segundo a diretiva. O ponto 4-B do anexo I impede que uma característica isolada seja apresentada como uma vantagem ambiental de todo o produto ou da empresa."],
    ],
    relacionadas: ["aviso-ia-chatbot-artigo-50-ai-act-data"],
  },
  {
    id: "aviso-ia-chatbot-artigo-50-ai-act-data",
    titulo: "Desde quando é obrigatório avisar que o cliente está a falar com uma IA?",
    descricao: "Desde 2 de agosto de 2026, o artigo 50.º do Regulamento da IA exige transparência na interação com pessoas. Veja a exceção e o prazo para a marcação.",
    resposta: "Desde 2 de agosto de 2026, o prestador deve assegurar que o cliente sabe que está a interagir com inteligência artificial (IA), salvo se isso for evidente no contexto.",
    quem: "Prestadores de sistemas que interagem diretamente com pessoas, como assistentes de voz ou de conversa. O artigo 50.º também prevê deveres distintos para quem gera ou divulga determinados conteúdos.",
    quando: "O aviso tem de ser claro e acessível, o mais tardar na primeira interação. O prazo de 2 de dezembro de 2026 referia-se apenas à marcação prevista no n.º 2 para sistemas já no mercado antes de 2 de agosto.",
    consequencia: "Se o cliente puder confundir o assistente com uma pessoa, a falta de aviso pode violar o dever de transparência.",
    intro: "O aviso dirige-se à pessoa que fala com o sistema. A marcação técnica permite que uma máquina detete que um conteúdo foi gerado ou manipulado por IA. São obrigações distintas.",
    fazer: [
      "Abrir uma conversa como cliente e verificar o que surge antes da primeira resposta.",
      "Se a natureza do assistente não for evidente, usar um aviso simples, como «Está a falar com um assistente de inteligência artificial». Testar também com um leitor de ecrã.",
      "Se o sistema gerar texto, imagem, áudio ou vídeo, confirmar com o prestador que marcação técnica se aplica e que exceções estão previstas no n.º 2.",
    ],
    fontes: [
      { nome: "Regulamento (UE) 2024/1689, artigo 50.º, n.os 1, 2 e 5", url: EL_AI, citacao: "informadas de que estão a interagir com um sistema de IA" },
      { nome: "Jornal Oficial da UE: Regulamento (UE) 2024/1689, artigo 113.º", url: EL_AI, citacao: "aplicável a partir de 2 de agosto de 2026" },
      { nome: "Jornal Oficial da UE: Regulamento (UE) 2026/1744 (Omnibus), n.º 4 aditado ao artigo 111.º", url: EL_AI_OMNIBUS, citacao: "até 2 de dezembro de 2026" },
    ],
    faq: [
      ["O aviso é preciso se for óbvio que é uma IA?", "Não. O n.º 1 dispensa o aviso se for óbvio para uma pessoa razoavelmente informada, atenta e advertida, tendo em conta as circunstâncias e o contexto de utilização."],
      ["Quando tem de ser dado o aviso?", "O n.º 5 diz que a informação é prestada de forma clara e percetível, o mais tardar aquando da primeira interação ou exposição, e de acordo com os requisitos de acessibilidade."],
      ["O regulamento de 2026 adiou o aviso ao cliente?", "Não. O Regulamento (UE) 2026/1744 acrescentou um prazo transitório ao artigo 111.º para a marcação técnica de certos conteúdos. O aviso ao cliente mantém a data de 2 de agosto de 2026."],
    ],
    relacionadas: ["alegacoes-ambientais-vagas-proibidas-diretiva-2024-825"],
  },
  {
    id: "transparencia-salarial-diretiva-portugal-prazo-estado",
    titulo: "Transparência salarial: qual era o prazo de transposição e o que fez Portugal?",
    descricao: "O prazo terminou a 7 de junho de 2026. Veja o projeto de transparência salarial e as datas da diretiva para empresas com 100 ou mais trabalhadores.",
    resposta: "O prazo de transposição terminou a 7 de junho de 2026. Portugal publicou um projeto a 5 de agosto de 2026. Em 23 de dezembro de 2026, o EUR-Lex não indicava medidas comunicadas por Portugal.",
    quem: "A diretiva abrange empregadores públicos e privados. O calendário europeu de comunicação de dados sobre diferenças salariais começa nas entidades com 100 trabalhadores.",
    quando: "Com 250 ou mais trabalhadores, a primeira comunicação está prevista até 7 de junho de 2027 e depois todos os anos. Com 150 a 249, a primeira data é a mesma, mas a comunicação repete-se de três em três anos. Com 100 a 149, começa a 7 de junho de 2031 e repete-se de três em três anos.",
    consequencia: "O prazo de transposição dirigia-se ao Estado. Para saber que obrigações e sanções se aplicam à empresa, confirme a legislação portuguesa em vigor.",
    intro: "O projeto português publicado no Boletim do Trabalho e Emprego propõe incluir empresas com 50 a 99 trabalhadores a partir de 2031. A publicação para apreciação pública não torna essa proposta obrigatória.",
    fazer: [
      "Contar os trabalhadores e identificar a primeira data prevista na diretiva para esse escalão.",
      "Preparar os dados de remuneração por sexo do ano civil anterior ao da primeira comunicação.",
      "Rever o recrutamento. Preparar a remuneração inicial ou o intervalo a apresentar aos candidatos e retirar perguntas sobre o historial salarial.",
    ],
    fontes: [
      { nome: "Jornal Oficial da UE: Diretiva (UE) 2023/970, artigo 34.º, n.º 1", url: EL_970, citacao: "até 7 de junho de 2026" },
      { nome: "Jornal Oficial da UE: Diretiva (UE) 2023/970, artigo 9.º, n.os 2 a 4", url: EL_970, citacao: "até 7 de junho de 2027" },
      { nome: "Jornal Oficial da UE: Diretiva (UE) 2023/970, artigo 5.º, n.os 1 e 2", url: EL_970, citacao: "não deve inquirir os candidatos" },
      { nome: "Boletim do Trabalho e Emprego, Separata n.º 26, 5 de agosto de 2026: projeto de proposta de lei", url: BTE_SEP26, citacao: "O prazo de apreciação pública do projeto é de 20 dias" },
      { nome: "EUR-Lex, medidas comunicadas por Portugal para a Diretiva (UE) 2023/970", url: EL_970_NIM, citacao: "Number of measures: 0" },
    ],
    faq: [
      ["Portugal já concluiu a transposição?", "Não foi possível confirmar a transposição. A ausência de medidas comunicadas no EUR-Lex não prova que não exista legislação nacional. O texto de agosto é um projeto de proposta de lei."],
      ["E se a empresa tiver 80 trabalhadores?", "O calendário do artigo 9.º da diretiva começa nos 100 trabalhadores. O projeto português prevê incluir empresas com 50 a 149 trabalhadores até 7 de junho de 2031. Confirme o texto final antes de aplicar esse limite."],
      ["É obrigatório indicar o salário no anúncio?", "A diretiva prevê que o candidato receba informação sobre a remuneração inicial ou o intervalo de remuneração. O anúncio é uma das formas possíveis de prestar essa informação."],
    ],
    relacionadas: ["relatorio-anual-rgpc-2027-prazo"],
  },
];
