"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

/** Alterna entre pt-PT e en, preservando a rota atual. */
export function LocaleSwitcher({ className = "", preserveHash = false }: { className?: string; preserveHash?: boolean }) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("common");
  const other = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;

  return (
    <button
      type="button"
      onClick={() => {
        // Mantém a query (ex.: código de convite) ao mudar de idioma.
        const path = (pathname === "/registo" ? "/register" : pathname) + window.location.search;
        if (preserveHash && window.location.hash) {
          // A navegação do next-intl descarta o fragmento. O prefixo deixa a
          // reescrita de locale no servidor e o browser preserva o token.
          window.location.replace(`/${other}${path}${window.location.hash}`);
          return;
        }
        router.replace(path, { locale: other });
      }}
      className={`text-sm text-muted underline-offset-4 hover:text-ink hover:underline ${className}`}
    >
      {t("switchTo")}
    </button>
  );
}
