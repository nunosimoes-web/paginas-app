import fs from "node:fs";

const cities = JSON.parse(
  fs.readFileSync(new URL("./municipios.json", import.meta.url)),
);
const checked = "2026-12-19";
const national = "feriados-nacionais-2027";
const names = {
  [national]: "Feriados 2027",
  "pontes-2027": "Pontes 2027",
  "feriados-municipais-2027": "Feriados municipais 2027",
  "feriados-2028": "Feriados 2028",
  "carnaval-2027": "Carnaval 2027",
};
export function related(current) {
  return (
    '<nav aria-label="Calendários de feriados">' +
    Object.entries(names)
      .filter(([id]) => id !== current)
      .map(([id, label]) => `<a href="/${id}/">${label}</a>`)
      .join(" · ") +
    "</nav>"
  );
}
const day = (d) => new Date(d).getUTCDay();
const add = (d, n) =>
  new Date(Date.parse(d) + 86400000 * n).toISOString().slice(0, 10);
const fmt = (d) =>
  new Date(d).toLocaleDateString("pt-PT", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
const weekday = (d) =>
  new Date(d).toLocaleDateString("pt-PT", { weekday: "long", timeZone: "UTC" });

// Gregorian computus (Meeus/Jones/Butcher).
function easter(y) {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100;
  const f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1))
    .toISOString()
    .slice(0, 10);
}
export function holidays(y) {
  const p = easter(y);
  return [
    [y + "-01-01", "Ano Novo"],
    [add(p, -2), "Sexta-feira Santa"],
    [p, "Domingo de Páscoa"],
    [y + "-04-25", "Dia da Liberdade"],
    [y + "-05-01", "Dia do Trabalhador"],
    [add(p, 60), "Corpo de Deus"],
    [y + "-06-10", "Dia de Portugal"],
    [y + "-08-15", "Assunção de Nossa Senhora"],
    [y + "-10-05", "Implantação da República"],
    [y + "-11-01", "Todos os Santos"],
    [y + "-12-01", "Restauração da Independência"],
    [y + "-12-08", "Imaculada Conceição"],
    [y + "-12-25", "Natal"],
  ].sort(([a], [b]) => a.localeCompare(b));
}
const dates = holidays(2027);
const free = new Set(dates.map(([d]) => d));
const work = (d) => day(d) % 6 !== 0 && !free.has(d);
export function best(n) {
  let result = { length: 0 };
  for (let start = "2027-01-01"; start < "2028"; start = add(start, 1)) {
    const leave = [];
    for (let d = start, i = 1; d < "2028"; d = add(d, 1), i++) {
      if (work(d)) leave.push(d);
      if (leave.length > n) break;
      if (i > result.length)
        result = { length: i, start, end: d, leave: [...leave] };
    }
  }
  return result;
}
const options = {
  1: [[]],
  2: [[-1]],
  3: [
    [-2, -1],
    [1, 2],
  ],
  4: [[1]],
  5: [[]],
};
const bridges = dates.flatMap(([d, name]) =>
  (options[day(d)] || []).map((offsets) => [
    d,
    name,
    offsets.map((n) => add(d, n)),
  ]),
);
const style = `<style>
.cal{width:100%;border-collapse:collapse;font-size:1rem;text-align:left;margin:1em 0 2em}
.cal td,.cal th{padding:.75em;border-bottom:1px solid #ccd1d5;vertical-align:top}
.cal thead{background:#172438;color:white}.cal tr:target,.cal tbody tr:nth-child(even):target{background:#ffe5a7}
.cal tbody tr:nth-child(even){background:#f5f6f7}.cal tr[hidden]{display:none}
#municipio{display:block;width:100%;max-width:32rem;padding:.7em;font:inherit;border:1px solid;border-radius:6px}
@media(max-width:600px){.cal{font-size:.875rem;table-layout:fixed}.cal th,.cal td{padding:.5em .25em;hyphens:auto}}
</style>`;
const tr = (cells, id = "") =>
  `<tr${id ? ' id="' + id + '"' : ""}><th scope="row">${cells[0]}</th>${cells
    .slice(1)
    .map((x) => "<td>" + x + "</td>")
    .join("")}</tr>`;
const table = (cols, rows) =>
  `<table class="cal"><thead><tr>${cols.map((x) => '<th scope="col">' + x + "</th>").join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`;
const law =
  '<a href="https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2009-34546475">Código do Trabalho, artigos 234.º, 235.º, 241.º e 242.º</a>';
