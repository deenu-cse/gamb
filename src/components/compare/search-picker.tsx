"use client";

import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";

export interface PickerItem {
  id: string;
  label: string;
  hint?: string | null;
}

/** Debounced type-ahead over a backend search endpoint. */
export function SearchPicker({ id, label, value, onChange, search }: { id: string; label: string; value: PickerItem | null; onChange: (v: PickerItem | null) => void; search: (q: string) => Promise<PickerItem[]> }) {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 250);
    return () => clearTimeout(t);
  }, [text]);
  const { data, isFetching } = useQuery({ queryKey: ["picker", id, q], queryFn: () => search(q), enabled: q.length >= 2, staleTime: 60_000 });

  if (value) {
    return (
      <div>
        <p className="mb-1 text-xs text-muted-foreground">{label}</p>
        <div className="flex h-8 items-center justify-between rounded-md bg-muted px-2.5 text-sm">
          <span className="truncate font-medium">{value.label}</span>
          <button type="button" aria-label={`Clear ${label}`} onClick={() => onChange(null)} className="text-muted-foreground hover:text-foreground">
            <X className="size-4" />
          </button>
        </div>
      </div>
    );
  }
  const results = q.length >= 2 ? (data ?? []) : [];
  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1 block text-xs text-muted-foreground">
        {label}
      </label>
      <Input id={id} placeholder="Type at least 2 letters…" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />
      {q.length >= 2 && (
        <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-md border bg-popover text-sm shadow-md">
          {results.length === 0 && <li className="px-3 py-2 text-muted-foreground">{isFetching ? "Searching…" : "No matches"}</li>}
          {results.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                className="block w-full px-3 py-1.5 text-left hover:bg-accent"
                onClick={() => {
                  onChange(r);
                  setText("");
                  setQ("");
                }}
              >
                {r.label}
                {r.hint && <span className="ml-1 text-xs text-muted-foreground">{r.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
