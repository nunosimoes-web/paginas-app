// @vitest-environment jsdom
// Contadores do kit: cookieless, só na produção, só com os eventos novos.
import type { ComponentProps } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { KitAccountLink, KitDownloadLink } from "../src/app/[locale]/terapeutas/metaforas/kit-links";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ children, onClick, href }: ComponentProps<"a">) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} onClick={onClick}>{children}</a>
  ),
}));
const track = vi.fn().mockRejectedValue(new Error("offline"));
beforeEach(() => {
  vi.stubGlobal("location", { origin: "https://mindwink.cognixhub.com", search: "" });
  vi.stubGlobal("fetch", track);
});
afterEach(() => { cleanup(); track.mockClear(); localStorage.clear(); vi.unstubAllGlobals(); });

const sent = () => track.mock.calls.map(([url, o]) => {
  expect(url).toBe("https://metrics.cognixhub.com/v1/count");
  expect(o).toMatchObject({ credentials: "omit", referrerPolicy: "no-referrer", keepalive: true });
  return JSON.parse(o.body);
});

it("conta uma descarga por clique, sem registo e sem cookies", () => {
  render(<KitDownloadLink label="Descarregar" />);
  const a = screen.getByRole("link", { name: "Descarregar" });
  expect(a.getAttribute("href")).toBe("/kit/30-metaforas-terapeuticas-mindwink.pdf");
  expect(sent()).toEqual([]);
  fireEvent.click(a);
  expect(sent()).toEqual([{ project: "mindwink", event: "kit_metaforas_download" }]);
});

it("liga à criação de conta de terapeuta com utm_source=kit e utm_content=metaforas", () => {
  render(<KitAccountLink label="Criar conta" />);
  const a = screen.getByRole("link", { name: "Criar conta" });
  expect(JSON.parse(a.getAttribute("href")!)).toEqual({
    pathname: "/register",
    query: { perfil: "terapeuta", utm_source: "kit", utm_content: "metaforas" },
  });
  fireEvent.click(a);
  expect(sent()).toEqual([{ project: "mindwink", event: "kit_metaforas_register_click" }]);
});

it("respeita a opção de desativar estatísticas", () => {
  localStorage.setItem("cognixhub.mindwink.statistics-disabled", "1");
  render(<KitDownloadLink label="Descarregar" />);
  fireEvent.click(screen.getByRole("link", { name: "Descarregar" }));
  expect(track).not.toHaveBeenCalled();
});
