import { CANONICAL_URL } from "./site";

export const toolPath = "/ferramentas/da-nome-ao-que-sentes";
export const toolUrls = {
  "pt-PT": CANONICAL_URL + toolPath,
  en: CANONICAL_URL + "/en" + toolPath,
};

export const toolEvents = ["tool_start", "tool_complete", "tool_share", "tool_cta"] as const;
export type ToolEvent = typeof toolEvents[number];
