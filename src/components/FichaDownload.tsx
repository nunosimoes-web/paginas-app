"use client";

import { countPublic } from "@/components/PublicCount";
import { styles } from "@/components/ui";

// Botão de descarga da ficha em PDF. Conta só o slug da ficha (nome do evento),
// com o contador agregado que já existe e o mesmo opt-out.
export function FichaDownload({ href, event, pages }: { href: string; event: Parameters<typeof countPublic>[0]; pages: number }) {
  return <a className={styles.btnPrimary} href={href} download onClick={() => countPublic(event)}
    aria-describedby="ficha-formato">Descarregar a ficha (PDF)
    <span id="ficha-formato" className="sr-only"> Ficheiro PDF, A4, {pages} páginas.</span></a>;
}
