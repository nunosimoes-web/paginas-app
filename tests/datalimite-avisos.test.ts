// datalimite.pt: avisos abertos Portugal 2030 (fetcher + parser). Fixtures reais da API, guardadas a 23/12/2026.
import { describe, it, expect, beforeAll } from "vitest";
import { execFileSync } from "node:child_process";
import os from "node:os";
import { JSDOM } from "jsdom";
import fs from "node:fs";
import path from "node:path";
import * as avisosMod from "../datalimite/avisos.mjs";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A = avisosMod as unknown as Record<string, any>;

const FIX = path.resolve(__dirname, "fixtures/datalimite-avisos");
const pagina = (n: number) => JSON.parse(fs.readFileSync(path.join(FIX, `pagina-${n}.json`), "utf8"));
const HOJE = "2026-12-23";

type Raw = { aviso: Record<string, unknown>; estrutura: Record<string, unknown>[]; calendario: Record<string, unknown>; documentos: Record<string, unknown>[] };
const aviso = (over: Partial<Raw> & { codigo?: string; id?: number; fim?: string; inicio?: string } = {}): Raw => ({
  aviso: { avisoGlobalId: over.id ?? 1, codigoAviso: over.codigo ?? "TESTE-2026-1", designacaoPT: "Aviso de teste", classificacaoAvisoDesignacao: "Operação", dataUltimaAlteracao: "2026-12-01T10:00:00" },
  estrutura: over.estrutura ?? [{ marca: "COMPETE2030", programaOperacionalDesignacao: "Programa Temático Inovação e Transição Digital", fundoDesignacao: "FEDER", dotacao: 1000 }],
  calendario: { dataPublicacao: "2026-11-01T10:00:00", dataInicio: over.inicio ?? "2026-11-01T10:00:00", dataFimAtual: over.fim ?? "2027-01-31T20:50:00" },
  documentos: over.documentos ?? [{ tipoDocumentoDesignacao: "Aviso", documentoDesignacao: "aviso.pdf", container: "c", path: "avisos/2026/12/x" }],
});

describe("datalimite avisos: datas e estado", () => {
  it("dia() devolve só a data de um valor com hora", () => {
    expect(A.dia("2027-02-26T20:50:00")).toBe("2027-02-26");
    expect(A.dia("2026-12-21T13:16:00.9166667")).toBe("2026-12-21");
  });
  it("dia() rejeita datas impossíveis e formatos errados", () => {
    for (const v of ["2027-02-30", "2026-13-01", "26/02/2027", "", null, undefined, 20270226]) expect(A.dia(v as never), String(v)).toBeNull();
  });
  it("estado: fecho no próprio dia ainda está aberto; ontem já fechou; início amanhã está agendado", () => {
    expect(A.estadoNaData("2026-11-01", "2026-12-23", HOJE)).toBe("aberto");
    expect(A.estadoNaData("2026-11-01", "2026-12-22", HOJE)).toBe("fechado");
    expect(A.estadoNaData("2026-12-24", "2027-01-31", HOJE)).toBe("agendado");
  });
});

describe("datalimite avisos: parseAviso com dados reais", () => {
  const [norte] = pagina(0).avisos;
  it("lê código, título, programa, fundo, datas e dotação", () => {
    const a = A.parseAviso(norte, HOJE);
    expect(a.codigo).toBe("NORTE2030-2026-42");
    expect(a.titulo).toContain("Assistência Técnica NORTE2030");
    expect(a.programa).toBe("NORTE2030");
    expect(a.fundos).toEqual(["Fundo Social Europeu Mais"]);
    expect(a.dotacao).toBe(6700000);
    expect([a.publicacao, a.inicio, a.fim, a.estado]).toEqual(["2026-12-18", "2026-12-18", "2027-02-26", "aberto"]);
  });
  it("a ligação oficial é o PDF do aviso no portugal2030.pt, com o nome do ficheiro codificado", () => {
    const a = A.parseAviso(norte, HOJE);
    const u = new URL(a.url_oficial);
    expect(u.origin + u.pathname).toBe("https://portugal2030.pt/wp-json/avisos/download");
    expect(u.searchParams.get("container")).toBe("siag-prod-container");
    expect(u.searchParams.get("filename")).toBe("NORTE2030-2026-42_Aviso AT_CCDRN.pdf");
  });
  it("todos os registos das fixtures são lidos e abertos", () => {
    const lista = [...pagina(0).avisos, ...pagina(30).avisos];
    const out = A.normalizarAvisos(lista, HOJE);
    expect(out).toHaveLength(10);
    expect(out.every((x: { url_oficial: string }) => x.url_oficial.startsWith("https://portugal2030.pt/"))).toBe(true);
  });
});

