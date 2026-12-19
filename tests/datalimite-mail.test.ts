import { expect, it } from "vitest";
import { compose, composeConfirm } from "../datalimite/lib/mail.js";

const base = "https://www.datalimite.pt";
const unsubUrl = `${base}/cancelar/?t=abc`;
const privacyUrl = `${base}/privacidade/`;
const preferencesUrl = `${base}/confirmar/#sectores=abc`;
const options = {
  base,
  unsubUrl,
  sectors: [],
  today: "2026-12-19",
  prazos: [{ id: "iva", titulo: "IVA mensal", ocorrencias: ["2026-12-20"] }],
};
const otherBrand = /prospermelody|p[aá]ginas\s*(?:e|&(?:amp;)?)\s*met[aá]foras|paginas-?metaforas|\bnif\b|cognixhub|leadshortcut|payrange|leak\s*radar|mindwink|parent\s*classes|gymboree|playlab|som[aá]signal/i;

it.each([
  ["confirmation", () => composeConfirm({ ...options, confirmUrl: `${base}/confirmar/?t=abc` })],
  ["welcome with preferences", () => compose({ ...options, kind: "welcome" })],
  ["weekly digest", () => compose({ ...options, kind: "weekly" })],
] as const)("%s uses the datalimite.pt footer in HTML and plain text", (kind, render) => {
  const message = render();
  expect(message).not.toBeNull();
  const { subject, html, text } = message!;
  expect(subject).not.toMatch(otherBrand);
  expect(html).not.toMatch(otherBrand);
  expect(text).not.toMatch(otherBrand);
  expect(html).toContain(`>datalimite.pt · <a href="${unsubUrl}"`);
  expect(html).toContain(`href="${privacyUrl}"`);
  expect(text).toContain(`datalimite.pt\nCancelar a subscrição: ${unsubUrl}\nPrivacidade: ${privacyUrl}`);
  if (kind === "welcome with preferences") {
    expect(html).toContain(`href="${preferencesUrl}"`);
    expect(text).toContain(preferencesUrl);
  }
});
