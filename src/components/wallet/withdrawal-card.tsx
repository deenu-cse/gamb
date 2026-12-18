"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Loader2 } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { withdrawalsApi } from "@/lib/api/endpoints";
import type { Withdrawal } from "@/lib/api/types";
import { errorMessage } from "@/lib/api/client";
import { formatDateTime, formatTokens, parseTokens, relativeTime } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

const MIN_AMOUNT = 10_00;
const MAX_AMOUNT = 100_000_00;

const STATUS: Record<Withdrawal["status"], { label: string; tone: string }> = {
  PENDING: { label: "Under review", tone: "bg-chart-4/15 text-foreground" },
  APPROVED: { label: "Approved", tone: "bg-up/15 text-up" },
  REJECTED: { label: "Declined", tone: "bg-down/15 text-down" },
  CANCELLED: { label: "Cancelled", tone: "bg-muted text-muted-foreground" },
};

function amountProblem(amount: string, units: number | null, available: number): string | null {
  if (!amount) return null;
  if (units === null) return "Enter a valid token amount";
  if (units % 100 !== 0) return "Withdraw whole tokens";
  if (units < MIN_AMOUNT) return "Withdraw at least 10 tokens";
  if (units > MAX_AMOUNT) return "Withdraw at most 100,000 tokens";
  if (units > available) return "This amount is above your available balance";
  return null;
}

function WithdrawalHistory({ requests }: { requests: Withdrawal[] }) {
  if (requests.length === 0) return null;
  return (
    <ul aria-label="Withdrawal history" className="divide-y rounded-xl bg-background/60 text-sm">
      {requests.map((request) => (
        <li key={request.id} className="flex items-start justify-between gap-3 px-3 py-2">
          <div className="min-w-0">
            <p className="tabular font-bold">{formatTokens(request.amount)} tokens · {request.payoutMethod}</p>
            <p className="text-[11px] text-muted-foreground" title={formatDateTime(request.decidedAt ?? request.createdAt)}>
              {relativeTime(request.decidedAt ?? request.createdAt)}
              {request.reason ? ` · ${request.reason}` : ""}
            </p>
            {request.payoutReference && <p className="text-[11px] text-muted-foreground">Reference: {request.payoutReference}</p>}
          </div>
          <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold", STATUS[request.status].tone)}>{STATUS[request.status].label}</span>
        </li>
      ))}
    </ul>
  );
}

function PendingWithdrawal({ request }: { request: Withdrawal }) {
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => withdrawalsApi.cancel(request.id),
    onSuccess: () => toast.success("Withdrawal cancelled", { description: "The reserved tokens are back in your wallet." }),
    onError: (error) => toast.error("Couldn't cancel withdrawal", { description: errorMessage(error) }),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: qk.withdrawals });
      void queryClient.invalidateQueries({ queryKey: qk.wallet });
      void queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-chart-4/10 p-3 ring-1 ring-chart-4/30" role="status">
      <div className="flex min-w-0 items-center gap-2">
        <Clock className="size-5 shrink-0" aria-hidden />
        <div className="min-w-0">
          <p className="tabular text-sm font-bold">{formatTokens(request.amount)} tokens · {request.payoutMethod}</p>
          <p className="truncate text-xs text-muted-foreground">Sent {relativeTime(request.createdAt)} · {request.payoutDetails}</p>
        </div>
      </div>
      <Button variant="outline" size="sm" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
        {cancel.isPending && <Loader2 className="animate-spin" aria-hidden />}
        Cancel
      </Button>
    </div>
  );
}

