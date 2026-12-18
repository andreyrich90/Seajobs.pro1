"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

// The free test, with the test and rank the reader had chosen when they
// pressed the locked "Full test" (?test=&rank= on this cached page).
export default function FreeTestLink({ label }: { label: string }) {
  const [href, setHref] = useState("/test-prep?from=full");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const out = new URLSearchParams({ from: "full" });
    const test = q.get("test");
    const rank = q.get("rank");
    if (test === "marlins" || test === "ces") out.set("test", test);
    if (rank && /^[a-z0-9]{1,20}$/.test(rank)) out.set("rank", rank);
    setHref(`/test-prep?${out.toString()}`);
  }, []);
  return (
    <Link href={href} className="inline-flex items-center gap-2 rounded-xl border border-brass/40 px-4 py-2.5 text-sm font-bold text-brassInk transition hover:bg-brass/10">
      {label} <ArrowRight size={15} />
    </Link>
  );
}
