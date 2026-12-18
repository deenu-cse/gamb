"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/** Responsible play: a gentle reminder every N minutes of play, as configured in Profile. */
export function SessionReminder({ minutes }: { minutes: number }) {
  useEffect(() => {
    const started = Date.now();
    const t = setInterval(() => {
      const mins = Math.round((Date.now() - started) / 60_000);
      toast.info(`You've been playing for ${mins} minutes`, {
        description: "Remember to play for fun and keep track of your time.",
        duration: 15_000,
      });
    }, minutes * 60_000);
    return () => clearInterval(t);
  }, [minutes]);
  return null;
}
