import { CircleCheck } from "lucide-react";

export function SeloConcluida() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand/15 px-2.5 py-0.5 text-sm font-semibold text-foreground">
      <CircleCheck aria-hidden className="size-4" />
      Concluída
    </span>
  );
}
