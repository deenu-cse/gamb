"use client";

import Script from "next/script";
import { useCallback, useRef, useState } from "react";
import { errorMessage } from "@/lib/api/client";
import { authApi } from "@/lib/api/endpoints";
import type { User } from "@/lib/api/types";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

interface GoogleIdentity {
  accounts: {
    id: {
      initialize(config: { client_id: string; callback: (r: { credential: string }) => void }): void;
      renderButton(el: HTMLElement, options: Record<string, unknown>): void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

/** Google Identity Services: Google gives us an ID token, the backend verifies it. Hidden until configured. */
export function GoogleButton({ onSuccess }: { onSuccess: (user: User) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  const render = useCallback(() => {
    if (!CLIENT_ID || !window.google || !box.current) return;
    window.google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: ({ credential }) => {
        authApi
          .google(credential)
          .then(({ user }) => onSuccess(user))
          .catch((err: unknown) => setError(errorMessage(err)));
      },
    });
    window.google.accounts.id.renderButton(box.current, { theme: "filled_black", size: "large", width: 320, text: "continue_with" });
  }, [onSuccess]);

  if (!CLIENT_ID) return null;
  return (
    <div className="space-y-2">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onLoad={render} onReady={render} />
      <div ref={box} className="flex min-h-10 justify-center" />
      {error && (
        <p role="alert" className="text-center text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
