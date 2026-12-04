"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorState, ListSkeleton, PageTitle } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-auth";
import { errorMessage } from "@/lib/api/client";
import { usersApi } from "@/lib/api/endpoints";
import { qk } from "@/lib/query-keys";

const MIN_TOKENS = 1;
const MAX_TOKENS = 1_000_000;

/** A whole number of tokens inside the allowed range, or null. */
function parseStake(value: string): number | null {
  if (!/^\d{1,7}$/.test(value.trim())) return null;
  const n = Number(value.trim());
  return n >= MIN_TOKENS && n <= MAX_TOKENS ? n : null;
}

/** Ten quick-stake buttons for the bet slip, shown read-only until Edit is pressed. */
export function StakeSettings() {
  const { data: me, isPending, error, refetch } = useMe();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<string[] | null>(null);
  const save = useMutation({
    mutationFn: (presets: number[]) => usersApi.preferences({ stakePresets: presets.map((t) => t * 100) }),
    onSuccess: (user) => {
      qc.setQueryData(qk.me, user);
      setDraft(null);
      toast.success("Stakes saved", { description: "Your bet slip now uses these buttons." });
    },
    onError: (err) => toast.error("Couldn't save your stakes", { description: errorMessage(err) }),
  });

  if (isPending) return <ListSkeleton rows={2} className="h-24" />;
  if (error || !me) return <ErrorState error={error ?? new Error("Your session has ended. Please log in again.")} retry={() => void refetch()} />;

  const saved = me.preferences.stakePresets.map((u) => String(u / 100));
  const values = draft ?? saved;
  const parsed = values.map(parseStake);
  const invalid = parsed.some((n) => n === null);

  return (
    <div className="max-w-2xl">
      <PageTitle hint="The first six appear in your bet slip as quick-add buttons.">Stake settings</PageTitle>
      <div className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {values.map((v, i) => (
            <label key={i} className="block">
              <span className="sr-only">Stake button {i + 1}</span>
              <input
                inputMode="numeric"
                value={v}
                readOnly={draft === null}
                aria-invalid={draft !== null && parsed[i] === null}
                onChange={(e) => setDraft(values.map((x, j) => (j === i ? e.target.value : x)))}
                className="tabular h-11 w-full rounded-md bg-background px-3 text-sm font-bold ring-1 ring-foreground/15 outline-none read-only:opacity-80 focus-visible:ring-2 focus-visible:ring-primary aria-invalid:ring-down"
              />
            </label>
          ))}
        </div>
        {draft !== null && invalid && <p role="alert" className="mt-2 text-xs font-bold text-down">Each stake must be a whole number from {MIN_TOKENS} to {MAX_TOKENS.toLocaleString("en-US")}.</p>}
        <div className="mt-3 flex justify-center gap-2">
          {draft === null ? (
            <Button className="w-48" onClick={() => setDraft(saved)}>
              Edit
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button className="w-40" disabled={invalid || save.isPending} onClick={() => save.mutate(parsed as number[])}>
                {save.isPending && <Loader2 className="animate-spin" aria-hidden />}
                Save
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
