import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { seesNewExperience } from "@/lib/audience";
import { guideIndex } from "@/lib/guide-index";
import { getCurrentUser } from "@/lib/session";
import { CANONICAL_URL, isCanonicalDeploy } from "@/lib/site";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (locale !== "pt-PT") notFound();

  return {
    title: { absolute: "Guias do Mindwink" },
    alternates: { canonical: CANONICAL_URL + "/guias" },
    ...(!isCanonicalDeploy() && { robots: { index: false, follow: false } }),
  };
}

export default async function GuidesHub({ params }: Props) {
  const { locale } = await params;
  if (locale !== "pt-PT" || !seesNewExperience(await getCurrentUser())) notFound();

  return <main className="mx-auto max-w-2xl space-y-7 px-6 py-10 leading-7">
    <Link href="/" className="font-serif text-xl text-accent-strong">Mindwink</Link>
    <h1 className="font-serif text-4xl leading-tight">Guias do Mindwink</h1>
    <ul className="space-y-3">
      {guideIndex.filter(({ url }) => url.startsWith(CANONICAL_URL + "/guias/")).map(({ url, title }) =>
        <li key={url}>
          <Link href={new URL(url).pathname} className="text-accent-strong underline">{title}</Link>
        </li>)}
    </ul>
  </main>;
}
