// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import pt from "../src/messages/pt-PT.json";
import en from "../src/messages/en.json";
import { therapistConsentText, THERAPIST_CONSENT_VERSION, type ConsentLocale } from "../src/legal/consents/therapist-link-v1";

const actions = vi.hoisted(() => ({ preview: vi.fn(), connect: vi.fn(), refresh: vi.fn() }));
vi.mock("@/app/[locale]/(app)/connect/actions", () => ({ previewTherapistInvite: actions.preview, connectWithCode: actions.connect }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ children, href, ...props }: { children: ReactNode; href: string }) => <a href={href} {...props}>{children}</a>,
  useRouter: () => ({ refresh: actions.refresh }),
}));
const { ConnectForm } = await import("../src/components/ConnectForm");
const messages = { "pt-PT": pt, en };
const preview = (locale: ConsentLocale) => ({
  code: "ABCD-EFGH", linkId: "link1", therapistId: "therapist1",
  therapistName: "Ana Terapeuta", locale, textVersion: THERAPIST_CONSENT_VERSION,
});
function form(locale: ConsentLocale, requiresConsent = true) {
  return render(<NextIntlClientProvider locale={locale} messages={messages[locale]}>
    <ConnectForm initialCode="ABCD-EFGH" requiresConsent={requiresConsent} />
  </NextIntlClientProvider>);
}
beforeEach(() => {
  vi.clearAllMocks();
  actions.preview.mockImplementation(async ({ locale }) => ({ preview: preview(locale) }));
  actions.connect.mockResolvedValue({ ok: true });
});
afterEach(cleanup);

for (const locale of ["pt-PT", "en"] as const) {
  describe(`consent flow ${locale}`, () => {
    const text = therapistConsentText[locale];
    const m = messages[locale];
    async function review() {
      form(locale);
      // Flush the async transition and its focus effect before asserting focus.
      // Finding the checkbox alone can resolve before passive effects run.
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: m.connect.reviewInvite }));
      });
    }
    it("reviews without activating; exact text, identity, focused heading and unchecked box", async () => {
      await review();
      expect(actions.preview).toHaveBeenCalledWith({ code: "ABCD-EFGH", locale });
      expect(actions.connect).not.toHaveBeenCalled();
      expect(screen.getByText("Ana Terapeuta")).toBeTruthy();
      for (const key of ["introduction", "visible", "private", "withdrawal", "proof"] as const) {
        expect(screen.getByText(text[key])).toBeTruthy();
      }
      expect(document.activeElement).toBe(screen.getByRole("heading", { name: text.title }));
      expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(false);
      expect((screen.getByRole("button", { name: text.accept }) as HTMLButtonElement).disabled).toBe(true);
      fireEvent.submit(screen.getByRole("checkbox").closest("form")!);
      expect(actions.connect).not.toHaveBeenCalled();
    });
    it("refusal links to the account without an acceptance mutation", async () => {
      await review();
      expect(screen.getByRole("link", { name: text.decline }).getAttribute("href")).toBe("/today");
      expect(actions.connect).not.toHaveBeenCalled();
    });
    it("only sends explicit consent after checking and confirming", async () => {
      await review();
      fireEvent.click(screen.getByRole("checkbox"));
      fireEvent.click(screen.getByRole("button", { name: text.accept }));
      await screen.findByText(m.connect.done);
      expect(actions.connect).toHaveBeenCalledExactlyOnceWith({ code: "ABCD-EFGH", consent: {
        accepted: true, linkId: "link1", therapistId: "therapist1", locale,
        textVersion: THERAPIST_CONSENT_VERSION,
      } });
    });
    it("changing code resets the checkbox and reviewed identity", async () => {
      await review();
      fireEvent.click(screen.getByRole("checkbox"));
      fireEvent.click(screen.getByRole("button", { name: text.back }));
      actions.preview.mockResolvedValue({ preview: { ...preview(locale), linkId: "link2", therapistId: "therapist2", therapistName: "João Terapeuta" } });
      fireEvent.change(screen.getByLabelText(m.connect.codeLabel), { target: { value: "JKLM-NPQR" } });
      fireEvent.click(screen.getByRole("button", { name: m.connect.reviewInvite }));
      await screen.findByText("João Terapeuta");
      expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(false);
      expect(actions.connect).not.toHaveBeenCalled();
    });
    it("errors leave consent unconfirmed and permit review", async () => {
      await review();
      actions.connect.mockResolvedValue({ error: "invalid" });
      fireEvent.click(screen.getByRole("checkbox"));
      fireEvent.click(screen.getByRole("button", { name: text.accept }));
      expect((await screen.findByRole("alert")).textContent).toBe(m.connect.consentError);
      expect(screen.queryByText(m.connect.done)).toBeNull();
    });
    it("founder keeps the original one-step form, with no new copy or checkbox", async () => {
      form(locale, false);
      expect(screen.queryByRole("checkbox")).toBeNull();
      expect(screen.queryByText(text.title)).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: m.connect.submit }));
      await waitFor(() => expect(actions.connect).toHaveBeenCalledExactlyOnceWith({ code: "ABCD-EFGH" }));
      expect(actions.preview).not.toHaveBeenCalled();
    });
  });
}
