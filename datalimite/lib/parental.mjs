// @ts-check
// Licença parental inicial: regime atual (até 31/12/2026) e regime da Lei n.º 71-C/2026 (licenças que comecem a partir de 1/01/2027).
// Módulo único: o build escreve as tabelas da página a partir de REGRAS, o navegador corre calcular() e os testes importam-no.
// Sem imports nem dependências: o build copia o texto para o navegador, sem as palavras «export».

// Estado da lei. Mudar `publicada` para true só depois de a lei sair em Diário da República, com o número e a data em `diploma`.
export const ESTADO = {
  publicada: true,
  decreto: "Decreto da Assembleia da República n.º 122/XVII",
  promulgado: "2026-12-21",
  verificadoDR: "2027-01-02",
  diploma: "Lei n.º 71-C/2026, de 30 de dezembro",
  diplomaUrl: "https://diariodarepublica.pt/dr/detalhe/lei/71-c-2026-1208717979",
  publicacao: "Diário da República n.º 251/2026, 1.º Suplemento, Série I, de 30/12/2026",
  orcamento: "Lei n.º 71-D/2026, de 31 de dezembro (Orçamento do Estado para 2027, em vigor a 1 de janeiro de 2027)",
  aplicaDesde: "2027-01-01",
};

export const OPCOES = [120, 150, 180, 210];
export const PARTILHAS = ["nao", "sim", "pai60"];

// Percentagens da remuneração de referência. Fontes:
// atual: Decreto-Lei n.º 91/2009, artigo 30.º (versão consolidada, Diário da República)
// novo: Lei n.º 71-C/2026, de 30 de dezembro (DR n.º 251/2026, 1.º Supl.), artigo 5.º (art. 30.º do DL 91/2009) e artigo 4.º (art. 23.º do DL 89/2009)
export const REGRAS = {
  atual: [
    { dias: 120, partilha: "nao", pct: 100, regra: "120 dias, sem partilha" },
    { dias: 150, partilha: "nao", pct: 80, regra: "150 dias, sem partilha" },
    { dias: 150, partilha: "sim", pct: 100, regra: "120 dias + 30 de partilha" },
    { dias: 180, partilha: "sim", pct: 83, regra: "150 dias + 30 de partilha" },
    { dias: 180, partilha: "pai60", pct: 90, regra: "150 dias + 30 de partilha, com 60 dias do pai" },
  ],
  novo: [
    { dias: 150, partilha: "nao", pct: 100, regra: "150 dias, partilha opcional" },
    { dias: 180, partilha: "nao", pct: 83, regra: "150 dias + 30 que podem ser partilhados" },
    { dias: 180, partilha: "sim", pct: 100, regra: "150 dias + 30, cada um com 30 dias seguidos (ou 2 × 15)" },
    { dias: 210, partilha: "sim", pct: 86, regra: "150 dias + 60, cada um com 30 dias seguidos (ou 2 × 15)" },
    { dias: 210, partilha: "pai60", pct: 90, regra: "150 dias + 60, o pai com 60 dias seguidos (ou 2 × 30)" },
  ],
};

/** @typedef {keyof typeof REGRAS} Regime */
/** @typedef {{disponivel: true, pct: number, regra: string}} Disponivel */
/** @typedef {{disponivel: false, motivo: string}} Indisponivel */
/** @typedef {Disponivel | Indisponivel} Percentagem */
/**
 * @typedef {Disponivel & {dias: number, inicio: string, fim: string,
 *   maeObrigatorioAte: string, partilhaDesde: string} | Indisponivel} RegimeCalculado
 */
/** @typedef {{parto?: string, inicio?: string, partilha?: string, opcao?: number | string}} EntradaSimulacao */
/**
 * @typedef {{ok: false, erro: string} | {ok: true, aplica: Regime,
 *   inicio: string, parto: string, dias: number, partilha: string,
 *   regimes: Record<Regime, RegimeCalculado>, dica: string | null, publicada: boolean}} ResultadoSimulacao
 */

/** @type {Record<Regime, Partial<Record<number, Partial<Record<string, string>>>>>} */
const MOTIVOS = {
  atual: {
    120: { sim: "Com partilha, o regime atual soma 30 dias aos 120: ficam 150 dias, pagos a 100 %.", pai60: "Com partilha, o regime atual soma 30 dias aos 120: ficam 150 dias, pagos a 100 %." },
    180: { nao: "No regime atual, os 180 dias só existem com partilha entre os dois progenitores." },
    210: { nao: "Os 210 dias não existem no regime atual.", sim: "Os 210 dias não existem no regime atual.", pai60: "Os 210 dias não existem no regime atual." },
  },
  novo: {
    120: { nao: "O mínimo passa a ser 150 dias, pagos a 100 %.", sim: "O mínimo passa a ser 150 dias, pagos a 100 %.", pai60: "O mínimo passa a ser 150 dias, pagos a 100 %." },
    210: { nao: "Os 210 dias exigem que cada progenitor goze 30 dias seguidos, ou que o pai goze 60 (exceto em família monoparental, onde não é preciso partilhar)." },
  },
};

