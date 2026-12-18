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

type PaymentDetails = { imageDataUrl: string | null; upiId: string; bankDetails: string };

function RequestForm({ payment }: { payment: PaymentDetails }) {
  const qc = useQueryClient();
  const amountId = useId();
  const noteId = useId();
  const proofId = useId();
  const utrId = useId();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"QR" | "UPI" | "BANK">("QR");
  const [paymentProof, setPaymentProof] = useState("");
  const [proofName, setProofName] = useState("");
  const [utr, setUtr] = useState("");
  const [utrProblem, setUtrProblem] = useState("");
  const [readingUtr, setReadingUtr] = useState(false);
  const methods = [
    ...(payment.imageDataUrl ? [{ value: "QR" as const, label: "Scanner" }] : []),
    ...(payment.upiId ? [{ value: "UPI" as const, label: "UPI" }] : []),
    ...(payment.bankDetails ? [{ value: "BANK" as const, label: "Bank" }] : []),
  ];
  const selectedMethod = methods.some((method) => method.value === paymentMethod) ? paymentMethod : methods[0]?.value ?? "QR";
  const units = parseTokens(amount);
  const problem = amount === "" ? null : amountProblem(units);
  const send = useMutation({
    mutationFn: () => tokenRequestsApi.create({ amount: units ?? 0, note: note.trim(), paymentProof, paymentMethod: selectedMethod, utr: utr.trim() }),
    onSuccess: () => {
      setAmount("");
      setNote("");
      setPaymentProof("");
      setProofName("");
      setUtr("");
      setUtrProblem("");
      toast.success("Payment submitted", { description: "The team will verify your screenshot and review the token request." });
    },
    onError: (err) => {
      const message = errorMessage(err);
      setUtrProblem(message.toLowerCase().includes("utr") || message.toLowerCase().includes("payment reference") ? message : "");
      toast.error("Request not sent", { description: message });
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: qk.tokenRequests }),
  });
  const readUtr = async (dataUrl: string) => {
    setUtr("");
    setReadingUtr(true);
    setUtrProblem("");
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng");
      try {
        const { data } = await worker.recognize(dataUrl);
        const text = data.text.toUpperCase();
        const labelled = text.match(/(?:UTR|UPI\s*REF(?:ERENCE)?|RRN|TRANSACTION\s*ID|REF(?:ERENCE)?\s*(?:NO\.?|ID)?)[^A-Z0-9]{0,12}([A-Z0-9][A-Z0-9/-]{5,39})/);
        const candidate = labelled?.[1] ?? text.match(/\b(?=[A-Z0-9/-]{8,22}\b)(?=[A-Z0-9/-]*\d)[A-Z0-9][A-Z0-9/-]+\b/)?.[0];
        const normalized = candidate?.replace(/[^A-Z0-9/-]/g, "") ?? "";
        if (normalized.length >= 6 && normalized.length <= 40) setUtr(normalized);
        else setUtrProblem("We couldn't read a UTR from this screenshot. Enter it manually.");
      } finally {
        await worker.terminate();
      }
    } catch {
      setUtrProblem("Automatic UTR reading failed. Enter it manually.");
    } finally {
      setReadingUtr(false);
    }
  };

  return (
    <form
      className="space-y-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!amountProblem(units) && paymentProof && utr.trim().length >= 6 && !send.isPending) send.mutate();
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
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Payment method">
        {methods.map((method) => (
          <Button key={method.value} type="button" variant={selectedMethod === method.value ? "default" : "outline"} onClick={() => setPaymentMethod(method.value)} className="min-w-0">
            {method.label}
          </Button>
        ))}
      </div>
      {selectedMethod === "QR" && payment.imageDataUrl && (
        <div className="rounded-xl border bg-background/60 p-3 text-center">
          <p className="mb-2 text-sm font-bold">Scan to pay</p>
          <img src={payment.imageDataUrl} alt="Payment QR code" className="mx-auto max-h-64 w-auto rounded-lg object-contain" />
        </div>
      )}
      {selectedMethod === "UPI" && <p className="rounded-lg border bg-background/60 p-3 text-center text-sm font-semibold">Pay to UPI ID: <span className="select-all">{payment.upiId}</span></p>}
      {selectedMethod === "BANK" && <p className="whitespace-pre-wrap rounded-lg border bg-background/60 p-3 text-sm">{payment.bankDetails}</p>}
      <p className="text-xs text-muted-foreground">Pay the same amount you request, then upload the payment screenshot.</p>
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
              void readUtr(image);
            }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Couldn't read this image"));
          }}
        />
        <p className="text-xs text-muted-foreground">Upload a clear screenshot after paying. Maximum 2 MB.</p>
        {proofName && <p className="text-xs font-medium">{proofName}</p>}
        {paymentProof && <img src={paymentProof} alt="Payment screenshot preview" className="max-h-48 w-fit rounded-lg border object-contain" />}
      </div>
      <div className="grid gap-1">
        <Label htmlFor={utrId}>UTR / payment reference</Label>
        <Input id={utrId} autoComplete="off" maxLength={40} value={utr} onChange={(event) => { setUtr(event.target.value.toUpperCase()); setUtrProblem(""); }} placeholder={readingUtr ? "Reading screenshot…" : "Auto-filled from screenshot; edit if needed"} aria-invalid={Boolean(utrProblem)} />
        <p className={cn("text-xs", utrProblem ? "font-semibold text-down" : "text-muted-foreground")} role={utrProblem ? "alert" : undefined}>
          {utrProblem || (readingUtr ? "Reading payment reference from screenshot…" : "Check the UTR carefully. Each payment reference can only be used once.")}
        </p>
      </div>
      <div className="grid gap-1">
        <Label htmlFor={noteId}>Message to the team (optional)</Label>
        <Input id={noteId} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Ran out before the final" />
      </div>
      <Button type="submit" className="w-full" disabled={amount === "" || Boolean(problem) || !paymentProof || utr.trim().length < 6 || readingUtr || send.isPending}>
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
      ) : null}
      {isPending ? <div className="h-24 animate-pulse rounded-xl bg-muted" aria-busy="true" aria-label="Loading requests" /> : waiting ? <Waiting request={waiting} /> : qr.error ? null : qr.data && (qr.data.imageDataUrl || qr.data.upiId || qr.data.bankDetails) ? <RequestForm payment={qr.data} /> : <EmptyState title="Payment details are not available" hint="The team hasn't added a QR code or payment details yet. Please check back later." />}
      <History requests={answered} />
      <WhatsAppHelp label="Questions? Chat with us on WhatsApp" />
    </Card>
  );
}
