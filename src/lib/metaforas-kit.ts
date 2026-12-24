// Kit gratuito «30 metáforas terapêuticas» (acquisition, PT-PT). A seleção e as
// perguntas estão em data/kit-metaforas.json; os textos das metáforas são os de
// data/content_365.json, sem alterações (metaforas-kit.test.ts confirma-o).
import content from "../../data/content_365.json";
import kit from "../../data/kit-metaforas.json";

export const KIT_PDF_PATH = "/kit/30-metaforas-terapeuticas-mindwink.pdf";
export const KIT_FOLLOW_UP = "Continue esta metáfora com o cliente ao longo da semana.";
export const KIT_UTM = { utm_source: "kit", utm_content: "metaforas" } as const;

export type KitItem = {
  id: string;
  theme: string;
  themeName: string;
  figure: string;
  question: string;
  body: string;
};

const pieces = new Map(
  (content.pieces as Array<{ id: string; body: Record<string, string> }>).map((p) => [p.id, p]),
);

export const KIT_ITEMS: KitItem[] = kit.items.map((i) => ({
  ...i,
  themeName: (kit.themes as Record<string, string>)[i.theme],
  body: pieces.get(i.id)?.body["pt-PT"] ?? "",
}));

export const KIT_THEMES = kit.themeOrder.map((theme) => ({
  theme,
  name: (kit.themes as Record<string, string>)[theme],
  items: KIT_ITEMS.filter((i) => i.theme === theme),
}));