describe("datalimite avisos: validação e exclusões", () => {
  it("sem documento, a ligação é a página oficial dos avisos", () => {
    expect(A.parseAviso(aviso({ documentos: [] }), HOJE).url_oficial).toBe(A.PAGINA_OFICIAL);
  });
  it("rejeita registos sem código, sem título, sem datas válidas ou com fecho antes do início", () => {
    const base = aviso();
    expect(A.parseAviso({ ...base, aviso: { ...base.aviso, codigoAviso: " " } }, HOJE)).toBeNull();
    expect(A.parseAviso({ ...base, aviso: { ...base.aviso, designacaoPT: "", designacaoEN: "" } }, HOJE)).toBeNull();
    expect(A.parseAviso({ ...base, calendario: { dataInicio: "2026-11-01T00:00:00", dataFimAtual: "lixo" } }, HOJE)).toBeNull();
    expect(A.parseAviso(aviso({ inicio: "2027-03-01T00:00:00", fim: "2027-02-01T00:00:00" }), HOJE)).toBeNull();
    expect(A.parseAviso(null, HOJE)).toBeNull();
  });
  it("exclui avisos fechados e agendados, mantém o que fecha hoje", () => {
    const lista = [
      aviso({ codigo: "FECHADO", id: 1, fim: "2026-12-22T23:59:00" }),
      aviso({ codigo: "AGENDADO", id: 2, inicio: "2026-12-24T00:00:00", fim: "2027-02-01T00:00:00" }),
      aviso({ codigo: "HOJE", id: 3, fim: "2026-12-23T20:00:00" }),
    ];
    expect(A.normalizarAvisos(lista, HOJE).map((x: { codigo: string }) => x.codigo)).toEqual(["HOJE"]);
  });
  it("ordena por data de fecho e depois por código, sem repetidos", () => {
    const lista = [
      aviso({ codigo: "B", id: 1, fim: "2027-03-01T00:00:00" }),
      aviso({ codigo: "A", id: 2, fim: "2027-03-01T00:00:00" }),
      aviso({ codigo: "C", id: 3, fim: "2027-01-10T00:00:00" }),
      aviso({ codigo: "C", id: 4, fim: "2027-01-10T00:00:00" }),
    ];
    expect(A.normalizarAvisos(lista, HOJE).map((x: { codigo: string }) => x.codigo)).toEqual(["C", "A", "B"]);
  });
  it("soma a dotação das linhas, ignora valores não numéricos e junta programas sem repetir", () => {
    const est = [
      { marca: "NORTE2030", programaOperacionalDesignacao: "N", dotacao: 100.5 },
      { marca: "NORTE2030", programaOperacionalDesignacao: "N", dotacao: 200 },
      { marca: "COMPETE2030", programaOperacionalDesignacao: "C", dotacao: null },
    ];
    const a = A.parseAviso(aviso({ estrutura: est }), HOJE);
    expect(a.dotacao).toBe(300.5);
    expect(a.programas).toEqual(["NORTE2030", "COMPETE2030"]);
  });
  it("as marcas por região das CCDR passam a «CCDR»", () => {
    expect(A.rotuloPrograma("CCDRAlentejo", "Comissão de Coordenação e Desenvolvimento Regional do Alentejo")).toBe("CCDR");
    expect(A.rotuloPrograma("", "Comissão de Coordenação e Desenvolvimento Regional do Norte")).toBe("CCDR");
    expect(A.rotuloPrograma("ALGARVE2030", "Programa Regional do Algarve 2021-2027")).toBe("ALGARVE2030");
  });
});

// Servidor falso: devolve as páginas pedidas e regista os corpos enviados.
function falso(paginas: Raw[][], extra: { falhas?: number; ignoraPagina?: boolean } = {}) {
  const corpos: URLSearchParams[] = [];
  let falhas = extra.falhas ?? 0;
  const fetchImpl = async (_url: string, init: { body: string }) => {
    if (falhas-- > 0) return { ok: false, status: 502, json: async () => null };
    const p = new URLSearchParams(init.body);
    corpos.push(p);
    const n = extra.ignoraPagina ? 0 : Number(p.get("page"));
    const avisos = paginas[n];
    return avisos ? { ok: true, status: 200, json: async () => ({ status: 201, avisos }) } : { ok: true, status: 200, json: async () => ({ status: 404, avisos: [] }) };
  };
  return { fetchImpl, corpos };
}
const cinco = (prefixo: string, n = 5) => Array.from({ length: n }, (_, i) => aviso({ codigo: `${prefixo}-${i}`, id: Number(prefixo.charCodeAt(0) * 100 + i) }));

