import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { seesNewExperience } from "@/lib/audience";
import { getCurrentUser } from "@/lib/session";
import { CANONICAL_URL, isCanonicalDeploy } from "@/lib/site";
import {
  therapyJournalNotesAnswer as answer,
  therapyJournalNotesPath,
  therapyJournalNotesTitle as title,
} from "@/lib/therapy-journal-notes";
import { GuideStructuredData } from "../guide-structured-data";

type Props = { params: Promise<{ locale: string }> };

async function checkAudience({ params }: Props) {
  const { locale } = await params;
  if (locale !== "pt-PT" || !seesNewExperience(await getCurrentUser())) notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  await checkAudience(props);
  return {
    title: { absolute: title },
    description: answer,
    alternates: { canonical: CANONICAL_URL + therapyJournalNotesPath },
    ...(!isCanonicalDeploy() && { robots: { index: false, follow: false } }),
  };
}

export default async function TherapyJournalNotes(props: Props) {
  await checkAudience(props);
  return (
    <main className="mx-auto max-w-2xl space-y-7 px-6 py-10 leading-7">
      <Link href="/" className="font-serif text-xl text-accent-strong">Mindwink</Link>
      <article className="space-y-5">
        <GuideStructuredData url={CANONICAL_URL + therapyJournalNotesPath} locale="pt-PT" title={title} answer={answer} />
        <h1 className="font-serif text-4xl leading-tight">{title}</h1>
        <p className="text-xl leading-8">{answer}</p>

        <h2 className="pt-4 font-serif text-2xl">Quatro linhas para começar</h2>
        <ol className="list-decimal space-y-2 pl-6">
          <li><strong>Situação.</strong> Onde estavas e o que aconteceu?</li>
          <li><strong>Emoção.</strong> O que sentiste naquele momento?</li>
          <li><strong>Pensamento.</strong> Que frase te passou pela cabeça?</li>
          <li><strong>Pergunta.</strong> Que parte gostarias de perceber melhor na próxima sessão?</li>
        </ol>

        <h2 className="pt-4 font-serif text-2xl">Exemplo de uma entrada</h2>
        <blockquote className="space-y-2 border-l-2 border-accent pl-5">
          <p>Na terça-feira, pediram-me para ficar até mais tarde e eu disse que sim.</p>
          <p>Senti irritação e receio de desiludir a equipa.</p>
          <p>Pensei: «Se disser que não, vão achar que não quero ajudar.»</p>
          <p>Na próxima sessão quero perguntar: «O que me ajudaria a pedir tempo para responder?»</p>
        </blockquote>

        <p>Antes da sessão, escolhe a frase que gostarias de partilhar. Podes ler só essa frase ou contar o episódio pelas tuas palavras. Se já combinaste um exercício com o teu terapeuta, segue o formato que combinaram.</p>
        <p>
          As três primeiras perguntas são inspiradas no{" "}
          <a
            href="https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/thought-record/"
            className="text-accent-strong underline"
            lang="en"
          >Thought record</a>{" "}
          do NHS, um exercício de terapia cognitivo-comportamental. A quarta pergunta serve para preparares o que queres falar na sessão.
        </p>
      </article>
    </main>
  );
}
