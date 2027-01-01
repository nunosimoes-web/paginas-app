// @vitest-environment jsdom
import { StrictMode } from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { RegisterView } from "../src/components/RegisterView";

beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("envia uma vista por carregamento (mesmo em StrictMode), do mesmo domínio e sem dados", () => {
  const track = vi.fn().mockResolvedValue({});
  vi.stubGlobal("fetch", track);
  render(<StrictMode><RegisterView therapist={false} /></StrictMode>);
  expect(track.mock.calls).toEqual([["/api/track/register", { method: "POST", keepalive: true, headers: { "X-Register-Event": "view" } }]]);
});

it("distingue o caminho de terapeuta e marca o QA", () => {
  const track = vi.fn().mockResolvedValue({});
  vi.stubGlobal("fetch", track);
  window.history.pushState({}, "", "/register?perfil=terapeuta&qa=1");
  render(<RegisterView therapist />);
  expect(track.mock.calls[0][1].headers).toEqual({ "X-Register-Event": "view_therapist", "X-Mindwink-QA": "1" });
  window.history.pushState({}, "", "/");
});

it("respeita a opção de desligar estatísticas e nunca falha se o pedido falhar", () => {
  const track = vi.fn().mockRejectedValue(new Error("offline"));
  vi.stubGlobal("fetch", track);
  localStorage.setItem("cognixhub.mindwink.statistics-disabled", "1");
  render(<RegisterView therapist={false} />);
  expect(track).not.toHaveBeenCalled();
  cleanup(); localStorage.clear();
  expect(() => render(<RegisterView therapist={false} />)).not.toThrow();
  expect(track).toHaveBeenCalledOnce();
});
