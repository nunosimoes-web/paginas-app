import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { CrisisContacts } from "@/components/CrisisContacts";
import { getCurrentUser } from "@/lib/session";
import { campaignView } from "@/lib/ano-novo-2027";
import { Pergunta } from "./pergunta";

// Rascunho: nunca indexável, em nenhum domínio, enquanto o Nuno não publicar.
// Para publicar: remover `robots` daqui e acrescentar o caminho ao sitemap (PR à parte).
export function generateMetadata(): Metadata {
  return {
    title: "A tua pergunta para 2027",
    description: "Escolhe uma pergunta para levar para 2027 e escreve sobre ela quando quiseres.",
    robots: { index: false, follow: false },
  };
}

export default async function Pergunta2027Page() {
  const locale = await getLocale();
  if (locale !== "pt-PT") notFound();

  const user = await getCurrentUser();
  const view = campaignView(user);
  // Amigos (founder): sem conteúdo, sem contagem, sem mensagem. Voltam à app.
  if (view === "redirect") redirect({ href: "/today", locale });

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-5xl items-center px-6 py-4">
          <Link href="/" className="font-serif text-lg font-medium text-accent-strong">Mindwink</Link>
        </div>
      </header>
      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div aria-hidden className="dawn pointer-events-none absolute inset-x-0 top-0 h-3/4" />
          <div className="rise relative mx-auto w-full max-w-3xl space-y-6 px-6 py-12 sm:py-20">
            <p className="font-serif text-sm tracking-wide text-accent-strong">Ano Novo</p>
            <h1 className="font-serif text-4xl leading-[1.13] text-ink sm:text-5xl">A tua pergunta para 2027</h1>
            <p className="max-w-2xl text-lg leading-relaxed text-muted">
              Em vez de uma lista de resoluções, uma pergunta. Escolhe um tema e leva a pergunta contigo
              para o ano novo. Podes responder-lhe no diário, ao teu ritmo, só para ti.
            </p>
            <Pergunta member={view === "member"} />
          </div>
        </section>
        <section className="mx-auto w-full max-w-3xl space-y-4 px-6 pb-16">
          <p className="text-sm leading-relaxed text-muted">
            O Mindwink é um diário privado com perguntas para pensar. Não substitui apoio psicológico.
          </p>
          <CrisisContacts />
        </section>
      </main>
    </div>
  );
}
