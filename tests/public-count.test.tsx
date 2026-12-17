// @vitest-environment jsdom
import { StrictMode, type ComponentProps } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PublicCount } from "../src/components/PublicCount";
import { PricingActions } from "../src/components/PricingActions";

vi.mock("@/i18n/navigation", () => ({
  Link: ({children,onClick}: ComponentProps<"a">) => <a onClick={onClick}>{children}</a>,
}));

const track = vi.fn().mockRejectedValue(new Error("offline"));
beforeEach(() => {
  vi.stubGlobal("location", { origin: "https://mindwink.cognixhub.com" });
  vi.stubGlobal("fetch", track);
});
afterEach(() => { cleanup(); track.mockClear(); localStorage.clear(); vi.unstubAllGlobals(); });

function events() {
  return track.mock.calls.filter(([url]) => url === "https://metrics.cognixhub.com/v1/count")
    .map(([,options]) => {
      expect(options).toMatchObject({credentials:"omit",referrerPolicy:"no-referrer",keepalive:true});
      return JSON.parse(options.body);
    });
}

it.each(["precos_view","terapeutas_view"] as const)("counts %s once", event => {
  render(<StrictMode><PublicCount event={event} /></StrictMode>);
  expect(events()).toEqual([{project:"mindwink",event}]);
});

it("respects the existing opt-out", () => {
  localStorage.setItem("cognixhub.mindwink.statistics-disabled","1");
  render(<PublicCount event="precos_view" />);
  expect(track).not.toHaveBeenCalled();
});

it.each([
  [false,"Assinar","subscribe_month_click"],
  [false,"Assinar · anual","subscribe_year_click"],
  [true,"Assinar","subscribe_register_click"],
] as const)("login required %s, %s sends only %s", async (login,label,event) => {
  render(<PricingActions plan="plus_month" planYear="plus_year" countIntent
    locale="pt-PT" requireLogin={login} subscribeLabel="Assinar" />);
  fireEvent.click(screen.getByText(label));
  if (!login) await screen.findByRole("alert");
  expect(events()).toEqual([{project:"mindwink",event}]);
});

it("counts a therapist registration click without credentials or personal data", async () => {
  const { RegisterLink } = await import("../src/app/[locale]/terapeutas/register-link");
  render(<RegisterLink label="Criar conta de terapeuta" />);
  fireEvent.click(screen.getByText("Criar conta de terapeuta"));
  expect(events()).toEqual([{ project: "mindwink", event: "entry_click" }, { project: "mindwink", event: "therapist_click" }]);
});
