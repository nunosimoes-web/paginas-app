import { guideIndex } from "@/lib/guide-index";
import { isCanonicalDeploy } from "@/lib/site";

export function GET() {
  const headers = { "Content-Type": "text/plain; charset=utf-8" };
  if (!isCanonicalDeploy()) {
    return new Response("Not found\n", {
      status: 404,
      headers: { ...headers, "X-Robots-Tag": "noindex" },
    });
  }

  return new Response([
    "# Mindwink",
    "",
    "> Guias práticos de escrita de diário e preparação de sessões de terapia.",
    "",
    "## Guias",
    "",
    ...guideIndex.map(({ url, title, answer }) => `- [${title}](${url}): ${answer}`),
    "",
  ].join("\n"), { headers });
}
