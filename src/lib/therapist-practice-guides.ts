const reviewed = "2026-12-23";

const billing = {
  href: "https://info.portaldasfinancas.gov.pt/pt/apoio_ao_contribuinte/Cidadaos/Atividade_profissional/Fatura_e_recibo/Paginas/default.aspx",
  label: "Autoridade Tributária e Aduaneira — Fatura e recibo",
};

const clinicalVat = {
  href: "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/informacoes_vinculativas/despesa/civa/documents/vinculativa_19925.pdf#page=3",
  label: "Autoridade Tributária e Aduaneira — Informação vinculativa 19925, pontos 16 a 18",
};

const invoice = {
  slug: "fatura-consulta-psicologia",
  title: "Como emitir uma fatura de consulta de psicologia?",
  answer: "Se trabalhas por conta própria e faturares a consulta diretamente, abre «Faturas e Recibos» e escolhe «Emitir» no Portal das Finanças. Emite uma fatura-recibo se a consulta e o pagamento ocorrerem no mesmo dia. Se receberes depois, emite uma fatura e, quando receberes, o respetivo recibo.",
  sections: [
    {
      heading: "Quando emitir",
      paragraphs: [
        "Em regra, o prazo para emitir a fatura termina no quinto dia útil após a consulta. Se receberes um adiantamento antes de a fatura ser devida, emite-a na data em que o receberes.",
      ],
    },
    {
      heading: "O que confirmar antes de emitir",
      paragraphs: [
        "Confirma quem presta o serviço e a quem o faturar, sobretudo se trabalhas através de uma clínica. Aplica o enquadramento de IVA do serviço e usa só a informação necessária para identificar a prestação. Guarda os detalhes clínicos no processo da pessoa.",
      ],
    },
  ],
  sources: [
    billing,
    {
      href: "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/civa_rep/Pages/iva36.aspx",
      label: "Código do IVA — Artigo 36.º, prazo de emissão e formalidades",
    },
    {
      href: "https://psicarreiras.ordemdospsicologos.pt/trabalhar-como-psicologo-por-conta-propria-em-portugal-2026/",
      label: "Ordem dos Psicólogos Portugueses — Trabalhar por conta própria, checklist de 2026",
    },
  ],
};

const vat = {
  slug: "isencao-iva-consultas-psicologia",
  title: "As consultas de psicologia estão isentas de IVA?",
  answer: "Sim, quando são cuidados de saúde prestados no âmbito da psicologia clínica por um profissional habilitado. Aplica-se a isenção do n.º 1 do artigo 9.º do Código do IVA.",
  sections: [
    {
      heading: "O que distingue os serviços",
      paragraphs: [
        "A Autoridade Tributária distingue atos de psicologia clínica com finalidade de diagnóstico ou tratamento de serviços como seleção de pessoal, testes psicotécnicos para recrutamento ou ensino. Esses serviços ficam fora desta isenção. Se prestas serviços de vários tipos, confirma o enquadramento de cada um.",
      ],
    },
    {
      heading: "Como indicar a isenção na fatura",
      paragraphs: [
        "Quando a isenção se aplica, emite a fatura sem liquidação de IVA e indica «IVA – Isento art.º 9.º». Confirma com a Autoridade Tributária ou com o teu contabilista o enquadramento dos serviços em que tenhas dúvidas.",
      ],
    },
  ],
  sources: [
    {
      href: "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/civa_rep/Pages/iva9.aspx",
      label: "Código do IVA — Artigo 9.º, isenções nas operações internas",
    },
    clinicalVat,
    billing,
  ],
};

const insurance = {
  slug: "seguro-responsabilidade-civil-psicologo-independente",
  title: "Um psicólogo independente precisa de seguro de responsabilidade civil?",
  answer: "Sim. Se prestas cuidados de saúde como psicólogo por conta própria em Portugal, precisas de seguro que cubra os riscos da tua atividade, nos termos da Base 28, n.º 7, da Lei de Bases da Saúde.",
  sections: [
    {
      heading: "Como pedir o certificado",
      paragraphs: [
        "Se és membro efetivo da Ordem dos Psicólogos Portugueses (OPP), consulta as perguntas frequentes sobre o seguro, confirma as condições de elegibilidade e preenche o formulário de adesão indicado pela Ordem. Após a validação, a seguradora emite o certificado.",
      ],
    },
    {
      heading: "O que verificar na apólice",
      paragraphs: [
        "Confirma se os atos que praticas, a modalidade das consultas e o território onde trabalhas estão abrangidos. Verifica as exclusões e a validade da cobertura. O seguro de acidentes de trabalho tem condições próprias, descritas nas perguntas frequentes do gabinete jurídico da Ordem.",
      ],
    },
  ],
  sources: [
    {
      href: "https://diariodarepublica.pt/dr/detalhe/lei/95-2019-124417108",
      label: "Diário da República — Lei de Bases da Saúde, Lei n.º 95/2019, Base 28, n.º 7",
    },
    {
      href: "https://www.ordemdospsicologos.pt/pt/faq",
      label: "Ordem dos Psicólogos Portugueses — Perguntas frequentes, secção 10",
    },
    {
      href: "https://www.ordemdospsicologos.pt/pt/gabinete_juridico/faqs",
      label: "Gabinete Jurídico da OPP — Seguros obrigatórios para o exercício da profissão",
    },
  ],
};

const practiceGuides = [invoice, vat, insurance];

export const therapistPracticeGuides = practiceGuides.map(guide => ({
  ...guide,
  reviewed,
  audience: "terapeuta",
  therapistInvite: true,
  related: practiceGuides.filter(other => other !== guide).map(({ slug, title }) => ({
    href: `/guias/${slug}`,
    label: title,
  })),
}));
