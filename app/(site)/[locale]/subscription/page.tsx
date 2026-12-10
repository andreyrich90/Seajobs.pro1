"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SubscriptionView from "@/components/SubscriptionView";
import { supabase } from "@/lib/supabase/client";

// The plans and prices, open to everyone (the owner's wish, 10 December 2026:
// "see the plans" used to land a visitor on the sign-in screen). A signed-in
// seafarer is sent on to the cabinet's page, where the buttons pay; anyone
// else sees the same view with registration in place of checkout.
export default function PublicSubscriptionPage() {
  const router = useRouter();
  const [guest, setGuest] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase.from("profiles").select("role").eq("id", session.user.id).maybeSingle();
        if (data?.role === "seafarer") {
          router.replace(`/seafarer/subscription${window.location.search}`);
          return;
        }
      }
      if (active) setGuest(true);
    })().catch(() => { if (active) setGuest(true); });
    return () => { active = false; };
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1">
        {guest ? <SubscriptionView guest /> : <div className="p-8 text-sm text-mist">…</div>}
      </main>
      <Footer />
    </div>
  );
}
