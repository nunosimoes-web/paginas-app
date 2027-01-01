// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AuthForm } from "../src/components/AuthForm";

const state = vi.hoisted(() => ({ locale: "", fail: () => {}, ready: () => {} }));
vi.mock("next/script", () => ({
  default: ({ onError, onReady }: { onError: () => void; onReady: () => void }) => {
    state.fail = onError;
    state.ready = onReady;
    return null;
  },
}));
vi.mock("next-intl", () => ({ useLocale: () => state.locale, useTranslations: () => (key: string) => key }));
vi.mock("next-auth/react", () => ({ signIn: vi.fn() }));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

// Therapists now have the email fallback too (tests/register-fallback-form.test.tsx); only invites stay locked.
const entries: Record<string, string>[] = [{ convite: "TEST-0001" }];
for (const locale of ["pt-PT", "en"]) for (const entry of entries) {
  it.each(["error", "stall"])(locale + " " + Object.keys(entry)[0] + " SDK %s", async failure => {
    vi.useFakeTimers();
    state.locale = locale;
    const send = vi.fn<typeof fetch>(async () => Response.json({}, { status: 400 }));
    vi.stubGlobal("fetch", send);
    const view = render(<AuthForm mode="register" sitekey="fake" emailFallbackEnabled entryParams={entry} />);
    const form = view.container.querySelector("form")!;
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const fields = { displayName: "Test", email: "test@example.invalid", password: "example-only" };
    for (const [id, value] of Object.entries(fields)) {
      fireEvent.change(form.querySelector("#" + id)!, { target: { value } });
    }
    function blocked() {
      expect(submit.disabled).toBe(true);
      fireEvent.submit(form);
      expect(send).not.toHaveBeenCalled();
      expect(view.queryByText("fallbackNotice")).toBeNull();
    }
    blocked();
    if (failure === "error") act(() => state.fail());
    else {
      act(() => vi.advanceTimersByTime(19999));
      expect(view.queryByRole("alert")).toBeNull();
      act(() => vi.advanceTimersByTime(1));
    }
    expect(view.getByRole("alert").textContent).toMatch(locale === "en" ? /didn’t load/ : /carregar a verificação/);
    expect(view.getByRole("link").getAttribute("href")).toBe("mailto:hello@mindwink.cognixhub.com");
    expect(form.innerHTML).not.toContain("TEST-0001");
    blocked();
    fireEvent.click(view.getByRole("button", { name: locale === "en" ? /Retry/ : /Tentar/ }));
    const script = document.head.querySelector<HTMLScriptElement>("script")!;
    expect(script.src).toBe("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
    expect(script.referrerPolicy).toBe("no-referrer");
    expect(view.queryByRole("alert")).toBeNull();
    blocked();
    const mount = vi.fn<(el: HTMLElement, options: Record<string, (v?: string) => void>) => string>(() => "widget");
    vi.stubGlobal("turnstile", { render: mount, reset: vi.fn(), remove: vi.fn() });
    fireEvent.load(script);
    act(() => { state.fail(); state.ready(); });
    expect(mount).toHaveBeenCalledOnce();
    const options = mount.mock.calls[0][1];
    blocked();
    act(() => options.callback("first"));
    expect(submit.disabled).toBe(false);
    act(() => options["expired-callback"]());
    blocked();
    act(() => options.callback("fresh"));
    await act(async () => { fireEvent.click(submit); });
    expect(send).toHaveBeenCalledOnce();
    const [url, init] = send.mock.calls[0];
    expect(url).toBe("/api/register");
    expect(init?.method).toBe("POST");
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({ ...fields, ...entry, "cf-turnstile-response": "fresh" });
    expect(body).not.toHaveProperty("turnstile-fallback");
    view.unmount();
    expect(script.isConnected).toBe(false);
  });
}
