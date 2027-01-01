// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
import en from "../src/messages/en.json";
import { AuthForm } from "../src/components/AuthForm";

const state = vi.hoisted(() => ({ locale: "pt-PT", signIn: vi.fn(), assign: vi.fn(), fallback: (() => {}) as (v: boolean) => void, token: (() => {}) as (v: string) => void }));
vi.mock("next-intl", () => ({
  useLocale: () => state.locale,
  useTranslations: (ns: string) => (key: string) => {
    const messages = (state.locale === "en" ? en : pt) as unknown as Record<string, Record<string, string>>;
    return messages[ns]?.[key] ?? key;
  },
}));
vi.mock("next-auth/react", () => ({ signIn: (...a: unknown[]) => state.signIn(...a) }));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
vi.mock("../src/components/BotCheck", () => ({
  BotTrap: () => null,
  BotCheck: ({ onToken, onFallback }: { onToken: (v: string) => void; onFallback: (v: boolean) => void }) => {
    state.token = onToken; state.fallback = onFallback; return null;
  },
}));
beforeEach(() => { state.assign = vi.fn(); state.signIn = vi.fn(async () => ({ ok: true })); vi.stubGlobal("location", { origin: "https://preview.example", search: "", hash: "", assign: state.assign }); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function setup(locale: "pt-PT" | "en", response: () => Response, entryParams: Record<string, string> = {}, enabled = true) {
  state.locale = locale;
  const send = vi.fn<typeof fetch>(async url => String(url) === "/api/register" ? response() : new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", send);
  const view = render(<AuthForm mode="register" sitekey="test" entryParams={entryParams} emailFallbackEnabled={enabled} />);
  fireEvent.change(view.container.querySelector("#email")!, { target: { value: "leadshortcut+teste@gmail.com" } });
  fireEvent.change(view.container.querySelector("#password")!, { target: { value: "umaboapass" } });
  const button = () => view.container.querySelector('button[type="submit"]') as HTMLButtonElement;
  const body = () => JSON.parse(String(send.mock.calls.find(c => c[0] === "/api/register")![1]?.body));
  return { view, send, button, body };
}
const act = (f: () => void) => import("@testing-library/react").then(m => m.act(f));

it.each([["pt-PT", "Vamos confirmar o seu email antes de entrar.", "Criar conta"], ["en", "We’ll confirm your email before you sign in.", "Create account"]] as const)(
  "%s: the button stays off until the fallback, then enables with one short line", async (locale, line, label) => {
    const { view, button } = setup(locale, () => new Response("{}", { status: 201 }));
    expect(button().disabled).toBe(true);
    expect(button().textContent).toBe(label);
    expect(view.queryByText(line)).toBeNull();
    await act(() => state.fallback(true));
    expect(button().disabled).toBe(false);
    expect(view.getByText(line)).toBeTruthy();
  });

it("normal path: token sent, no fallback flag, signed in as before", async () => {
  const { view, body, button } = setup("pt-PT", () => new Response(JSON.stringify({ ok: true }), { status: 201 }));
  await act(() => state.token("tok"));
  expect(button().disabled).toBe(false);
  expect(view.queryByText(/Vamos confirmar/)).toBeNull();
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(state.signIn).toHaveBeenCalled());
  expect(body()["cf-turnstile-response"]).toBe("tok");
  expect(body()).not.toHaveProperty("turnstile-fallback");
  expect(state.signIn.mock.calls[0][1]).toEqual({ email: "leadshortcut+teste@gmail.com", password: "umaboapass", redirect: false });
});

it("fallback path: no token in the body, account is pending, NO sign-in, confirmation message shown", async () => {
  const { view, body, button } = setup("pt-PT", () => new Response(JSON.stringify({ ok: true, verification: "email" }), { status: 201 }));
  await act(() => state.fallback(true));
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(view.getByText(pt.auth.verificationSent)).toBeTruthy());
  expect(body()).toMatchObject({ "turnstile-fallback": true });
  expect(body()).not.toHaveProperty("cf-turnstile-response");
  expect(state.signIn).not.toHaveBeenCalled();
  expect(state.assign).not.toHaveBeenCalled();
  expect(button().textContent).toBe(pt.auth.resendVerification);
});

it("fallback rate limit shows a plain message and keeps the form", async () => {
  const { view } = setup("en", () => new Response(JSON.stringify({ error: "rate_limited" }), { status: 429 }));
  await act(() => state.fallback(true));
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(view.getByRole("alert").textContent).toBe(en.auth.errorRateLimited));
  expect(state.signIn).not.toHaveBeenCalled();
});

