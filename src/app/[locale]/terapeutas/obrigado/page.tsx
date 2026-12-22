import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PublicHeader } from "@/components/PublicHeader";
import { Card } from "@/components/ui";

// Confirmação do pedido de acesso antecipado. Nunca indexada.
export const metadata: Metadata = {
  title: "Pedido recebido · Mindwink",
  robots: { index: false, follow: false },
};

export default async function TherapistThanksPage() {
  const en = (await getLocale()) === "en";
  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-12">
        <Card className="space-y-4 p-7">
          <h1 className="font-serif text-2xl text-ink">{en ? "Request received" : "Pedido recebido"}</h1>
          <p className="text-sm leading-relaxed text-muted">
            {en
              ? "Thank you. If the address is correct, you will get a short confirmation by email. We will only write to you about early access for therapists."
              : "Obrigado. Se o endereço estiver correto, vais receber uma confirmação curta por email. Só te escrevemos sobre o acesso antecipado para terapeutas."}
          </p>
          <p className="text-sm">
            <Link href="/terapeutas" className="font-medium text-accent-strong underline-offset-4 hover:underline">
              {en ? "Back to the therapists page" : "Voltar à página para terapeutas"}
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
}
