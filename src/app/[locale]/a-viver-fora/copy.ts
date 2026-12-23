// Texto da página para portugueses a viver fora (PT-PT; sem versão em inglês).
// Regras: bem-estar, nunca tratamento; sem testemunhos nem números inventados;
// preços não vivem aqui: vêm das mesmas mensagens da página de preços.

export const SITE_PATH = "/a-viver-fora";
/** Data em que os contactos de ajuda abaixo foram confirmados nas fontes oficiais. */
export const HELP_CHECKED = "23/12/2026";

export const copy = {
  metaTitle: "Mindwink para quem vive fora de Portugal",
  metaDescription:
    "Uma peça curta por dia, em português de Portugal, e um diário privado. Uma ferramenta de bem-estar para quem vive fora. Não é terapia nem substitui um psicólogo.",
  kicker: "Para quem vive fora de Portugal",
  title: "Um momento por dia para ti, em português de Portugal.",
  intro:
    "O Mindwink é uma ferramenta de bem-estar: uma peça curta por dia, um diário privado e um registo de humor. Para quem vive fora e pensa em português.",
  cta: "Começar grátis",
  ctaNote: "Grátis, sem cartão. Só precisas de um email e de uma palavra-passe.",
  forWhoTitle: "Para quem é",
  forWho: [
    "Vives em França, na Suíça, no Luxemburgo, no Reino Unido ou noutro país, e pensas em português.",
    "Queres um hábito pequeno de pausa e de escrita, em menos de um minuto por dia.",
    "Preferes um diário privado onde podes escrever na tua língua, sem que ninguém o leia.",
  ],
  whatTitle: "O que é o Mindwink",
  what: [
    "Uma peça por dia, na app e no email: uma metáfora, uma pergunta ou um exercício curto.",
    "Um diário privado e um registo de humor.",
    "Nove temas à escolha e a hora a que queres receber a peça. A hora conta pelo relógio de Lisboa: se vives noutro fuso horário, escolhe a hora de Lisboa que corresponde à tua hora local.",
  ],
  notTitle: "O que o Mindwink não é",
  not: [
    "Não é terapia, não é um psicólogo e não faz diagnósticos.",
    "Não substitui acompanhamento psicológico, psiquiátrico ou médico.",
    "Não é um serviço de urgência: ninguém lê o que escreves em tempo real.",
    "Se procuras acompanhamento psicológico, o Mindwink não o oferece nem indica profissionais: fala com o teu médico de família ou com um profissional de saúde do país onde vives.",
  ],
  helpTitle: "Se precisares de ajuda agora",
  helpIntro:
    "Estes contactos são de serviços oficiais ou públicos de cada país, não do Mindwink. Em perigo imediato, liga para o número de emergência local.",
  helpChecked: `Confirmado nas páginas indicadas a ${HELP_CHECKED}.`,
  help: [
    {
      country: "Portugal",
      lines: [
        { text: "SNS 24, aconselhamento psicológico (24 h por dia, 7 dias por semana): 808 24 24 24, opção 4.", tel: "808242424" },
        { text: "Emergência: 112.", tel: "112" },
      ],
      source: { label: "SNS 24", url: "https://www.sns24.gov.pt/pt/servico/aconselhamento-psicologico-no-sns-24/" },
    },
    {
      country: "França",
      lines: [{ text: "3114, número nacional de prevenção do suicídio (24 h por dia, 7 dias por semana, gratuito).", tel: "3114" }],
      source: { label: "3114.fr", url: "https://3114.fr/" },
    },
    {
      country: "Suíça",
      lines: [
        { text: "143, A Mão Amiga (Die Dargebotene Hand), por telefone, chat ou email.", tel: "143" },
        { text: "Apoio em inglês: 0800 143 000, das 18 h às 23 h.", tel: "0800143000" },
      ],
      source: { label: "143.ch", url: "https://www.143.ch/" },
    },
    {
      country: "Luxemburgo",
      lines: [{ text: "Emergência: 112.", tel: "112" }],
      source: { label: "112.public.lu", url: "https://112.public.lu/fr.html" },
    },
    {
      country: "Reino Unido",
      lines: [
        { text: "Samaritans, apoio por telefone a qualquer hora, gratuito: 116 123.", tel: "116123" },
        { text: "Ajuda urgente em saúde mental: NHS 111 (escolhe a opção de saúde mental).", tel: "111" },
        { text: "Risco de vida: 999.", tel: "999" },
      ],
      source: { label: "NHS", url: "https://www.nhs.uk/nhs-services/mental-health-services/where-to-get-urgent-help-for-mental-health/" },
      source2: { label: "Samaritans", url: "https://www.samaritans.org/how-we-can-help/contact-samaritan/" },
    },
  ],
  priceTitle: "Preços",
  priceFree: "Grátis, para sempre: a peça diária, o diário, o registo de humor, os nove temas e o mapa do corpo.",
  priceLinkLabel: "Ver todos os preços e o que inclui cada plano",
  startTitle: "Começa quando quiseres",
  startBody: "Cria a conta grátis e recebe a primeira peça. Podes pedir a eliminação dos teus dados a qualquer momento.",
} as const;
