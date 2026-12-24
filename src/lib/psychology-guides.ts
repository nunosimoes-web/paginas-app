import { therapistGuides } from "./therapist-guides";
import { therapistPracticeGuides } from "./therapist-practice-guides";

export const psychologyGuides = [
  {
    slug: "primeira-consulta-de-psicologia",
    title: "O que esperar da primeira consulta de psicologia?",
    answer: "Na primeira consulta de psicologia, o psicólogo costuma perguntar o que te levou a marcar, ouvir o que se passa e falar contigo sobre o que gostarias de trabalhar.",
    sections: [
      {
        heading: "Como começar a conversa",
        paragraphs: [
          "Se te custa começar, experimenta dizer «Marquei porque há algumas semanas que me custa desligar do trabalho. Gostava de perceber o que me ajudaria.» Podes falar de quando reparaste na dificuldade e de como se manifesta no teu dia a dia.",
          "Podes levar duas ou três notas no telemóvel ou num papel, se isso te ajudar. Se um assunto for difícil de explicar, podes dizer que preferes falar dele mais tarde.",
        ],
      },
      {
        heading: "O que perguntar antes de sair",
        paragraphs: [
          "Pergunta como funciona a confidencialidade e em que situações tem limites. Também podes perguntar como vão definir objetivos em conjunto e o que esperam retomar na próxima consulta.",
          "Se saíres sem uma resposta clara para tudo, podes anotar uma pergunta para retomar depois. Por vezes são necessárias várias sessões para compreender melhor a situação.",
        ],
      },
    ],
    sources: [
      {
        href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/opp_perguntaserespostassobre_psicoterapia_v2.pdf",
        label: "Perguntas e respostas sobre psicoterapia, Ordem dos Psicólogos Portugueses",
      },
      {
        href: "https://www.ordemdospsicologos.pt/pt/faq",
        label: "Perguntas frequentes sobre a prática profissional, Ordem dos Psicólogos Portugueses",
      },
    ],
    related: [
      { href: "/guias/confirmar-inscricao-psicologo-ordem", label: "Como confirmar a inscrição de um psicólogo na Ordem" },
      { href: "/guias/o-que-escrever-no-diario-entre-sessoes-de-terapia", label: "O que anotar entre sessões de terapia" },
    ],
  },
  {
    slug: "confirmar-inscricao-psicologo-ordem",
    title: "Como saber se um psicólogo está inscrito na Ordem?",
    answer: "Pesquisa pelo nome profissional ou pelo número de cédula no diretório público da Ordem dos Psicólogos Portugueses para confirmar se o psicólogo está inscrito.",
    sections: [
      {
        heading: "Como pesquisar no diretório",
        paragraphs: [
          "Abre o diretório da Ordem dos Psicólogos Portugueses e escreve o nome profissional tal como aparece no perfil da pessoa. Se houver nomes semelhantes, pede o número da cédula e pesquisa por esse número.",
          "Em Portugal, a inscrição na Ordem é necessária para exercer a profissão de psicólogo. O diretório também indica as especialidades registadas pela Ordem, quando existem.",
        ],
      },
      {
        heading: "E se o nome não aparecer?",
        paragraphs: [
          "Confirma a grafia ou tenta pesquisar pelo número de cédula. Se continuares sem encontrar a pessoa, confirma diretamente com a Ordem. A listagem é atualizada regularmente e uma inscrição recente pode ainda não aparecer.",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/pt/membros", label: "Diretório oficial da Ordem dos Psicólogos Portugueses" },
      { href: "https://www.gov.pt/entidades/ordem-dos-psicologos-portugueses", label: "Ordem dos Psicólogos Portugueses no portal gov.pt" },
    ],
    related: [
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia" },
      { href: "/guias/diario-entre-sessoes-de-terapia", label: "Como usar um diário entre sessões de terapia" },
    ],
  },
  {
    slug: "quando-mudar-de-psicologo",
    title: "Quando mudar de psicólogo?",
    answer: "Faz sentido ponderar mudar de psicólogo se nas consultas não te sentes ouvido ou à vontade para falar, ou se o acompanhamento deixou de responder ao que procuras. Podes interromper ou terminar as consultas quando quiseres.",
    signup: true,
    sections: [
      {
        heading: "O que vale a pena esclarecer",
        paragraphs: [
          "Se o problema é não perceberes para onde vão as sessões, podes perguntar «O que estamos a tentar alcançar e como vamos perceber se está a ajudar?» Se te sentires à vontade para o dizer, explica o que gostarias que fosse diferente.",
          "Podes querer continuar com outra pessoa mesmo depois dessa conversa. O Código Deontológico da Ordem dos Psicólogos Portugueses reconhece o teu direito a interromper ou a terminar a relação profissional em qualquer momento.",
        ],
      },
      {
        heading: "Como preparar a mudança",
        paragraphs: [
          "Se quiseres avisar, podes dizer «Decidi continuar o acompanhamento com outro profissional. Podemos combinar o que é útil levar para a próxima consulta?» Também podes pedir uma indicação de outro profissional ou perguntar à clínica ou unidade de saúde como fazer a mudança.",
          "Para a primeira consulta com o novo psicólogo, podes anotar o que te levou a procurar apoio, o que foi útil até aqui e o que gostarias de fazer de forma diferente. Se quiseres que os profissionais partilhem informação para dar continuidade ao acompanhamento, pergunta que informação seria partilhada e como dar o teu consentimento.",
        ],
      },
    ],
    sources: [
      {
        href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/caodigo_deontolaogico_regulamento_nao_898_2024.pdf#page=6",
        label: "Código Deontológico da Ordem dos Psicólogos Portugueses, normas 1 e 2.5",
      },
      {
        href: "https://www.ordemdospsicologos.pt/pt/faq",
        label: "Perguntas frequentes sobre a prática profissional, Ordem dos Psicólogos Portugueses",
      },
    ],
    related: [
      { href: "/guias/confirmar-inscricao-psicologo-ordem", label: "Como confirmar a inscrição de um psicólogo na Ordem" },
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia" },
    ],
  },
  {
    slug: "como-marcar-consulta-de-psicologia-pelo-sns",
    title: "Como marcar consulta de psicologia pelo SNS?",
    answer: "Contacta o teu centro de saúde e pergunta como pedir uma consulta de psicologia. Se te indicarem que é preciso encaminhamento, marca primeiro uma consulta com o médico de família.",
    signup: true,
    sections: [
      {
        heading: "O que pedir ao centro de saúde",
        paragraphs: [
          "Podes perguntar «Gostava de pedir uma consulta de psicologia pelo SNS. Preciso de marcar primeiro uma consulta médica?» A Ordem dos Psicólogos Portugueses indica o centro de saúde da tua área como um ponto de contacto para te informares sobre o acesso a consultas.",
          "Na ULS de Lisboa Ocidental, por exemplo, a consulta de psicologia nos cuidados de saúde primários exige encaminhamento médico. Nessa primeira consulta, explica por que procuras apoio. Se o médico considerar adequado, pode encaminhar-te para psicologia no centro de saúde ou noutra unidade do SNS.",
        ],
      },
      {
        heading: "E se não tiveres médico de família?",
        paragraphs: [
          "Contacta a unidade de saúde onde estás inscrito e pergunta como podes ter uma consulta médica para falar sobre o pedido. Se já foste encaminhado, confirma com a unidade quem te vai contactar para marcar a consulta e com quem podes verificar o estado do pedido.",
        ],
      },
    ],
    sources: [
      {
        href: "https://www.chlo.min-saude.pt/index.php/centros-de-referencia/47-informacao-ao-utente",
        label: "Informação ao utente sobre consultas de psicologia, ULS de Lisboa Ocidental",
      },
      {
        href: "https://www.ordemdospsicologos.pt/pt/apoio_utente",
        label: "Apoio aos utilizadores de serviços de psicologia, Ordem dos Psicólogos Portugueses",
      },
    ],
    related: [
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia" },
      { href: "/guias/confirmar-inscricao-psicologo-ordem", label: "Como confirmar a inscrição de um psicólogo na Ordem" },
    ],
  },
  {
    slug: "diario-do-sono",
    title: "Como fazer um diário do sono?",
    answer: "De manhã, anota a que horas te deitaste, quanto tempo achas que demoraste a adormecer, quantas vezes acordaste, a que horas despertaste e te levantaste, e como avalias a noite. Usa estimativas se não souberes as horas exatas.",
    signup: true,
    sections: [
      {
        heading: "Um modelo simples para copiares",
        paragraphs: [
          "Usa uma linha por noite. Distingue a hora a que te deitaste da hora a que tentaste adormecer. Se acordaste durante a noite, anota também quanto tempo, no total, achas que estiveste acordado.",
          "Exemplo: deitei-me às 23h00 e tentei adormecer às 23h20. Demorei cerca de 25 minutos. Acordei duas vezes e estive acordado cerca de 15 minutos no total. Despertei às 7h00, levantei-me às 7h15 e achei que dormi razoavelmente.",
          "O Consensus Sleep Diary propõe o registo de manhã. Basta preencher pela melhor estimativa, sem consultar o relógio de cada vez que acordas. Se houve algo fora do habitual, acrescenta uma nota curta.",
        ],
      },
      {
        heading: "O que levar à próxima sessão",
        paragraphs: [
          "Se estás a falar sobre o sono com o teu psicólogo, combina quantas noites vale a pena registar. Na sessão, escolhe duas noites diferentes e leva uma pergunta concreta, como «Porque é que me parece mais difícil adormecer depois dos turnos tardios?» O registo dá-vos exemplos para conversar.",
        ],
      },
    ],
    sources: [
      {
        href: "https://drcolleencarney.com/wp-content/uploads/2013/05/CSD.pdf",
        label: "The Consensus Sleep Diary, Carney e colegas (SLEEP, 2012)",
      },
    ],
    related: [
      { href: "/guias", label: "Todos os guias do Mindwink" },
      { href: "/guias/diario-entre-sessoes-de-terapia", label: "Como usar um diário entre sessões de terapia" },
    ],
  },
  {
    slug: "psicologo-ou-psiquiatra",
    title: "Psicólogo ou psiquiatra: por onde começar?",
    answer: "Um psicólogo avalia dificuldades emocionais e comportamentais e faz acompanhamento psicológico. Um psiquiatra é um médico especialista em saúde mental e pode prescrever medicação. Se tens dúvidas sobre qual procurar, podes começar pelo centro de saúde e pedir orientação.",
    signup: true,
    sections: [
      {
        heading: "O que acontece em cada consulta?",
        paragraphs: [
          "Numa consulta de psicologia, podes falar sobre o que sentes e sobre o que está a acontecer no teu dia a dia. O psicólogo ajuda-te a compreender essas dificuldades e a definir objetivos para o acompanhamento.",
          "Numa consulta de psiquiatria, o médico avalia também o teu historial de saúde e a medicação que já tomas. Se houver indicação, pode receitar medicação e acompanhar os seus efeitos. Tanto psicólogos como psiquiatras com formação em psicoterapia a podem praticar, e os dois acompanhamentos podem complementar-se.",
        ],
      },
      {
        heading: "Como dar o primeiro passo pelo SNS",
        paragraphs: [
          "Pede orientação no teu centro de saúde. Numa consulta de medicina geral e familiar, o médico pode avaliar o que te preocupa e encaminhar-te, se for preciso. Se não tens médico de família, pergunta à tua unidade como podes ser atendido.",
          "Para preparar a conversa, aponta desde quando te sentes assim, o que mudou no sono ou nas rotinas e o que gostavas de conseguir com a consulta. Podes abrir com uma pergunta simples: «Com o que te contei, que tipo de acompanhamento faz sentido procurar?»",
        ],
      },
    ],
    sources: [
      { href: "https://www.sns24.gov.pt/pt/tema/exames-e-tratamentos/psicoterapia/", label: "SNS 24 · Psicoterapia" },
      { href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/opp_pr_psicologossaudemental.pdf#page=18", label: "Ordem dos Psicólogos Portugueses · Como procurar ajuda em saúde mental" },
      { href: "https://www.gov.pt/guias/a-minha-saude", label: "gov.pt · A minha saúde" },
    ],
    related: [
      { href: "/guias", label: "Todos os guias do Mindwink" },
      { href: "/guias/como-marcar-consulta-de-psicologia-pelo-sns", label: "Como pedir uma consulta de psicologia pelo SNS" },
    ],
  },
  {
    slug: "consulta-de-psicologia-online",
    title: "Consulta de psicologia online: como funciona?",
    answer: "Numa consulta de psicologia online por videochamada, falas com o psicólogo em tempo real. Antes da sessão, confirma como vais entrar na chamada, escolhe um local onde possas falar em privado e combina o que fazer se a ligação cair.",
    signup: true,
    sections: [
      {
        heading: "O que confirmar antes da consulta",
        paragraphs: [
          "Se é a primeira vez que falas com o psicólogo, pede o nome completo e o número da cédula profissional e confirma a inscrição no diretório da Ordem dos Psicólogos Portugueses. Pergunta quando recebes o link, se precisas de instalar alguma aplicação e por que contacto deves avisar se não conseguires entrar.",
          "Experimenta a câmara e o microfone antes da hora. Escolhe um sítio onde não te ouçam nem te interrompam. Se não tens um local privado, fala com o psicólogo sobre outro horário ou a possibilidade de uma consulta presencial.",
        ],
      },
      {
        heading: "O que esclarecer sobre a privacidade",
        paragraphs: [
          "Antes de começares, pede ao psicólogo que te explique como funciona o consentimento informado neste formato. Podes perguntar que informação será registada, quem lhe pode aceder e quais são os limites da confidencialidade. Se tens dúvidas sobre a plataforma ou sobre uma eventual gravação da chamada, esclarece-as antes de partilhares informação pessoal.",
        ],
      },
      {
        heading: "E se a ligação cair?",
        paragraphs: [
          "Combina como vão retomar a consulta. Por exemplo, podem tentar voltar a entrar pelo mesmo link e usar o contacto acordado se a videochamada continuar indisponível. Se tiveres dificuldade em falar com privacidade ou em manter a ligação, pergunta ao psicólogo se faz sentido continuar por vídeo ou combinar uma sessão presencial.",
          "Se gostas de chegar à sessão com as perguntas por escrito, podes usar o diário do Mindwink para apontar o que queres conversar.",
        ],
      },
    ],
    sources: [
      { href: "https://recursos.ordemdospsicologos.pt/files/artigos/videochamada.pdf#page=6", label: "Ordem dos Psicólogos Portugueses · Recomendações para quem marca consultas por videochamada" },
      { href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/linhasorientacao_prestacaoservicos_opp.pdf#page=13", label: "Ordem dos Psicólogos Portugueses · Orientações sobre consentimento e confidencialidade à distância" },
    ],
    related: [
      { href: "/guias", label: "Todos os guias do Mindwink" },
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia" },
      { href: "/guias/confirmar-inscricao-psicologo-ordem", label: "Como confirmar a inscrição de um psicólogo na Ordem" },
    ],
  },
  {
    slug: "psicologo-com-adse",
    title: "Como encontrar um psicólogo com ADSE?",
    answer: "Pesquisa por consultas de psicologia na rede da ADSE Direta e confirma com a clínica se o acordo se aplica ao psicólogo, à unidade e à consulta que queres marcar. Fora da rede, a ADSE exige prescrição médica para pedires reembolso.",
    signup: true,
    sections: [
      {
        heading: "Como procurar na rede da ADSE",
        paragraphs: [
          "Na pesquisa de prestadores da ADSE Direta, usa a opção de procurar por ato e procura por «psicologia». Usa o distrito ou concelho para restringir a procura. Se já tens uma clínica em mente, também podes procurar pelo nome.",
          "Quando ligares para marcar, pergunta «A consulta de psicologia com este profissional, nesta unidade, é marcada pelo regime convencionado da ADSE?» Se preferires uma videochamada, confirma esse formato em particular. Pede o nome ou o número de cédula do psicólogo para verificares a inscrição no diretório da Ordem dos Psicólogos Portugueses.",
        ],
      },
      {
        heading: "Quando é necessária uma prescrição médica?",
        paragraphs: [
          "Segundo a ADSE, as consultas de psicologia abrangidas pelo regime convencionado dispensam prescrição médica. Se a consulta ficar fora da rede, o pedido de reembolso segue as regras do regime livre e exige prescrição médica.",
          "Antes de marcares fora da rede, confirma com a ADSE se a consulta reúne as condições para reembolso e que documentos tens de entregar. Pergunta ao consultório se os dados exigidos podem ficar na fatura ou no recibo.",
        ],
      },
      {
        heading: "O que apontar antes de marcar",
        paragraphs: [
          "Guarda o nome do psicólogo, a unidade, a modalidade da consulta e o regime que te confirmaram. Assim, se mudares de profissional ou de unidade, sabes o que precisas de confirmar de novo.",
          "Se quiseres levar perguntas para a primeira sessão, podes apontá-las no diário do Mindwink.",
        ],
      },
    ],
    sources: [
      { href: "https://adsedireta.adse.pt/pesqmed/", label: "ADSE Direta · Pesquisa de prestadores com acordo" },
      { href: "https://www2.adse.pt/perguntas-respostas/", label: "ADSE · Perguntas e respostas sobre convenção e prescrição médica" },
      { href: "https://www.ordemdospsicologos.pt/pt/apoio_utente", label: "Ordem dos Psicólogos Portugueses · Como confirmar a inscrição" },
    ],
    related: [
      { href: "/guias", label: "Todos os guias do Mindwink" },
      { href: "/guias/confirmar-inscricao-psicologo-ordem", label: "Como confirmar a inscrição de um psicólogo na Ordem" },
      { href: "/guias/como-marcar-consulta-de-psicologia-pelo-sns", label: "Como marcar uma consulta de psicologia pelo SNS" },
    ],
  },
  {
    slug: "sigilo-profissional-psicologo",
    title: "O que digo ao psicólogo fica em sigilo?",
    answer: "Sim. Em Portugal, o psicólogo tem o dever de manter em sigilo o que contas na consulta e até o facto de teres acompanhamento. Há exceções, por exemplo quando existe perigo grave para ti ou para outra pessoa. Podes pedir que te expliquem esses limites logo no início.",
    signup: true,
    sections: [
      {
        heading: "O que fica protegido pelo sigilo?",
        paragraphs: [
          "Numa consulta individual com um adulto, o dever de confidencialidade abrange a conversa e a informação do acompanhamento, como os registos e os relatórios. Um pedido de um familiar ou amigo, por si só, não dá acesso a essa informação. Podes autorizar a partilha de informação no teu interesse. Pergunta antes o que seria partilhado, com quem e para quê.",
        ],
      },
      {
        heading: "Quando pode o psicólogo partilhar informação?",
        paragraphs: [
          "O Código Deontológico da Ordem dos Psicólogos Portugueses prevê situações em que a partilha pode justificar-se, como um perigo grave para a integridade física ou psicológica de alguém ou maus-tratos a menores ou a adultos particularmente vulneráveis. Também podem aplicar-se obrigações legais ou judiciais.",
          "Nesses casos, o psicólogo deve limitar a partilha à informação necessária e a quem tem legitimidade para a receber. Deve informar-te antes, salvo quando isso for manifestamente impossível. Se o acompanhamento envolver uma equipa, deves saber de antemão que informação pode circular entre os profissionais.",
        ],
      },
      {
        heading: "O que perguntar antes de começares",
        paragraphs: [
          "Podes perguntar «Antes de falar sobre o que me trouxe aqui, podes explicar em que situações terias de partilhar informação sobre mim e com quem?» Se quiseres perceber como funciona na prática, pergunta «O que fica registado e quem pode consultar esse registo?»",
          "Se quiseres levar estas perguntas por escrito, podes guardá-las no diário do Mindwink.",
        ],
      },
    ],
    sources: [
      { href: "https://diariodarepublica.pt/dr/detalhe/regulamento/898-2024-877061574", label: "Código Deontológico da Ordem dos Psicólogos Portugueses, secção 2 sobre privacidade e confidencialidade" },
      { href: "https://www.ordemdospsicologos.pt/pt/apoio_utente", label: "Ordem dos Psicólogos Portugueses · Perguntas de utentes sobre confidencialidade" },
    ],
    related: [
      { href: "/guias", label: "Todos os guias do Mindwink" },
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia" },
      { href: "/guias/consulta-de-psicologia-online", label: "Como funciona uma consulta de psicologia online" },
    ],
  },
  {
    slug: "registos-clinicos-psicologia-online",
    title: "Como guardar os registos clínicos de psicologia online?",
    answer: "Regista apenas o necessário para o acompanhamento e guarda-o num sistema com acesso restrito. Em Portugal, o Código Deontológico da OPP prevê a conservação dos registos profissionais por pelo menos cinco anos após o fim da intervenção.",
    sections: [
      {
        heading: "O que registar depois da consulta",
        paragraphs: [
          "O registo deve permitir retomar o acompanhamento e perceber as decisões tomadas. Inclui, quando forem pertinentes, a data, o motivo da consulta, o que foi avaliado, a intervenção realizada, a evolução e o próximo passo acordado. Usa linguagem clara e distingue o que a pessoa relatou da tua avaliação profissional.",
          "Numa sessão por videochamada, um exemplo fictício seria «Consulta por vídeo. A pessoa relatou dificuldade em adormecer em três noites. Revimos a rotina ao deitar e combinámos retomar o tema na próxima sessão.» Só acrescenta nomes de terceiros ou detalhes íntimos quando forem necessários para a intervenção.",
          "O Código da OPP distingue os registos profissionais das notas pessoais que fazes para planear o trabalho. Ambas precisam de proteção. Combina com a pessoa, desde o início, como são feitos e guardados os registos e como pode pedir acesso à informação que lhe diz respeito.",
        ],
      },
      {
        heading: "Como escolher onde guardar os registos",
        paragraphs: [
          "Começa por listar onde fica informação da consulta. Além do processo clínico, revê as pastas sincronizadas, as notificações, os anexos e as opções de gravação ou transcrição da plataforma de vídeo. Mantém a gravação e a transcrição automáticas desligadas por defeito. Se precisares de gravar uma sessão, o Código da OPP prevê consentimento informado por escrito e a indicação do uso que será dado à gravação.",
          "Considera as medidas da Diretriz/2023/1 da CNPD. Usa contas individuais, limita o acesso a quem precisa dele, ativa a autenticação multifator quando disponível e testa se consegues restaurar uma cópia de segurança protegida. Se usares um fornecedor externo, confirma quem pode aceder aos dados, onde ficam alojados, como és avisado de um incidente e como recuperas os registos quando termina o contrato.",
          "Numa clínica, identifica quem é responsável pelo tratamento e quem responde a pedidos de acesso. Se trabalhas por conta própria, documenta essas responsabilidades com os teus fornecedores e confirma o enquadramento do tratamento de dados de saúde para o teu contexto.",
        ],
      },
      {
        heading: "O que preparar para o fim do acompanhamento",
        paragraphs: [
          "Regista a data em que a intervenção termina. O ponto 5.5 do Código da OPP conta a partir daí o mínimo de cinco anos para os registos profissionais. Define como vais rever os prazos aplicáveis e a forma de arquivo seguro, incluindo as cópias de segurança. Prepara também um canal para pedidos de acesso e um procedimento para verificar a identidade e entregar a informação em segurança.",
          "Este guia é informativo. Para aplicar as regras de conservação, acesso ou tratamento de dados de saúde a um caso concreto, valida o enquadramento com apoio especializado.",
        ],
      },
      {
        heading: "Reflexões entre sessões",
        paragraphs: [
          "Se costumas propor uma pergunta para a pessoa explorar entre consultas, podes conhecer as reflexões do Mindwink para terapeutas. Mantém os registos clínicos no sistema da tua prática.",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/pt/faq", label: "Ordem dos Psicólogos Portugueses · FAQ sobre privacidade e confidencialidade dos registos clínicos" },
      { href: "https://www.cnpd.pt/umbraco/surface/cnpdDecision/download/122048", label: "CNPD · Diretriz/2023/1 sobre medidas organizativas e de segurança dos dados pessoais" },
      { href: "https://diariodarepublica.pt/dr/detalhe/regulamento/898-2024-877061574", label: "Diário da República · Código Deontológico da OPP, pontos 1.15, 2.1–2.3 e 5.5–5.7" },
    ],
    related: [
      { href: "/guias/sigilo-profissional-psicologo", label: "O que digo ao psicólogo fica em sigilo?" },
    ],
  },
  {
    slug: "frequencia-consultas-psicologia",
    title: "De quanto em quanto tempo devo ir ao psicólogo?",
    answer: "Combina com o teu psicólogo o intervalo entre consultas. A frequência pode ser semanal, quinzenal ou mais espaçada, conforme as tuas necessidades, os objetivos e a fase do acompanhamento.",
    sections: [
      {
        heading: "Uma vez por semana ou de quinze em quinze dias?",
        paragraphs: [
          "A Ordem dos Psicólogos Portugueses dá estes dois intervalos como possibilidades. Em alguns casos, sobretudo numa fase de seguimento, as sessões podem ser mensais ou ainda mais espaçadas. O SNS 24 explica que tanto a frequência das sessões como a duração da psicoterapia dependem das necessidades e dos objetivos de cada pessoa.",
          "Se ainda estás a marcar a primeira consulta, pergunta quando costumam combinar o intervalo entre sessões e que horários estão disponíveis se decidires continuar.",
        ],
      },
      {
        heading: "O que perguntar para combinar um intervalo",
        paragraphs: [
          "Podes perguntar «Que intervalo propões para mim e porquê?» e «Quando faz sentido voltarmos a falar da frequência?». Se o horário proposto for difícil de conciliar com o trabalho, os estudos ou as deslocações, diz o que consegues cumprir e pergunta que opções há.",
          "Por exemplo: «Consigo vir todas as semanas durante o próximo mês, mas depois mudo de horário. Podemos falar disso antes da mudança?»",
        ],
      },
      {
        heading: "O que anotar antes de rever a frequência",
        paragraphs: [
          "Se quiseres registar algo entre consultas, basta uma nota curta sobre uma situação que queres retomar e uma pergunta para a próxima sessão. Por exemplo: «Na terça voltei a adiar aquela conversa. Gostava de perceber o que me travou.» Leva só o que quiseres partilhar.",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/recomendaa_aoes_sobre_a_estruturaa_aao_do_tempo_de_trabalho_nos_contextos_clainicos_e_da_saaode.pdf#page=4", label: "Ordem dos Psicólogos Portugueses · Recomendações sobre a estruturação do tempo de trabalho, ponto 3" },
      { href: "https://www.sns24.gov.pt/pt/tema/exames-e-tratamentos/psicoterapia/", label: "SNS 24 · Psicoterapia" },
    ],
    related: [
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia?" },
      { href: "/guias/o-que-escrever-no-diario-entre-sessoes-de-terapia", label: "O que escrever no diário entre sessões de terapia?" },
    ],
    signup: true,
  },
  {
    slug: "quanto-tempo-dura-consulta-de-psicologia",
    title: "Quanto tempo dura uma consulta de psicologia?",
    answer: "Uma consulta de psicologia costuma durar cerca de 45 a 50 minutos, segundo a Ordem dos Psicólogos Portugueses. A primeira pode durar uma hora ou mais. Confirma a duração quando marcares.",
    sections: [
      {
        heading: "Quanto tempo deves reservar na agenda?",
        paragraphs: [
          "Pergunta «Quanto tempo devo reservar para a primeira consulta?» e «As seguintes têm a mesma duração?». A Ordem indica que o tempo de sessão pode variar conforme as necessidades de cada pessoa. Se tens outro compromisso logo a seguir, conta também com o tempo de deslocação ou, numa videochamada, com alguns minutos para entrares na plataforma.",
        ],
      },
      {
        heading: "E se o tempo estiver a acabar?",
        paragraphs: [
          "Se há um assunto que queres mesmo abordar, podes mencioná-lo no início. Se só te lembrares perto do fim, podes dizer «Há uma coisa que quero retomar na próxima consulta. Posso dizer-te já qual é?»",
          "Uma frase pode chegar para te lembrares do assunto. Por exemplo, «Na próxima consulta quero voltar à conversa de terça-feira». Podes guardá-la no diário do Mindwink.",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/pt/faq", label: "Ordem dos Psicólogos Portugueses · FAQ 13.16 sobre a duração das sessões" },
    ],
    related: [
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia?" },
    ],
    signup: true,
  },
  {
    slug: "como-saber-se-preciso-de-um-psicologo",
    title: "Como saber se preciso de um psicólogo?",
    answer: "Faz sentido falar com um psicólogo se uma preocupação se repete, se te custa lidar com uma mudança ou se o que sentes está a interferir com o teu dia a dia. A Ordem dos Psicólogos Portugueses indica que podes pedir apoio antes de chegares a uma crise.",
    sections: [
      {
        heading: "Repara no que mudou no teu dia a dia",
        paragraphs: [
          "Pensa num momento concreto dos últimos dias. Por exemplo, tens adiado conversas que te preocupam ou passas o domingo inteiro a pensar no trabalho de segunda-feira? Pergunta-te quando começaste a reparar nisso e o que gostarias de perceber melhor.",
          "A Ordem dos Psicólogos Portugueses dá como exemplos falar sobre preocupações, lidar com dificuldades e pensar em decisões importantes. Uma mudança no trabalho ou na família pode ser um motivo para procurares apoio.",
        ],
      },
      {
        heading: "Como pedir uma primeira consulta",
        paragraphs: [
          "Podes dizer «Há uma coisa que me tem preocupado e gostava de falar sobre ela numa consulta». Se te ajudar, aponta uma situação recente e uma pergunta que queiras fazer. Se preferires começar pelo SNS, pergunta no teu centro de saúde como pedir uma consulta de psicologia.",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/pt/apoio_utente", label: "Ordem dos Psicólogos Portugueses · Quando procurar ajuda de um psicólogo" },
    ],
    related: [
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia?" },
      { href: "/guias/como-marcar-consulta-de-psicologia-pelo-sns", label: "Como marcar consulta de psicologia pelo SNS?" },
    ],
    signup: true,
  },
  {
    slug: "terapia-cognitivo-comportamental",
    title: "O que é a terapia cognitivo-comportamental?",
    answer: "Segundo o SNS 24, a terapia cognitivo-comportamental (TCC) trabalha a ligação entre o que pensas, o que sentes e o que fazes numa situação concreta.",
    sections: [
      {
        heading: "Como se trabalha uma situação em consulta?",
        paragraphs: [
          "Imagina que recebes uma mensagem breve de uma colega e pensas «Ela ficou chateada comigo». Ficas inquieto e adias responder. Em consulta, podes explorar o que a mensagem dizia, o que interpretaste e o que fizeste depois. Podes também conversar sobre outras explicações para a mensagem e sobre como gostarias de responder.",
          "O SNS 24 descreve o diálogo como parte da psicoterapia. A Ordem dos Psicólogos Portugueses refere que diferentes abordagens recorrem a técnicas distintas. Podes perguntar ao profissional «Como é que trabalharíamos esta situação em consulta?».",
        ],
      },
      {
        heading: "O que podes levar para a primeira conversa?",
        paragraphs: [
          "Podes levar uma situação que te ficou na cabeça e uma pergunta. Se quiseres anotá-la, separa o que aconteceu, o que te passou pela cabeça, o que sentiste e o que fizeste a seguir. Escolhe o que te sentes à vontade para partilhar.",
          "Se o profissional te propuser um exercício entre sessões, pergunta o que devem observar e como vão falar dele no encontro seguinte.",
        ],
      },
    ],
    sources: [
      { href: "https://www.sns24.gov.pt/pt/tema/exames-e-tratamentos/psicoterapia/", label: "SNS 24 · Psicoterapia" },
      { href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/opp_perguntaserespostassobre_psicoterapia_v2.pdf", label: "Ordem dos Psicólogos Portugueses · Perguntas e respostas sobre psicoterapia" },
    ],
    related: [
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia?" },
      { href: "/guias/o-que-escrever-no-diario-entre-sessoes-de-terapia", label: "O que escrever no diário entre sessões de terapia?" },
    ],
    signup: true,
  },
  {
    slug: "psicologo-ou-psicoterapeuta",
    title: "Psicólogo ou psicoterapeuta: qual é a diferença?",
    answer: "Psicólogo é uma profissão regulada. Psicoterapeuta é a designação usada para quem pratica psicoterapia. A Ordem dos Psicólogos Portugueses explica que a psicoterapia exige formação específica e que a mesma pessoa pode ser psicóloga e psicoterapeuta.",
    sections: [
      {
        heading: "O que quer dizer cada título?",
        paragraphs: [
          "A Ordem dos Psicólogos Portugueses (OPP) indica que, em Portugal, é preciso estar inscrito na Ordem para exercer como psicólogo. Entre as atividades de um psicólogo estão a avaliação e a intervenção psicológica.",
          "A OPP descreve a psicoterapia como uma forma de intervenção que exige competências específicas. Um psicólogo ou um psiquiatra pode adquirir essas competências através de formação em psicoterapia. Para os psicólogos, a OPP reconhece uma Especialidade Avançada em Psicoterapia.",
        ],
      },
      {
        heading: "O que confirmar antes de marcar?",
        paragraphs: [
          "Se o perfil diz apenas «psicoterapeuta», pergunta qual é a profissão de base e que formação em psicoterapia a pessoa concluiu. Se se apresenta como psicólogo, podes pedir o número da cédula e confirmar a inscrição no diretório da OPP.",
          "Se procuras psicoterapia, podes perguntar «Que abordagem usa e como costuma decorrer a primeira sessão?». Se ainda estás a perceber de que apoio precisas, explica o que te levou a procurar a consulta e pergunta que tipo de acompanhamento o profissional propõe.",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/pt/noticia/4648", label: "Ordem dos Psicólogos Portugueses · Perguntas e respostas sobre psicoterapia" },
      { href: "https://www.ordemdospsicologos.pt/pt/apoio_utente", label: "Ordem dos Psicólogos Portugueses · Apoio aos utilizadores de serviços de psicologia" },
    ],
    related: [
      { href: "/guias/confirmar-inscricao-psicologo-ordem", label: "Como saber se um psicólogo está inscrito na Ordem?" },
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia?" },
      { href: "/guias/terapia-cognitivo-comportamental", label: "O que é a terapia cognitivo-comportamental?" },
    ],
    signup: true,
  },
  {
    slug: "o-que-faz-um-psicologo-clinico",
    title: "O que faz um psicólogo clínico?",
    answer: "Um psicólogo clínico avalia dificuldades psicológicas, propõe um plano de acompanhamento e acompanha a sua evolução. Segundo a Ordem dos Psicólogos Portugueses (OPP), a avaliação e a intervenção psicológica fazem parte das competências da especialidade de Psicologia Clínica e da Saúde.",
    sections: [
      {
        heading: "Em que consiste este trabalho?",
        paragraphs: [
          "A OPP inclui na especialidade a avaliação e o diagnóstico psicológicos. Se te propuserem um teste, podes perguntar o que avalia, por que razão é útil no teu caso e quando te explicam os resultados.",
          "A OPP inclui na especialidade o planeamento, a monitorização e a avaliação da intervenção. Podes perguntar «Que objetivo propõe para o acompanhamento?» e «Como vamos perceber se faz sentido ajustar o plano?».",
        ],
      },
      {
        heading: "Como confirmar a especialidade?",
        paragraphs: [
          "Segundo a OPP, em Portugal a inscrição na Ordem é obrigatória para exercer psicologia. O título de especialista é um reconhecimento adicional de formação e experiência numa área e é facultativo.",
          "Se o perfil refere que a pessoa é especialista em Psicologia Clínica e da Saúde, procura o nome ou o número de cédula no diretório da OPP e confirma a especialidade indicada. Antes de marcar, podes perguntar se costuma acompanhar pessoas com dificuldades semelhantes às tuas.",
        ],
      },
    ],
    sources: [
      { href: "https://psicarreiras.ordemdospsicologos.pt/psicologia-clinica-e-da-saude/", label: "Ordem dos Psicólogos Portugueses · Psicologia Clínica e da Saúde" },
      { href: "https://www.ordemdospsicologos.pt/pt/apoio_utente", label: "Ordem dos Psicólogos Portugueses · Apoio aos utilizadores de serviços de psicologia" },
    ],
    related: [
      { href: "/guias/confirmar-inscricao-psicologo-ordem", label: "Como saber se um psicólogo está inscrito na Ordem?" },
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia?" },
    ],
    signup: true,
  },
  {
    slug: "avaliacao-psicologica",
    title: "O que é uma avaliação psicológica?",
    answer: "Uma avaliação psicológica é um processo em que o psicólogo reúne e interpreta informação para responder a uma pergunta concreta. Segundo a Ordem dos Psicólogos Portugueses (OPP), pode incluir entrevistas, testes e outros métodos escolhidos de acordo com o motivo da avaliação.",
    sections: [
      {
        heading: "O que acontece durante a avaliação?",
        paragraphs: [
          "Primeiro, esclarece com o psicólogo o que se pretende perceber. Se a avaliação foi sugerida por outro profissional, podes perguntar «A que pergunta queremos responder?» e «Que informação preciso de trazer?».",
          "A OPP orienta os psicólogos a escolherem os métodos em função do objetivo e a interpretarem os resultados tendo em conta a pessoa e o seu contexto. Se te propuserem um teste, podes perguntar «O que vai avaliar?» e «Como é que o resultado se junta ao que conversámos?».",
        ],
      },
      {
        heading: "Como vais receber os resultados?",
        paragraphs: [
          "Pergunta quando poderão conversar sobre as conclusões e se está previsto um relatório. O Código Deontológico da OPP estabelece que os relatórios devem usar linguagem compreensível para quem os vai receber e incluir a informação relevante para o pedido.",
          "Se uma conclusão te suscitar dúvidas, podes perguntar «O que podemos concluir com esta avaliação?» e «Que perguntas ficam em aberto?». Se a avaliação tiver sido pedida por outra pessoa ou instituição, confirma também quem vai receber a informação.",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/opp_codigodeontologico_2024.pdf#page=26", label: "Ordem dos Psicólogos Portugueses · Código Deontológico, secção 4" },
    ],
    related: [
      { href: "/guias/o-que-faz-um-psicologo-clinico", label: "O que faz um psicólogo clínico?" },
      { href: "/guias/sigilo-profissional-psicologo", label: "O que digo ao psicólogo fica em sigilo?" },
    ],
    signup: true,
  },
  {
    slug: "como-funciona-a-terapia-de-casal",
    title: "Como funciona a terapia de casal?",
    answer: "Na terapia de casal, as duas pessoas conversam com um profissional sobre o que está a acontecer na relação e combinam o que querem trabalhar. A Ordem dos Psicólogos Portugueses identifica a terapia de casal como um formato de psicoterapia.",
    sections: [
      {
        heading: "O que se pode falar na primeira sessão?",
        paragraphs: [
          "Cada pessoa pode contar o que a levou a marcar a sessão e o que gostava de compreender ou mudar. Podes levar um exemplo concreto, como uma conversa sobre a divisão das tarefas que acaba sempre na mesma discussão.",
          "A Ordem dos Psicólogos Portugueses explica que a psicoterapia assenta no diálogo entre o profissional e quem o procura. Aproveita o início para perguntar como vão definir os objetivos das sessões e como funciona a confidencialidade se uma das pessoas quiser falar a sós com o profissional.",
        ],
      },
      {
        heading: "É preciso querer continuar a relação?",
        paragraphs: [
          "A Ordem dos Psicólogos Portugueses descreve a terapia de casal como uma opção também antes, durante ou depois de uma separação. Se ainda estiverem a decidir o que fazer, podem apresentar essa dúvida logo na primeira sessão.",
          "Se o objetivo for chegar a um acordo sobre responsabilidades parentais ou financeiras numa separação, a Ordem distingue esse trabalho da terapia de casal e enquadra-o na mediação.",
        ],
      },
      {
        heading: "Que perguntas levar?",
        paragraphs: [
          "Podes anotar três perguntas: «Como costuma decorrer a primeira sessão?», «O que fazemos se cada pessoa quiser trabalhar uma coisa diferente?» e «Como vamos decidir o que abordar na sessão seguinte?»",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/opp_perguntaserespostassobre_psicoterapia_v2.pdf#page=15", label: "Ordem dos Psicólogos Portugueses · Perguntas e respostas sobre psicoterapia" },
      { href: "https://recursos.ordemdospsicologos.pt/files/artigos/vamos_falar_sobre_divorcio.pdf#page=24", label: "Ordem dos Psicólogos Portugueses · Vamos falar sobre divórcio" },
    ],
    related: [
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia?" },
      { href: "/guias/sigilo-profissional-psicologo", label: "O que digo ao psicólogo fica em sigilo?" },
    ],
    signup: true,
  },
  {
    slug: "como-funciona-a-terapia-de-grupo",
    title: "Como funciona a terapia de grupo?",
    answer: "Na terapia de grupo, várias pessoas participam na mesma sessão, orientada por um profissional. O SNS 24 e a Ordem dos Psicólogos Portugueses (OPP) incluem a terapia de grupo entre os formatos de psicoterapia. Antes de começares, pergunta qual é o objetivo do grupo e como decorre a primeira sessão.",
    sections: [
      {
        heading: "O que pode acontecer na primeira sessão?",
        paragraphs: [
          "A OPP descreve a psicoterapia como um trabalho assente no diálogo entre o profissional e quem o procura. Em grupo, podes perguntar se a sessão começa com uma apresentação, se cada pessoa tem tempo para falar e se há alguma atividade prevista.",
          "Se preferires começar por ouvir, diz isso ao profissional. Podes perguntar «Tenho de contar já o que me trouxe aqui?» ou «Como posso participar se hoje ainda não me sentir à vontade para falar?».",
        ],
      },
      {
        heading: "Que perguntas fazer antes de te juntares ao grupo?",
        paragraphs: [
          "Pergunta a quem se destina o grupo, quem orienta as sessões e se todos começam ao mesmo tempo ou se podem entrar pessoas a meio. Confirma também se há uma conversa individual antes da primeira sessão.",
          "Pergunta como é explicada a confidencialidade aos participantes e o que fazer se alguém mencionar fora da sessão algo que ouviu no grupo. Podes levar estas perguntas anotadas para não teres de improvisar.",
        ],
      },
      {
        heading: "Como escolher entre sessões de grupo e individuais?",
        paragraphs: [
          "A OPP distingue os formatos individual e de grupo. Se estiveres a decidir entre os dois, explica ao profissional o que procuras e pergunta por que razão propõe um deles para o teu caso. Se o formato sugerido te deixar dúvidas, leva um exemplo concreto do que gostarias de trabalhar.",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/opp_perguntaserespostassobre_psicoterapia_v2.pdf#page=15", label: "Ordem dos Psicólogos Portugueses · Perguntas e respostas sobre psicoterapia" },
      { href: "https://www.sns24.gov.pt/pt/tema/exames-e-tratamentos/psicoterapia/", label: "SNS 24 · Psicoterapia" },
    ],
    related: [
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia?" },
      { href: "/guias/sigilo-profissional-psicologo", label: "O que digo ao psicólogo fica em sigilo?" },
    ],
    signup: true,
  },
  {
    slug: "como-lidar-com-o-luto",
    title: "Como lidar com o luto?",
    answer: "Fala com alguém de confiança, pede ajuda com uma tarefa concreta e retoma aos poucos uma rotina que consigas manter. Cada pessoa vive o luto ao seu ritmo, segundo a Ordem dos Psicólogos Portugueses.",
    sections: [
      {
        heading: "O que fazer num dia difícil?",
        paragraphs: [
          "Escolhe uma coisa que te faria falta hoje. Podes pedir a alguém para te trazer uma refeição ou dizer «Podes vir cá um bocadinho? Hoje preferia ter companhia.» Se te apetece falar da pessoa que morreu, diz isso. Também podes pedir companhia em silêncio.",
          "A Ordem dos Psicólogos Portugueses sugere manter o contacto com pessoas próximas e retomar rotinas de alimentação e sono conforme for possível. Experimenta começar pelo que estiver ao teu alcance, como combinar uma refeição com alguém.",
        ],
      },
      {
        heading: "Quanto tempo dura o luto?",
        paragraphs: [
          "A Ordem explica que a duração varia de pessoa para pessoa e que o luto pode ter altos e baixos. Uma data importante ou uma música que associavas à pessoa pode trazer a saudade de volta com mais força.",
          "Se quiseres guardar uma recordação, podes escrever duas linhas sobre um momento que viveram, escolher uma fotografia ou visitar um lugar que vos era querido. O guia da Ordem reúne estas e outras formas de recordar.",
        ],
      },
      {
        heading: "Quando procurar apoio psicológico?",
        paragraphs: [
          "A Ordem recomenda procurar apoio profissional se o sofrimento se mantém intenso e te dificulta retomar o dia a dia. Podes dizer ao psicólogo o que mudou desde a perda e o que te custa mais neste momento, como dormir ou cuidar de ti.",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/opp_vamosfalarsobreluto.pdf", label: "Ordem dos Psicólogos Portugueses · Vamos falar sobre luto" },
    ],
    related: [
      { href: "/guias/como-marcar-consulta-de-psicologia-pelo-sns", label: "Como pedir uma consulta de psicologia pelo SNS" },
      { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia" },
    ],
    signup: true,
  },
  {
    slug: "como-lidar-com-o-stress-no-trabalho",
    title: "Como lidar com o stress no trabalho?",
    answer: "Identifica o que te está a pressionar, reserva uma pausa e, se a sobrecarga se repetir, combina com a chefia o que tem prioridade e o que pode esperar.",
    sections: [
      {
        heading: "Identifica o que se repete",
        paragraphs: [
          "Escolhe um momento do dia em que te sentiste sob pressão. Anota o que aconteceu, o que te foi pedido e o que teria de mudar. Por exemplo, «Chegaram dois pedidos urgentes ao mesmo tempo e não sabia qual devia fazer primeiro.»",
          "A Ordem dos Psicólogos Portugueses lembra que o stress no trabalho também depende da forma como o trabalho é organizado. Se o mesmo problema se repete, leva um exemplo concreto à chefia. Podes perguntar «Tenho estes dois pedidos para hoje. Qual é prioritário e qual podemos adiar?»",
        ],
      },
      {
        heading: "Reserva uma pausa e fecha o dia",
        paragraphs: [
          "A Ordem dos Psicólogos Portugueses sugere fazer pausas durante o dia e reservar alguns minutos no fim do horário para anotar o que fica pendente. Se puderes, escolhe já quando vais fazer a próxima pausa.",
          "Antes de terminares, aponta a primeira tarefa de amanhã. Se algo ficou à espera de resposta, escreve a quem cabe o próximo passo. Assim tens um ponto de partida quando voltares ao trabalho.",
        ],
      },
      {
        heading: "Quando procurar apoio?",
        paragraphs: [
          "A lista de verificação da Ordem dos Psicólogos Portugueses propõe reparar em mudanças como dormir pior, ter dificuldade em concentrar-te ou continuar preocupado com o trabalho quando já saíste. Se a situação te preocupa ou interfere com o teu dia a dia, podes falar com um psicólogo.",
        ],
      },
    ],
    sources: [
      { href: "https://psicarreiras.ordemdospsicologos.pt/stress-ocupacional-burnout-riscos-psicossociais-como-posso-melhorar-o-meu-dia-de-trabalho/", label: "Stress ocupacional e pausas no trabalho, Ordem dos Psicólogos Portugueses" },
      { href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/checklist_colaboradores.pdf", label: "Lista de verificação para trabalhadores, Ordem dos Psicólogos Portugueses" },
    ],
    related: [
      { href: "/guias/como-fazer-um-diario-de-emocoes", label: "Como fazer um diário de emoções?" },
      { href: "/guias/como-saber-se-preciso-de-um-psicologo", label: "Como saber se preciso de um psicólogo?" },
    ],
    signup: true,
  },
  {
    slug: "mapa-corporal-de-sintomas",
    title: "Como usar um mapa corporal para registar sintomas?",
    answer: "Assinala num desenho do corpo onde sentes o sintoma e anota quando começou, quanto dura e o que muda. Leva esse registo à consulta para descrever melhor o que sentes.",
    sections: [
      {
        heading: "Marca o local no desenho",
        paragraphs: [
          "Usa duas silhuetas, uma de frente e outra de costas. Marca o lado do teu corpo em que sentes o sintoma. Se ocupa uma área, contorna-a. Se se estende para outra zona, desenha uma seta. Podes usar o modelo do NHS na lista de fontes.",
          "Se há mais do que uma sensação, numera as marcas e dá um nome a cada uma. Por exemplo, «1. Dor na parte da frente do joelho esquerdo» e «2. Formigueiro nos dedos do pé esquerdo».",
        ],
      },
      {
        heading: "Junta uma nota curta",
        paragraphs: [
          "Ao lado do número, escreve a data, a duração e o que estavas a fazer quando reparaste no sintoma. Acrescenta se mudou com o movimento ou com o repouso e que atividade ficou mais difícil.",
          "Uma nota possível é «Terça-feira, 18h. Dor à frente do joelho esquerdo ao descer escadas. Durou dez minutos. Voltei a senti-la na quinta-feira, no mesmo local.»",
        ],
      },
      {
        heading: "Onde avaliar os sintomas",
        paragraphs: [
          "O mapa ajuda a mostrar a localização e a evolução dos sintomas. A causa precisa de avaliação clínica. Em Portugal, se tens um problema de saúde agudo sem sinais de emergência, podes ligar para o SNS 24 (808 24 24 24) ou, se fores elegível, iniciar a triagem na App SNS 24. Na app, encontra-a em «Consultas e referenciações». Perante uma situação grave ou de risco de vida, liga 112.",
        ],
      },
    ],
    sources: [
      { href: "https://www.thewaltoncentre.nhs.uk/pain-body-map", label: "The Walton Centre (NHS) · Modelo de mapa corporal" },
      { href: "https://www.whittington.nhs.uk/default.asp?c=44892&print=1", label: "Whittington Health (NHS) · Preparar uma consulta" },
      { href: "https://www.sns24.gov.pt/pt/servico/triagem-digital-sns-24/", label: "SNS 24 · Triagem digital" },
      { href: "https://www.sns24.gov.pt/pt/servico/quando-ligar-sns-24-ou-inem/", label: "SNS 24 · Quando ligar SNS 24 ou INEM" },
    ],
    related: [
      { href: "/guias/diario-do-sono", label: "Como fazer um diário do sono?" },
      { href: "/guias/como-fazer-um-diario-de-emocoes", label: "Como fazer um diário de emoções?" },
    ],
    signup: "/register?utm_source=guia",
  },
  {
    slug: "consentimento-informado-psicologia",
    title: "O que deve constar do consentimento informado em psicologia?",
    therapistLink: true,
    answer: "Segundo a Ordem dos Psicólogos Portugueses, o consentimento informado deve explicar como os registos clínicos são usados, durante quanto tempo e em que condições se guardam, e em que situações a informação confidencial pode ser partilhada.",
    sections: [
      {
        heading: "O que deve ficar claro desde o início",
        paragraphs: [
          "A Ordem indica que as questões de privacidade e confidencialidade se tratam no consentimento informado. Dele deve constar informação clara sobre o tipo de utilização dos registos clínicos, o período e as condições de conservação desse material.",
          "Deve também dizer em que tipo de situações pode haver partilha de informação confidencial. O cliente deve ser informado antes de essa partilha acontecer, exceto quando isso for manifestamente impossível.",
        ],
      },
      {
        heading: "Oral ou escrito",
        paragraphs: [
          "O consentimento informado pode ser obtido de forma oral ou escrita e depois documentado no processo do cliente. O registo fotográfico, de áudio ou de vídeo e a participação em protocolos de investigação exigem consentimento escrito, que explique o consentimento e a utilização que se dará aos dados.",
        ],
      },
      {
        heading: "Quando o cliente recusa partilhar",
        paragraphs: [
          "Em qualquer momento, o cliente pode recusar a partilha de informação. No limite, isso pode impedir a realização da intervenção.",
          "Numa intervenção com menores, a Ordem refere que ambos os progenitores, independentemente do estado civil, têm direito a informação sobre o filho. Cabe ao psicólogo assegurar-se de que ambos estão a par da intervenção, exceto se houver interdição legal ou perigo para a criança.",
        ],
      },
      {
        heading: "O que este guia não é",
        paragraphs: [
          "Resume as perguntas e respostas da Ordem e não é um modelo nem aconselhamento jurídico. Confirma sempre o texto em vigor do Código Deontológico.",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/pt/faq", label: "Perguntas frequentes sobre a prática profissional, Ordem dos Psicólogos Portugueses" },
      { href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/caodigo_deontolaogico_regulamento_nao_898_2024.pdf", label: "Código Deontológico dos Psicólogos Portugueses (Regulamento n.º 898/2024)" },
    ],
    related: [
      { href: "/guias/registos-clinicos-psicologia-online", label: "Como organizar os registos clínicos de psicologia" },
      { href: "/guias/sigilo-profissional-psicologo", label: "O que digo ao psicólogo fica em sigilo?" },
    ],
  },
  {
    slug: "contrato-terapeutico-psicologia",
    title: "O que combinar com o cliente antes de começar a terapia?",
    therapistLink: true,
    answer: "Antes de começar, combina com o cliente o consentimento informado, os honorários, as regras de partilha de informação e, se a consulta for à distância, os limites desse formato.",
    sections: [
      {
        heading: "Honorários",
        paragraphs: [
          "O Código Deontológico indica que os honorários representam uma justa retribuição pelos serviços prestados e são discutidos com o cliente antes de se estabelecer a relação profissional. A Ordem não recomenda valores de referência: cada profissional define os que considera adequados à sua atividade e experiência.",
        ],
      },
      {
        heading: "Confidencialidade e registos",
        paragraphs: [
          "O consentimento informado estabelece-se no início do contacto e deve dizer em que situações a informação confidencial pode ser partilhada. Os registos clínicos devem ser guardados durante, pelo menos, 5 anos depois de concluída a intervenção, período em que o cliente pode pedir para os consultar.",
        ],
      },
      {
        heading: "Consultas à distância",
        paragraphs: [
          "Numa intervenção por telefone, email ou videoconferência, as limitações e os desafios devem ser discutidos previamente com o cliente. A Ordem indica ainda que a identidade do psicólogo deve ser facilmente verificável, que deve haver um endereço físico e condições para atendimento presencial, se for necessário, e que se pondere um primeiro atendimento presencial.",
        ],
      },
      {
        heading: "A forma é tua",
        paragraphs: [
          "Estes pontos vêm das perguntas e respostas da Ordem e do Código Deontológico que citam. Se os combinas de viva voz, num documento ou num contrato é uma decisão tua. Confirma sempre o texto em vigor.",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/pt/faq", label: "Perguntas frequentes sobre a prática profissional, Ordem dos Psicólogos Portugueses" },
      { href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/caodigo_deontolaogico_regulamento_nao_898_2024.pdf", label: "Código Deontológico dos Psicólogos Portugueses (Regulamento n.º 898/2024)" },
      { href: "https://recursos.ordemdospsicologos.pt/files/artigos/linhas_orientacao_prestacao_servicos_mediados_tic.pdf", label: "Linhas de orientação sobre serviços de psicologia mediados por TIC, Ordem dos Psicólogos Portugueses" },
    ],
    related: [
      { href: "/guias/consentimento-informado-psicologia", label: "O que deve constar do consentimento informado em psicologia" },
      { href: "/guias/consulta-de-psicologia-online", label: "O que verificar antes de uma consulta de psicologia online" },
    ],
  },
  {
    slug: "relatorio-psicologico-quem-pode-receber",
    title: "Quem pode receber um relatório psicológico?",
    therapistLink: true,
    answer: "O relatório psicológico é confidencial: só o psicólogo e quem o cliente autorizar lhe acedem. Com o consentimento do cliente, pode ser partilhado, no essencial, com outros profissionais da equipa.",
    sections: [
      {
        heading: "Quem pode aceder",
        paragraphs: [
          "Segundo a Ordem, o psicólogo é responsável pela confidencialidade da informação recolhida numa avaliação psicológica e pelos relatórios que dela resultam. Ninguém além dele, ou de quem o cliente autorize, deve aceder-lhes.",
          "Se houver trabalho em equipa multidisciplinar, o conteúdo completo ou parcial do relatório pode ser partilhado com outros profissionais, no melhor interesse do cliente, restringindo-se ao essencial e relevante, e desde que com o seu consentimento.",
        ],
      },
      {
        heading: "Quando um tribunal ou outra entidade o pede",
        paragraphs: [
          "Perante um pedido legal, fornece-se a um destinatário específico apenas a informação relevante para a situação. O cliente é informado antes, incluindo dos conteúdos a revelar, exceto se isso for manifestamente impossível.",
          "Se o cliente se opuser e a não divulgação não colocar em sério risco terceiros, o psicólogo pode invocar o direito de escusa, nos termos do direito processual penal aplicável.",
        ],
      },
      {
        heading: "Relatórios para a escola",
        paragraphs: [
          "Os psicólogos podem emitir relatórios de avaliação ou de intervenção psicológica que sirvam para pedir adaptações escolares. Estes documentos não substituem um atestado médico, e aceitá-los como justificação de faltas depende da política interna da escola.",
        ],
      },
      {
        heading: "O que este guia não é",
        paragraphs: [
          "Não é um modelo de relatório nem aconselhamento jurídico. Resume as perguntas e respostas da Ordem. Confirma sempre o Código Deontológico em vigor.",
        ],
      },
    ],
    sources: [
      { href: "https://www.ordemdospsicologos.pt/pt/faq", label: "Perguntas frequentes sobre a prática profissional, Ordem dos Psicólogos Portugueses" },
      { href: "https://www.ordemdospsicologos.pt/ficheiros/documentos/caodigo_deontolaogico_regulamento_nao_898_2024.pdf", label: "Código Deontológico dos Psicólogos Portugueses (Regulamento n.º 898/2024)" },
    ],
    related: [
      { href: "/guias/consentimento-informado-psicologia", label: "O que deve constar do consentimento informado em psicologia" },
      { href: "/guias/avaliacao-psicologica", label: "O que é uma avaliação psicológica?" },
    ],
  },
  {
    slug: "roda-das-emocoes",
    title: "O que é a roda das emoções e como a usar?",
    answer: "A roda das emoções é um esquema que reúne palavras de emoção, das mais gerais no centro às mais específicas na borda. Usa-a para escolher a palavra que melhor descreve o que sentes agora.",
    reviewed: "2026-12-22",
    sections: [
      {
        heading: "Como usar, passo a passo",
        paragraphs: [
          "Pára um momento e repara no teu corpo. Depois escolhe, no centro da roda, a palavra mais próxima do que sentes, por exemplo tristeza, raiva, medo ou alegria.",
          "Avança para a borda e escolhe uma palavra mais específica dentro do mesmo grupo. Em vez de «triste», talvez seja «desiludido» ou «sozinho». Se duas palavras servirem, podes ficar com as duas.",
        ],
      },
      {
        heading: "Porquê procurar uma palavra mais específica",
        paragraphs: [
          "Os investigadores chamam diferenciação emocional à capacidade de descrever as emoções de forma específica. Uma meta-análise de seis conjuntos de dados encontrou uma associação entre essa capacidade e indicadores de bem-estar.",
          "Uma associação não prova que usar a roda traga benefícios a quem a usa. Este guia não faz essa promessa: a roda é só uma ajuda para encontrar palavras.",
        ],
      },
      {
        heading: "O que a roda não faz",
        paragraphs: [
          "A roda não é um teste e não diz se tens um problema de saúde. Se emoções intensas se prolongam ou atrapalham o teu dia a dia, fala com o teu médico de família ou com um psicólogo.",
        ],
      },
    ],
    sources: [
      { href: "https://pubmed.ncbi.nlm.nih.gov/29688128/", label: "Emotion differentiation dissected (meta-análise, Cognition and Emotion, 2019)" },
      { href: "https://pubmed.ncbi.nlm.nih.gov/41109773/", label: "The process of affect labeling (revisão, Trends in Cognitive Sciences, 2026)" },
      { href: "https://www.sns24.gov.pt/pt/servico/aconselhamento-psicologico-no-sns-24/", label: "SNS 24 · Aconselhamento psicológico" },
    ],
    related: [
      { href: "/guias/como-nomear-o-que-estas-a-sentir", label: "Como identificar e nomear o que estás a sentir?" },
      { href: "/guias/check-in-emocional-diario", label: "Como fazer um check-in emocional diário?" },
      { href: "/guias/como-fazer-um-diario-de-emocoes", label: "Como fazer um diário de emoções?" },
    ],
    signup: true,
  },
  {
    slug: "como-nomear-o-que-estas-a-sentir",
    title: "Como identificar e nomear o que estás a sentir?",
    answer: "Pára, repara onde sentes algo no corpo e escolhe uma palavra para o que sentes, de preferência a mais específica que encontrares. Se nenhuma servir, descreve a sensação numa frase curta.",
    reviewed: "2026-12-22",
    sections: [
      {
        heading: "Três perguntas rápidas",
        paragraphs: [
          "Onde sinto isto no corpo? Pode ser um aperto no peito, um peso nos ombros ou um nó no estômago. Que palavra se aproxima mais? E o que aconteceu pouco antes?",
          "Escreve as respostas em poucas palavras, por exemplo: «Aperto no estômago. Ansioso. Recebi uma mensagem do chefe.»",
        ],
      },
      {
        heading: "Se te faltam palavras",
        paragraphs: [
          "Começa por uma palavra geral (bem, mal, tenso, em baixo) e depois procura outra mais específica. Também podes descrever a sensação em vez de a nomear: «sinto-me pesado» ou «sinto-me a correr por dentro».",
          "Não há resposta certa. Se mais tarde a palavra te parecer errada, troca-a.",
        ],
      },
      {
        heading: "O que diz a investigação",
        paragraphs: [
          "Uma revisão recente descreve a rotulagem de emoções (pôr emoções em palavras) e conclui que pode moldar o modo como as emoções são vividas e partilhadas. A investigação continua a estudar como o processo funciona.",
          "Os sinais de stress incluem emoções como a ansiedade e a irritabilidade, e variam de pessoa para pessoa. Por isso, o teu vocabulário não tem de coincidir com o de ninguém.",
        ],
      },
    ],
    sources: [
      { href: "https://pubmed.ncbi.nlm.nih.gov/41109773/", label: "The process of affect labeling (revisão, Trends in Cognitive Sciences, 2026)" },
      { href: "https://pubmed.ncbi.nlm.nih.gov/29688128/", label: "Emotion differentiation dissected (meta-análise, Cognition and Emotion, 2019)" },
      { href: "https://www.who.int/news-room/questions-and-answers/item/stress", label: "Organização Mundial da Saúde · Stress (perguntas e respostas)" },
      { href: "https://www.sns24.gov.pt/pt/servico/aconselhamento-psicologico-no-sns-24/", label: "SNS 24 · Aconselhamento psicológico" },
    ],
    related: [
      { href: "/guias/roda-das-emocoes", label: "O que é a roda das emoções e como a usar?" },
      { href: "/guias/sinais-do-stress-no-corpo", label: "Que sinais dá o corpo quando estás stressado?" },
      { href: "/guias/mapa-corporal-de-sintomas", label: "Como usar um mapa corporal para registar sintomas?" },
    ],
    signup: true,
  },
  {
    slug: "registar-o-humor-ao-longo-do-dia",
    title: "Como registar as oscilações de humor ao longo do dia?",
    answer: "Anota três vezes por dia uma palavra para o humor, uma nota de 0 a 10 para a intensidade e o que estavas a fazer. Depois de uma ou duas semanas, podes olhar para o conjunto e reparar em padrões.",
    reviewed: "2026-12-22",
    sections: [
      {
        heading: "O registo mínimo",
        paragraphs: [
          "Em cada registo escreve a hora, uma palavra para o humor, uma nota de 0 a 10 e o que estavas a fazer. Por exemplo: «15h, cansado, 4/10, depois de uma reunião longa».",
          "Se quiseres, acrescenta como dormiste e se comeste. Variações no sono e na alimentação estão entre os sinais de stress descritos pelo NHS.",
        ],
      },
      {
        heading: "Quando registar",
        paragraphs: [
          "Escolhe três momentos fáceis de manter, como a manhã, a tarde e a noite, e põe um lembrete no telemóvel. Se falhares um, segue em frente: um registo incompleto continua a ser útil.",
        ],
      },
      {
        heading: "Como ler o registo",
        paragraphs: [
          "Descreve em vez de interpretar. «Às terças à tarde a nota desce» é uma observação. Não é um diagnóstico, e este guia não serve para o fazer. A Organização Mundial da Saúde lembra que cada pessoa reage de forma diferente ao stress.",
          "Se levares o registo a uma consulta, ajuda a descrever o que tens sentido. Em Portugal, quem avalia estes sintomas é o médico de família ou, em casos mais complexos, um médico psiquiatra.",
        ],
      },
    ],
    sources: [
      { href: "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/stress/", label: "NHS · Stress: sintomas e ajuda" },
      { href: "https://www.who.int/news-room/questions-and-answers/item/stress", label: "Organização Mundial da Saúde · Stress (perguntas e respostas)" },
      { href: "https://www.sns24.gov.pt/pt/tema/saude-mental/ansiedade", label: "SNS 24 · Ansiedade" },
    ],
    related: [
      { href: "/guias/check-in-emocional-diario", label: "Como fazer um check-in emocional diário?" },
      { href: "/guias/diario-do-sono", label: "Como fazer um diário do sono?" },
      { href: "/guias/como-fazer-um-diario-de-emocoes", label: "Como fazer um diário de emoções?" },
    ],
    signup: true,
  },
  {
    slug: "sinais-do-stress-no-corpo",
    title: "Que sinais dá o corpo quando estás stressado?",
    answer: "O stress pode dar dores de cabeça, tensão muscular, problemas de estômago, coração mais acelerado e dificuldade em dormir. Estes sinais também podem ter outras causas, e uma dor no peito exige que ligues 112.",
    reviewed: "2026-12-22",
    sections: [
      {
        heading: "Sinais físicos descritos pelas fontes oficiais",
        paragraphs: [
          "O NHS lista dores de cabeça ou tonturas, tensão ou dor muscular, problemas de estômago e um batimento cardíaco mais rápido. A Organização Mundial da Saúde acrescenta dificuldade em dormir e alterações no apetite.",
          "O SNS 24, sobre a ansiedade, refere tensão muscular, tremores, respiração mais rápida, palpitações, suores e boca seca.",
        ],
      },
      {
        heading: "Como os registar",
        paragraphs: [
          "Anota o que sentes, onde, quando começou e o que estavas a fazer. Podes usar o mapa corporal do guia indicado abaixo. O registo descreve, não explica a causa.",
        ],
      },
      {
        heading: "Quando não esperar",
        paragraphs: [
          "Os mesmos sinais podem ter outras causas, e só uma avaliação clínica o diz. O SNS 24 inclui a dor no peito e a dificuldade respiratória grave nas situações graves ou de risco de vida: liga 112.",
          "Para um problema de saúde que não seja uma emergência, liga para o SNS 24 (808 24 24 24).",
        ],
      },
    ],
    sources: [
      { href: "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/stress/", label: "NHS · Stress: sintomas e ajuda" },
      { href: "https://www.who.int/news-room/questions-and-answers/item/stress", label: "Organização Mundial da Saúde · Stress (perguntas e respostas)" },
      { href: "https://www.sns24.gov.pt/pt/tema/saude-mental/ansiedade", label: "SNS 24 · Ansiedade" },
      { href: "https://www.sns24.gov.pt/pt/servico/quando-ligar-sns-24-ou-inem/", label: "SNS 24 · Quando ligar SNS 24 ou INEM" },
    ],
    related: [
      { href: "/guias/mapa-corporal-de-sintomas", label: "Como usar um mapa corporal para registar sintomas?" },
      { href: "/guias/respiracao-para-acalmar", label: "Como fazer um exercício de respiração para acalmar?" },
      { href: "/guias/como-lidar-com-o-stress-no-trabalho", label: "Como lidar com o stress no trabalho?" },
    ],
    signup: true,
  },
  {
    slug: "respiracao-para-acalmar",
    title: "Como fazer um exercício de respiração para acalmar?",
    answer: "Senta-te ou deita-te com conforto, inspira devagar pelo nariz, deixa o ar descer até à barriga e expira devagar pela boca. O NHS sugere contar de 1 a 5 e repetir durante pelo menos 5 minutos.",
    reviewed: "2026-12-22",
    sections: [
      {
        heading: "Passo a passo, segundo o NHS",
        paragraphs: [
          "Escolhe uma posição confortável: de pé, sentado numa cadeira que apoie as costas ou deitado. Se puderes, desaperta a roupa que te limite a respiração. Mantém os pés assentes e afastados à largura da anca.",
          "Deixa a respiração descer até à barriga, sem forçar. Inspira pelo nariz e expira pela boca, de forma suave e regular. Podes contar de 1 a 5 na inspiração e de 1 a 5 na expiração. Repete durante pelo menos 5 minutos.",
        ],
      },
      {
        heading: "Se for difícil",
        paragraphs: [
          "O NHS refere que, no início, podes não conseguir chegar ao 5. Não faz mal: conta até ao número que for confortável. Este guia não promete um resultado específico.",
          "O SNS 24 explica que uma respiração ofegante e superficial pode causar tonturas e formigueiros. Se te sentires pior ou com tonturas, pára e respira normalmente.",
        ],
      },
      {
        heading: "Quando pedir ajuda",
        paragraphs: [
          "Dor no peito ou dificuldade respiratória grave são situações de risco de vida: liga 112. Se o stress ou a ansiedade te estiverem a pesar, podes falar com o teu médico de família ou ligar para o aconselhamento psicológico do SNS 24.",
        ],
      },
    ],
    sources: [
      { href: "https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/", label: "NHS · Breathing exercises for stress" },
      { href: "https://www.sns24.gov.pt/pt/tema/saude-mental/ansiedade", label: "SNS 24 · Ansiedade" },
      { href: "https://www.sns24.gov.pt/pt/servico/quando-ligar-sns-24-ou-inem/", label: "SNS 24 · Quando ligar SNS 24 ou INEM" },
    ],
    related: [
      { href: "/guias/sinais-do-stress-no-corpo", label: "Que sinais dá o corpo quando estás stressado?" },
      { href: "/guias/check-in-emocional-diario", label: "Como fazer um check-in emocional diário?" },
      { href: "/guias/diario-do-sono", label: "Como fazer um diário do sono?" },
    ],
    signup: true,
  },
  {
    slug: "check-in-emocional-diario",
    title: "Como fazer um check-in emocional diário?",
    answer: "Escolhe uma hora fixa, pergunta-te «como estou?», nomeia a emoção, repara onde a sentes no corpo e escreve uma frase. Demora cerca de dois minutos.",
    reviewed: "2026-12-22",
    sections: [
      {
        heading: "As quatro perguntas",
        paragraphs: [
          "Como estou agora? Que palavra descreve melhor o que sinto? Onde sinto isto no corpo? O que aconteceu antes?",
          "Uma nota possível é «Cansado, um peso nos ombros. Reunião longa de manhã.» Não precisas de mais.",
        ],
      },
      {
        heading: "Ligar a uma rotina",
        paragraphs: [
          "A Organização Mundial da Saúde sugere manter uma rotina diária, com horas regulares para refeições, descanso e outras atividades. Junta o check-in a um momento que já existe, como o pequeno-almoço ou o regresso a casa.",
          "O NHS sugere, como hábito opcional, escrever no fim do dia três coisas que correram bem ou pelas quais estás grato.",
        ],
      },
      {
        heading: "Quando falar com alguém",
        paragraphs: [
          "O NHS aconselha falar dos teus sentimentos com um amigo, um familiar ou um profissional de saúde. Em Portugal, o SNS 24 tem aconselhamento psicológico por telefone, feito por psicólogos clínicos.",
        ],
      },
    ],
    sources: [
      { href: "https://www.who.int/news-room/questions-and-answers/item/stress", label: "Organização Mundial da Saúde · Stress (perguntas e respostas)" },
      { href: "https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/tips-to-reduce-stress/", label: "NHS · 10 stress busters" },
      { href: "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/stress/", label: "NHS · Stress: sintomas e ajuda" },
      { href: "https://www.sns24.gov.pt/pt/servico/aconselhamento-psicologico-no-sns-24/", label: "SNS 24 · Aconselhamento psicológico" },
    ],
    related: [
      { href: "/guias/como-nomear-o-que-estas-a-sentir", label: "Como identificar e nomear o que estás a sentir?" },
      { href: "/guias/registar-o-humor-ao-longo-do-dia", label: "Como registar as oscilações de humor ao longo do dia?" },
      { href: "/guias/como-fazer-um-diario-de-emocoes", label: "Como fazer um diário de emoções?" },
    ],
    signup: true,
  },
  ...therapistGuides,
  ...therapistPracticeGuides,
];
