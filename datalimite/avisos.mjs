// datalimite.pt — avisos abertos Portugal 2030: obtenção e normalização (sem dependências).
// Fonte: API pública que a própria página https://portugal2030.pt/avisos/ usa (Agência para o Desenvolvimento
// e Coesão, I.P.). Só guardamos factos (código, título, programa, datas, dotação) e a ligação ao documento
// oficial; não copiamos o texto dos avisos. Ver trabalho/datalimite/avisos-fundos/fontes.md.

export const API = "https://portugal2030.pt/wp-json/avisos/query";
export const DOWNLOAD = "https://portugal2030.pt/wp-json/avisos/download";
export const PAGINA_OFICIAL = "https://portugal2030.pt/avisos/";
export const TERMOS = "https://portugal2030.pt/termos-e-condicoes/";
export const SUBMISSAO = "https://balcaofundosue.pt/";
export const ESTADO_ABERTO = 7; // 6 = Agendado, 8 = Fechado (domínio EstadosAviso da página oficial)
export const POR_PAGINA = 5; // a API devolve 5 avisos por página
export const USER_AGENT = "datalimite.pt avisos (+https://www.datalimite.pt/sobre/)";

// Tipos de beneficiário (ids do domínio `tipoEntidade` da página oficial). Um id representativo por grupo.
export const BENEFICIARIOS = {
  empresas: { nome: "Empresas", id: 38 }, // Sociedades Comerciais
  autarquias: { nome: "Autarquias e municípios", id: 32 }, // Autarquias Locais
  social: { nome: "IPSS e entidades sociais", id: 49 }, // IPSS
  ensino: { nome: "Ensino superior", id: 17 }, // Ensino Superior Público - Universitário
};

const ISO = /^(\d{4})-(\d{2})-(\d{2})/;

// "2027-02-26T20:50:00" → "2027-02-26". Devolve null se não for uma data real.
export function dia(valor) {
  if (typeof valor !== "string") return null;
  const m = ISO.exec(valor);
  if (!m) return null;
  const iso = m[0];
  const t = new Date(iso + "T12:00:00Z");
  return Number.isNaN(t.getTime()) || t.toISOString().slice(0, 10) !== iso ? null : iso;
}

export function estadoNaData(inicio, fim, hoje) {
  if (fim < hoje) return "fechado";
  if (inicio > hoje) return "agendado";
  return "aberto";
}

const unicos = (xs) => [...new Set(xs.filter(Boolean))];
const limpa = (s) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");

// A API traz uma «marca» por programa (NORTE2030, COMPETE2030…); os avisos das CCDR trazem uma por região.
export function rotuloPrograma(marca, designacao) {
  const m = limpa(marca);
  if (/^CCDR/i.test(m) || /^Comissão de Coordenação/i.test(limpa(designacao))) return "CCDR";
  return m || limpa(designacao);
}

export function urlDocumento(doc) {
  if (!doc?.container || !doc?.path || !doc?.documentoDesignacao) return null;
  const q = new URLSearchParams({ container: doc.container, path: doc.path, filename: doc.documentoDesignacao });
  return `${DOWNLOAD}?${q}`;
}

// Converte um registo da API num aviso simples. Devolve null se faltar código, título ou datas válidas.
export function parseAviso(raw, hoje) {
  const a = raw?.aviso;
  const codigo = limpa(a?.codigoAviso);
  const titulo = limpa(a?.designacaoPT) || limpa(a?.designacaoEN);
  const cal = raw?.calendario || {};
  const inicio = dia(cal.dataInicio) || dia(cal.dataPublicacao);
  const fim = dia(cal.dataFimAtual) || dia(cal.dataFim);
  if (!codigo || !titulo || !inicio || !fim || fim < inicio) return null;
  const est = Array.isArray(raw.estrutura) ? raw.estrutura : [];
  const docs = (Array.isArray(raw.documentos) ? raw.documentos : [])
    .map((d) => ({ tipo: limpa(d.tipoDocumentoDesignacao), nome: limpa(d.documentoDesignacao), url: urlDocumento(d) }))
    .filter((d) => d.url);
  const principal = docs.find((d) => d.tipo === "Aviso") || docs[0] || null;
  const programas = unicos(est.map((e) => rotuloPrograma(e.marca, e.programaOperacionalDesignacao)));
  return {
    codigo,
    titulo,
    programa: programas[0] || "Portugal 2030",
    programas,
    fundos: unicos(est.map((e) => limpa(e.fundoDesignacao))),
    objetivos: unicos(est.map((e) => limpa(e.objetivoEspecificoDesignacao))),
    dotacao: est.reduce((s, e) => s + (Number.isFinite(e.dotacao) ? e.dotacao : 0), 0),
    publicacao: dia(cal.dataPublicacao),
    inicio,
    fim,
    estado: estadoNaData(inicio, fim, hoje),
    classificacao: limpa(a.classificacaoAvisoDesignacao),
    alterado: dia(a.dataUltimaAlteracao),
    beneficiarios: [],
    url_oficial: principal?.url || PAGINA_OFICIAL,
    documento: principal?.nome || null,
    _id: a.avisoGlobalId ?? null,
  };
}

