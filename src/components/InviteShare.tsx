"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { routing } from "@/i18n/routing";
import { styles } from "@/components/ui";

/** Caminho do convite (com prefixo de idioma quando não é o idioma por omissão). */
export function invitePath(code: string, locale: string): string {
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  return `${prefix}/convite/${code}`;
}

/**
 * Link do convite e mensagem pronta a enviar. O Mindwink não envia nada:
 * o terapeuta copia e manda pelo canal onde já fala com a pessoa.
 */
export function InviteShare({ code }: { code: string }) {
  const t = useTranslations("therapist");
  const locale = useLocale();
  const [copied, setCopied] = useState<"link" | "message" | null>(null);

  const link = () => `${window.location.origin}${invitePath(code, locale)}`;

  async function copy(kind: "link" | "message") {
    const text = kind === "link" ? link() : t("inviteMessage", { link: link() });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
    } catch {
      // sem acesso à área de transferência: o código continua visível
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => copy("link")}
        className={styles.btnGhost}
      >
        {copied === "link" ? t("linkCopied") : t("copyLink")}
      </button>
      <button
        type="button"
        onClick={() => copy("message")}
        className={styles.btnGhost}
      >
        {copied === "message" ? t("messageCopied") : t("copyMessage")}
      </button>
    </div>
  );
}
