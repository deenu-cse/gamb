import { Gamepad2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageTitle } from "@/components/common/states";
import { Art } from "@/components/common/art";

export default function GamesPage() {
  return (
    <div className="space-y-3">
      <PageTitle>Games</PageTitle>
      <Card className="relative min-h-72 items-center justify-center gap-3 overflow-hidden bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-card to-card p-8 text-center">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden opacity-30">
          <Art name="ball" size={116} className="absolute -top-5 -right-4 rotate-12" />
          <Art name="stumps" size={144} className="absolute -bottom-7 -left-6 -rotate-6" />
          <Art name="trophy" size={76} className="absolute right-[15%] bottom-4 -rotate-12" />
        </div>
        <span className="relative grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
          <Gamepad2 className="size-8" aria-hidden />
        </span>
        <div className="relative">
          <h2 className="font-display text-xl font-extrabold">Games are coming soon</h2>
          <p className="mt-1 text-sm text-muted-foreground">New games will appear here when they are ready.</p>
        </div>
      </Card>
    </div>
  );
}