// Só avisos abertos hoje (fecho >= hoje e início <= hoje), sem repetidos, por data de fecho.
export function normalizarAvisos(lista, hoje) {
  const vistos = new Map();
  for (const raw of lista || []) {
    const a = parseAviso(raw, hoje);
    if (a && a.estado === "aberto" && !vistos.has(a.codigo)) vistos.set(a.codigo, a);
  }
  return [...vistos.values()].sort((x, y) => x.fim.localeCompare(y.fim) || x.codigo.localeCompare(y.codigo));
}

const dorme = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedir(fetchImpl, corpo, { tentativas = 3, delayMs }) {
  let erro;
  for (let i = 0; i < tentativas; i++) {
    try {
      const res = await fetchImpl(API, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json", "user-agent": USER_AGENT },
        body: corpo,
      });
      const json = await res.json().catch(() => null);
      if (json?.status === 404 || res.status === 404) return { avisos: [], fim: true };
      if (!res.ok || !json || ![200, 201].includes(json.status) || !Array.isArray(json.avisos)) throw new Error(`Resposta inválida (${res.status})`);
      return json;
    } catch (e) {
      erro = e;
      await dorme(delayMs * (i + 2));
    }
  }
  throw new Error("Falha a obter avisos: " + (erro?.message || erro));
}

// Percorre todas as páginas de um estado (e, opcionalmente, de um tipo de beneficiário).
export async function obterPaginas({ fetchImpl = fetch, tipoEntidadeId, delayMs = 1000, maxPaginas = 80 } = {}) {
  const todos = [];
  const ids = new Set();
  let cache = null;
  for (let pagina = 0; pagina < maxPaginas; pagina++) {
    const p = new URLSearchParams({ estadoAvisoId: String(ESTADO_ABERTO), page: String(pagina) });
    if (tipoEntidadeId) p.append("tipoEntidadeId[]", String(tipoEntidadeId));
    const json = await pedir(fetchImpl, p.toString(), { delayMs });
    const novos = json.avisos.filter((x) => x?.aviso?.avisoGlobalId != null && !ids.has(x.aviso.avisoGlobalId));
    novos.forEach((x) => ids.add(x.aviso.avisoGlobalId));
    todos.push(...novos);
    cache = json.balcao2030_cache || cache;
    if (json.fim || novos.length === 0 || json.avisos.length < POR_PAGINA) break;
    await dorme(delayMs);
  }
  return { avisos: todos, cache };
}

// Obtém tudo e escreve o resultado final (avisos.json). `hoje` = data de Lisboa em ISO.
export async function obterAvisos({ fetchImpl = fetch, hoje, delayMs = 1000, beneficiarios = true, log = () => {} } = {}) {
  if (!dia(hoje)) throw new Error("hoje inválido");
  const base = await obterPaginas({ fetchImpl, delayMs });
  const avisos = normalizarAvisos(base.avisos, hoje);
  log(`abertos: ${avisos.length} (${base.avisos.length} devolvidos pela API como «Aberto»)`);
  if (beneficiarios) {
    const porCodigo = new Map(avisos.map((a) => [a.codigo, a]));
    for (const [chave, { id }] of Object.entries(BENEFICIARIOS)) {
      await dorme(delayMs);
      const r = await obterPaginas({ fetchImpl, tipoEntidadeId: id, delayMs });
      let n = 0;
      for (const raw of r.avisos) {
        const a = porCodigo.get(limpa(raw?.aviso?.codigoAviso));
        if (a && !a.beneficiarios.includes(chave)) { a.beneficiarios.push(chave); n++; }
      }
      log(`beneficiário ${chave} (tipoEntidade ${id}): ${n} avisos`);
    }
  }
  for (const a of avisos) delete a._id;
  return {
    fonte: { nome: "Portugal 2030 — Agência para o Desenvolvimento e Coesão, I.P.", pagina: PAGINA_OFICIAL, termos: TERMOS, submissao: SUBMISSAO },
    atualizado: hoje,
    cache: base.cache ? { estado: base.cache.status, idade_segundos: base.cache.age_seconds } : null,
    total: avisos.length,
    avisos,
  };
}
