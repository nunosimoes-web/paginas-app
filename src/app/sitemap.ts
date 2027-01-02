import { guideIndex } from "@/lib/guide-index";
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
  })), { url: `${CANONICAL_URL}/guias` },
  // Páginas datadas (job 2360): PT-PT só, exceto Blue Monday que também tem EN.
  { url: `${CANONICAL_URL}/pergunta-2027` },
  { url: `${CANONICAL_URL}/namorados-2027` },
  { url: `${CANONICAL_URL}/blue-monday-2027`, alternates: { languages: { "pt-PT": `${CANONICAL_URL}/blue-monday-2027`, en: `${CANONICAL_URL}/en/blue-monday-2027` } } }, ...guideIndex.map(({ url, alternates }) => ({ url, alternates }))];
}
