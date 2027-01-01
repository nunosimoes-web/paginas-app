import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { PrintButton } from "@/components/PrintButton";
import { seesNewExperience } from "@/lib/audience";
import {
  emotionDiaryCbtAnswer as answer,
  emotionDiaryCbtDescription,
  emotionDiaryCbtPath,
  emotionDiaryCbtTitle as title,
} from "@/lib/emotion-diary-cbt";
import { getCurrentUser } from "@/lib/session";
import { CANONICAL_URL, isCanonicalDeploy } from "@/lib/site";
import { GuideStructuredData } from "../guide-structured-data";
import { GuideStart } from "../[slug]/start";

type Props = { params: Promise<{ locale: string }> };

const fields = ["O que aconteceu?", "Que pensamento me ocorreu?", "Que emoção senti?", "O que fiz a seguir?"];
const example = [
  ["O que aconteceu?", "Enviei uma proposta de manhã e às cinco ainda não tinha resposta."],
  ["Que pensamento me ocorreu?", "Pensei que não tinham gostado."],
  ["Que emoção senti?", "Receio."],
  ["O que fiz a seguir?", "Voltei a ler o email três vezes."],
];

async function checkAudience({ params }: Props) {
  const { locale } = await params;
  if (locale !== "pt-PT" || !seesNewExperience(await getCurrentUser())) notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  await checkAudience(props);
  return {
    title: { absolute: title },
    description: emotionDiaryCbtDescription,
    alternates: { canonical: CANONICAL_URL + emotionDiaryCbtPath },
    ...(!isCanonicalDeploy() && { robots: { index: false, follow: false } }),
  };
}

export default async function EmotionDiaryCbt(props: Props) {
  await checkAudience(props);
  const query = new URLSearchParams({ utm_source: "mindwink", utm_medium: "internal", utm_campaign: "guias", utm_content: "diario-de-emocoes-tcc" });
  return (
    <main className="mx-auto max-w-2xl space-y-7 px-6 py-10 leading-7 print:max-w-none print:space-y-4 print:p-0">
      <Link href="/" className="font-serif text-xl text-accent-strong print:hidden">Mindwink</Link>
      <article className="space-y-5">
        <GuideStructuredData url={CANONICAL_URL + emotionDiaryCbtPath} locale="pt-PT" title={title} answer={answer} />
        <h1 className="font-serif text-4xl leading-tight print:text-2xl print:hidden">Diário de emoções na TCC</h1>
        <p className="text-xl leading-8 print:hidden">{answer}</p>

        <div className="space-y-5 print:hidden">
          <h2 className="pt-4 font-serif text-2xl">Como se preenche</h2>
          <p>Na terapia cognitivo-comportamental (TCC), o registo de pensamentos serve para separar o que aconteceu do que pensaste e do que sentiste. Escolhe um momento concreto, com poucos minutos de duração, e responde a quatro perguntas, uma linha para cada:</p>
          <ol className="list-decimal space-y-2 pl-6">
            <li><strong>O que aconteceu?</strong> Só os factos, como os descreverias a alguém que lá não esteve.</li>
            <li><strong>Que pensamento me ocorreu?</strong> A frase que te passou pela cabeça.</li>
            <li><strong>Que emoção senti?</strong> Uma palavra chega, por exemplo receio, tristeza ou irritação.</li>
            <li><strong>O que fiz a seguir?</strong> A ação, mesmo que tenha sido não fazer nada.</li>
          </ol>
          <p>Se o teu terapeuta te propôs um registo de pensamentos, combina com ele que campos usar. Estes quatro servem para começar.</p>

          <h2 className="pt-4 font-serif text-2xl">Um exemplo: quarta-feira, à saída do trabalho</h2>
          <dl className="space-y-3 rounded-2xl border border-line bg-surface p-5">
            {example.map(([question, reply]) => <div key={question}>
              <dt className="text-sm font-medium text-muted">{question}</dt>
              <dd>{reply}</dd>
            </div>)}
          </dl>
        </div>

        <section aria-labelledby="ficha-titulo" className="space-y-4 rounded-2xl border border-line p-5 print:border-0 print:p-0">
          <h2 id="ficha-titulo" className="font-serif text-2xl print:text-xl">Ficha para imprimir</h2>
          <p className="print:hidden">Imprime a ficha em branco e escreve à mão. Escolhe o que partilhar e guarda a folha contigo.</p>
          <p className="hidden print:block">Data e hora: ______________________</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {fields.map(field => <li key={field} className="min-h-28 rounded-xl border border-line bg-surface p-3 text-sm print:min-h-56 print:border-neutral-500">{field}</li>)}
          </ul>
          <p className="hidden print:block">Qual das quatro linhas te surpreendeu mais ao reler? Assinala-a se quiseres falar dela na consulta.</p>
          <PrintButton label="Imprimir ficha" />
        </section>

        <div className="space-y-5 print:hidden">
          <h2 className="pt-4 font-serif text-2xl">Para levar à consulta</h2>
          <p>Qual das quatro linhas te surpreendeu mais ao reler? Assinala essa linha se quiseres falar dela.</p>
          <p>Este registo não substitui acompanhamento profissional e não serve para diagnosticar nem para decidir tratamentos. Se precisas de falar com alguém, liga para o SNS 24 (808 24 24 24) e escolhe a opção 4, aconselhamento psicológico, disponível 24 horas por dia. Numa situação grave ou de risco de vida, liga 112 (INEM).</p>

          <h2 className="pt-4 font-serif text-2xl">Preferes escrever no telemóvel?</h2>
          <p>Podes fazer o mesmo registo no diário do Mindwink.</p>
          <GuideStart href={"/register?" + query} />

          <p className="text-sm">
            As perguntas são inspiradas no{" "}
            <a href="https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/thought-record/" className="text-accent-strong underline" lang="en">Thought record</a>{" "}
            do NHS.
          </p>
        </div>
      </article>
      <nav aria-label="Guias relacionados" className="grid gap-3 border-t border-line pt-6 print:hidden">
        <Link href="/guias/como-fazer-um-diario-de-emocoes" className="text-accent-strong underline">Como fazer um diário de emoções</Link>
        <Link href="/guias/o-que-escrever-no-diario-entre-sessoes-de-terapia" className="text-accent-strong underline">O que escrever no diário entre sessões de terapia</Link>
        <Link href="/guias/terapia-cognitivo-comportamental" className="text-accent-strong underline">Terapia cognitivo-comportamental</Link>
      </nav>
    </main>
  );
}