const MS = 86400000;
/** @param {string} iso */
const midnight = (iso) => Date.parse(iso + "T00:00:00Z");
/**
 * @param {string} iso
 * @param {number} n
 */
export const somar = (iso, n) => new Date(midnight(iso) + n * MS).toISOString().slice(0, 10);
/**
 * @param {unknown} iso
 * @returns {iso is string}
 */
const valida = (iso) => typeof iso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(iso) && Number.isFinite(midnight(iso)) && somar(iso, 0) === iso;

/**
 * Percentagem e disponibilidade de uma combinação num regime.
 * @param {Regime} regime
 * @param {number} dias
 * @param {string} partilha
 * @returns {Percentagem}
 */
export function percentagem(regime, dias, partilha) {
  const linhas = REGRAS[regime];
  // Em 150 dias (atual) a percentagem só muda entre partilhar ou não; «pai60» conta como partilha.
  const chave = regime === "atual" && dias === 150 && partilha === "pai60" ? "sim" : partilha;
  // No regime novo, 150 dias paga-se sempre a 100 %; em 180 dias, o pai a gozar 60 dias cumpre a regra de «cada um 30 dias».
  const alvo = regime === "novo" && dias === 150 ? "nao" : regime === "novo" && dias === 180 && partilha === "pai60" ? "sim" : chave;
  const achada = linhas.find((l) => l.dias === dias && l.partilha === alvo);
  if (achada) return { disponivel: true, pct: achada.pct, regra: achada.regra };
  return { disponivel: false, motivo: MOTIVOS[regime]?.[dias]?.[partilha] || "Esta combinação não existe neste regime." };
}

/**
 * Qual regime vale: o do dia em que a licença começa.
 * @param {string} inicio
 * @returns {Regime}
 */
export const regimeAplicavel = (inicio) => (inicio >= ESTADO.aplicaDesde ? "novo" : "atual");

/**
 * @param {EntradaSimulacao} [entrada]
 * @returns {ResultadoSimulacao}
 */
export function calcular({ parto, inicio, partilha = "nao", opcao } = {}) {
  if (!valida(parto)) return { ok: false, erro: "Indique a data prevista do parto." };
  if (parto < "2026-01-01" || parto > "2028-12-31") return { ok: false, erro: "Use uma data prevista de parto entre 2026 e 2028." };
  const dias = Number(opcao);
  if (!OPCOES.includes(dias)) return { ok: false, erro: "Escolha 120, 150, 180 ou 210 dias." };
  if (!PARTILHAS.includes(partilha)) return { ok: false, erro: "Escolha se a licença é partilhada." };
  const ini = inicio || parto;
  if (!valida(ini)) return { ok: false, erro: "A data de início não é válida." };
  if (ini > parto) return { ok: false, erro: "A licença da mãe começa no máximo no dia do parto." };
  if (ini < somar(parto, -30)) return { ok: false, erro: "A licença só pode começar até 30 dias antes do parto." };

  const aplica = regimeAplicavel(ini);
  /**
   * @param {Regime} regime
   * @returns {RegimeCalculado}
   */
  const calcularRegime = (regime) => {
    const p = percentagem(regime, dias, partilha);
    return p.disponivel
      ? { ...p, dias, inicio: ini, fim: somar(ini, dias - 1), maeObrigatorioAte: somar(parto, 41), partilhaDesde: somar(parto, 42) }
      : p;
  };
  const regimes = { atual: calcularRegime("atual"), novo: calcularRegime("novo") };
  // Se a licença começar antes de 1/01/2027 e o parto for já em 2027, adiar o início para 1/01/2027 muda o regime.
  let dica = null;
  if (ini < ESTADO.aplicaDesde && parto >= ESTADO.aplicaDesde) {
    dica = "A licença começa antes de 1 de janeiro de 2027, por isso aplica-se o regime atual, mesmo que o bebé nasça em 2027. Se só começar a 1 de janeiro de 2027 ou depois, aplica-se o regime novo.";
  }
  return { ok: true, aplica, inicio: ini, parto, dias, partilha, regimes, dica, publicada: ESTADO.publicada };
}
