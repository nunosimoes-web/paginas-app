"use client";

import { Link } from "@/i18n/navigation";

function countClick() {
  // A navegação não depende do contador. Nunca enviar o tema ou a peça.
  void fetch("/api/track/subscribe?source=read_plus", {
    method: "POST",
    keepalive: true,
    referrerPolicy: "no-referrer",
  }).catch(() => {});
}

export function ReadPlusLink({ label }: { label: string }) {
  return (
    <Link
      href="/precos#plus"
      onClick={countClick}
      className="w-full text-sm text-accent-strong underline underline-offset-4"
    >
      {label}
    </Link>
  );
}
