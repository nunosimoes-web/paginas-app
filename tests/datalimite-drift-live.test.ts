// datalimite.pt: a ferramenta de deriva live vs main (G2) classifica ficheiros sem normalizar nada.
import { describe, it, expect } from "vitest";
import { classificar, ficheiroDoUrl, comparar } from "../datalimite/scripts/drift-live.mjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const b = (s: string) => Buffer.from(s);
const FEED = '<link rel="alternate" type="application/rss+xml" href="/feed.xml" title="Próximos prazos (RSS)">\n<link rel="alternate" type="application/feed+json" href="/feed.json" title="Próximos prazos (JSON Feed)">\n';

describe("drift-live: classificar", () => {
  it("igual à referência é idêntico", () => {
    expect(classificar(b("<p>a</p>"), [b("<p>a</p>"), b("<p>b</p>")])).toBe("identico");
  });
  it("igual a um build de outra data é build", () => {
    expect(classificar(b("<p>faltam 3 dias</p>"), [b("<p>faltam 2 dias</p>"), b("<p>faltam 3 dias</p>")])).toBe("build");
  });
  it("só sem as ligações de feed é feed-link", () => {
    const base = "<head>\n<title>x</title>\n";
    expect(classificar(b(base + "</head>"), [b(base + FEED + "</head>")])).toBe("feed-link");
  });
  it("qualquer outra diferença é diferente (o main está à frente ou o live tem edições)", () => {
    expect(classificar(b("<p>19 a 28 de abril</p>"), [b("<p>19 a 30 de abril</p>")])).toBe("diferente");
    // sem feed no main, não pode ser «feed-link»
    expect(classificar(b("<p>a</p>"), [b("<p>b</p>")])).toBe("diferente");
  });
  it("ficheiro que o main não gera é so-live", () => {
    expect(classificar(b("x"), [null, null])).toBe("so-live");
  });
});

describe("drift-live: URLs e pastas", () => {
  it("mapeia URL para ficheiro como o Cloudflare Pages", () => {
    expect(ficheiroDoUrl("/")).toBe("index.html");
    expect(ficheiroDoUrl("/sector/pais/")).toBe("sector/pais/index.html");
    expect(ficheiroDoUrl("/prazos.json?x=1")).toBe("prazos.json");
  });
  it("comparar() conta ficheiros só do live e só do main", () => {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), "drift-"));
    const live = path.join(t, "live"), main = path.join(t, "main");
    fs.mkdirSync(live); fs.mkdirSync(main);
    fs.writeFileSync(path.join(live, "a.html"), "a"); fs.writeFileSync(path.join(main, "a.html"), "a");
    fs.writeFileSync(path.join(live, "so-live.html"), "x");
    fs.writeFileSync(path.join(main, "so-main.html"), "y"); fs.writeFileSync(path.join(main, "_headers"), "h");
    const r = comparar(live, [main]);
    expect(r.linhas.map((l: { ficheiro: string; classe: string }) => `${l.ficheiro}:${l.classe}`)).toEqual(["a.html:identico", "so-live.html:so-live"]);
    expect(r.soMain).toEqual(["so-main.html"]);
    fs.rmSync(t, { recursive: true, force: true });
  });
});
