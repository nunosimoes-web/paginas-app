// datalimite.pt: vídeos-resposta do canal «Data Limite» embebidos só entre a publicação e o prazo que o vídeo diz.
import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../datalimite");
type Video = { prazo: string; youtube: string; formato: string; name: string; description: string; uploadDate: string; duration: string; transcript: string };
const videos: Record<string, Video> = JSON.parse(fs.readFileSync(path.join(ROOT, "videos.json"), "utf8"));

function build(date: string) {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), `dl-videos-${date}-`));
  execFileSync("node", [path.join(ROOT, "build.mjs")], { env: { ...process.env, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: date, DIST_DIR: dist }, stdio: "pipe" });
  const html = (id: string) => fs.readFileSync(path.join(dist, id, "index.html"), "utf8");
  const comVideo = fs.readdirSync(dist).filter((d) => fs.existsSync(path.join(dist, d, "index.html")) && html(d).includes("youtube-nocookie.com/embed/"));
  return { html, comVideo: comVideo.sort(), limpar: () => fs.rmSync(dist, { recursive: true, force: true }) };
}

describe("datalimite: vídeos", () => {
  it("videos.json: 10 Shorts com ID válido, data com fuso e prazo ISO", () => {
    expect(Object.keys(videos).sort()).toEqual([
      "comunicacao-faturas-at-2027",
      "comunicacao-inventarios-2027",
      "dmr-at-2027",
      "iva-declaracao-periodica-mensal-2027",
      "iva-pagamento-mensal-2027",
      "modelo-30-2027",
      "pagamento-contribuicoes-seguranca-social-empresas-2027",
      "retencoes-na-fonte-pagamento-2027",
      "trabalhadores-independentes-declaracao-trimestral-2027",
      "trabalhadores-independentes-pagamento-contribuicoes-2027",
    ]);
    for (const [id, v] of Object.entries(videos)) {
      expect(v.youtube, id).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(v.uploadDate, id).toMatch(/T\d{2}:\d{2}:\d{2}(\+00:00|Z)$/);
      expect(v.prazo, id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(v.duration, id).toMatch(/^PT\d+(\.\d+)?S$/);
      expect(v.transcript.length, id).toBeGreaterThan(200);
    }
  });

  it("a 4/1/2027 só as 5 páginas já publicadas têm iframe e VideoObject", () => {
    const b = build("2027-01-04");
    const ids = ["comunicacao-faturas-at-2027", "iva-declaracao-periodica-mensal-2027", "iva-pagamento-mensal-2027", "retencoes-na-fonte-pagamento-2027", "trabalhadores-independentes-pagamento-contribuicoes-2027"];
    try {
      expect(b.comVideo).toEqual(ids);
      for (const id of ids) {
        const v = videos[id];
        const h = b.html(id);
        expect(h).toContain(`youtube-nocookie.com/embed/${v.youtube}`);
        const lds = [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
        const vo = lds.find((j) => j["@type"] === "VideoObject");
        expect(vo, id).toBeTruthy();
        expect(vo.embedUrl).toBe(`https://www.youtube.com/embed/${v.youtube}`);
        expect(vo.uploadDate).toBe(v.uploadDate);
        expect(vo.mainEntityOfPage).toBe(`https://www.datalimite.pt/${id}/`);
      }
    } finally { b.limpar(); }
  });

  it("antes da publicação agendada e depois do prazo dito no vídeo, não aparece", () => {
    const antes = build("2027-01-01");
    try { expect(antes.comVideo).toEqual(["iva-pagamento-mensal-2027"]); } finally { antes.limpar(); }
    const depois = build("2027-01-21");
    try { expect(depois.comVideo).toEqual(["comunicacao-inventarios-2027", "iva-pagamento-mensal-2027", "modelo-30-2027", "pagamento-contribuicoes-seguranca-social-empresas-2027", "trabalhadores-independentes-declaracao-trimestral-2027"]); } finally { depois.limpar(); }
    const fim = build("2027-01-26");
    try { expect(fim.comVideo).toEqual(["comunicacao-inventarios-2027", "modelo-30-2027", "trabalhadores-independentes-declaracao-trimestral-2027"]); } finally { fim.limpar(); }
  });
});
