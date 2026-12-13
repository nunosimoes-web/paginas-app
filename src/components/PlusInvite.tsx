"use client";

import { useEffect, useRef } from "react";
import { Link } from "@/i18n/navigation";

function track(event: "view" | "click") {
  void fetch("/api/track/subscribe", {
    method: "POST",
    headers: { "X-Plus-Event": event, "X-Plus-Source": "third" },
    keepalive: true,
  }).catch(() => {});
}

export function PlusInvite({ label }: { label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useRef(false);
  function view() {
    if (seen.current) return;
    seen.current = true;
    track("view");
  }
  useEffect(() => {
    if (!box.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        view();
        observer.disconnect();
      }
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className="mt-4 border-t border-line pt-4 text-sm">
      <Link href="/precos#plus" prefetch={false}
        className="font-medium text-accent-strong underline underline-offset-4"
        onClick={() => { view(); track("click"); }}>
        {label}
      </Link>
    </div>
  );
}
