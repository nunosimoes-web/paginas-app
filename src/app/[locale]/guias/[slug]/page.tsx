import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/session";
import { seesNewExperience } from "@/lib/audience";
import { guides } from "@/lib/guides";
import { CANONICAL_URL, isCanonicalDeploy } from "@/lib/site";
import { GuideStart } from "./start";

type Props = { params: Promise<{ locale: string; slug: string }> };

async function guideFor({ params }: Props) {
  const { locale, slug } = await params;
  const guide = guides.find(g => g.slug === slug);
  if (!guide || locale !== "pt-PT" || !seesNewExperience(await getCurrentUser())) notFound();
  return guide;
}

export async function generateMetadata(props: Props) {
  const g = await guideFor(props);
  return {
    title: { absolute: g.title }, description: g.answer,
    alternates: { canonical: CANONICAL_URL + "/guias/" + g.slug },
    ...(!isCanonicalDeploy() && { robots: { index: false, follow: false } }),
  };
}

export default async function Guide(props: Props) {
  const g = await guideFor(props);
  const query = new URLSearchParams({ utm_source: "mindwink", utm_medium: "internal", utm_campaign: "guias", utm_content: g.slug });
  if (g.therapist) query.set("perfil", "terapeuta");
  return <main className="mx-auto max-w-2xl space-y-7 px-6 py-10 leading-7">
    <Link href="/" className="font-serif text-xl text-accent-strong">Mindwink</Link>
    <article className="space-y-5">
      <h1 className="font-serif text-4xl leading-tight">{g.title}</h1>
      <p className="text-xl leading-8">{g.answer}</p>
      <h2 className="pt-4 font-serif text-2xl">{g.heading}</h2>
      <blockquote className="border-l-2 border-accent pl-5 text-lg">{g.example}</blockquote>
      <p>{g.detail}</p><p>{g.next}</p>
      <GuideStart key={g.slug} href={"/register?" + query} />
    </article>
    <nav aria-label="Outras perguntas" className="grid gap-3 border-t border-line pt-6">
      {guides.filter(other => other !== g).map(other =>
        <Link key={other.slug} href={"/guias/" + other.slug} className="text-accent-strong underline">{other.title}</Link>)}
    </nav>
  </main>;
}