export function WithdrawalCard({ available }: { available: number }) {
  const queryClient = useQueryClient();
  const amountId = useId();
  const methodId = useId();
  const detailsId = useId();
  const noteId = useId();
  const [amount, setAmount] = useState("");
  const [payoutMethod, setPayoutMethod] = useState<Withdrawal["payoutMethod"]>("UPI");
  const [payoutDetails, setPayoutDetails] = useState("");
  const [note, setNote] = useState("");
  const [step, setStep] = useState<"amount" | "destination">("amount");
  const units = parseTokens(amount);
  const problem = amountProblem(amount, units, available);
  const query = useQuery({ queryKey: qk.withdrawals, queryFn: withdrawalsApi.list, refetchInterval: 30_000 });
  const send = useMutation({
    mutationFn: () => withdrawalsApi.create({ amount: units ?? 0, payoutMethod, payoutDetails: payoutDetails.trim(), note: note.trim() }),
    onSuccess: () => {
      setAmount("");
      setPayoutDetails("");
      setNote("");
      setStep("amount");
      toast.success("Withdrawal request sent", { description: "The requested tokens are reserved while the team reviews it." });
    },
    onError: (error) => toast.error("Withdrawal request not sent", { description: errorMessage(error) }),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: qk.withdrawals });
      void queryClient.invalidateQueries({ queryKey: qk.wallet });
      void queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
  const pending = query.data?.find((request) => request.status === "PENDING");
  const history = (query.data ?? []).filter((request) => request.status !== "PENDING").slice(0, 5);
  const ready = Boolean(units && !problem && payoutDetails.trim().length >= 4 && !send.isPending);

  return (
    <Card className="gap-3 p-3">
      <div>
        <h2 className="font-display text-base font-extrabold">Withdraw tokens</h2>
        <p className="text-xs text-muted-foreground">Choose a payout destination. The team confirms payout value and processes approved payments manually. Requested tokens are reserved during review.</p>
      </div>
      {query.isPending ? (
        <ListSkeleton rows={1} className="h-16" />
      ) : query.error ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : pending ? (
        <PendingWithdrawal request={pending} />
      ) : (
        <form
          className="space-y-2.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (ready) send.mutate();
          }}
        >
          <div className="grid gap-1">
            <Label htmlFor={amountId}>Amount in tokens · {formatTokens(available)} available</Label>
            <Input id={amountId} inputMode="decimal" autoComplete="off" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="e.g. 500" aria-invalid={Boolean(problem)} />
            {problem && <p role="alert" className="text-xs font-semibold text-down">{problem}</p>}
          </div>
          {step === "amount" ? (
            <Button type="button" className="w-full" disabled={!units || Boolean(problem)} onClick={() => setStep("destination")}>Continue</Button>
          ) : (
            <>
          <div className="grid gap-1">
            <Label htmlFor={methodId}>Choose payout method</Label>
            <Select value={payoutMethod} onValueChange={(value) => { setPayoutMethod(value as Withdrawal["payoutMethod"]); setPayoutDetails(""); }}>
              <SelectTrigger id={methodId} className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="UPI">UPI</SelectItem>
                <SelectItem value="BANK">Bank transfer · add account</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1">
            <Label htmlFor={detailsId}>{payoutMethod === "UPI" ? "UPI ID" : "Account holder, account number and IFSC"}</Label>
            <Input id={detailsId} maxLength={200} autoComplete="off" value={payoutDetails} onChange={(event) => setPayoutDetails(event.target.value)} placeholder={payoutMethod === "UPI" ? "name@bank" : "Full name · account number · IFSC"} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor={noteId}>Note to the team (optional)</Label>
            <Input id={noteId} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Anything the team should know" />
          </div>
          <Button type="button" variant="outline" className="w-full" onClick={() => setStep("amount")}>Back</Button>
          <Button type="submit" className="w-full" disabled={!ready}>
            {send.isPending && <Loader2 className="animate-spin" aria-hidden />}
            Request withdrawal
          </Button>
            </>
          )}
        </form>
      )}
      <WithdrawalHistory requests={history} />
      {!query.isPending && !query.error && query.data?.length === 0 && <EmptyState title="No withdrawal requests yet" />}
    </Card>
  );
}
