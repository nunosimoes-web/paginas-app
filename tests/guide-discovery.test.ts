import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/llms.txt/route";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { CANONICAL_URL } from "@/lib/site";

afterEach(() => vi.unstubAllEnvs());

it("lists every canonical guide exactly once, with its direct answer", async () => {
  vi.stubEnv("NEXTAUTH_URL", CANONICAL_URL);
  const response = GET();
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("text/plain");
  const lines = [...(await response.text()).matchAll(/^- \[(.+\?)\]\((https:\/\/[^)]+)\): (.+)$/gm)];
  const urls = lines.map(([, title, url, answer]) => {
    expect(title.length).toBeGreaterThan(1);
    expect(answer.length).toBeGreaterThan(1);
    return url;
  });
  expect(urls).toEqual(sitemap().filter(entry => entry.url.includes("/guias/")).map(entry => entry.url));
  expect(urls).toContain(CANONICAL_URL + "/guias/como-marcar-consulta-de-psicologia-pelo-sns");
  expect(urls).toContain(CANONICAL_URL + "/guias/diario-do-sono");
  expect(urls).toContain(CANONICAL_URL + "/guias/psicologo-ou-psiquiatra");
  expect(urls).toContain(CANONICAL_URL + "/guias/consulta-de-psicologia-online");
  expect(urls).toContain(CANONICAL_URL + "/guias/psicologo-com-adse");
  expect(urls).toContain(CANONICAL_URL + "/guias/sigilo-profissional-psicologo");
  expect(urls).toContain(CANONICAL_URL + "/guias/registos-clinicos-psicologia-online");
  expect(urls).toContain(CANONICAL_URL + "/guias/frequencia-consultas-psicologia");
  expect(urls).toContain(CANONICAL_URL + "/guias/quanto-tempo-dura-consulta-de-psicologia");
  expect(urls).toContain(CANONICAL_URL + "/guias/como-saber-se-preciso-de-um-psicologo");
  expect(urls).toContain(CANONICAL_URL + "/guias/psicologo-ou-psicoterapeuta");
  expect(urls).toContain(CANONICAL_URL + "/guias/terapia-cognitivo-comportamental");
  expect(urls).toContain(CANONICAL_URL + "/guias/o-que-faz-um-psicologo-clinico");
  expect(urls).toContain(CANONICAL_URL + "/guias/avaliacao-psicologica");
  expect(urls).toContain(CANONICAL_URL + "/guias/como-funciona-a-terapia-de-casal");
  expect(urls).toContain(CANONICAL_URL + "/guias/como-funciona-a-terapia-de-grupo");
  expect(urls).toContain(CANONICAL_URL + "/guias/como-lidar-com-o-luto");
  expect(urls).toContain(CANONICAL_URL + "/guias/como-lidar-com-o-stress-no-trabalho");
  expect(urls).toContain(CANONICAL_URL + "/guias/mapa-corporal-de-sintomas");
  expect(urls).toContain(CANONICAL_URL + "/guias/roda-das-emocoes");
  expect(urls).toContain(CANONICAL_URL + "/guias/como-nomear-o-que-estas-a-sentir");
  expect(urls).toContain(CANONICAL_URL + "/guias/registar-o-humor-ao-longo-do-dia");
  expect(urls).toContain(CANONICAL_URL + "/guias/sinais-do-stress-no-corpo");
  expect(urls).toContain(CANONICAL_URL + "/guias/respiracao-para-acalmar");
  expect(urls).toContain(CANONICAL_URL + "/guias/check-in-emocional-diario");
  for (const slug of ["software-para-psicologos", "tarefas-terapeuticas-entre-sessoes", "diario-emocional-com-clientes", "registo-de-humor-e-escalas-de-humor"])
    expect(urls).toContain(CANONICAL_URL + "/guias/" + slug);
  expect(urls).toContain(CANONICAL_URL + "/guias/diario-de-emocoes-tcc");
  expect(urls).toHaveLength(48);
  expect(new Set(urls).size).toBe(urls.length);
});

it("allows the named crawlers and preserves the API restriction on the canonical deployment", () => {
  vi.stubEnv("NEXTAUTH_URL", CANONICAL_URL);
  expect(robots().rules).toEqual(["*", "GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]
    .map(userAgent => ({ userAgent, allow: "/", disallow: "/api/" })));
});

it("blocks crawlers and keeps the index unavailable on previews", () => {
  vi.stubEnv("NEXTAUTH_URL", "https://preview.example.com");
  expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
  const response = GET();
  expect(response.status).toBe(404);
  expect(response.headers.get("x-robots-tag")).toBe("noindex");
});

it("lists the Portuguese guide hub exactly once as a standalone canonical URL", () => {
  const hub = CANONICAL_URL + "/guias";
  expect(sitemap().filter(entry => entry.url === hub)).toEqual([{ url: hub }]);
});
