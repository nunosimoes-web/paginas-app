import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CrisisContacts } from "@/components/CrisisContacts";
import { PublicCount } from "@/components/PublicCount";
import { PublicHeader } from "@/components/PublicHeader";
import { Link } from "@/i18n/navigation";
import { seesNewExperience } from "@/lib/audience";
import { KIT_FOLLOW_UP, KIT_ITEMS, KIT_THEMES } from "@/lib/metaforas-kit";
import { getCurrentUser } from "@/lib/session";
import { CANONICAL_URL, isCanonicalDeploy } from "@/lib/site";
import { KitAccountLink, KitDownloadLink } from "./kit-links";

type Props = { params: Promise<{ locale: string }> };

const title = "30 metáforas terapêuticas · Kit gratuito para terapeutas";
const description =
  "Trinta metáforas em português de Portugal, com uma pergunta para a sessão em cada uma. Descarrega o PDF, sem registo, e continua a conversa com o cliente ao longo da semana.";
// Exemplos mostrados na página (ids do kit): uma imagem de ansiedade, de autocrítica e de mudança.
const SAMPLE_IDS = ["pc_2ba8e9066cb9", "pc_c5d0ac8f302c", "pc_8afd50a9e19c"];

async function checkAudience({ params }: Props) {
  const { locale } = await params;
  // Os amigos (founders) não veem nada de novo: para eles a página não existe.
  if (locale !== "pt-PT" || !seesNewExperience(await getCurrentUser())) notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  await checkAudience(props);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: CANONICAL_URL + "/terapeutas/metaforas" },
    // Só a produção (NEXTAUTH_URL canónico) é indexável; prévias ficam em noindex.
    ...(!isCanonicalDeploy() && { robots: { index: false, follow: false } }),
  };
}

export default async function MetaforasKitPage(props: Props) {
  await checkAudience(props);
  const landing = await getTranslations("landing");
  const samples = SAMPLE_IDS.map((id) => KIT_ITEMS.find((i) => i.id === id)!);

  return (
    <div className="flex min-h-dvh flex-col [&>header>div]:flex-wrap [&>header>div]:gap-y-3">
      <PublicHeader />
      <PublicCount event="kit_metaforas_view" />
      <main className="flex-1">
        <section className="mx-auto w-full max-w-3xl space-y-5 px-6 py-10 sm:py-14">
          <p className="font-serif text-sm tracking-wide text-accent-strong">Kit gratuito para terapeutas</p>
          <h1 className="font-serif text-4xl leading-[1.13] text-ink">30 metáforas terapêuticas</h1>
          <p className="text-lg leading-relaxed text-muted">
            Trinta imagens curtas, em português de Portugal, para levar uma conversa da sessão para a semana.
            Cada metáfora traz uma pergunta para a sessão e uma sugestão para a retomar com o cliente.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <KitDownloadLink label="Descarregar o PDF (grátis)" />
            <span className="text-sm text-muted">PDF A4 para imprimir · sem registo</span>
          </div>
          <div className="space-y-3 rounded-2xl border border-clay/25 bg-clay/5 p-5 text-sm leading-relaxed text-ink">
            <h2 className="font-serif text-lg">Peças ainda não revistas clinicamente</h2>
            <p>
              As peças são textos de bem-estar e ainda aguardam revisão por um profissional de saúde mental.
              Escolhe e adapta cada uma com o teu critério clínico.
            </p>
            <h2 className="pt-1 font-serif text-lg">{landing("disclaimerTitle")}</h2>
            <p>{landing("disclaimerBody")}</p>
          </div>
        </section>

        <section className="border-t border-line bg-surface/40">
          <div className="mx-auto w-full max-w-3xl space-y-6 px-6 py-12">
            <h2 className="font-serif text-2xl text-ink">O que vem no kit</h2>
            <ul className="grid gap-x-8 gap-y-1.5 text-sm text-ink sm:grid-cols-2">
              {KIT_THEMES.map((t) => (
                <li key={t.theme}>
                  {t.name} <span className="text-muted">· {t.items.length}</span>
                </li>
              ))}
            </ul>
            <h3 className="font-serif text-lg text-ink">Três exemplos</h3>
            <div className="space-y-4">
              {samples.map((s) => (
                <figure key={s.id} className="space-y-2 rounded-2xl border border-line bg-surface p-5">
                  <blockquote className="font-serif text-lg leading-relaxed text-ink">{s.body}</blockquote>
                  <figcaption className="text-sm leading-relaxed text-muted">
                    <span className="font-medium text-ink">Pergunta para a sessão:</span> {s.question}
                    <br />
                    <em>{KIT_FOLLOW_UP}</em>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto w-full max-w-3xl space-y-4 px-6 py-12">
            <h2 className="font-serif text-2xl text-ink">Como usar</h2>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink">
              <li>Escolhe uma metáfora com o cliente. Lê-a em voz alta e pergunta o que a imagem lhe diz.</li>
              <li>Usa a pergunta na sessão e adapta as palavras ao teu estilo.</li>
              <li>Continua ao longo da semana. Na sessão seguinte, o cliente decide o que quer contar.</li>
            </ol>
          </div>
        </section>

        <section className="border-t border-line bg-surface/40">
          <div className="mx-auto w-full max-w-3xl space-y-4 px-6 py-12">
            <h2 className="font-serif text-2xl text-ink">Continua com o cliente entre sessões</h2>
            <p className="text-sm leading-relaxed text-muted">
              No Mindwink, o cliente lê uma reflexão de um minuto por dia e escreve num diário privado. O convite só te
              liga a ele com o consentimento explícito do cliente. Criar conta e ligar-te a clientes é gratuito.
            </p>
            <KitAccountLink label={landing("therapistCta")} />
            <div className="space-y-2 pt-4">
              <CrisisContacts />
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-3xl flex-wrap gap-4 px-6 py-7 text-sm text-muted">
          <Link href="/terapeutas" className="hover:text-ink">Para terapeutas</Link>
          <Link href="/support" className="hover:text-ink">{landing("footerSupport")}</Link>
          <Link href="/privacy" className="hover:text-ink">{landing("footerPrivacy")}</Link>
          <Link href="/terms" className="hover:text-ink">{landing("footerTerms")}</Link>
        </div>
      </footer>
    </div>
  );
}
