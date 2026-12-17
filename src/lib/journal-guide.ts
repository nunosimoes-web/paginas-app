import { CANONICAL_URL } from "./site";

export const journal = {
  "pt-PT": {
    slug: "diario-entre-sessoes-de-terapia",
    title: "Como propor um diário entre sessões de terapia?",
    answer: "Convide a pessoa a escolher um momento da semana, escrever duas ou três linhas e decidir o que quer trazer à próxima sessão.",
    invitation: "Um convite sem obrigação",
    prompt: "«Se lhe apetecer, anote um momento que gostaria de compreender melhor. Podemos falar dele na próxima sessão, mesmo que prefira guardar o texto para si.»",
    example: "Uma entrada de quarta-feira",
    note: "«O meu irmão pediu-me para ficar com os miúdos no sábado. Disse logo que sim. Só quando desliguei é que me lembrei de que tinha combinado ir caminhar com uma amiga.»",
    followUp: "Na sessão seguinte",
    question: "«O que lhe passou pela cabeça naquele instante, antes de dizer que sim?»",
    privacy: "Combine de antemão como vão usar o diário. A pessoa pode ler uma frase em voz alta, contar o episódio por palavras suas ou deixar a entrada privada.",
    start: "Começar grátis", plus: "Conhecer o Mindwink Plus",
  },
  en: {
    slug: "journaling-between-therapy-sessions",
    title: "How do you introduce journaling between therapy sessions?",
    answer: "Invite your client to pick one moment from the week, write two or three lines about it and decide what to bring to the next session.",
    invitation: "A low-pressure invitation",
    prompt: "“If you’d like to, jot down a moment you want to understand better. We can talk about it next time even if you’d prefer to keep the writing to yourself.”",
    example: "A Wednesday entry",
    note: "“My brother asked me to look after the kids on Saturday. I said yes straight away. It wasn’t until I hung up that I remembered I’d promised a friend we’d go for a walk.”",
    followUp: "At the next session",
    question: "“What went through your mind in that moment just before you said yes?”",
    privacy: "Agree in advance on how you’ll use the journal. Your client can read one line aloud, tell the story in their own words or keep the entry private.",
    start: "Start for free", plus: "Explore Mindwink Plus",
  },
};
export const journalUrls = {
  "pt-PT": CANONICAL_URL + "/guias/" + journal["pt-PT"].slug,
  en: CANONICAL_URL + "/en/guias/" + journal.en.slug,
};
