// @vitest-environment jsdom
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Visit } from "../src/app/[locale]/terapeutas/Visit";

it("sends one visit on mount, none during server rendering", async () => {
  const post = vi.fn().mockResolvedValue(null);
  vi.stubGlobal("fetch", post);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const root = createRoot(document.createElement("div"));
  try {
    renderToString(<Visit />);
    expect(post).not.toHaveBeenCalled();
    await act(async () => root.render(<StrictMode><Visit /></StrictMode>));
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith("/api/track/terapeutas", expect.objectContaining({
      method: "POST", headers: { "X-Therapist-View": "1" },
    }));
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
