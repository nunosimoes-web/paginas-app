"use client";

import { useEffect, useRef } from "react";
import { Link } from "@/i18n/navigation";
import { countPlus } from "@/lib/count-plus";

export function PlusInvite({ label }: { label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useRef(false);
  function view() {
    if (seen.current) return;
    seen.current = true;
    countPlus("view", "third");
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
        onClick={() => { view(); countPlus("click", "third"); }}>
        {label}
      </Link>
    </div>
  );
}
