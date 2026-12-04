"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { renewMembership } from "../../actions";

export function RenewButton({ slug, passId }: { slug: string; passId: string }) {
  const [pending, setPending] = useState(false);

  async function renew() {
    setPending(true);
    try {
      const result = await renewMembership({ slug, passId });
      if (result.ok) {
        window.location.href = result.authorizationUrl;
        return; // leaving the page, keep the spinner
      }
      toast.error(result.error);
    } catch {
      toast.error("Network error. Please check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <Button
      className="mt-5 w-full bg-[#6355ff] text-white hover:bg-[#5042e5]"
      size="lg"
      disabled={pending}
      onClick={() => void renew()}
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : null}
      Renew with Paystack
    </Button>
  );
}
