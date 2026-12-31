// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BotCheck } from "../src/components/BotCheck";

const script = vi.hoisted(() => ({ ready: () => {} }));
vi.mock("next/script", () => ({
  default: ({onReady}: {onReady: () => void}) => { script.ready = onReady; return null; },
}));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each([254, 284, 300, 342])("fits a %i px registration column and retries without submitting", width => {
  vi.useFakeTimers();
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(width);
  const reset = vi.fn(), token = vi.fn(), submit = vi.fn();
  const mount = vi.fn((_element: HTMLElement, options: {size?: string; callback: (value: string) => void}) => {
    expect(options.size ?? "normal").toBe(width < 300 ? "compact" : "normal");
    return "widget";
  });
  vi.stubGlobal("turnstile", {render: mount, reset, remove: vi.fn()});
  const view = render(<form onSubmit={submit}><BotCheck sitekey="test" action="register" locale="pt" onToken={token} /></form>);
  act(() => script.ready());
  act(() => vi.advanceTimersByTime(15000));
  expect(reset).not.toHaveBeenCalled();
  fireEvent.click(view.getByRole("button", {name: /Tentar/}));
  expect(reset).toHaveBeenCalledWith("widget");
  expect(submit).not.toHaveBeenCalled();
  expect(token.mock.calls).toEqual([[""]]);
  act(() => mount.mock.calls[0][1].callback("verified"));
  act(() => vi.advanceTimersByTime(16000));
  expect(view.queryByRole("button")).toBeNull();
  expect(token).toHaveBeenLastCalledWith("verified");
});
