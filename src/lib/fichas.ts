import data from "./fichas.json";

// Fichas em PDF (A4) que acompanham alguns guias. Os PDF em public/fichas/ são
// gerados a partir de fichas.json por scripts/fichas/build.mjs.
export type Ficha = {
  slug: FichaSlug; guide: string; file: string; orientation: "portrait" | "landscape";
  title: string; subtitle: string; teaser: string; howTo: string[];
  pages: unknown[]; sources: { label: string; href: string }[];
};
export const fichas = data as Ficha[];
export type FichaSlug = "diario-do-sono" | "registo-de-humor" | "registo-de-uma-situacao" | "preparar-a-consulta";

export const fichaFor = (guideSlug: string) => fichas.find(f => f.guide === guideSlug);
export const fichaPath = (f: Pick<Ficha, "file">) => "/fichas/" + f.file;
/** O contador público só aceita nomes fixos: o slug da ficha vai no nome do evento. */
export const fichaEvent = (f: Pick<Ficha, "slug">) => `ficha_download_${f.slug}` as const;
export const fichaSignupHref = (f: Pick<Ficha, "slug">) =>
  "/register?" + new URLSearchParams({ utm_source: "guia", utm_medium: "ficha", utm_content: f.slug });
