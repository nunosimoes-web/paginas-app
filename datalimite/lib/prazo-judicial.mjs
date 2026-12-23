// datalimite.pt: contagem de prazos processuais em processo civil. JavaScript puro, sem dependências.
// Usada pela ferramenta /contar-prazo-judicial/ (browser) e pelos testes G0 (Node).
//
// Regras aplicadas (texto lido nas fontes oficiais a 22/12/2026):
//  - CPC, art. 138.º, n.º 1: «O prazo processual, estabelecido por lei ou fixado por despacho do juiz, é contínuo,
//    suspendendo-se, no entanto, durante as férias judiciais, salvo se a sua duração for igual ou superior a seis
//    meses ou se tratar de atos a praticar em processos que a lei considere urgentes.»
//  - CPC, art. 138.º, n.º 2: «Quando o prazo para a prática do ato processual terminar em dia em que os tribunais
//    estiverem encerrados, transfere-se o seu termo para o 1.º dia útil seguinte.»
//  - CPC, art. 138.º, n.º 4: os prazos para a propositura de ações previstos no Código seguem o mesmo regime.
//  - LOSJ (Lei n.º 62/2013), art. 28.º: «As férias judiciais decorrem de 22 de dezembro a 3 de janeiro, do domingo
//    de Ramos à segunda-feira de Páscoa e de 16 de julho a 31 de agosto.»
//  - Código Civil, art. 279.º, al. b): na contagem não se inclui o dia em que ocorre o evento; al. c): prazo em
//    meses termina no dia correspondente; al. e): o prazo que termine em domingo ou feriado transfere-se para o
//    primeiro dia útil, e aos domingos e feriados são equiparadas as férias judiciais se o ato tiver de ser
//    praticado em juízo.
// As datas (feriados, férias, Páscoa) vêm de calendario-judicial.mjs; os feriados municipais são entregues
// pelo chamador (lidos de municipios.json no build).

import {
  somar, diaSemana, diasEntre, somarMeses, dataValida, holidays, feriadosRegionais, emFerias, FONTES_REGIONAIS,
} from "./calendario-judicial.mjs";

export const ANO_MIN = 2016; // antes de 2016 os feriados nacionais eram outros (suspensão de 2013 a 2015)
export const ANO_MAX = 2040;
export const DIAS_MAX = 1100;
export const REGIOES = ["continente", "acores", "madeira"];

export const REGRAS = {
  cpc138_1: { ref: "CPC, art. 138.º, n.º 1", url: "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-34580575-53370775" },
  cpc138_2: { ref: "CPC, art. 138.º, n.º 2", url: "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-34580575-53370775" },
  cpc138_4: { ref: "CPC, art. 138.º, n.º 4", url: "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-34580575-53370775" },
  losj28: { ref: "LOSJ, art. 28.º", url: "https://diariodarepublica.pt/dr/detalhe/lei/62-2013-499514" },
  cc279b: { ref: "Código Civil, art. 279.º, al. b)", url: "https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/1966-34509075-49784875" },
  cc279c: { ref: "Código Civil, art. 279.º, al. c)", url: "https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/1966-34509075-49784875" },
  cc279e: { ref: "Código Civil, art. 279.º, al. e)", url: "https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/1966-34509075-49784875" },
  ct234: { ref: "Código do Trabalho, art. 234.º (feriados nacionais)", url: "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2009-34546475" },
  municipal: { ref: "feriado municipal (lista verificada do datalimite.pt)", url: "/feriados-municipais-2027/" },
  acores: { ref: FONTES_REGIONAIS.acores.nome, url: FONTES_REGIONAIS.acores.url },
  madeira: { ref: FONTES_REGIONAIS.madeira.nome, url: FONTES_REGIONAIS.madeira.url },
  cpc248: { ref: "CPC, art. 248.º, n.º 1", url: "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-34580575-53370775" },
  cpc139: { ref: "CPC, art. 139.º, n.º 5", url: "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-34580575-53370775" },
};

const fmt = (s) => new Date(s + "T00:00:00Z").toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const sem = (s) => new Date(s + "T00:00:00Z").toLocaleDateString("pt-PT", { weekday: "long", timeZone: "UTC" });
export { fmt as dataExtenso, sem as diaDaSemana };

