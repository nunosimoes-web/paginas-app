// @vitest-environment jsdom
// O formulário de registo leva a campanha (já validada no servidor) até ao POST; sem campanha não manda nada.
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AuthForm } from "../src/components/AuthForm";

vi.mock("next-intl", () => ({ useLocale: () => "pt-PT", useTranslations: () => (key: string) => key }));
vi.mock("next-auth/react", () => ({ signIn: async () => { throw Error("offline"); } }));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
vi.mock("../src/components/BotCheck", () => ({
  BotTrap: () => null,
  BotCheck: ({ onToken }: { onToken: (v: string) => void }) => <button type="button" onClick={() => onToken("synthetic")}>solve</button>,
}));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

async function submit(attribution?: { source: string; campaign: "diaspora" }) {
  vi.stubGlobal("location", { origin: "http://localhost", search: "" });
  const send = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => new Response("{}", { status: 201 }));
  vi.stubGlobal("fetch", send);
  const view = render(<AuthForm mode="register" sitekey="test" attribution={attribution ?? null} />);
  fireEvent.input(view.getByLabelText("email"), { target: { value: "leadshortcut+teste@gmail.com" } });
  fireEvent.input(view.getByLabelText("password"), { target: { value: "umaboapass" } });
  fireEvent.click(view.getByText("solve"));
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(send.mock.calls.some(([u]) => u === "/api/register")).toBe(true));
  const call = send.mock.calls.find(([u]) => u === "/api/register")!;
  return JSON.parse(String(call[1]?.body)) as Record<string, unknown>;
}

it("manda utmSource e utmCampaign quando a pessoa veio da campanha", async () => {
  const body = await submit({ source: "faps", campaign: "diaspora" });
  expect(body).toMatchObject({ utmSource: "faps", utmCampaign: "diaspora" });
});

it("sem campanha não manda campos de atribuição", async () => {
  const body = await submit();
  expect(body).not.toHaveProperty("utmSource");
  expect(body).not.toHaveProperty("utmCampaign");
});
