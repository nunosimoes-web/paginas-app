import { cache } from "react";
import { notFound } from "next/navigation";
import { seesNewExperience } from "@/lib/audience";
import { getCurrentUser } from "@/lib/session";
import { isCanonicalDeploy } from "@/lib/site";
import { toolPath, toolUrls } from "@/lib/feeling-tool";
import { Picker } from "./picker";
import { quadrants } from "./words";

type Props = { params: Promise<{ locale: string }>; searchParams?: Promise<{ qa?: string }> };
const current = cache(getCurrentUser);

async function info({ params }: Props) {
  const { locale } = await params;
  if ((locale !== "pt-PT" && locale !== "en") || !seesNewExperience(await current())) notFound();
  const en = locale === "en";
  return {
    locale, en, url: toolUrls[locale],
    name: en ? "Name what you feel" : "Dá nome ao que sentes",
    description: en
      ? "Choose a word for what you feel and how strong it feels. Take a short reflection with you, with no account needed."
      : "Escolhe uma palavra para o que sentes e diz quão forte é. Leva uma pequena reflexão contigo, sem criar conta.",
  } as const;
}

export async function generateMetadata(props: Props) {
  const { name, description, url } = await info(props);
  const title = name + " · Mindwink";
  return {
    title: { absolute: title }, description,
    openGraph: { title, description, url, type: "website", siteName: "Mindwink" },
    alternates: { canonical: url, languages: toolUrls },
    robots: { index: isCanonicalDeploy(), follow: isCanonicalDeploy() },
  };
}

export default async function Tool(props: Props) {
  const { locale, en, name, description, url } = await info(props);
  const qa = (await props.searchParams)?.qa === "1" ? "?qa=1" : "";
  const schema = {
    "@context": "https://schema.org", "@type": "WebApplication",
    name, description, url, inLanguage: locale, isAccessibleForFree: true,
    applicationCategory: "LifestyleApplication", operatingSystem: "Any",
  };
  return <div className="dawn min-h-dvh px-4 py-6">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    <header className="mx-auto flex max-w-4xl items-center justify-between text-accent-strong">
      <span className="font-serif text-2xl">Mindwink</span>
      <a className="p-2 text-sm underline underline-offset-4" lang={en ? "pt-PT" : "en"}
        href={(en ? "" : "/en") + toolPath + qa}>{en ? "Português" : "English"}</a>
    </header>
    <main className="mx-auto max-w-4xl text-center">
      <h1 className="my-6 font-serif text-4xl leading-tight sm:text-5xl">{name}</h1>
      <Picker locale={locale} groups={quadrants(locale)} />
    </main>
    <footer className="mx-auto mt-10 max-w-4xl border-t border-line pt-5 text-center text-sm text-muted">
      {en ? "This is not therapy or a diagnosis." : "Isto não é terapia nem diagnóstico."}
    </footer>
  </div>;
}
