"use client";

import { useQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { statusApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

const GREETING = "Hi, I need help with my Gamb account.";

/** wa.me link for the team's help number, with a short greeting typed in. null when no number is set. */
export function whatsappLink(digits: string): string | null {
  return /^\d{8,15}$/.test(digits) ? `https://wa.me/${digits}?text=${encodeURIComponent(GREETING)}` : null;
}

/** "Need help? Chat with us on WhatsApp", shown only when the team has set a number. */
export function WhatsAppHelp({ className, label = "Need help? Chat with us on WhatsApp" }: { className?: string; label?: string }) {
  const { data } = useQuery({ queryKey: qk.status, queryFn: statusApi.get, staleTime: 60_000 });
  const href = data ? whatsappLink(data.supportWhatsapp) : null;
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("flex items-center justify-center gap-2 rounded-xl border border-[#25d366]/40 bg-[#25d366]/10 px-3 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-[#25d366]/20", className)}
    >
      <span className="grid size-7 place-items-center rounded-full bg-[#25d366] text-white" aria-hidden>
        <MessageCircle className="size-4" />
      </span>
      {label}
      <span className="sr-only">(opens WhatsApp)</span>
    </a>
  );
}