it("a token that arrives late switches back to the normal path", async () => {
  const { view, body } = setup("pt-PT", () => new Response(JSON.stringify({ ok: true }), { status: 201 }));
  await act(() => state.fallback(true));
  await act(() => { state.token("late"); state.fallback(false); });
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(state.signIn).toHaveBeenCalled());
  expect(body()["cf-turnstile-response"]).toBe("late");
});

const strictEntries: Record<string, string>[] = [{ convite: "ABCD-EFGH" }];
it.each(strictEntries)("requires a token for %o even on direct submit", async entry => {
  const { view, button, send, body } = setup("pt-PT", () => Response.json({ ok: true }, { status: 201 }), entry);
  expect(state.fallback).toBeUndefined();
  expect(button().disabled).toBe(true);
  fireEvent.submit(view.container.querySelector("form")!);
  expect(send.mock.calls.some(([url]) => url === "/api/register")).toBe(false);
  await act(() => state.token("synthetic"));
  fireEvent.click(button());
  await waitFor(() => expect(state.signIn).toHaveBeenCalledOnce());
  expect(body()).toMatchObject({ ...entry, "cf-turnstile-response": "synthetic" });
  expect(body()).not.toHaveProperty("turnstile-fallback");
});

it("resends with a late token and stays on the email step", async () => {
  let n = 0;
  const { view, button, send } = setup("pt-PT", () => Response.json({ verification: "email" }, { status: ++n === 1 ? 201 : 200 }));
  await act(() => state.fallback(true));
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(button().textContent).toBe(pt.auth.resendVerification));
  await act(() => { state.token("synthetic"); state.fallback(false); });
  fireEvent.click(button());
  await waitFor(() => expect(view.getByText(pt.auth.verificationSent)).toBeTruthy());
  const attempts = send.mock.calls.filter(([url]) => url === "/api/register").map(c => JSON.parse(String(c[1]?.body)));
  expect(attempts[0]["turnstile-fallback"]).toBe(true);
  expect(attempts[1]["cf-turnstile-response"]).toBe("synthetic");
  expect(view.queryByRole("alert")).toBeNull();
  expect(state.signIn).not.toHaveBeenCalled();
});

it("rollback leaves the individual form locked until Turnstile succeeds", () => {
  const { button } = setup("pt-PT", () => Response.json({}), {}, false);
  expect(state.fallback).toBeUndefined();
  expect(button().disabled).toBe(true);
});

it("therapist entry gets the same email fallback as individuals, and keeps the entry in the request", async () => {
  const { view, button, body } = setup("pt-PT", () => Response.json({ ok: true, verification: "email" }, { status: 201 }), { perfil: "terapeuta" });
  expect(button().disabled).toBe(true);
  await act(() => state.fallback(true));
  expect(button().disabled).toBe(false);
  expect(view.getByText(pt.auth.fallbackNotice)).toBeTruthy();
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(view.getByText(pt.auth.verificationSent)).toBeTruthy());
  expect(body()).toMatchObject({ perfil: "terapeuta", "turnstile-fallback": true });
  expect(body()).not.toHaveProperty("cf-turnstile-response");
  expect(state.signIn).not.toHaveBeenCalled();
});
