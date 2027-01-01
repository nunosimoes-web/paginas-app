// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BotCheck, FALLBACK_AFTER_MS } from "../src/components/BotCheck";

const script = vi.hoisted(() => ({ ready: () => {}, fail: () => {} }));
vi.mock("next/script", () => ({
  default: ({ onReady, onError }: { onReady: () => void; onError: () => void }) => { script.ready = onReady; script.fail = onError; return null; },
}));
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

type Options = Record<string, (value?: string) => unknown>;
function setup(action = "register") {
  vi.useFakeTimers();
  const mount = vi.fn<(el: HTMLElement, o: Options) => string>(() => "widget");
  vi.stubGlobal("turnstile", { render: mount, reset: vi.fn(), remove: vi.fn() });
  const onFallback = vi.fn(), onToken = vi.fn();
  render(<BotCheck sitekey="test" action={action} locale="pt" onToken={onToken} onFallback={onFallback} />);
  return { mount, onFallback, onToken, options: () => mount.mock.calls[0][1] };
}

it("offers the fallback after 20 s without a token, not before", () => {
  const { onFallback } = setup();
  act(() => script.ready());
  act(() => vi.advanceTimersByTime(FALLBACK_AFTER_MS - 1));
  expect(onFallback).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1));
  expect(onFallback).toHaveBeenCalledWith(true);
});

it("offers the fallback even if the Cloudflare script never runs (blocked or hanging)", () => {
  const { onFallback, mount } = setup();
  act(() => vi.advanceTimersByTime(FALLBACK_AFTER_MS));
  expect(mount).not.toHaveBeenCalled();
  expect(onFallback).toHaveBeenCalledWith(true);
});

it("offers it at once when the script fails to load, on widget error, on expiry and on the interactive timeout", () => {
  const a = setup(); act(() => script.fail()); expect(a.onFallback).toHaveBeenCalledWith(true); cleanup();
  const b = setup(); act(() => script.ready()); act(() => b.options()["error-callback"]()); expect(b.onFallback).toHaveBeenCalledWith(true); cleanup();
  const c = setup(); act(() => script.ready()); act(() => c.options()["expired-callback"]()); expect(c.onFallback).toHaveBeenCalledWith(true); cleanup();
  const d = setup(); act(() => script.ready()); act(() => d.options()["timeout-callback"]()); expect(d.onFallback).toHaveBeenCalledWith(true);
});

it("a token ends the fallback and stops the timer", () => {
  const { onFallback, options, onToken } = setup();
  act(() => script.ready());
  act(() => options().callback("verified"));
  expect(onToken).toHaveBeenLastCalledWith("verified");
  expect(onFallback).toHaveBeenLastCalledWith(false);
  onFallback.mockClear();
  act(() => vi.advanceTimersByTime(60000));
  expect(onFallback).not.toHaveBeenCalled();
});

it("only registration gets a fallback: other forms keep the gate", () => {
  const { onFallback } = setup("support");
  act(() => script.ready());
  act(() => vi.advanceTimersByTime(60000));
  expect(onFallback).not.toHaveBeenCalled();
});
