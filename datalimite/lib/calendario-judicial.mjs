// datalimite.pt: calendário das datas que fecham os tribunais. JavaScript puro, sem dependências,
// partilhado pelo build (Node) e pela ferramenta /contar-prazo-judicial/ (browser).
//
// FONTE ÚNICA: as datas do ano são calculadas aqui, a partir da regra da lei, e mais nenhum ficheiro
// as repete. feriados.mjs (páginas de feriados) importa daqui; a ferramenta importa daqui; os feriados
// municipais vêm de municipios.json e as férias judiciais publicadas vêm de data/outros.json, ambos
// confrontados com estas regras no build e nos testes (tests/datalimite-prazo-judicial.test.ts).

const DIA = 86400000;
export const iso = (d) => d.toISOString().slice(0, 10);
export const parse = (s) => new Date(s + "T00:00:00Z");
export const somar = (s, n) => iso(new Date(parse(s).getTime() + n * DIA));
export const diaSemana = (s) => parse(s).getUTCDay(); // 0 = domingo, 6 = sábado
export const diasEntre = (a, b) => Math.round((parse(b) - parse(a)) / DIA);
export const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
export const dataValida = (s) => typeof s === "string" && ISO_RE.test(s) && iso(parse(s)) === s;

// Soma meses civis (CC art. 279.º, al. c): o prazo termina no dia correspondente, ou no último dia do mês.
export function somarMeses(s, n) {
  const [y, m, d] = s.split("-").map(Number);
  const alvo = new Date(Date.UTC(y, m - 1 + n, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  return iso(new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth(), Math.min(d, ultimo))));
}

// Páscoa, calendário gregoriano (Meeus/Jones/Butcher).
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return iso(new Date(Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1)));
}

// Feriados nacionais obrigatórios (Código do Trabalho, art. 234.º; em vigor na forma atual desde 2016).
export function holidays(y) {
  const p = easter(y);
  return [
    [y + "-01-01", "Ano Novo"],
    [somar(p, -2), "Sexta-feira Santa"],
    [p, "Domingo de Páscoa"],
    [y + "-04-25", "Dia da Liberdade"],
    [y + "-05-01", "Dia do Trabalhador"],
    [somar(p, 60), "Corpo de Deus"],
    [y + "-06-10", "Dia de Portugal"],
    [y + "-08-15", "Assunção de Nossa Senhora"],
    [y + "-10-05", "Implantação da República"],
    [y + "-11-01", "Todos os Santos"],
    [y + "-12-01", "Restauração da Independência"],
    [y + "-12-08", "Imaculada Conceição"],
    [y + "-12-25", "Natal"],
  ].sort(([a], [b]) => a.localeCompare(b));
}

// Fontes dos feriados regionais (texto lido nos diplomas, 22/12/2026; ver resultado.md).
export const FONTES_REGIONAIS = {
  acores: {
    nome: "DLR n.º 19/2006/A, art. 6.º: Segunda-Feira do Espírito Santo, Dia da Região",
    url: "https://diariodarepublica.pt/dr/detalhe/decreto-legislativo-regional/19-2006-353535",
  },
  madeira: {
    nome: "DLR n.º 3/2004/M, art. 7.º (1 de julho e 26 de dezembro) e DLR n.º 17/2024/M, art. 1.º (2 de abril)",
    url: "https://www.madeira.gov.pt//Portals/25/Documentos/Legislacao/DLR_3_2004_M.pdf",
  },
};

// Feriados regionais por região. Açores: segunda-feira a seguir ao Domingo de Pentecostes (Páscoa + 50 dias).
// Madeira: 1 de julho, 26 de dezembro e, desde o DLR 17/2024/M (em vigor a 17/12/2024), 2 de abril.
export function feriadosRegionais(regiao, y) {
  if (regiao === "acores") return [[somar(easter(y), 50), "Dia da Região Autónoma dos Açores (Segunda-Feira do Espírito Santo)"]];
  if (regiao === "madeira") {
    return [
      ...(y >= 2025 ? [[y + "-04-02", "Dia da Autonomia da Madeira"]] : []),
      [y + "-07-01", "Dia da Região Autónoma da Madeira e das Comunidades Madeirenses"],
      [y + "-12-26", "Primeira Oitava (feriado regional da Madeira)"],
    ];
  }
  return [];
}

// LOSJ, art. 28.º: «As férias judiciais decorrem de 22 de dezembro a 3 de janeiro, do domingo de Ramos
// à segunda-feira de Páscoa e de 16 de julho a 31 de agosto.»
export function feriasJudiciais(y) {
  const p = easter(y);
  return [
    { inicio: y + "-01-01", fim: y + "-01-03", nome: "férias judiciais do Natal (até 3 de janeiro)" },
    { inicio: somar(p, -7), fim: somar(p, 1), nome: "férias judiciais da Páscoa (do domingo de Ramos à segunda-feira de Páscoa)" },
    { inicio: y + "-07-16", fim: y + "-08-31", nome: "férias judiciais de verão" },
    { inicio: y + "-12-22", fim: y + "-12-31", nome: "férias judiciais do Natal (desde 22 de dezembro)" },
  ];
}
export function emFerias(data) {
  const y = +data.slice(0, 4);
  return feriasJudiciais(y).find((p) => data >= p.inicio && data <= p.fim) || null;
}
