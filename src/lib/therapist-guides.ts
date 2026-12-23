// Páginas para psicólogos e psicoterapeutas (procura real: ver resultado.md do job de 22/12/2026).
// Só afirmam o que o código do Mindwink faz hoje (ver docs/THERAPIST-INTEREST.md e as mensagens de /terapeutas).
// Sem preços, sem €, sem Plus. Terminam com ligação (sem popup) ao formulário de /terapeutas.
const REVIEWED = "2026-12-22";

const codigo = {
  href: "https://diariodarepublica.pt/dr/detalhe/regulamento/898-2024-877061574",
  label: "Código Deontológico da Ordem dos Psicólogos Portugueses, Regulamento n.º 898/2024 (Diário da República, 14 de agosto de 2024)",
};
const opp = {
  href: "https://www.ordemdospsicologos.pt/pt/faq",
  label: "Perguntas frequentes sobre a prática profissional, Ordem dos Psicólogos Portugueses (registos clínicos e consentimento informado)",
};
const cnpd = {
  href: "https://www.cnpd.pt/umbraco/surface/cnpdDecision/download/122048",
  label: "CNPD, Diretriz/2023/1 sobre medidas organizativas e de segurança aplicáveis aos tratamentos de dados pessoais",
};
const rgpd = {
  href: "https://eur-lex.europa.eu/legal-content/PT/TXT/?uri=CELEX:32016R0679",
  label: "Regulamento (UE) 2016/679 (RGPD), artigos 9.º e 28.º, Jornal Oficial da União Europeia",
};
const privacidade = { href: "/privacy", label: "Política de privacidade do Mindwink" };