// Fecho do tribunal nesse dia: devolve { motivo, regra } ou null.
export function fechado(data, { regiao, municipais, urgente }) {
  const y = +data.slice(0, 4);
  if (!urgente && emFerias(data)) return { motivo: "férias judiciais", regra: REGRAS.cc279e };
  const nac = holidays(y).find(([d]) => d === data);
  if (nac) return { motivo: "feriado nacional: " + nac[1], regra: REGRAS.ct234 };
  const reg = feriadosRegionais(regiao, y).find(([d]) => d === data);
  if (reg) return { motivo: "feriado regional: " + reg[1], regra: REGRAS[regiao] };
  if (municipais.includes(data)) return { motivo: "feriado municipal", regra: REGRAS.municipal };
  const dow = diaSemana(data);
  if (dow === 0 || dow === 6) return { motivo: dow === 0 ? "domingo" : "sábado", regra: REGRAS.cpc138_2 };
  return null;
}

export function contarPrazo(entrada, dados = {}) {
  const { inicio, dias, regiao = "continente", municipio = "", urgente = false } = entrada || {};
  if (!dataValida(inicio)) return { ok: false, erro: "Indique a data da notificação (dia, mês e ano)." };
  if (+inicio.slice(0, 4) < ANO_MIN || +inicio.slice(0, 4) > ANO_MAX)
    return { ok: false, erro: `Só calculamos datas entre ${ANO_MIN} e ${ANO_MAX}.` };
  if (!Number.isInteger(dias) || dias < 1 || dias > DIAS_MAX)
    return { ok: false, erro: `Indique um número de dias inteiro entre 1 e ${DIAS_MAX}.` };
  if (!REGIOES.includes(regiao)) return { ok: false, erro: "Escolha a região: continente, Açores ou Madeira." };

  const avisos = [];
  const municipaisPorConcelho = dados.municipais || {};
  const anosMunicipais = dados.anosMunicipais || [];
  const lista = municipio ? municipaisPorConcelho[municipio] : null;
  if (municipio && !lista) return { ok: false, erro: "Concelho desconhecido." };
  const municipais = lista || [];

  // Regime: urgente > seis meses ou mais > geral (CPC 138.º n.º 1).
  const seisMeses = dias >= diasEntre(inicio, somarMeses(inicio, 6));
  const regime = urgente ? "urgente" : seisMeses ? "seis-meses" : "suspende";
  const suspende = regime === "suspende";

  const passos = [];
  passos.push({
    tipo: "inicio", data: inicio,
    texto: `Notificação em ${fmt(inicio)} (${sem(inicio)}). O dia da notificação não conta: o prazo de ${dias} ${dias === 1 ? "dia" : "dias"} começa no dia seguinte.`,
    regras: [REGRAS.cc279b],
  });
  if (suspende) {
    passos.push({
      tipo: "regime", texto: "Prazo contínuo (conta sábados, domingos e feriados), mas suspende-se durante as férias judiciais: os dias de férias não contam.",
      regras: [REGRAS.cpc138_1, REGRAS.losj28],
    });
  }

  // Contagem dia a dia.
  let d = inicio, n = 0, bloco = null;
  const fecharBloco = () => {
    if (!bloco) return;
    const k = diasEntre(bloco.data, bloco.ate) + 1;
    bloco.texto = bloco.data === bloco.ate
      ? `${fmt(bloco.data)} (${sem(bloco.data)}): férias judiciais. Prazo suspenso, o dia não conta.`
      : `De ${fmt(bloco.data)} a ${fmt(bloco.ate)}: férias judiciais. Prazo suspenso, ${k} dias que não contam.`;
    bloco.dias = k;
    passos.push(bloco);
    bloco = null;
  };
  while (n < dias) {
    d = somar(d, 1);
    if (suspende && emFerias(d)) {
      if (bloco) bloco.ate = d;
      else bloco = { tipo: "suspensao", data: d, ate: d, regras: [REGRAS.cpc138_1, REGRAS.losj28] };
      continue;
    }
    fecharBloco();
    n++;
    const f = fechado(d, { regiao, municipais, urgente: true }); // só para anotar: o dia conta na mesma
    const nota = f && !/^(sábado|domingo)$/.test(f.motivo) ? ` É ${f.motivo}; conta na mesma.` : f ? " Conta na mesma: o prazo é contínuo." : "";
    passos.push({ tipo: "contagem", data: d, n, texto: `Dia ${n}: ${fmt(d)} (${sem(d)}).${nota}`, regras: [REGRAS.cpc138_1] });
  }
  fecharBloco();
  const ultimoContado = d;

  // Transferência do termo para o primeiro dia útil (CPC 138.º n.º 2; CC 279.º al. e).
  let fim = ultimoContado;
  const saltos = [];
  for (let f = fechado(fim, { regiao, municipais, urgente }); f && saltos.length < 120; f = fechado(fim, { regiao, municipais, urgente })) {
    saltos.push({ data: fim, ...f });
    fim = somar(fim, 1);
  }
  for (let i = 0; i < saltos.length; ) {
    let j = i;
    while (j + 1 < saltos.length && saltos[j + 1].motivo === saltos[i].motivo) j++;
    const ini = saltos[i].data, ate = saltos[j].data;
    const quando = ini === ate ? `${fmt(ini)} (${sem(ini)})` : `De ${fmt(ini)} a ${fmt(ate)}`;
    const verbo = ini === ate ? "é" : "são";
    passos.push({
      tipo: "transferencia", data: ini, ate,
      texto: `${quando} ${verbo} ${saltos[i].motivo}: o tribunal está encerrado e o termo do prazo passa para o dia útil seguinte.`,
      regras: [...new Set([REGRAS.cpc138_2, saltos[i].regra])],
    });
    i = j + 1;
  }
  passos.push({
    tipo: "fim", data: fim,
    texto: `Último dia: ${fmt(fim)} (${sem(fim)}).`,
    regras: fim === ultimoContado ? [REGRAS.cpc138_1] : [REGRAS.cpc138_2],
  });

  // Avisos e exceções.
  let excecao = null;
  if (regime === "urgente") {
    excecao = {
      tipo: "urgente",
      titulo: "Processo urgente: as férias judiciais não suspendem este prazo",
      texto: "Contámos o prazo seguido, incluindo os dias de férias judiciais. O termo só passa para o dia útil seguinte se cair a sábado, domingo ou feriado. Confirme que o processo ou o ato é mesmo urgente: é a lei que diz quais são.",
      regras: [REGRAS.cpc138_1],
    };
  } else if (regime === "seis-meses") {
    excecao = {
      tipo: "seis-meses",
      titulo: "Prazo de seis meses ou mais: as férias judiciais não o suspendem",
      texto: `Um prazo que começa em ${fmt(inicio)} chega aos seis meses com ${diasEntre(inicio, somarMeses(inicio, 6))} dias. Com ${dias} dias, contámos o prazo seguido. Se o termo cair em férias judiciais, passa para o primeiro dia útil depois delas. Se o seu prazo está fixado em meses, confirme a contagem em meses.`,
      regras: [REGRAS.cpc138_1, REGRAS.cc279e],
    };
  } else if (dias >= 150) {
    avisos.push("Um prazo de seis meses tem entre 181 e 184 dias. Se o seu prazo está fixado em seis meses (e não em dias), a regra é outra: as férias judiciais não o suspendem.");
  }

  if (municipio) {
    const anos = new Set([+inicio.slice(0, 4), +fim.slice(0, 4)]);
    const sem_dados = [...anos].filter((a) => !anosMunicipais.includes(a));
    if (sem_dados.length) avisos.push(`O feriado municipal de ${municipio} só está verificado para ${anosMunicipais.join(", ") || "nenhum ano"}. Em ${sem_dados.join(" e ")} não o aplicámos: confirme no tribunal.`);
  } else {
    avisos.push("Não escolheu concelho: o feriado municipal da sede do tribunal não foi considerado. Se o último dia coincidir com ele, o prazo passa para o dia útil seguinte.");
  }
  if (regiao !== "continente") avisos.push("Os feriados regionais usados vêm do diploma regional indicado em cada passo. Confirme no tribunal se tem dúvidas.");
  avisos.push("Tolerâncias de ponto (por exemplo, o Carnaval) não estão incluídas. Quando o Governo as concede, os tribunais consideram-se encerrados (CPC, art. 138.º, n.º 3) e o prazo pode terminar mais tarde.");
  avisos.push("Depois do último dia, a lei ainda permite praticar o ato nos três primeiros dias úteis seguintes, com multa (CPC, art. 139.º, n.º 5). Esta ferramenta não calcula essas datas.");

  return {
    ok: true, ultimoDia: fim, ultimoDiaContado: ultimoContado, regime, excecao, passos, avisos,
    resumo: `O último dia é ${fmt(fim)} (${sem(fim)}).`,
  };
}
