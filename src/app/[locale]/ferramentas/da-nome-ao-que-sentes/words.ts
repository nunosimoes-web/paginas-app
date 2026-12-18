import type { Locale } from "@/i18n/routing";

export type Word = [name: string, mild: string, moderate: string, strong: string];
type Quadrant = { energy: "high" | "low"; pleasant: boolean; words: Word[] };
type Vocabulary = [Word[], Word[], Word[], Word[]];

export function quadrants(locale: Locale): Quadrant[] {
  const [hp, hu, lp, lu] = locale === "en" ? english : portuguese;
  return [
    { energy: "high", pleasant: true, words: hp },
    { energy: "high", pleasant: false, words: hu },
    { energy: "low", pleasant: true, words: lp },
    { energy: "low", pleasant: false, words: lu },
  ];
}

// Each row holds the word and one private reflection per intensity, in order.
const portuguese: Vocabulary = [
  [
    ["Alegria", "Que pormenor te fez sorrir?", "Se pudesses guardar um instante de hoje, qual seria?", "A quem te apetece contar esta alegria?"],
    ["Entusiasmo", "Que ideia te fez levantar os olhos?", "O que te apetece experimentar primeiro?", "Há tanta coisa a chamar por ti. Por onde gostarias de começar?"],
    ["Euforia", "Quando reparaste que o dia parecia mais leve?", "Que som teria esta vontade de celebrar?", "Podes saborear este momento e deixar as decisões para depois."],
    ["Animação", "O que deu outro ritmo ao teu dia?", "Que música acompanha este momento?", "Se houvesse espaço para dançar, como te mexias?"],
    ["Admiração", "O que te fez olhar duas vezes?", "Que detalhe gostavas de mostrar a alguém?", "Podes ficar a olhar sem ter de encontrar palavras."],
    ["Inspiração", "Que ideia acabou de chegar?", "Que frase escreverias numa folha em branco?", "De todas essas ideias, qual queres guardar para amanhã?"],
  ],
  [
    ["Raiva", "Que coisa pequena te pareceu injusta?", "O que gostavas que a outra pessoa percebesse?", "Podes dar um passo atrás antes de escolher o que dizer."],
    ["Medo", "Que dúvida apareceu agora?", "O que te daria um pouco mais de segurança?", "Com quem gostarias de estar neste momento?"],
    ["Frustração", "O que esperavas que fosse diferente?", "Em que ponto é que as coisas ficaram difíceis?", "Podes pousar esta tarefa por uns minutos."],
    ["Irritação", "Que pequena coisa te está a incomodar?", "O que te apetecia pedir com mais clareza?", "Entre o que ouviste e a tua resposta, cabe uma pausa."],
    ["Inquietação", "O que te está a tirar a atenção?", "Há alguma pergunta a que voltas sem dar por isso?", "De tudo o que te ocupa, o que pode esperar?"],
    ["Alarme", "O que te pôs de sobreaviso?", "O que reparaste primeiro à tua volta?", "Que apoio te faria falta aqui e agora?"],
  ],
  [
    ["Calma", "Onde encontras um pouco de silêncio?", "Que parte do dia gostavas de viver a este ritmo?", "Podes ficar aqui mais um pouco, sem preencher o silêncio."],
    ["Serenidade", "Que ruído ficou mais longe?", "O que consegues ouvir quando abrandas?", "Como é estar aqui sem pressa de chegar a outro lado?"],
    ["Alívio", "O que ficou um pouco mais leve?", "Que preocupação já podes pousar?", "Quanto espaço ficou depois desse suspiro?"],
    ["Contentamento", "Que coisa simples te soube bem?", "Neste instante, o que já te chega?", "Se o dia acabasse aqui, que imagem levavas contigo?"],
    ["Ternura", "Que gesto te tocou de mansinho?", "Que palavras doces te apetece dizer?", "E se guardasses um pouco desse carinho para ti?"],
    ["Aconchego", "Que pequeno conforto encontraste hoje?", "Que lugar tem esta mesma sensação?", "Se pudesses prolongar este abraço, quanto tempo ficavas?"],
  ],
  [
    ["Tristeza", "De que sentiste falta hoje?", "Que parte do dia te custou mais?", "Podes pedir a alguém que fique contigo, mesmo em silêncio."],
    ["Desânimo", "O que hoje te pede mais esforço?", "Que tarefa gostavas de dividir com alguém?", "Por agora, qual é o passo mais pequeno que te parece possível?"],
    ["Desilusão", "O que tinhas imaginado para este momento?", "Que esperança ficou pelo caminho?", "Podes dar tempo à tristeza antes de fazer novos planos."],
    ["Solidão", "De que conversa tens saudades?", "Que voz te apetecia ouvir agora?", "A quem poderias dizer só «faz-me falta companhia»?"],
    ["Vazio", "Quando deste por este espaço em branco?", "Há alguma coisa de que sintas falta, mesmo sem saber o nome?", "Não tens de encher este espaço todo hoje."],
    ["Tédio", "O que se repetiu hoje?", "Que pequena mudança te despertaria a curiosidade?", "Se esta hora fosse só tua, o que farias com ela?"],
  ],
];

