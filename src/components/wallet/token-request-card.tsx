"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Loader2 } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Art } from "@/components/common/art";
import { WhatsAppHelp } from "@/components/support/whatsapp-help";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState } from "@/components/common/states";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage } from "@/lib/api/client";
import { tokenRequestsApi } from "@/lib/api/endpoints";
import type { TokenRequest } from "@/lib/api/types";
import { formatTokens, parseTokens, relativeTime } from "@/lib/format";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

/** Tokens, as quick picks. */
const QUICK = [500, 1_000, 5_000, 10_000];
const MIN = 10_00;
const MAX = 100_000_00;
const MAX_PROOF_BYTES = 2 * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

function readImageDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Couldn't read this image"));
    reader.onerror = () => reject(new Error("Couldn't read this image"));
    reader.readAsDataURL(file);
  });
}

const STATUS: Record<TokenRequest["status"], { label: string; tone: string }> = {
  PENDING: { label: "Waiting", tone: "bg-chart-4/15 text-foreground" },
  APPROVED: { label: "Added", tone: "bg-up/15 text-up" },
  REJECTED: { label: "Declined", tone: "bg-down/15 text-down" },
  CANCELLED: { label: "Cancelled", tone: "bg-muted text-muted-foreground" },
};

/** Why an amount can't be sent, or null when it can. */
export function amountProblem(units: number | null): string | null {
  if (units === null) return "Enter a number of tokens";
  if (units % 100 !== 0) return "Ask for whole tokens";
  if (units < MIN) return "Ask for at least 10 tokens";
  if (units > MAX) return "Ask for at most 100,000 tokens";
  return null;
}

function History({ requests }: { requests: TokenRequest[] }) {
  if (requests.length === 0) return null;
  return (
    <ul aria-label="Your recent requests" className="divide-y rounded-xl bg-background/60 text-sm">
      {requests.map((r) => (
        <li key={r.id} className="flex items-start justify-between gap-3 px-3 py-2">
          <div className="min-w-0">
            <p className="tabular font-bold">{formatTokens(r.amount)} tokens</p>
            {r.reason && <p className="text-xs text-muted-foreground">{r.status === "REJECTED" ? "Reason: " : ""}{r.reason}</p>}
            <p className="text-[11px] text-muted-foreground">{relativeTime(r.decidedAt ?? r.createdAt)}</p>
          </div>
          <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold", STATUS[r.status].tone)}>{STATUS[r.status].label}</span>
        </li>
      ))}
    </ul>
  );
}

function RequestForm() {
  const qc = useQueryClient();
  const amountId = useId();
  const noteId = useId();
  const proofId = useId();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [paymentProof, setPaymentProof] = useState("");
  const [proofName, setProofName] = useState("");
  const units = parseTokens(amount);
  const problem = amount === "" ? null : amountProblem(units);
  const send = useMutation({
    mutationFn: () => tokenRequestsApi.create({ amount: units ?? 0, note: note.trim(), paymentProof }),
    onSuccess: () => {
      setAmount("");
      setNote("");
      setPaymentProof("");
      setProofName("");
      toast.success("Payment submitted", { description: "The team will verify your screenshot and review the token request." });
    },
    onError: (err) => toast.error("Request not sent", { description: errorMessage(err) }),
    onSettled: () => void qc.invalidateQueries({ queryKey: qk.tokenRequests }),
  });

  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!amountProblem(units) && paymentProof && !send.isPending) send.mutate();
      }}
    >
      <div role="group" aria-label="Quick amounts" className="grid grid-cols-4 gap-1.5">
        {QUICK.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setAmount(String(t))}
            aria-pressed={units === t * 100}
            className={cn("tabular rounded-lg py-2 text-sm font-bold ring-1 ring-foreground/10", units === t * 100 ? "bg-primary text-primary-foreground" : "bg-background/70 hover:bg-background")}
          >
            {t.toLocaleString("en-US")}
          </button>
        ))}
      </div>
      <div className="grid gap-1">
        <Label htmlFor={amountId}>Tokens you need</Label>
        <Input id={amountId} inputMode="numeric" autoComplete="off" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 1000" aria-invalid={Boolean(problem)} />
        {problem && (
          <p role="alert" className="text-xs font-semibold text-down">
            {problem}
          </p>
        )}
      </div>
      <div className="grid gap-1">
        <Label htmlFor={proofId}>Payment screenshot</Label>
        <Input
          id={proofId}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-invalid={!paymentProof}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (!file) return;
            if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_PROOF_BYTES) {
              setPaymentProof("");
              setProofName("");
              event.currentTarget.value = "";
              toast.error("Choose a PNG, JPEG or WebP image up to 2 MB");
              return;
            }
            void readImageDataUrl(file).then((image) => {
              setPaymentProof(image);
              setProofName(file.name);
            }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Couldn't read this image"));
          }}
        />
        <p className="text-xs text-muted-foreground">Upload a clear screenshot after paying. Maximum 2 MB.</p>
        {proofName && <p className="text-xs font-medium">{proofName}</p>}
        {paymentProof && <img src={paymentProof} alt="Payment screenshot preview" className="max-h-48 w-fit rounded-lg border object-contain" />}
      </div>
      <div className="grid gap-1">
        <Label htmlFor={noteId}>Message to the team (optional)</Label>
        <Input id={noteId} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Ran out before the final" />
      </div>
      <Button type="submit" className="w-full" disabled={amount === "" || Boolean(problem) || !paymentProof || send.isPending}>
        {send.isPending && <Loader2 className="animate-spin" aria-hidden />}
        Send request
      </Button>
    </form>
  );
}

