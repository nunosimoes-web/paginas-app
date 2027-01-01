"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { SignOutButton } from "./SignOutButton";

type Item = { href: string; key: string };

export function AppNav({
  isTherapist,
  hasPlus,
  showNewExperience,
}: {
  isTherapist: boolean;
  hasPlus: boolean;
  showNewExperience: boolean;
}) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const items: Item[] = [
    { href: "/today", key: "today" },
    { href: "/checkin", key: "checkin" },
    { href: "/journal", key: "journal" },
    { href: "/journey", key: "journey" },
    // Contas novas veem «Percursos» mesmo sem Plus: a página mostra os percursos
    // e explica o que o Plus abre. Sem este link, quem está no gratuito nunca
    // chegava a saber que eles existem. Os amigos continuam sem o ver.
    ...(showNewExperience ? [{ href: "/percursos", key: "programs" }] : []),
    ...(hasPlus && showNewExperience
      ? [{ href: "/semana", key: "weekly" }]
      : []),
    ...(showNewExperience ? [{ href: "/corpo", key: "body" }] : []),
    ...(isTherapist ? [{ href: "/therapist", key: "therapist" }] : []),
    { href: "/settings", key: "settings" },
  ];

  return (
    <header className="border-b border-line bg-surface/80 backdrop-blur">
      <nav
        aria-label="Principal"
        className="mx-auto flex w-full max-w-2xl flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3"
      >
        <Link
          href="/today"
          className="font-serif text-lg font-medium text-accent-strong"
        >
          Mindwink
        </Link>
        {showNewExperience && (
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="app-navigation-links"
            className="ml-auto rounded-md border border-line px-3 py-2 text-sm text-ink sm:hidden"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true">☰ </span>
            {t("menu")}
          </button>
        )}
        <ul
          id="app-navigation-links"
          className={`flex-1 flex-wrap items-center gap-x-3.5 gap-y-1 text-sm ${
            showNewExperience
              ? `${menuOpen ? "flex" : "hidden"} order-last basis-full sm:order-none sm:flex sm:basis-auto`
              : "flex"
          }`}
        >
          {items.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={
                    active
                      ? "font-medium text-ink underline decoration-accent decoration-2 underline-offset-8"
                      : "text-muted transition hover:text-ink"
                  }
                >
                  {t(item.key)}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-3 text-sm">
          <Link
            href="/support"
            className="text-muted underline-offset-4 hover:text-ink hover:underline"
          >
            {t("support")}
          </Link>
          <LocaleSwitcher />
          <SignOutButton className="text-muted underline-offset-4 hover:text-ink hover:underline" />
        </div>
      </nav>
    </header>
  );
}
