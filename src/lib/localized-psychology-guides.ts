import { CANONICAL_URL } from "./site";

type GuideContent = {
  slug: string;
  title: string;
  answer: string;
  sections: { heading: string; paragraphs: string[] }[];
  sources: { href: string; label: string }[];
  related: { href: string; label: string }[];
};

const oppCode = "https://www.ordemdospsicologos.pt/ficheiros/documentos/caodigo_deontolaogico_regulamento_nao_898_2024.pdf";
const oppSupervision = "https://www.ordemdospsicologos.pt/ficheiros/documentos/linhas_de_orientaa_aao_supervisaao.pdf";
const actModel = "https://pubmed.ncbi.nlm.nih.gov/23046777/";
const actReview = "https://pubmed.ncbi.nlm.nih.gov/38724128/";

export const localizedPsychologyGuides = [
  {
    "pt-PT": {
      slug: "psicologo-para-adolescentes",
      title: "Psicólogo para adolescentes: o que perguntar antes da primeira consulta?",
      answer: "Ao procurar um psicólogo para adolescentes em Portugal, pergunta se tem experiência com a idade e o motivo da consulta, como envolve a família e o que pode partilhar convosco sobre as sessões.",
      sections: [
        {
          heading: "O que o adolescente pode perguntar",
          paragraphs: [
            "Se a ideia de ir à consulta veio de outra pessoa, podes começar por aí. Experimenta perguntar «Posso falar contigo a sós durante uma parte da consulta?» ou «Em que situações terias de falar com a minha família sobre o que eu disser?»",
            "O Código Deontológico da Ordem dos Psicólogos Portugueses (OPP) indica que o psicólogo deve conversar com o cliente sobre a confidencialidade e os seus limites no início do acompanhamento e voltar ao assunto quando se justificar.",
          ],
        },
        {
          heading: "Como funciona o consentimento em Portugal?",
          paragraphs: [
            "Quando a idade limita a capacidade de decidir por si, o Código da OPP indica que o consentimento é pedido aos pais ou representantes legais. A criança ou o jovem deve participar nesse processo de acordo com a sua maturidade.",
            "Nas intervenções clínicas, o Código indica que se deve obter também o consentimento do jovem a partir dos 16 anos, atendendo à sua maturidade. Aos 16 e 17 anos, as exceções ao consentimento dos pais ou representantes legais são avaliadas caso a caso, de acordo com os objetivos e o contexto da intervenção.",
          ],
        },
        {
          heading: "Perguntas para quem vai marcar",
          paragraphs: [
            "Pergunta quem deve estar presente na primeira consulta, como o adolescente pode participar na definição dos objetivos e como a família receberá informação sobre o acompanhamento. Numa consulta online, combinem também onde pode falar com privacidade.",
          ],
        },
      ],
      sources: [
        { href: `${oppCode}#page=7`, label: "OPP, Código Deontológico, consentimento de crianças e jovens (ponto 1.8)" },
        { href: `${oppCode}#page=8`, label: "OPP, Código Deontológico, confidencialidade (ponto 2.1)" },
      ],
      related: [
        { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia?" },
        { href: "/guias/sigilo-profissional-psicologo", label: "O que digo ao psicólogo fica em sigilo?" },
      ],
    },
    en: {
      slug: "psychologist-for-teenagers-in-portugal",
      title: "What should you ask when looking for a psychologist for a teenager in Portugal?",
      answer: "When looking for a psychologist for a teenager in Portugal, ask about their experience with the age group and the reason for the appointment, how they involve the family, and what they can share with you about sessions.",
      sections: [
        {
          heading: "Questions the teenager can ask",
          paragraphs: [
            "If someone else suggested the appointment, you can start by saying so. Try asking ‘Can I speak to you alone for part of the appointment?’ or ‘When would you need to tell my family about something I say?’",
            "The Portuguese Psychologists’ Association (OPP) Code of Ethics says the psychologist should discuss confidentiality and its limits with the client at the start of care and revisit the subject when appropriate.",
          ],
        },
        {
          heading: "How does consent work in Portugal?",
          paragraphs: [
            "When age limits the ability to make an independent decision, the OPP code says consent is sought from parents or legal representatives. Children and teenagers should take part in the consent process according to their maturity.",
            "For clinical interventions, the code says the teenager’s own consent should also be obtained from age 16, taking their maturity into account. For 16- and 17-year-olds, exceptions to parental or legal representative consent are considered case by case, according to the purpose and context of the intervention.",
          ],
        },
        {
          heading: "Questions to ask when booking",
          paragraphs: [
            "Ask who should attend the first appointment, how the teenager can help set goals, and how the family will receive information about care. For an online appointment, agree on where the teenager can speak in private.",
          ],
        },
      ],
      sources: [
        { href: `${oppCode}#page=7`, label: "OPP Code of Ethics, consent for children and teenagers (section 1.8, Portuguese)" },
        { href: `${oppCode}#page=8`, label: "OPP Code of Ethics, confidentiality (section 2.1, Portuguese)" },
      ],
      related: [
        { href: "/guias/primeira-consulta-de-psicologia", label: "What to expect at a first psychology appointment (Portuguese)" },
        { href: "/guias/sigilo-profissional-psicologo", label: "Confidentiality in psychology appointments (Portuguese)" },
      ],
    },
  },
  {
    "pt-PT": {
      slug: "supervisao-clinica-em-psicologia",
      title: "Como funciona a supervisão clínica em psicologia?",
      answer: "Na supervisão clínica em psicologia, o supervisor e o psicólogo supervisionado trabalham em conjunto para desenvolver competências profissionais. As orientações da OPP descrevem a reflexão sobre a prática e o feedback como parte desse processo.",
      sections: [
        {
          heading: "O que combinar antes de começar",
          paragraphs: [
            "As linhas de orientação da OPP recomendam um acordo que defina os objetivos de aprendizagem, o papel de cada pessoa, como se organizam as sessões e como se avalia o progresso. O acordo também deve definir os limites da confidencialidade.",
            "Se procuras supervisão, leva uma pergunta concreta. Por exemplo, «Como posso avaliar se as perguntas que faço no início da consulta ajudam a pessoa a explicar o que a trouxe cá?» Podes começar por discutir a pergunta sem apresentar qualquer caso.",
          ],
        },
        {
          heading: "O que pode ser partilhado sobre um cliente?",
          paragraphs: [
            "Segundo a orientação 5 da OPP, é preciso informar o cliente de que o trabalho é supervisionado e obter o seu consentimento antes de partilhar informação sobre ele. A orientação prevê ocultar a identidade do cliente ou obter consentimento para a revelar no contexto da supervisão.",
            "Antes da sessão, revê se a tua pergunta exige mesmo falar de um caso. Se for preciso, confirma o que ficou acordado quanto à partilha e verifica se a combinação de pormenores permite identificar a pessoa, mesmo sem o nome.",
          ],
        },
      ],
      sources: [
        { href: `${oppSupervision}#page=5`, label: "OPP, Linhas de Orientação para a Prática de Supervisão, enquadramento" },
        { href: `${oppSupervision}#page=14`, label: "OPP, Linhas de Orientação para a Prática de Supervisão, orientações 5 e 6" },
      ],
      related: [
        { href: "/guias/consentimento-informado-psicologia", label: "O que deve incluir o consentimento informado em psicologia?" },
        { href: "/guias/registos-clinicos-psicologia-online", label: "Como guardar os registos clínicos de psicologia?" },
      ],
    },
    en: {
      slug: "clinical-supervision-in-psychology",
      title: "How does clinical supervision in psychology work in Portugal?",
      answer: "In clinical supervision, a supervisor and a practising psychologist work together to develop professional skills. Guidance from the Portuguese Psychologists’ Association (OPP) describes reflection on practice and feedback as part of that process.",
      sections: [
        {
          heading: "What to agree before starting",
          paragraphs: [
            "The OPP recommends an agreement covering learning goals, each person’s role, how sessions are organised, and how progress will be assessed. The agreement should also set out the limits of confidentiality.",
            "If you are looking for supervision, bring a specific question. For example, ‘How can I tell if my opening questions help the person explain what brought them here?’ You can start by discussing that question without presenting a case.",
          ],
        },
        {
          heading: "What information about a client can be shared?",
          paragraphs: [
            "OPP guideline 5 calls for informing clients that the work is supervised and obtaining their consent before sharing information about them. The guideline calls for withholding the client’s identity or obtaining their consent to disclose it in supervision.",
            "Before the session, consider whether your question requires discussing a case at all. If it does, check what was agreed about sharing and whether the details taken together could identify the person, even without their name.",
          ],
        },
      ],
      sources: [
        { href: `${oppSupervision}#page=5`, label: "OPP supervision guidance, overview (Portuguese)" },
        { href: `${oppSupervision}#page=14`, label: "OPP supervision guidance, guidelines 5 and 6 (Portuguese)" },
      ],
      related: [
        { href: "/guias/consentimento-informado-psicologia", label: "Informed consent in psychology (Portuguese)" },
        { href: "/guias/registos-clinicos-psicologia-online", label: "Keeping clinical psychology records (Portuguese)" },
      ],
    },
  },
  {
    "pt-PT": {
      slug: "terapia-de-aceitacao-e-compromisso",
      title: "O que é a terapia de aceitação e compromisso (ACT)?",
      answer: "A terapia de aceitação e compromisso (ACT) é uma abordagem psicológica que procura desenvolver a flexibilidade psicológica. Nesse modelo, prestas atenção ao que pensas e sentes e escolhes ações guiadas pelo que é importante para ti.",
      sections: [
        {
          heading: "O que significa agir de acordo com os teus valores?",
          paragraphs: [
            "Imagina que queres retomar contacto com um amigo e que te preocupa a possibilidade de ele não responder. Numa sessão, podes explorar o que valorizas nessa amizade e que pequeno passo faria sentido, mesmo que a preocupação continue presente.",
            "Se estás a ponderar esta abordagem, podes perguntar «Como vamos perceber o que é importante para mim?» e «Que mudanças concretas vamos acompanhar nas próximas sessões?»",
          ],
        },
        {
          heading: "O que diz a investigação?",
          paragraphs: [
            "Uma revisão de 2024 reuniu revisões sistemáticas e meta-análises de ensaios aleatorizados sobre ACT. Os autores consideram plausíveis os benefícios em várias áreas, incluindo a depressão e as perturbações de ansiedade, e assinalam que a força da evidência varia conforme a área.",
            "Se estás a escolher um acompanhamento, pergunta ao profissional que experiência tem com o teu motivo de consulta, por que sugere esta abordagem e como poderão decidir em conjunto se faz sentido continuar.",
          ],
        },
      ],
      sources: [
        { href: actModel, label: "Modelo da flexibilidade psicológica, resumo no PubMed" },
        { href: actReview, label: "Levin, Krafft e Twohig, revisão da investigação sobre ACT (2024), PubMed" },
      ],
      related: [
        { href: "/guias/terapia-cognitivo-comportamental", label: "O que é a terapia cognitivo-comportamental?" },
        { href: "/guias/primeira-consulta-de-psicologia", label: "O que esperar da primeira consulta de psicologia?" },
      ],
    },
    en: {
      slug: "acceptance-and-commitment-therapy",
      title: "What is acceptance and commitment therapy (ACT)?",
      answer: "Acceptance and commitment therapy (ACT) is a psychological approach that aims to develop psychological flexibility. In this model, you notice what you think and feel and choose actions guided by what matters to you.",
      sections: [
        {
          heading: "What does acting on your values look like?",
          paragraphs: [
            "Imagine you want to get back in touch with a friend and worry they might not reply. In a session, you might explore what you value about that friendship and what small step would make sense, even while the worry is still there.",
            "If you are considering this approach, you could ask ‘How will we work out what matters to me?’ and ‘What changes can we look for over the next few sessions?’",
          ],
        },
        {
          heading: "What does the research say?",
          paragraphs: [
            "A 2024 review summarised systematic reviews and meta-analyses of randomised trials of ACT. The authors describe plausible benefits in several areas, including depression and anxiety disorders, and note that the strength of the evidence varies by area.",
            "When choosing care, ask about the practitioner’s experience with your reason for seeking help, why they suggest this approach, and how you can decide together whether to continue.",
          ],
        },
      ],
      sources: [
        { href: actModel, label: "The psychological flexibility model, abstract on PubMed" },
        { href: actReview, label: "Levin, Krafft and Twohig, overview of ACT research (2024), PubMed" },
      ],
      related: [
        { href: "/guias/terapia-cognitivo-comportamental", label: "What is cognitive behavioural therapy? (Portuguese)" },
        { href: "/guias/primeira-consulta-de-psicologia", label: "What to expect at a first psychology appointment (Portuguese)" },
      ],
    },
  },
] satisfies Record<"pt-PT" | "en", GuideContent>[];

export function localizedGuideUrls(guide: (typeof localizedPsychologyGuides)[number]) {
  return {
    "pt-PT": `${CANONICAL_URL}/guias/${guide["pt-PT"].slug}`,
    en: `${CANONICAL_URL}/en/guias/${guide.en.slug}`,
  };
}
