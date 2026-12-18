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
  await waitFor(()=>expect(view.getByRole("alert")).toBeTruthy());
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

it("puts required credentials before the optional name only on signup", () => {
  const { view } = setup();
  const fields = Array.from(view.container.querySelectorAll("input"));
  expect(fields.map(field => [field.id, field.required])).toEqual([
    ["email", true],
    ["password", true],
    ["displayName", false],
  ]);
  view.unmount();
  expect(setup("login").view.container.querySelector("#displayName")).toBeNull();
});