const english: Vocabulary = [
  [
    ["Joy", "What little detail made you smile?", "If you could keep one moment from today, which would it be?", "Who would you like to share this joy with?"],
    ["Enthusiasm", "What idea made you look up?", "What would you like to try first?", "So many things are calling to you. Where would you like to start?"],
    ["Elation", "When did you notice the day felt lighter?", "What would this urge to celebrate sound like?", "You can savour this moment and leave decisions for later."],
    ["Excitement", "What changed the pace of your day?", "What music goes with this moment?", "If you had room to dance, how would you move?"],
    ["Awe", "What made you look twice?", "Which detail would you like to show someone?", "You can keep looking without having to find the words."],
    ["Inspiration", "What idea just came to you?", "What sentence would you write on a blank page?", "Of all those ideas, which one will you keep for tomorrow?"],
  ],
  [
    ["Anger", "What small thing felt unfair?", "What would you like the other person to understand?", "You can step back before choosing what to say."],
    ["Fear", "What doubt just came up?", "What would help you feel a little safer?", "Who would you like beside you right now?"],
    ["Frustration", "What did you hope would go differently?", "Where did things get difficult?", "You can put this task down for a few minutes."],
    ["Irritation", "What little thing is bothering you?", "What would you like to ask for more clearly?", "There’s room for a pause between what you heard and your reply."],
    ["Unease", "What keeps pulling your attention away?", "Is there a question you keep coming back to?", "Of all the things on your mind, what can wait?"],
    ["Alarm", "What put you on alert?", "What did you notice first around you?", "What support would help you here and now?"],
  ],
  [
    ["Calm", "Where can you find a little quiet?", "Which part of the day would you like to spend at this pace?", "You can stay a little longer without filling the silence."],
    ["Serenity", "What noise has faded into the distance?", "What can you hear when you slow down?", "What’s it like to be here with no rush to get anywhere else?"],
    ["Relief", "What feels a little lighter?", "Which worry can you set down now?", "How much room did that sigh leave behind?"],
    ["Contentment", "What simple thing felt good today?", "What feels like enough right now?", "If the day ended here, what image would you take with you?"],
    ["Tenderness", "What small gesture touched you?", "What gentle words would you like to say?", "Could you keep a little of that kindness for yourself?"],
    ["Comfort", "What small comfort did you find today?", "What place feels like this?", "If you could hold this hug a little longer, how long would you stay?"],
  ],
  [
    ["Sadness", "What did you miss today?", "Which part of the day was hardest?", "You can ask someone to sit with you, even in silence."],
    ["Discouragement", "What takes more effort today?", "Which task would you like to share with someone?", "For now, what’s the smallest step that feels possible?"],
    ["Disappointment", "How had you imagined this moment?", "What hope slipped away?", "You can give sadness some time before making new plans."],
    ["Loneliness", "What kind of conversation do you miss?", "Whose voice would you like to hear right now?", "Who could you tell, “I could use some company”?"],
    ["Emptiness", "When did you notice this blank space?", "Is there something you miss, even if you can’t name it?", "You don’t have to fill this whole space today."],
    ["Boredom", "What kept repeating today?", "What small change might spark your curiosity?", "If this hour were yours alone, how would you spend it?"],
  ],
];