function Waiting({ request }: { request: TokenRequest }) {
  const qc = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => tokenRequestsApi.cancel(request.id),
    onSuccess: () => toast("Request cancelled"),
    onError: (err) => toast.error("Couldn't cancel", { description: errorMessage(err) }),
    onSettled: () => void qc.invalidateQueries({ queryKey: qk.tokenRequests }),
  });
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-chart-4/10 p-3 ring-1 ring-chart-4/30" role="status">
      <div className="flex items-center gap-2">
        <Clock className="size-5 shrink-0" aria-hidden />
        <div>
          <p className="tabular text-sm font-bold">Asked for {formatTokens(request.amount)} tokens</p>
          <p className="text-xs text-muted-foreground">Sent {relativeTime(request.createdAt)}. Waiting for the team.</p>
        </div>
      </div>
      <Button variant="outline" size="sm" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
        Cancel
      </Button>
    </div>
  );
}

/** Pay with the configured QR, submit proof, and track earlier token requests. */
export function TokenRequestCard() {
  const { data, isPending } = useQuery({ queryKey: qk.tokenRequests, queryFn: tokenRequestsApi.list });
  const qr = useQuery({ queryKey: qk.paymentQr, queryFn: tokenRequestsApi.paymentQr, staleTime: 5 * 60_000 });
  const waiting = data?.find((r) => r.status === "PENDING");
  const answered = (data ?? []).filter((r) => r.status !== "PENDING").slice(0, 3);
  return (
    <Card className="gap-3 p-3">
      <div className="flex items-center gap-2">
        <Art name="coin" size={40} />
        <div>
          <h2 className="font-display text-base font-extrabold">Need more tokens?</h2>
          <p className="text-xs text-muted-foreground">Pay using the QR code, then attach your payment screenshot. Tokens are added after the team verifies the payment.</p>
        </div>
      </div>
      {qr.isPending ? (
        <div className="h-48 animate-pulse rounded-xl bg-muted" aria-busy="true" aria-label="Loading payment QR" />
      ) : qr.error ? (
        <ErrorState error={qr.error} retry={() => void qr.refetch()} />
      ) : qr.data?.imageDataUrl ? (
        <div className="rounded-xl border bg-background/60 p-3 text-center">
          <p className="mb-2 text-sm font-bold">Scan to pay</p>
          <img src={qr.data.imageDataUrl} alt="Payment QR code" className="mx-auto max-h-64 w-auto rounded-lg object-contain" />
          <p className="mt-2 text-xs text-muted-foreground">Pay the matching amount, then upload the payment screenshot below.</p>
        </div>
      ) : (
        <EmptyState title="Payment QR is not available" hint="The team hasn't added a payment QR yet. Please check back later." />
      )}
      {isPending ? <div className="h-24 animate-pulse rounded-xl bg-muted" aria-busy="true" aria-label="Loading requests" /> : waiting ? <Waiting request={waiting} /> : qr.data?.imageDataUrl ? <RequestForm /> : null}
      <History requests={answered} />
      <WhatsAppHelp label="Questions? Chat with us on WhatsApp" />
    </Card>
  );
}
