// Presença no telemóvel e título: manifesto, ícones e título descritivo.
// (Antes: /manifest.webmanifest e /apple-touch-icon.png davam 404 e o título era só «Mindwink».)
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
import en from "../src/messages/en.json";
import manifest from "../src/app/manifest";

const locale = vi.hoisted(() => ({ current: "pt-PT" }));
vi.mock("next-intl/server", async () => {
  const ptM = (await import("../src/messages/pt-PT.json")).default;
  const enM = (await import("../src/messages/en.json")).default;
  return {
    getTranslations: async (namespace: string) =>
      createTranslator({
        locale: locale.current,
        messages: locale.current === "en" ? enM : ptM,
        namespace: namespace as never,
      }),
  };
});
vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "inter" }),
  Lora: () => ({ variable: "lora" }),
}));

const { generateMetadata } = await import("../src/app/[locale]/layout");

/** Lê largura e altura do cabeçalho IHDR de um PNG. */
function pngSize(path: string): [number, number] {
  const b = readFileSync(path);
  expect(b.subarray(1, 4).toString("ascii")).toBe("PNG");
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

describe("manifest.webmanifest", () => {
  const m = manifest();

  it("tem nome descritivo, nome curto, arranque e modo app", () => {
    expect(m.name).toBe(pt.common.homeTitle);
    expect(m.short_name).toBe("Mindwink");
    expect(m.start_url).toBe("/today");
    expect(m.display).toBe("standalone");
    expect(m.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("cada ícone existe em public/ com o tamanho declarado (192, 512 e maskable)", () => {
    const icons = m.icons ?? [];
    expect(icons.map((i) => i.sizes)).toEqual(["192x192", "512x512", "512x512"]);
    expect(icons.some((i) => i.purpose === "maskable")).toBe(true);
    for (const icon of icons) {
      const file = resolve("public", icon.src.replace(/^\//, ""));
      expect(existsSync(file), icon.src).toBe(true);
      const [w, h] = pngSize(file);
      expect(`${w}x${h}`).toBe(icon.sizes);
    }
  });

  it("não fala de preços nem de marcas protegidas", () => {
    expect(JSON.stringify(m)).not.toMatch(/€|\bPlus\b|Gymboree/i);
  });
});

describe("apple-touch-icon e título", () => {
  it("apple-touch-icon.png existe em public/ com 180×180", () => {
    expect(pngSize(resolve("public/apple-touch-icon.png"))).toEqual([180, 180]);
  });

  it.each([
    ["pt-PT", pt.common.homeTitle, "um minuto por dia"],
    ["en", en.common.homeTitle, "a minute a day"],
  ])("%s: título por omissão descritivo, outras páginas «X · Mindwink», ícone Apple declarado", async (loc, title, phrase) => {
    locale.current = loc;
    const meta = await generateMetadata();
    expect(title).toContain(phrase);
    expect(meta.title).toEqual({ default: title, template: "%s · Mindwink" });
    const icons = meta.icons as { apple: Array<{ url: string; sizes: string }> };
    expect(icons.apple[0]).toMatchObject({ url: "/apple-touch-icon.png", sizes: "180x180" });
  });
});
