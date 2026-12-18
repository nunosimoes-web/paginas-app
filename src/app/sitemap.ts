import { toolUrls } from "@/lib/feeling-tool";
import { journalUrls } from "@/lib/journal-guide";
import { guides } from "@/lib/guides";
import type { MetadataRoute } from "next";
import { CANONICAL_URL } from "@/lib/site";

const PUBLIC_PATHS = [
  "",
  "/terapeutas",
  "/precos",
  "/corpo",
  "/register",
  "/privacy",
  "/terms",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [...PUBLIC_PATHS.map((path) => ({
    url: `${CANONICAL_URL}${path || "/"}`,
    alternates: {
      languages: {
        "pt-PT": `${CANONICAL_URL}${path || "/"}`,
        en: `${CANONICAL_URL}/en${path}`,
      },
    },
  })), ...Object.values(toolUrls).map(url => ({ url, alternates: { languages: toolUrls } })),
    ...guides.map(g => ({ url: CANONICAL_URL + "/guias/" + g.slug })),
    ...Object.values(journalUrls).map(url => ({ url, alternates: { languages: journalUrls } }))];
}
