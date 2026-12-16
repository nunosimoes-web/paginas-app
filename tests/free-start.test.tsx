// @vitest-environment jsdom
import { StrictMode, type ComponentProps } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FreeStartLink } from "../src/components/PricingActions";

vi.mock("@/i18n/navigation", () => ({
  Link: (props: ComponentProps<"a">) => <a {...props} />,
}));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it.each([["pt-PT", "Começar grátis"], ["en", "Start for free"]])(
  "%s keeps the register destination and counts one view and one click even if tracking fails",
  (locale, name) => {
    const track = vi.fn().mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", track);
    render(<StrictMode><FreeStartLink locale={locale} /></StrictMode>);
    const link = screen.getByRole("link", { name });
    expect(link.getAttribute("href")).toBe("/register");
    expect(track).toHaveBeenCalledOnce();
    expect(fireEvent.click(link)).toBe(true);
    expect(track.mock.calls).toEqual(["view", "click"].map(event => [
      "/api/track/subscribe",
      { method: "POST", keepalive: true, headers: { "X-Plus-Event": event, "X-Plus-Source": "free-start" } },
    ]));
  },
);

it("marks both internal counters on a QA pricing page", () => {
  const track = vi.fn().mockResolvedValue({});
  vi.stubGlobal("fetch", track);
  vi.stubGlobal("location", { search: "?qa=1" });
  render(<FreeStartLink locale="en" />);
  fireEvent.click(screen.getByRole("link"));
  expect(track.mock.calls.map(([, options]) => options.headers["X-Mindwink-QA"])).toEqual(["1", "1"]);
});