describe("datalimite avisos: paginação e pedidos", () => {
  it("percorre as páginas até uma incompleta e pede só o estado Aberto", async () => {
    const s = falso([cinco("A"), cinco("B"), cinco("C", 2)]);
    const r = await A.obterPaginas({ fetchImpl: s.fetchImpl, delayMs: 0 });
    expect(r.avisos).toHaveLength(12);
    expect(s.corpos.map((c) => c.get("page"))).toEqual(["0", "1", "2"]);
    expect(s.corpos.every((c) => c.get("estadoAvisoId") === "7")).toBe(true);
  });
  it("pára no 404 da API e envia o filtro de beneficiário", async () => {
    const s = falso([cinco("A"), cinco("B")]);
    const r = await A.obterPaginas({ fetchImpl: s.fetchImpl, delayMs: 0, tipoEntidadeId: 38 });
    expect(r.avisos).toHaveLength(10);
    expect(s.corpos[0].get("tipoEntidadeId[]")).toBe("38");
  });
  it("não entra em ciclo se a API ignorar o número da página", async () => {
    const s = falso([cinco("A")], { ignoraPagina: true });
    const r = await A.obterPaginas({ fetchImpl: s.fetchImpl, delayMs: 0 });
    expect(r.avisos).toHaveLength(5);
    expect(s.corpos).toHaveLength(2);
  });
  it("repete um pedido falhado e falha com mensagem clara se persistir", async () => {
    const ok = falso([cinco("A", 1)], { falhas: 2 });
    expect((await A.obterPaginas({ fetchImpl: ok.fetchImpl, delayMs: 0 })).avisos).toHaveLength(1);
    const mau = falso([cinco("A", 1)], { falhas: 9 });
    await expect(A.obterPaginas({ fetchImpl: mau.fetchImpl, delayMs: 0 })).rejects.toThrow(/Falha a obter avisos/);
  });
  it("obterAvisos junta os tipos de beneficiário por código e filtra os fechados", async () => {
    const todos = [aviso({ codigo: "X-1", id: 1 }), aviso({ codigo: "X-2", id: 2 }), aviso({ codigo: "X-FECHADO", id: 3, fim: "2026-12-01T00:00:00" })];
    const fetchImpl = async (_u: string, init: { body: string }) => {
      const p = new URLSearchParams(init.body);
      const tipo = p.get("tipoEntidadeId[]");
      const lista = p.get("page") !== "0" ? undefined : tipo === "38" ? [todos[1]] : tipo ? [] : todos;
      return { ok: true, status: 200, json: async () => (lista ? { status: 201, avisos: lista } : { status: 404, avisos: [] }) };
    };
    const r = await A.obterAvisos({ fetchImpl, hoje: HOJE, delayMs: 0 });
    expect(r.total).toBe(2);
    expect(r.avisos.find((a: { codigo: string }) => a.codigo === "X-2").beneficiarios).toEqual(["empresas"]);
    expect(r.avisos.find((a: { codigo: string }) => a.codigo === "X-1").beneficiarios).toEqual([]);
    expect(r.fonte.pagina).toBe("https://portugal2030.pt/avisos/");
  });
});

