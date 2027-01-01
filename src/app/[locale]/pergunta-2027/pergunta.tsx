"use client";

import { useState } from "react";
import { PublicCount, countPublic } from "@/components/PublicCount";
import { Link } from "@/i18n/navigation";
import { styles } from "@/components/ui";
import { QUESTIONS, registerHref } from "@/lib/ano-novo-2027";

/**
 * A escolha fica só neste ecrã: não vai ao servidor, não se guarda, não há
 * campo de texto nem email. O único efeito é o `utm_content` do link de registo.
 */
export function Pergunta({ member }: { member: boolean }) {
  const [id, setId] = useState(QUESTIONS[0].id);
  const chosen = QUESTIONS.find((q) => q.id === id) ?? QUESTIONS[0];

  return (
    <div className="rounded-2xl border border-line bg-surface p-7 shadow-[0_18px_50px_-16px_rgba(47,43,38,0.22)]">
      {!member && <PublicCount event="ano_novo_view" />}
      <h2 className="text-sm font-medium text-ink" id="escolher-pergunta">Escolhe um tema</h2>
      <div role="group" aria-labelledby="escolher-pergunta" className="mt-3 flex flex-wrap gap-2">
        {QUESTIONS.map((q) => (
          <button
            key={q.id}
            type="button"
            aria-pressed={q.id === id}
            onClick={() => setId(q.id)}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              q.id === id
                ? "border-accent bg-accent-soft text-accent-strong"
                : "border-line bg-paper text-muted hover:border-accent"
            }`}
          >
            {q.theme}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-6 min-h-[7rem] font-serif text-2xl leading-relaxed text-ink">
        {chosen.text}
      </p>
      <div className="mt-5 space-y-2 border-t border-line pt-4">
        {member ? (
          <Link href="/today" className={styles.btnPrimary}>Ir para o meu diário</Link>
        ) : (
          <a
            href={registerHref(id)}
            className={styles.btnPrimary}
            onClick={() => countPublic("ano_novo_register")}
          >
            Começar grátis
          </a>
        )}
        <p className="text-xs text-muted">
          Criar conta é grátis e não pede cartão. Nada do que escolheres aqui é guardado ou enviado.
        </p>
      </div>
    </div>
  );
}
