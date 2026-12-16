// Conta o clique no servidor: sem cookies, sem identificadores, sem esperar.
export function countPlus(event: "view" | "click", source?: "free-start" | "third") {
  try {
    const headers: Record<string, string> = { "X-Plus-Event": event };
    if (typeof location !== "undefined" && new URLSearchParams(location.search).get("qa") === "1") {
      headers["X-Mindwink-QA"] = "1";
    }
    if (source) headers["X-Plus-Source"] = source;
    void fetch("/api/track/subscribe", { method: "POST", keepalive: true, headers }).catch(() => {});
  } catch {
    // contar nunca bloqueia o clique
  }
}
