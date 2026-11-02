"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="tabular text-5xl font-black text-destructive">500</p>
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="text-sm text-muted-foreground">Your tokens and bets are safe. Try again in a moment.</p>
      <Button size="sm" onClick={() => retry()}>
        Try again
      </Button>
    </main>
  );
}
