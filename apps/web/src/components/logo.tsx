import { Layers2 } from "lucide-react";

export function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Layers2 className="size-4" />
      </div>
      <div className="font-semibold tracking-tight">Rehearse</div>
    </div>
  );
}