const optional =
  "O artigo 235.º prevê que a terça-feira de Carnaval e o feriado municipal possam ser observados «mediante instrumento de regulamentação colectiva de trabalho ou contrato de trabalho».";
const tolerance =
  "Tolerância de ponto em 2027 na Administração Pública — a publicar, se for concedida. Confirme os serviços abrangidos no despacho do Governo.";
const leaveText = (ds) => ds.map(fmt).join(" e ") || "Nenhum";

export function calendars({ layout, write, urls, modified, esc, all }) {
  if (
    dates.map(([d]) => d).join() !==
    all.find((p) => p.id === national).datas.join()
  )
    throw Error("Feriados divergentes");
  modified.set("/" + national + "/", checked);
  function page(id, title, q, a, body) {
    const canonical = "/" + id + "/";
    if (urls.includes(canonical)) throw Error("Calendário duplicado");
    urls.push(canonical);
    modified.set(canonical, checked);
    write(
      id + "/index.html",
      layout({
        canonical,
        title: title + " | datalimite.pt",
        description: a,
        updated: checked,
        jsonld: [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              {
                "@type": "Question",
                name: q,
                acceptedAnswer: { "@type": "Answer", text: a },
              },
            ],
          },
        ],
        body: `${style}<p class="crumbs"><a href="/">Início</a> › ${names[id]}</p><article><h1>${title}</h1>
      <h2>${q}</h2><p class="answer">${a}</p>${body}
      <h2>Fontes e verificação</h2><p>Fontes consultadas em 19 de dezembro de 2026. ${law}.</p></article>${related(id)}`,
      }),
    );
  }
  page(
    "pontes-2027",
    "Pontes 2027 e fins de semana prolongados em Portugal",
    "Quando basta tirar um dia de férias?",
    "Tire 28 de maio, 11 de junho ou 4 de outubro de 2027 para descansar quatro dias seguidos. Em dezembro, dois dias de férias podem render cinco de descanso.",
    `<p>Para quem trabalha de segunda a sexta-feira e descansa ao sábado e domingo. Há três fins de semana de três dias sem gastar férias. Em cada quarta-feira, escolha um dos lados da semana.</p>
    ${table(
      ["Data", "Feriado", "Dias a tirar", "Dias seguidos"],
      bridges.map(([d, name, ds]) =>
        tr([fmt(d) + "<br>" + weekday(d), name, leaveText(ds), 3 + ds.length]),
      ),
    )}
    <p><a download href="/pontes-2027/feriados-e-pontes.ics">Descarregar os 13 feriados e as sugestões de pontes (.ics)</a></p>
    <h2>Qual é o melhor plano de férias?</h2><p>Calculámos o maior intervalo contínuo dentro de 2027 para cada orçamento de férias. Contámos apenas fins de semana e feriados nacionais. Em caso de empate, mostramos a primeira opção.</p>
    ${table(
      ["Dias de férias", "Período de descanso", "Dias seguidos"],
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 22].map((n) => {
        const b = best(n);
        return tr([n, fmt(b.start) + " a " + fmt(b.end), b.length]);
      }),
    )}
    <p>As pontes não são automáticas. Combine as férias com a entidade empregadora. O encerramento para férias por decisão do empregador está sujeito às condições do artigo 242.º. Esta simulação não é aconselhamento jurídico.</p><p>${tolerance}</p>`,
  );
  page(
    "feriados-2028",
    "Feriados 2028 em Portugal",
    "Quando são os feriados nacionais de 2028?",
    "Em 2028 há 13 feriados nacionais. A Sexta-feira Santa é a 14 de abril, a Páscoa a 16 de abril e o Corpo de Deus a 15 de junho.",
    `<p>Calendário calculado segundo o <a href="https://diariodarepublica.pt/dr/detalhe/lei/8-2016-74007209">artigo 234.º, na redação da Lei n.º 8/2016</a>. A lei inclui «Sexta-Feira Santa, de Domingo de Páscoa». Calculámos a Páscoa pelo calendário gregoriano e contámos dois dias para trás e 60 para a frente. A Sexta-feira Santa pode ser observada noutro dia de significado local no período da Páscoa.</p>
    ${table(
      ["Data", "Dia da semana", "Feriado"],
      holidays(2028).map(([d, name]) => tr([fmt(d), weekday(d), name])),
    )}`,
  );
  page(
    "carnaval-2027",
    "Carnaval 2027 em Portugal",
    "A terça-feira de Carnaval é feriado obrigatório?",
    "Não. O Carnaval de 2027 é na terça-feira, 9 de fevereiro. Confirme se tem direito a folga antes de marcar a segunda-feira, 8 de fevereiro.",
    `<p>${optional}</p><p>Se tiver folga na terça-feira e férias aprovadas na segunda, pode descansar de 6 a 9 de fevereiro.</p>
    <h2>Há tolerância de ponto?</h2><p>É habitual haver um despacho, como em <a href="https://diariodarepublica.pt/dr/detalhe/despacho/1853-2026-1049253850">2026</a>. ${tolerance}</p>
    <p>Para planear as férias em família, consulte a <a href="/interrupcao-carnaval-2027/">interrupção escolar do Carnaval</a>.</p>`,
  );
  if (new Set(cities.map((c) => c.id)).size !== 308 || cities.length !== 308)
    throw Error("Municípios em falta");
  page(
    "feriados-municipais-2027",
    "Feriados municipais 2027 nos 308 concelhos",
    "Quando são os feriados de Lisboa e do Porto?",
    "Em 2027, o feriado municipal de Lisboa é no domingo, 13 de junho. No Porto é na quinta-feira, 24 de junho. Pesquise a data e a fonte por concelho.",
    `<p><a href="#lisboa">Lisboa · Santo António</a> · <a href="#porto">Porto · São João</a></p>
    <p>${optional}</p><p>Datas calculadas para 2027. As linhas da DGAL usam o quadro 23.1 de <em>Administração Local em Números 2005</em> e podem ter mudado. Confirme junto da câmara antes de marcar férias. Quando há informação mais recente, indicamos a fonte na linha.</p>
    <label for="municipio">Pesquisar por concelho</label><input id="municipio" type="search" placeholder="Ex. Viana do Castelo"><p role="status" id="total">308 concelhos</p>
    ${table(
      ["Concelho", "Data", "Fonte oficial"],
      cities
        .sort((a, b) => a.titulo.localeCompare(b.titulo, "pt"))
        .map((c) => {
          const url = new URL(c.fonte_url);
          if (
            url.protocol !== "https:" ||
            !c.citacao ||
            c.verificado !== checked ||
            !c.data_fim.startsWith("2027-") ||
            add(c.data_fim, 0) !== c.data_fim
          )
            throw Error(c.id);
          const label = url.hostname.includes("dgal")
            ? "DGAL · 2005"
            : url.hostname.startsWith("irn")
              ? "IRN"
              : url.hostname.includes("madeira")
                ? "Madeira"
                : "gov.pt";
          return tr(
            [
              esc(c.titulo),
              fmt(c.data_fim) + "<br>" + weekday(c.data_fim),
              `<a href="${esc(c.fonte_url)}" aria-label="${label} — ${esc(c.titulo)}">${label}</a>`,
            ],
            ["Lisboa", "Porto"].includes(c.titulo)
              ? c.titulo.toLowerCase()
              : "",
          );
        }),
    )}
    <script>
    const field=document.querySelector('#municipio'), rows=[...document.querySelectorAll('.cal tbody tr')];
    const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/-/g,' ').trim();
    function filterCities(){
      let n=0;
      for(const row of rows){row.hidden=!clean(row.cells[0].textContent).includes(clean(field.value));if(!row.hidden)n++}
      document.querySelector('#total').textContent=n===1?'1 concelho':n+' concelhos';
    }
    field.addEventListener('input',filterCities);
    document.querySelectorAll('a[href^="#lisboa"],a[href^="#porto"]').forEach(a=>a.onclick=()=>{field.value='';filterCities()});
    </script>`,
  );
  const events = [
    ...dates,
    ...bridges.flatMap(([, name, ds]) =>
      ds.map((d) => [d, "Ponte possível · " + name]),
    ),
  ];
  const stamp = (d) => d.replaceAll("-", "");
  write(
    "pontes-2027/feriados-e-pontes.ics",
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//datalimite.pt//Feriados//PT",
      ...events.flatMap(([d, name]) => [
        "BEGIN:VEVENT",
        "UID:ponte-" + d + "@datalimite.pt",
        "DTSTAMP:20261219T000000Z",
        "DTSTART;VALUE=DATE:" + stamp(d),
        "DTEND;VALUE=DATE:" + stamp(add(d, 1)),
        "SUMMARY:" + name,
        "TRANSP:TRANSPARENT",
        "END:VEVENT",
      ]),
      "END:VCALENDAR",
      "",
    ].join("\r\n"),
  );
}