export const therapistGuides = [
  {
    slug: "software-para-psicologos",
    title: "O que procurar num software ou app para psicólogos?",
    answer: "Começa por decidir se precisas de gestão da consulta (agenda, faturação, processo clínico) ou de apoio ao cliente entre sessões, porque são ferramentas diferentes. O Mindwink só serve a segunda: o cliente lê uma reflexão por dia, regista o humor e escreve num diário privado que tu não vês.",
    reviewed: REVIEWED,
    audience: "terapeuta",
    therapistForm: true,
    sections: [
      {
        heading: "Duas necessidades diferentes",
        paragraphs: [
          "Um software de gestão serve o teu trabalho: agenda, faturação e processo clínico. É aí que ficam os registos profissionais, que o Código Deontológico da Ordem dos Psicólogos Portugueses (OPP) descreve como documentos com validade legal e manda guardar durante um mínimo de 5 anos depois de a intervenção terminar (ponto 5.5). O Mindwink não faz nada disto: não tem agenda, não emite faturas e não tem campo para notas sobre clientes.",
          "Uma app para o cliente usar entre sessões serve a pessoa que acompanhas. Antes de a recomendares, o Código pede-te que pondere a pertinência de usar tecnologias digitais, que reforces os cuidados éticos e que informes o cliente sobre os riscos e limitações para a privacidade, a confidencialidade e a eficácia (ponto 2.9).",
        ],
      },
      {
        heading: "Perguntas a fazer a qualquer fornecedor",
        paragraphs: [
          "Quem vê o quê? Pede por escrito que dados do cliente chegam a ti, quais ficam só com o cliente e quem, do lado do fornecedor, lhes pode aceder.",
          "Que medidas de segurança existem? A Diretriz/2023/1 da CNPD refere credenciais fortes, com pelo menos 12 caracteres, a ponderar autenticação multifator face à sensibilidade da informação, e cópias de segurança atualizadas, seguras e testadas, separadas das bases de dados principais. Pergunta o que o fornecedor faz em cada ponto.",
          "Quem trata os dados em teu nome? O RGPD (artigo 28.º) exige que o tratamento por conta de outrem seja regulado por contrato e que só recorras a subcontratantes com garantias suficientes. A CNPD lembra que subcontratar não retira ao responsável a responsabilidade global pela proteção dos dados (ponto 15). Os dados relativos à saúde são categoria especial no artigo 9.º do RGPD.",
          "A ferramenta tem base científica? O ponto 5.18 do Código pede que uses, nas tuas intervenções, instrumentos que tenham sido objeto de investigação e evidenciado validade e utilidade, e que procures formação específica, incluindo em cibersegurança (ponto 5.19).",
        ],
      },
      {
        heading: "O que o Mindwink é e o que não é",
        paragraphs: [
          "O Mindwink é uma ferramenta de bem-estar para o cliente usar entre sessões: uma reflexão de um minuto por dia, um registo de humor com cinco opções e nota opcional, e um diário privado. Tu convidas com um código e podes escolher temas. O cliente só fica ligado depois de aceitar, pode recusar sem perder a conta e pode desligar a ligação nas definições a qualquer momento.",
          "Não é um registo clínico, não faz diagnóstico, não monitoriza risco, não lê o que a pessoa escreve e não envia alertas. As 365 reflexões ainda não foram revistas por um profissional de saúde mental e o Mindwink não foi validado como instrumento de intervenção, por isso não o trates como o instrumento a que o ponto 5.18 se refere. Não promete resultados.",
        ],
      },
      {
        heading: "O que vês e o que não vês",
        paragraphs: [
          "Vês o nome que a pessoa escolheu (ou o email, se não indicou nome), a data de criação do convite e a data da última escolha de temas. Não vês o diário, os registos de humor nem se a pessoa leu a reflexão do dia.",
          "O diário e os registos de humor são dados de saúde: ficam guardados para o serviço funcionar, não são partilhados nem usados para publicidade, e as ferramentas de análise e publicidade não carregam no diário, nos registos de humor, nas áreas de conta nem nas páginas de terapeuta. A pessoa pode apagar a conta e os registos. Ainda não existe um passo próprio para autorizar o tratamento do diário e do humor: a autorização da ligação ao terapeuta não os abrange.",
        ],
      },
    ],
    sources: [codigo, cnpd, rgpd, privacidade],
    related: [
      { href: "/guias/registos-clinicos-psicologia-online", label: "Como guardar os registos clínicos de psicologia online?" },
      { href: "/guias/consentimento-informado-psicologia", label: "Consentimento informado em psicologia: o que deve incluir?" },
      { href: "/guias/sigilo-profissional-psicologo", label: "O que digo ao psicólogo fica em sigilo?" },
    ],
  },
  {
    slug: "tarefas-terapeuticas-entre-sessoes",
    title: "Que tarefas terapêuticas para casa podes propor entre sessões?",
    answer: "Propõe uma tarefa pequena, combinada com o cliente na sessão e ligada ao objetivo dele, como registar durante a semana uma situação, o que pensou e o que sentiu, e retoma-a no início da sessão seguinte. Na terapia cognitivo-comportamental, uma meta-análise associou o cumprimento das tarefas a melhores resultados.",
    reviewed: REVIEWED,
    audience: "terapeuta",
    therapistForm: true,
    sections: [
      {
        heading: "Como desenhar a tarefa",
        paragraphs: [
          "Combina com a pessoa o que vai fazer, quando e em que formato, e pergunta o que poderia dificultar. Um exemplo fictício de registo: «Quando mudaram o prazo, pensei que ia falhar. Senti receio. Pedi dez minutos para rever a lista.» Uma situação por registo costuma ser mais fácil de cumprir do que descrever a semana toda.",
          "Diz que não é um teste: se a tarefa não correu como previsto, isso também é informação útil para a sessão. Se a pessoa não a fez, pergunta o que se passou antes de a repetir.",
        ],
      },
      {
        heading: "O que a investigação mostra e o que não mostra",
        paragraphs: [
          "Uma meta-análise de 17 estudos de terapia cognitivo-comportamental, com 2 312 clientes, publicada em 2016 na revista Behavior Therapy, encontrou relação entre cumprir as tarefas e os resultados, tanto no fim do tratamento como no seguimento. Os autores sublinham que, além da quantidade, interessa a qualidade, isto é, se a pessoa adquire competências com a tarefa, e que poucos estudos a avaliaram.",
          "É uma relação, não a prova de que uma tarefa concreta resulta com um cliente concreto. As diferenças consoante quem reportou o cumprimento são provisórias, porque os intervalos de confiança se sobrepõem. O Código da OPP pede que a prática se baseie em conhecimento científico válido e atualizado (ponto 5.1): escolhe tarefas adequadas à tua abordagem e à pessoa.",
        ],
      },
      {
        heading: "Onde entra o Mindwink",
        paragraphs: [
          "O Mindwink não atribui nem corrige tarefas e não te mostra o que o cliente faz. Podes escolher temas, como autocrítica ou ansiedade, e a pessoa lê uma reflexão de um minuto por dia e pode escrever no diário privado. Na sessão seguinte, é ela que decide o que conta. Serve para manter o fio entre sessões, não para substituir uma tarefa clínica que tu definas.",
          "Não guardes no Mindwink informação clínica nem o registo das tarefas: não há campo para notas e o diário é do cliente. A tarefa e o seu resultado ficam no teu processo clínico, com as regras do ponto 5.5 do Código.",
          "O que o cliente escrever é um dado de saúde: fica privado, não é partilhado nem usado para publicidade, e tu não o vês. Antes de propores, explica o que a aplicação faz e não faz e deixa-o no consentimento informado (pontos 1.2 e 2.9 do Código). Usar o Mindwink é facultativo e não deve ter consequências no acompanhamento. Ainda não existe um passo próprio para autorizar o tratamento do diário e do humor.",
        ],
      },
    ],
    sources: [
      { href: "https://pubmed.ncbi.nlm.nih.gov/27816086/", label: "Kazantzis e colegas (2016), Quantity and Quality of Homework Compliance: A Meta-Analysis of Relations With Outcome in Cognitive Behavior Therapy, Behavior Therapy, PubMed 27816086" },
      codigo,
      opp,
      privacidade,
    ],
    related: [
      { href: "/guias/terapia-cognitivo-comportamental", label: "O que é a terapia cognitivo-comportamental?" },
      { href: "/guias/quais-perguntas-fazer-ao-paciente-na-terapia", label: "Quais perguntas fazer ao paciente na terapia?" },
      { href: "/guias/consentimento-informado-psicologia", label: "Consentimento informado em psicologia: o que deve incluir?" },
    ],
  },
  {
    slug: "diario-emocional-com-clientes",
    title: "Como propor um diário emocional ao cliente entre sessões?",
    answer: "Propõe um diário curto e facultativo: três linhas por dia sobre o que aconteceu, o que sentiu e o que fez a seguir, e pergunta na sessão seguinte o que a pessoa quer trazer. O diário é do cliente: só vês o que ele decidir contar.",
    reviewed: REVIEWED,
    audience: "terapeuta",
    therapistForm: true,
    sections: [
      {
        heading: "Como o introduzir",
        paragraphs: [
          "Explica para que serve, por exemplo «para não perdermos o que se passa entre as sessões», e que pode escrever pouco. Se a pessoa só encontra a palavra «mal», pede um pormenor: «Tiveste vontade de sair da sala? De interromper alguém?» Combina o formato (papel, telemóvel ou outra aplicação) e deixa claro que é facultativo.",
        ],
      },
      {
        heading: "Como retomar na sessão",
        paragraphs: [
          "Pergunta «Preferes contar o que aconteceu pelas tuas palavras ou ler uma passagem?» Se a pessoa preferir guardar o diário para si, respeita e pergunta «Há outro assunto a que queiras dar tempo hoje?» O objetivo é usar o diário como ponto de partida para a conversa, não como prova do que se passou.",
          "Se decidires registar algo do que o cliente trouxe, o Código da OPP pede que recolhas e registes apenas a informação estritamente necessária (ponto 2.2). Os registos ficam no teu processo clínico, não no diário do cliente.",
        ],
      },
      {
        heading: "Privacidade e consentimento",
        paragraphs: [
          "No início, e ao longo do acompanhamento quando se justifique, discute a confidencialidade e as condições de elaboração e arquivo dos registos (ponto 2.1). Se o diário for numa aplicação, informa o cliente sobre os riscos e limitações para a privacidade, a confidencialidade e a eficácia (ponto 2.9). Os dados relativos à saúde são uma categoria especial no artigo 9.º do RGPD.",
        ],
      },
      {
        heading: "O que o Mindwink faz com o diário",
        paragraphs: [
          "No Mindwink, o diário é privado: tu não vês as entradas, os registos de humor nem se a pessoa leu a reflexão do dia. A pessoa pode apagar entradas, desligar a ligação a ti nas definições e apagar a conta e os registos. Os dados de saúde não são partilhados nem usados para publicidade, e as ferramentas de análise e publicidade não carregam no diário.",
          "O Mindwink não lê o diário, não monitoriza risco, não deteta crises e não envia alertas: se alguém escrever sobre risco, ninguém é avisado. Mantém o plano de segurança que já tens com a pessoa. Nas contas novas, junto ao diário, o cliente vê os contactos do SNS 24 e do 112. Ainda não existe um passo próprio para autorizar o tratamento do diário e do humor.",
        ],
      },
    ],
    sources: [codigo, opp, rgpd, privacidade],
    related: [
      { href: "/guias/diario-entre-sessoes-de-terapia", label: "Como usar um diário entre sessões de terapia?" },
      { href: "/guias/o-que-escrever-no-diario-entre-sessoes-de-terapia", label: "O que escrever no diário entre sessões de terapia?" },
      { href: "/guias/quais-perguntas-fazer-ao-paciente-na-terapia", label: "Quais perguntas fazer ao paciente na terapia?" },
    ],
  },
  {
    slug: "registo-de-humor-e-escalas-de-humor",
    title: "Qual a diferença entre um registo de humor e uma escala de humor?",
    answer: "Um registo de humor é a pessoa a anotar, dia a dia, como se sente. Uma escala de humor é um instrumento com perguntas e critérios definidos que tu escolhes, aplicas e interpretas. O registo ajuda a conversa; o registo do Mindwink (cinco opções e nota opcional) não é uma escala validada e não o vês.",
    reviewed: REVIEWED,
    audience: "terapeuta",
    therapistForm: true,
    sections: [
      {
        heading: "O que cada um mostra",
        paragraphs: [
          "O registo mostra o que a pessoa diz sentir em cada momento e como isso varia ao longo dos dias, e ajuda-a a lembrar-se do que quer contar. Não mede sintomas nem explica as causas. Uma escala usa perguntas fixas e uma forma de cotar.",
          "Se usas meios digitais na avaliação, o Código da OPP pede que escolhas métodos com evidência científica e adequadas qualidades psicométricas, e que uses o teu julgamento profissional para avaliar a precisão dos resultados (pontos 4.6 e 4.6.1).",
        ],
      },
      {
        heading: "Acompanhar o progresso: o que diz a investigação",
        paragraphs: [
          "Uma meta-análise de 58 estudos com 21 699 pacientes, publicada em 2021 na Clinical Psychology Review, encontrou que dar ao terapeuta feedback sobre o progresso medido tem um efeito pequeno na redução dos sintomas (d = 0,15) e um efeito pequeno favorável na desistência. Outra, de 2018, com 24 estudos, encontrou efeitos entre pequenos e moderados.",
          "Estes estudos avaliam instrumentos de medição definidos, não diários de humor livres, e o efeito depende de vários fatores. Não são prova de que um registo de humor melhore resultados.",
        ],
      },
      {
        heading: "Se queres usar um registo simples com o cliente",
        paragraphs: [
          "Combina a frequência (uma vez por dia costuma chegar) e o formato, e pergunta o que a pessoa quer ver nos dados. Evita que o registo se torne uma obrigação. Se precisas de medir sintomas, usa o instrumento que escolheres para o teu processo clínico, com o consentimento informado do cliente.",
        ],
      },
      {
        heading: "O que o Mindwink faz com o humor",
        paragraphs: [
          "No Mindwink, o cliente escolhe entre cinco opções, de «Muito em baixo» a «Muito bem», e pode acrescentar uma nota. O Mindwink usa o humor registado para escolher a reflexão seguinte. Não é uma escala validada, não calcula pontuações, não tem limiares e não faz diagnóstico.",
          "Tu não vês os registos de humor, a nota nem se houve registo. Os registos de humor são dados de saúde: não são partilhados nem usados para publicidade, e as ferramentas de análise e publicidade não carregam nas áreas de conta. O Mindwink não monitoriza risco nem envia alertas. Ainda não existe um passo próprio para autorizar o tratamento do diário e do humor.",
        ],
      },
    ],
    sources: [
      { href: "https://pubmed.ncbi.nlm.nih.gov/33721605/", label: "de Jong e colegas (2021), Using progress feedback to improve outcomes and reduce drop-out, treatment duration, and deterioration: A multilevel meta-analysis, Clinical Psychology Review, PubMed 33721605" },
      { href: "https://pubmed.ncbi.nlm.nih.gov/30335463/", label: "Lambert e colegas (2018), Collecting and delivering progress feedback: A meta-analysis of routine outcome monitoring, Psychotherapy, PubMed 30335463" },
      codigo,
      privacidade,
    ],
    related: [
      { href: "/guias/registar-o-humor-ao-longo-do-dia", label: "Como registar o humor ao longo do dia?" },
      { href: "/guias/avaliacao-psicologica", label: "O que é uma avaliação psicológica?" },
      { href: "/guias/registos-clinicos-psicologia-online", label: "Como guardar os registos clínicos de psicologia online?" },
    ],
  },
];
