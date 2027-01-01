// Duas páginas laborais para empresas (sector «empresas»). Dados lidos nas fontes oficiais a 22/12/2026.
// Regra: só o que o texto oficial diz. Sem valores de coimas (a lei só é citada pela gravidade).
export const ACESSO = "2026-12-22";

const CT = "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2009-34546475";
const SST = "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2009-56365341";
const AT_ACIDENTES = "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2009-58661980";
const ACT_LISTA = "https://portal.act.gov.pt/AnexosPDF/AfixacoesComunicacoesAutorizacoesObrigatorias/Afixa%C3%A7%C3%B5es%20obrigat%C3%B3rias%20-%20empregador.pdf";
const ACT_PAGINA = "https://portal.act.gov.pt/Pages/Direitos_Deveres_Empregador.aspx";
const ACT_NOTA = "https://portal.act.gov.pt/AnexosPDF/AfixacoesComunicacoesAutorizacoesObrigatorias/";
const LEI73 = "https://files.diariodarepublica.pt/1s/2017/08/15700/0471504717.pdf";

const ct = (artigo, citacao) => ({ nome: `Código do Trabalho, ${artigo}`, url: CT, citacao });

// Cada item: o quê, quem, quando, onde, quando se aplica, fonte legal com citação e gravidade (só se lida no texto).
export const afixacoes = [
  {
    id: "mapa-horario", titulo: "Mapa de horário de trabalho",
    quem: "Empregador", quando: "Durante a vigência do horário",
    onde: "No local de trabalho a que respeita, em lugar bem visível.",
    aplica: "Todas as empresas.",
    fonte: ct("artigo 216.º, n.º 1", "O empregador afixa o mapa de horário de trabalho no local de trabalho a que respeita, em lugar bem visível."),
    gravidade: "Contraordenação leve (artigo 216.º, n.º 5).",
  },
  {
    id: "mapa-horario-varias-empresas", titulo: "Mapas de horário quando várias empresas partilham o mesmo local",
    quem: "Empregador e titular das instalações", quando: "Durante a vigência dos horários",
    onde: "No local de trabalho. O titular das instalações tem de consentir a afixação de todos os mapas.",
    aplica: "Quando várias empresas, estabelecimentos ou serviços trabalham ao mesmo tempo no mesmo local.",
    fonte: ct("artigo 216.º, n.º 2", "o titular das instalações deve consentir a afixação dos diferentes mapas de horário de trabalho."),
    gravidade: "Contraordenação leve (artigo 216.º, n.º 5).",
  },
  {
    id: "alteracao-horario", titulo: "Alteração do horário de trabalho",
    quem: "Empregador e titular das instalações", quando: "Com 7 dias de antecedência (3 dias em microempresa)",
    onde: "Na empresa.",
    aplica: "Quando o horário muda. A lei dispensa a afixação se a alteração durar no máximo uma semana, ficar registada em livro próprio com menção da consulta aos representantes dos trabalhadores e o empregador não usar este regime mais de três vezes por ano (n.º 3). Microempresa é a que emprega menos de 10 trabalhadores (artigo 100.º).",
    fonte: ct("artigo 217.º, n.º 2", "ser afixada na empresa com antecedência de sete dias relativamente ao início da sua aplicação, ou três dias em caso de microempresa."),
    gravidade: "Contraordenação grave (artigo 217.º, n.º 6).",
  },
  {
    id: "mapa-ferias", titulo: "Mapa de férias",
    quem: "Empregador", quando: "De 15 de abril a 31 de outubro de cada ano",
    onde: "Nos locais de trabalho.",
    aplica: "Todas as empresas. Em 2027: elaborar até 15 de abril e manter afixado até 31 de outubro.",
    fonte: ct("artigo 241.º, n.º 9", "O empregador elabora o mapa de férias, com indicação do início e do termo dos períodos de férias de cada trabalhador, até 15 de Abril de cada ano e mantém-no afixado nos locais de trabalho entre esta data e 31 de Outubro."),
    gravidade: "Contraordenação leve (artigo 241.º, n.º 10).",
  },
  {
    id: "assedio-codigo", titulo: "Código de boa conduta para a prevenção e combate ao assédio",
    quem: "Empregador e titular das instalações", quando: "Durante a vigência do código",
    onde: "A lista da ACT fala em «divulgação» e não indica o local. Use o mesmo sítio dos restantes avisos.",
    aplica: "Empresas com sete ou mais trabalhadores. A lista da ACT não cita o artigo desta linha; a obrigação de adotar o código está no artigo 127.º, n.º 1, alínea k).",
    fonte: ct("artigo 127.º, n.º 1, alínea k)", "Adotar códigos de boa conduta para a prevenção e combate ao assédio no trabalho, sempre que a empresa tenha sete ou mais trabalhadores;"),
    gravidade: "Contraordenação grave (artigo 127.º, n.º 7).",
    pagina: "/codigo-conduta-assedio-empresas-obrigatorio/",
  },
  {
    id: "igualdade", titulo: "Direitos e deveres em matéria de igualdade e não discriminação",
    quem: "Empregador", quando: "Permanente",
    onde: "Na empresa, em local apropriado. A ACT disponibiliza uma nota informativa.",
    aplica: "Todas as empresas.",
    fonte: ct("artigo 24.º, n.º 4", "O empregador deve afixar na empresa, em local apropriado, a informação relativa aos direitos e deveres do trabalhador em matéria de igualdade e não discriminação."),
    gravidade: "Contraordenação leve (artigo 24.º, n.º 5).",
    nota: ACT_NOTA + "Informa%C3%A7%C3%A3o%20relativa%20aos%20direitos%20e%20deveres%20do%20trabalhador%20em%20mat%C3%A9ria%20de%20igualdade%20e%20n%C3%A3o%20discrimina%C3%A7%C3%A3o.pdf",
  },
  {
    id: "parentalidade", titulo: "Legislação sobre o direito de parentalidade",
    quem: "Empregador", quando: "Permanente",
    onde: "Nas instalações da empresa. Em alternativa, a lei admite incluir toda essa legislação no regulamento interno. A ACT disponibiliza uma nota informativa.",
    aplica: "Todas as empresas.",
    fonte: ct("artigo 127.º, n.º 4", "O empregador deve afixar nas instalações da empresa toda a informação sobre a legislação referente ao direito de parentalidade ou, se for elaborado regulamento interno a que alude o artigo 99.º, consagrar no mesmo toda essa legislação."),
    gravidade: "Contraordenação leve (artigo 127.º, n.º 7).",
    nota: ACT_NOTA + "Informa%C3%A7%C3%A3o%20sobre%20a%20legisla%C3%A7%C3%A3o%20referente%20ao%20direito%20de%20parentalidade.pdf",
  },
  {
    id: "irct", titulo: "Instrumentos de regulamentação coletiva de trabalho aplicáveis",
    quem: "Empregador", quando: "Permanente",
    onde: "Em local apropriado da empresa.",
    aplica: "Quando há um instrumento de regulamentação coletiva (por exemplo, um contrato coletivo) aplicável à empresa.",
    fonte: ct("artigo 480.º, n.º 1", "O empregador deve afixar em local apropriado da empresa a indicação de instrumentos de regulamentação colectiva de trabalho aplicáveis."),
    gravidade: "Contraordenação leve (artigo 480.º, n.º 2).",
  },
  {
    id: "postos-permanentes", titulo: "Postos de trabalho permanentes disponíveis",
    quem: "Empregador", quando: "Enquanto houver postos permanentes disponíveis",
    onde: "A lei não indica o local. Fica na empresa ou no estabelecimento a que o posto respeita.",
    aplica: "Quando a empresa ou o estabelecimento tem postos de trabalho permanentes disponíveis. O artigo trata do contrato a termo.",
    fonte: ct("artigo 144.º, n.º 4", "O empregador deve afixar informação relativa à existência de postos de trabalho permanentes que estejam disponíveis na empresa ou estabelecimento."),
    gravidade: "Contraordenação leve (artigo 144.º, n.º 5).",
  },
  {
    id: "regulamento-interno", titulo: "Regulamento interno de empresa",
    quem: "Empregador", quando: "Permanente",
    onde: "Na sede da empresa e nos locais de trabalho.",
    aplica: "Só se a empresa tiver regulamento interno. A lei diz que o empregador «pode» elaborá-lo; um instrumento coletivo pode torná-lo obrigatório. O regulamento só produz efeitos depois de publicitado.",
    fonte: ct("artigo 99.º, n.º 3", "O regulamento interno produz efeitos após a publicitação do respetivo conteúdo, designadamente através de afixação na sede da empresa e nos locais de trabalho, de modo a possibilitar o seu pleno conhecimento, a todo o tempo, pelos trabalhadores."),
    gravidade: "Contraordenação grave (artigo 99.º, n.º 5).",
  },
  {
    id: "videovigilancia", titulo: "Meios de vigilância a distância (câmaras)",
    quem: "Empregador", quando: "Permanente",
    onde: "Nos locais sujeitos a vigilância, com o símbolo identificativo.",
    aplica: "Quando a empresa usa vigilância a distância para proteção e segurança de pessoas e bens ou por exigência da atividade. A lei proíbe-a para controlar o desempenho do trabalhador (n.º 1).",
    fonte: ct("artigo 20.º, n.º 3", "devendo nomeadamente afixar nos locais sujeitos os seguintes dizeres, consoante os casos: «Este local encontra-se sob vigilância de um circuito fechado de televisão» ou «Este local encontra-se sob vigilância de um circuito fechado de televisão, procedendo-se à gravação de imagem e som», seguido de símbolo identificativo."),
    gravidade: "Contraordenação leve (artigo 20.º, n.º 4).",
  },
  {
    id: "acidentes-trabalho", titulo: "Direitos e obrigações do sinistrado em caso de acidente de trabalho",
    quem: "Empregador", quando: "Permanente",
    onde: "Nos estabelecimentos, em lugar bem visível.",
    aplica: "Todas as empresas. A ACT disponibiliza uma nota informativa para este tema (lista da ACT, «Nota Informativa»).",
    fonte: { nome: "Lei n.º 98/2009, artigo 177.º, n.º 1", url: AT_ACIDENTES, citacao: "A empresa deve afixar, nos respectivos estabelecimentos e em lugar bem visível, as disposições do Código do Trabalho e da presente lei referentes aos direitos e obrigações do sinistrado e dos responsáveis." },
  },
  {
    id: "eleicao-sst", titulo: "Data da eleição dos representantes dos trabalhadores para a segurança e saúde (SST)",
    quem: "Empregador", quando: "Imediatamente após receber a comunicação da data da eleição",
    onde: "Em local apropriado na empresa e no estabelecimento, com referência à obrigatoriedade de publicação no Boletim do Trabalho e Emprego.",
    aplica: "Quando os trabalhadores ou o sindicato promovem a eleição e comunicam a data com, no mínimo, 90 dias de antecedência (artigo 27.º).",
    fonte: { nome: "Lei n.º 102/2009, artigo 28.º, n.º 1, alínea b)", url: SST, citacao: "O empregador deve afixá-la de imediato em local apropriado na empresa e no estabelecimento, devendo juntar uma referência à obrigatoriedade de publicação no BTE." },
    gravidade: "Contraordenação grave (artigo 28.º, n.º 2).",
  },
  {
    id: "servicos-minimos-greve", titulo: "Serviços mínimos definidos para uma greve (despacho ou decisão arbitral)",
    quem: "Empregador", quando: "Depois de comunicados aos representantes dos trabalhadores e aos empregadores",
    onde: "Nas instalações da empresa, estabelecimento ou serviço, em locais destinados à informação dos trabalhadores.",
    aplica: "Só quando há greve e os serviços mínimos são fixados por despacho conjunto ou por tribunal arbitral, na falta de acordo.",
    fonte: ct("artigo 538.º, n.º 6", "O despacho e a decisão do tribunal arbitral previstos no número anterior produzem efeitos imediatamente após a sua notificação às entidades a que se refere o n.º 1 e devem ser afixados nas instalações da empresa, estabelecimento ou serviço, em locais destinados à informação dos trabalhadores."),
  },
  {
    id: "banco-horas-grupal", titulo: "Projeto de banco de horas grupal, antes do referendo",
    quem: "Empregador", quando: "Com, no mínimo, 20 dias de antecedência em relação à data do referendo",
    onde: "Nos locais de afixação dos mapas de horário de trabalho. O empregador comunica-o também aos representantes dos trabalhadores e ao serviço inspetivo.",
    aplica: "Só quando o empregador quer instituir um banco de horas para uma equipa, secção ou unidade económica por referendo (e não por instrumento coletivo).",
    fonte: ct("artigo 208.º-B, n.º 5", "o empregador publicita o projeto de regime de banco de horas nos locais de afixação dos mapas de horário de trabalho e comunica-o aos representantes dos trabalhadores e ao serviço com competência inspetiva do ministério responsável pela área laboral, com a antecedência mínima de 20 dias em relação à data do referendo."),
  },
];

