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
  expect(view.queryByRole("button")).toBeNull();
  act(() => vi.advanceTimersByTime(15000));
  expect(reset).not.toHaveBeenCalled();
  fireEvent.click(view.getByRole("button", {name: /Tentar/}));
  expect(reset).toHaveBeenCalledWith("widget");
  expect(submit).not.toHaveBeenCalled();
  expect(token.mock.calls).toEqual([[""]]);
  act(() => mount.mock.calls[0][1].callback("verified"));
  act(() => vi.advanceTimersByTime(31000));
  expect(view.queryByRole("button")).toBeNull();
  expect(token).toHaveBeenLastCalledWith("verified");
});

it("keeps the human prompt intact until timeout or success", () => {
  vi.useFakeTimers();
  const reset = vi.fn(), token = vi.fn();
  const mount = vi.fn<(el: HTMLElement, options: Record<string, (value?: string) => void>) => string>(() => "widget");
  vi.stubGlobal("turnstile", {render: mount, reset, remove: vi.fn()});
  const view = render(<BotCheck sitekey="test" action="register" locale="pt" onToken={token} />);
  act(() => script.ready());
  const options = mount.mock.calls[0][1];
  act(() => vi.advanceTimersByTime(23000));
  expect(view.queryByRole("button")).toBeNull();
  act(() => options["before-interactive-callback"]());
  act(() => vi.advanceTimersByTime(60000));
  expect(view.getByRole("status").textContent).toContain("Assinala");
  expect(view.queryByRole("button")).toBeNull();
  expect(token).not.toHaveBeenCalled();
  expect(reset).not.toHaveBeenCalled();
  act(() => options["timeout-callback"]());
  act(() => options["after-interactive-callback"]());
  expect(token).toHaveBeenLastCalledWith("");
  fireEvent.click(view.getByRole("button", {name: /Tentar/}));
  expect(reset).toHaveBeenCalledTimes(1);
  act(() => options["before-interactive-callback"]());
  act(() => options.callback("verified"));
  act(() => options["after-interactive-callback"]());
  expect(token).toHaveBeenLastCalledWith("verified");
  expect(view.getByRole("status").textContent).toBe("");
  expect(view.queryByRole("button")).toBeNull();
});
