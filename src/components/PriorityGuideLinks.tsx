const linksByPage: Readonly<Record<string, ReadonlyArray<readonly [string, string]>>> = {
  "terapeutas": [
    ["registos-clinicos-psicologia-online", "Como organizar os registos clínicos de psicologia"],
    ["quais-perguntas-fazer-ao-paciente-na-terapia", "Perguntas para fazer em sessão"],
    ["o-que-escrever-no-diario-entre-sessoes-de-terapia", "O que escrever no diário entre sessões"],
    ["software-para-psicologos", "O que procurar num software ou app para psicólogos"],
    ["tarefas-terapeuticas-entre-sessoes", "Tarefas terapêuticas para casa entre sessões"],
    ["diario-emocional-com-clientes", "Como propor um diário emocional ao cliente"],
    ["registo-de-humor-e-escalas-de-humor", "Registo de humor ou escala de humor"],
  ],
  "registos-clinicos-psicologia-online": [
    ["software-para-psicologos", "O que procurar num software ou app para psicólogos"],
    ["registo-de-humor-e-escalas-de-humor", "Registo de humor ou escala de humor"],
  ],
  "terapia-cognitivo-comportamental": [
    ["tarefas-terapeuticas-entre-sessoes", "Tarefas terapêuticas para casa entre sessões"],
  ],
  "diario-entre-sessoes-de-terapia": [
    ["o-que-escrever-no-diario-entre-sessoes-de-terapia", "Ideias para escrever no diário entre sessões"],
    ["frequencia-consultas-psicologia", "Com que frequência marcar consultas de psicologia"],
    ["terapia-cognitivo-comportamental", "Como funciona a terapia cognitivo-comportamental"],
  ],
  "journaling-between-therapy-sessions": [
    ["o-que-escrever-no-diario-entre-sessoes-de-terapia", "What to write between therapy sessions"],
    ["frequencia-consultas-psicologia", "How often to schedule therapy sessions"],
    ["terapia-cognitivo-comportamental", "How cognitive behavioural therapy works"],
  ],
  "confirmar-inscricao-psicologo-ordem": [
    ["consulta-de-psicologia-online", "O que verificar antes de uma consulta de psicologia online"],
    ["psicologo-com-adse", "Como procurar um psicólogo com ADSE"],
    ["quando-mudar-de-psicologo", "Quando ponderar mudar de psicólogo"],
  ],
  "como-marcar-consulta-de-psicologia-pelo-sns": [
    ["psicologo-com-adse", "Como funciona a ADSE nas consultas de psicologia"],
    ["quanto-tempo-dura-consulta-de-psicologia", "Quanto tempo reservar para uma consulta de psicologia"],
    ["consulta-de-psicologia-online", "Como marcar uma consulta de psicologia online"],
    ["frequencia-consultas-psicologia", "Como combinar a frequência das consultas"],
  ],
  "diario-do-sono": [
    ["primeira-consulta-de-psicologia", "O que levar à primeira consulta de psicologia"],
    ["o-que-escrever-no-diario-entre-sessoes-de-terapia", "O que registar entre sessões de terapia"],
    ["terapia-cognitivo-comportamental", "O que esperar da terapia cognitivo-comportamental"],
  ],
};

export function PriorityGuideLinks({ page }: { page: string }) {
  const links = linksByPage[page];
  if (!links) return null;

  const english = page === "journaling-between-therapy-sessions";
  return (
    <section id="priority-guide-links" aria-labelledby="priority-guide-links-title" className="space-y-3">
      <h2 id="priority-guide-links-title" className="font-serif text-2xl">
        {english ? "Related guides in Portuguese" : "Guias para continuar a leitura"}
      </h2>
      <ul className="space-y-2">
        {links.map(([slug, label]) => (
          <li key={slug}>
            <a href={"/guias/" + slug} hrefLang="pt-PT" className="text-accent-strong underline">{label}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
