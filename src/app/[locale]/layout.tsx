import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import "../globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  return {
    // Título descritivo na página inicial (antes era só «Mindwink»); as outras
    // páginas continuam «Página · Mindwink».
    title: { default: t("homeTitle"), template: `%s · ${t("appName")}` },
    description: t("tagline"),
    // Ícone no ecrã do telemóvel (iPhone). O manifesto (app/manifest.ts) cobre o Android.
    icons: {
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    // Pré-visualização quando alguém partilha um link (WhatsApp, email, redes):
    // sem isto, o link de convite de um terapeuta chegava sem título nem texto.
    openGraph: {
      type: "website",
      siteName: t("appName"),
      title: t("appName"),
      description: t("tagline"),
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    <html lang={locale} className={`${inter.variable} ${lora.variable}`}>
      <body className="min-h-dvh bg-paper text-ink">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
