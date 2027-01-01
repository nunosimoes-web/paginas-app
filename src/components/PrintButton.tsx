"use client";

import { styles } from "@/components/ui";

// Abre a janela de impressão do navegador. Não recolhe nem envia nada.
export function PrintButton({ label }: { label: string }) {
  return <button type="button" className={`${styles.btnPrimary} print:hidden`} onClick={() => window.print()}>{label}</button>;
}