describe("datalimite avisos: snapshot avisos/avisos.json", () => {
  const f = path.resolve(__dirname, "../datalimite/avisos/avisos.json");
  it("tem avisos abertos válidos, com fonte oficial e datas ISO", () => {
    const d = JSON.parse(fs.readFileSync(f, "utf8"));
    expect(d.total).toBe(d.avisos.length);
    expect(d.total).toBeGreaterThan(50);
    const codigos = d.avisos.map((a: { codigo: string }) => a.codigo);
    expect(new Set(codigos).size).toBe(codigos.length);
    for (const a of d.avisos) {
      expect(a.url_oficial, a.codigo).toMatch(/^https:\/\/portugal2030\.pt\//);
      expect(a.inicio, a.codigo).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(a.fim >= d.atualizado, a.codigo).toBe(true);
      expect(a.inicio <= d.atualizado, a.codigo).toBe(true);
    }
    expect([...d.avisos].sort((x: { fim: string }, y: { fim: string }) => x.fim.localeCompare(y.fim))).toEqual(d.avisos.slice().sort((x: { fim: string; codigo: string }, y: { fim: string; codigo: string }) => x.fim.localeCompare(y.fim) || x.codigo.localeCompare(y.codigo)));
  });
});

describe("datalimite avisos: página /avisos-abertos/ (publicada; AVISOS_ABERTOS=0 desliga)", () => {
  const ROOT = path.resolve(__dirname, "../datalimite");
  const OUT = fs.mkdtempSync(path.join(os.tmpdir(), "dl-avisos-"));
  const OUT_OFF = fs.mkdtempSync(path.join(os.tmpdir(), "dl-avisos-off-"));
  const run = (dir: string, extra: Record<string, string>) => execFileSync("node", [path.join(ROOT, "build.mjs")], { env: { ...process.env, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2027-01-01", DIST_DIR: dir, ...extra }, stdio: "pipe" });
  let doc: Document;
  const dados = JSON.parse(fs.readFileSync(path.join(ROOT, "avisos/avisos.json"), "utf8"));
  beforeAll(() => {
    run(OUT, {});
    run(OUT_OFF, { AVISOS_ABERTOS: "0" });
    doc = new JSDOM(fs.readFileSync(path.join(OUT, "avisos-abertos/index.html"), "utf8")).window.document;
  }, 60000);

  it("é indexável, está no sitemap, fora do llms.txt e do prazos.json, e AVISOS_ABERTOS=0 desliga", () => {
    expect(doc.querySelector('meta[name="robots"]')?.getAttribute("content")).toMatch(/^index,follow/);
    expect(fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf8")).toContain("https://www.datalimite.pt/avisos-abertos/");
    expect(fs.readFileSync(path.join(OUT, "llms.txt"), "utf8")).not.toContain("avisos-abertos");
    expect(fs.readFileSync(path.join(OUT, "prazos.json"), "utf8")).not.toContain("avisos-abertos");
    expect(fs.existsSync(path.join(OUT_OFF, "avisos-abertos"))).toBe(false);
  });
  it("não lista avisos cujo fecho já passou à data do build", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dl-avisos-tarde-"));
    const hoje = dados.avisos[Math.floor(dados.avisos.length / 2)].fim;
    run(dir, { BUILD_DATE: hoje });
    const d2 = new JSDOM(fs.readFileSync(path.join(dir, "avisos-abertos/index.html"), "utf8")).window.document;
    const fins = [...d2.querySelectorAll("#avisos-lista > li a.item")].map((a) => a.getAttribute("data-dates")!);
    expect(fins.length).toBe(dados.avisos.filter((a: { fim: string }) => a.fim >= hoje).length);
    expect(fins.every((f) => f >= hoje)).toBe(true);
    expect(d2.body.textContent).toContain(`${fins.length} avisos com candidaturas abertas`);
  }, 60000);
  it("lista todos os avisos por data de fecho, cada um com ligação ao aviso oficial", () => {
    const rows = [...doc.querySelectorAll("#avisos-lista > li")];
    expect(rows).toHaveLength(dados.total);
    const fins = rows.map((li) => li.querySelector("a.item")!.getAttribute("data-dates")!);
    expect(fins).toEqual([...fins].sort());
    for (const li of rows) expect(li.querySelector("a.item")!.getAttribute("href")).toMatch(/^https:\/\/portugal2030\.pt\//);
  });
  it("diz a data de atualização e a fonte, e traz os filtros por programa e por beneficiário", () => {
    const txt = doc.body.textContent || "";
    expect(txt).toContain("1 de janeiro de 2027");
    expect(txt).toContain("prorrogado");
    expect(txt).toContain("Portugal 2030");
    expect(doc.querySelectorAll("#f-prog option").length).toBeGreaterThan(5);
    expect(doc.querySelector("#f-benef option[value=empresas]")).not.toBeNull();
    expect(doc.getElementById("filtros")!.hasAttribute("hidden")).toBe(true);
  });
  it("sem nomes de consultoras, sem bloco de patrocínio, sem Gymboree", () => {
    const html = fs.readFileSync(path.join(OUT, "avisos-abertos/index.html"), "utf8");
    expect(html).not.toMatch(/Leyton|Crowe|Fundora|patrocin|Gymboree/i);
  });
  it("com AVISOS_ABERTOS=0 só mudam a página e o sitemap (página inicial e prazos.json idênticos)", () => {
    for (const f of ["index.html", "prazos.json", "llms.txt"]) expect(fs.readFileSync(path.join(OUT_OFF, f), "utf8"), f).toBe(fs.readFileSync(path.join(OUT, f), "utf8"));
  });
});
