// @vitest-environment jsdom
import { StrictMode } from "react";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AuthForm } from "../src/components/AuthForm";

vi.mock("next-intl", () => ({ useLocale: () => "pt-PT", useTranslations: () => (key:string) => key }));
vi.mock("next-auth/react", () => ({ signIn: async () => { throw Error("offline"); } }));
vi.mock("@/i18n/navigation", () => ({Link:"a"}));
vi.mock("../src/components/BotCheck", () => ({
  BotTrap: () => null,
  BotCheck: ({onToken}:{onToken:(value:string)=>void}) =>
    <button type="button" onClick={()=>onToken("synthetic")}>solve</button>,
}));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function setup(mode:"login"|"register"="register", status=201) {
  const events:string[] = [];
  vi.stubGlobal("location",{origin:"https://mindwink.cognixhub.com",search:"?qa=1"});
  const send = vi.fn(async (url:string, init:RequestInit) => {
    if (url === "/api/register") {
      if (!status) throw Error("offline");
      return new Response("{}", {status});
    }
    events.push(JSON.parse(String(init.body)).event);
    return new Response(null,{status:204});
  });
  vi.stubGlobal("fetch",send);
  const view = render(<StrictMode><AuthForm mode={mode} sitekey="test" /></StrictMode>);
  return {events,send,view};
}

it("opens once and counts only the first interaction", () => {
  const {events,view}=setup();
  expect(events).toEqual(["register_open"]);
  const input=view.getByLabelText("email");
  fireEvent.keyDown(input);
  fireEvent.input(input,{target:{value:"private"}});
  fireEvent.pointerDown(input);
  expect(events).toEqual(["register_open","register_interact"]);
});

it("counts a solved challenge without sending the token or user data", () => {
  const {events,send,view}=setup();
  fireEvent.click(view.getByText("solve"));
  expect(events).toEqual(["register_open","register_solved"]);
  expect(send).toHaveBeenLastCalledWith("https://metrics.cognixhub.com/v1/count?qa=1",
    expect.objectContaining({credentials:"omit",referrerPolicy:"no-referrer",
      body:JSON.stringify({project:"mindwink",event:"register_solved"})}));
});

it.each([[201,"success"],[409,"error"],[0,"error"]] as const)("counts POST %i independently of sign-in",async (status,outcome)=>{
  const {events,view}=setup("register",status);
  fireEvent.click(view.getByText("solve"));
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(()=>expect(view.getByRole(outcome === "success" ? "status" : "alert")).toBeTruthy());
  fireEvent.click(view.getByText("solve"));
  expect(events).toEqual(["register_open","register_solved","register_submit_"+outcome]);
});

it("leaves login untracked",()=>{
  const {events,view}=setup("login");
  fireEvent.pointerDown(view.getByLabelText("email"));
  expect(events).toEqual([]);
});

it("describes the new password with its visible requirements only at registration", () => {
  const { view } = setup();
  const hint = view.getByText("passwordHint");
  expect(hint.id).toBeTruthy();
  expect(view.getByLabelText("password").getAttribute("aria-describedby")).toBe(hint.id);
  view.unmount();
  const login = setup("login").view;
  expect(login.getByLabelText("password").hasAttribute("aria-describedby")).toBe(false);
  expect(login.queryByText("passwordHint")).toBeNull();
});

it("leva a ponte inicial até ao POST, sem URL, convite ou substituição pelo CTA", async () => {
  const { LandingOrigin } = await import("../src/components/LandingOrigin");
  vi.stubGlobal("location", { origin: "https://mindwink.cognixhub.com",
    search: "?utm_source=cognixhub&utm_medium=ponte&utm_campaign=mindwink&convite=ABCD-EFGH" });
  const ref = vi.spyOn(document, "referrer", "get").mockReturnValue("https://www.google.pt/private?q=test");
  render(<LandingOrigin />).unmount();
  ref.mockRestore();
  const expected = { utmSource: "cognixhub", utmMedium: "ponte", utmCampaign: "mindwink", landingReferrer: "google.pt" };
  expect(JSON.parse(sessionStorage.getItem("mindwink.registration-origin")!)).toEqual(expected);
  const { send, view } = setup();
  vi.stubGlobal("location", { origin: "https://mindwink.cognixhub.com", search: "?utm_source=terapeutas" });
  fireEvent.click(view.getByText("solve"));
  fireEvent.submit(view.container.querySelector("form")!);
  await waitFor(() => expect(view.getByRole("status")).toBeTruthy());
  const body = send.mock.calls.find(([url]) => url === "/api/register")![1].body;
  expect(JSON.parse(String(body)).origin).toEqual(expected);
  expect(sessionStorage.getItem("mindwink.registration-origin")).toBeNull();
});

it("respeita a exclusão de estatísticas e tolera armazenamento indisponível", async () => {
  const { readOrigin } = await import("../src/components/LandingOrigin");
  vi.stubGlobal("location", { search: "?utm_source=guia&utm_content=private" });
  localStorage.setItem("cognixhub.mindwink.statistics-disabled", "1");
  expect(readOrigin()).toBeNull();
  localStorage.clear();
  vi.stubGlobal("sessionStorage", undefined);
  expect(readOrigin()).toEqual({ utmSource: "guia", utmMedium: null, utmCampaign: null, landingReferrer: null });
});

it("preserva apenas o domínio da entrada sem UTM ao seguir um CTA interno", async () => {
  const { LandingOrigin, readOrigin, clearOrigin } = await import("../src/components/LandingOrigin");
  vi.stubGlobal("location", { origin: "https://mindwink.cognixhub.com", search: "" });
  const ref = vi.spyOn(document, "referrer", "get").mockReturnValue("https://parentclasses.org/path?private");
  render(<LandingOrigin />).unmount();
  ref.mockRestore();
  vi.stubGlobal("location", { origin: "https://mindwink.cognixhub.com", search: "?utm_source=guia&utm_medium=ficha" });
  expect(readOrigin()).toEqual({ utmSource: "guia", utmMedium: "ficha", utmCampaign: null, landingReferrer: "parentclasses.org" });
  clearOrigin();
});