export const paginaAfixacoes = {
  id: "afixacoes-obrigatorias-2027-empresas",
  titulo: "Afixações obrigatórias 2027: lista para empresas",
  resposta: "O empregador tem de afixar 15 tipos de informação. Cinco valem para qualquer empresa, como o mapa de horário e, em 2027, o mapa de férias de 15 de abril a 31 de outubro. As outras dependem da situação da empresa.",
  descricao: "Em 2027, o mapa de férias fica afixado de 15 de abril a 31 de outubro. Veja as 15 afixações da lista da ACT, com a fonte legal de cada uma.",
  intro: "A lista é a da ACT (Autoridade para as Condições do Trabalho), conferida artigo a artigo no texto do Diário da República. Cada linha diz o que afixar, quem é obrigado, quando, onde e a fonte legal.",
  fontes: [
    { nome: "ACT, Afixações obrigatórias | Empregador (PDF, ficheiro de 1 de junho de 2023)", url: ACT_LISTA, citacao: "Afixações obrigatórias | Empregador" },
    { nome: "ACT, Direitos e deveres do empregador", url: ACT_PAGINA, citacao: "Consulte aqui as afixações obrigatórias" },
  ],
  verificado: ACESSO,
  faq: [
    ["Qual é o prazo do mapa de férias em 2027?", "O mapa de férias de 2027 tem de estar elaborado até 15 de abril de 2027 e afixado nos locais de trabalho entre essa data e 31 de outubro de 2027 (Código do Trabalho, artigo 241.º, n.º 9)."],
    ["Onde se afixa o mapa de horário de trabalho?", "No local de trabalho a que respeita, em lugar bem visível (Código do Trabalho, artigo 216.º, n.º 1)."],
    ["Uma microempresa também tem de afixar tudo?", "As obrigações da lista aplicam-se ao empregador. Só a alteração de horário tem um prazo mais curto para microempresas: três dias em vez de sete (artigo 217.º, n.º 2). Microempresa é a que emprega menos de 10 trabalhadores (artigo 100.º)."],
    ["Posso afixar só em formato digital?", "Os textos que consultámos dizem «afixar» e indicam locais físicos. Não encontrámos neles uma autorização para substituir a afixação por um aviso digital. Em caso de dúvida, pergunte à ACT."],
    ["A lista da ACT mudou em 2026?", "O ficheiro que a página da ACT oferece hoje tem a data de 1 de junho de 2023. Uma notícia da Human Resources de 2 de novembro de 2026 recorda a lista. Não encontrámos uma versão da ACT com data posterior."],
  ],
};

