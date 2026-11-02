import Image from "next/image";
import { Brand } from "@/components/common/art";
import { PlayTokenNote } from "@/components/common/states";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-4 overflow-hidden px-4 py-8">
      <Image src="/art/stadium.svg" alt="" width={800} height={420} unoptimized aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-72 w-full object-cover object-bottom opacity-60" />
      <div className="relative">
        <Brand size="lg" />
      </div>
      <div className="relative w-full max-w-sm rounded-3xl bg-card p-5 shadow-2xl ring-1 ring-foreground/15">{children}</div>
      <PlayTokenNote className="relative text-center" />
    </main>
  );
}
