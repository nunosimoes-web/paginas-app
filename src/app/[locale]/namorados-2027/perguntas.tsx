"use client";

import { useState } from "react";
import { PublicCount, countPublic } from "@/components/PublicCount";
import { Link } from "@/i18n/navigation";
import { styles } from "@/components/ui";
import { THEMES, registerHref } from "@/lib/namorados-2027";

/**
 * A escolha fica só neste ecrã: não vai ao servidor, não se guarda, não há
 * campo de texto nem email. O único efeito é o `utm_content` do link de registo.
 */
export function Perguntas({ member }: { member: boolean }) {
  const [id, setId] = useState(THEMES[0].id);
  const [turn, setTurn] = useState(0);
  const theme = THEMES.find((t) => t.id === id) ?? THEMES[0];
  const question = theme.questions[turn % theme.questions.length];
  const hasMore = theme.questions.length > 1;

  return (
    <div className="rounded-2xl border border-line bg-surface p-7 shadow-[0_18px_50px_-16px_rgba(47,43,38,0.22)]">
      {!member && <PublicCount event="namorados_view" />}
      <h2 className="text-sm font-medium text-ink" id="escolher-tema">Escolhe um tema</h2>
      <div role="group" aria-labelledby="escolher-tema" className="mt-3 flex flex-wrap gap-2">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={t.id === id}
            onClick={() => { setId(t.id); setTurn(0); }}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              t.id === id
                ? "border-accent bg-accent-soft text-accent-strong"
                : "border-line bg-paper text-muted hover:border-accent"
            }`}
          >
            {t.theme}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-6 min-h-[9rem] font-serif text-2xl leading-relaxed text-ink">
        {question.text}
      </p>
      {hasMore && (
        <button
          type="button"
          onClick={() => setTurn((n) => n + 1)}
          className="text-sm font-medium text-accent-strong underline underline-offset-4"
        >
          Outra pergunta deste tema
        </button>
      )}
      <div className="mt-5 space-y-2 border-t border-line pt-4">
        {member ? (
          <Link href="/today" className={styles.btnPrimary}>Ir para o meu diário</Link>
        ) : (
          <a
            href={registerHref(id)}
            className={styles.btnPrimary}
            onClick={() => countPublic("namorados_register")}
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