export const paginaAssedio = {
  id: "codigo-conduta-assedio-empresas-obrigatorio",
  titulo: "Código de conduta contra o assédio: que empresas são obrigadas e até quando",
  resposta: "Todas as empresas com sete ou mais trabalhadores têm de adotar um código de boa conduta contra o assédio. Não há um prazo novo em 2027: a obrigação vale desde 1 de outubro de 2017.",
  descricao: "Obrigatório desde 1 de outubro de 2017 para empresas com sete ou mais trabalhadores. Quem está obrigado, o que diz a lei e o que ela não diz.",
  intro: "O texto abaixo segue o Código do Trabalho no Diário da República e a lei que criou a obrigação. A lei diz que o código é obrigatório. Não diz o que ele deve conter.",
  verificado: ACESSO,
  fontes: [
    { nome: "Código do Trabalho, artigo 127.º, n.º 1, alínea k), e n.º 7 (Diário da República, versão consolidada)", url: CT, citacao: "Adotar códigos de boa conduta para a prevenção e combate ao assédio no trabalho, sempre que a empresa tenha sete ou mais trabalhadores;" },
    { nome: "Lei n.º 73/2017, de 16 de agosto, artigos 2.º e 7.º", url: LEI73, citacao: "A presente lei entra em vigor no primeiro dia do segundo mês seguinte ao da sua publicação." },
    { nome: "ACT, Afixações obrigatórias | Empregador", url: ACT_LISTA, citacao: "Divulgação do código de boa conduta para a prevenção e combate ao assédio no trabalho" },
  ],
  seccoes: [
    ["Que empresas são obrigadas?", [
      "As que têm sete ou mais trabalhadores. O artigo 127.º, n.º 1, alínea k), diz «sempre que a empresa tenha sete ou mais trabalhadores».",
      "Este artigo não explica como se contam os trabalhadores. O artigo 100.º, que define microempresa, pequena empresa e outras, conta a média do ano civil anterior, mas não menciona este limite de sete. Se a empresa está perto dos sete, confirme com a ACT.",
      "Com menos de sete trabalhadores, esta obrigação não se aplica. A proibição do assédio vale para todas as empresas (artigo 29.º, n.º 1).",
    ]],
    ["Até quando?", [
      "Não há data futura. A Lei n.º 73/2017 entrou em vigor a 1 de outubro de 2017 e a obrigação já está em vigor. A consolidação do Código do Trabalho no Diário da República, consultada a 22 de dezembro de 2026, tem como última alteração a Lei n.º 32/2025 e não muda este ponto.",
      "A lei também não dá um prazo a quem passa a ter sete trabalhadores. A obrigação aplica-se «sempre que» a empresa os tenha.",
    ]],
    ["O que o código tem de conter?", [
      "A lei não fixa um conteúdo mínimo. O artigo 127.º só obriga a adotar «códigos de boa conduta para a prevenção e combate ao assédio no trabalho». Quem diga que há uma lista legal de capítulos está a acrescentar ao texto.",
      "A lei dá o enquadramento em que o código se move. Assédio é o «comportamento indesejado, nomeadamente o baseado em factor de discriminação», com o objetivo ou o efeito de perturbar ou constranger a pessoa, afetar a sua dignidade ou criar um ambiente intimidativo, hostil, degradante, humilhante ou desestabilizador (artigo 29.º, n.º 2). Assédio sexual é o comportamento indesejado de caráter sexual, verbal, não verbal ou físico, com o mesmo objetivo ou efeito (n.º 3).",
      "Perante uma denúncia, o empregador tem de instaurar procedimento disciplinar sempre que tenha conhecimento de alegadas situações de assédio (artigo 127.º, n.º 1, alínea l)). O denunciante e as testemunhas que indicar não podem ser sancionados disciplinarmente, a menos que atuem com dolo (artigo 29.º, n.º 6).",
    ]],
    ["Tem de ser afixado?", [
      "A lista de afixações da ACT inclui a «divulgação» do código, a cargo do empregador ou do titular das instalações, durante a vigência do código. A lista não indica o local nem cita o artigo dessa linha.",
    ]],
    ["E se a empresa não tiver o código?", [
      "A violação da alínea k) e da alínea l) do n.º 1 do artigo 127.º é contraordenação grave (artigo 127.º, n.º 7). Praticar assédio é contraordenação muito grave, sem prejuízo da eventual responsabilidade penal (artigo 29.º, n.º 5). Não indicamos valores de coimas: o texto da lei que consultámos para esta página não os traz.",
    ]],
  ],
  faq: [
    ["Uma empresa com seis trabalhadores precisa do código?", "Não. A obrigação do artigo 127.º, n.º 1, alínea k), aplica-se a empresas com sete ou mais trabalhadores. A proibição do assédio aplica-se a todas."],
    ["Existe um modelo oficial de código de conduta?", "Nas fontes que consultámos não há um modelo oficial obrigatório. A lei obriga a adotar o código e não fixa o conteúdo."],
    ["O código tem de ser aprovado pelos trabalhadores?", "O artigo 127.º, n.º 1, alínea k), não prevê aprovação nem consulta. Diz apenas que o empregador adota o código."],
    ["A obrigação mudou em 2026 ou muda em 2027?", "Não encontrámos alteração. O texto do artigo 127.º, n.º 1, alínea k), é o de 2017, e a última alteração do Código do Trabalho na consolidação do Diário da República é de 2025."],
  ],
};

export const laborais = [paginaAfixacoes, paginaAssedio];
