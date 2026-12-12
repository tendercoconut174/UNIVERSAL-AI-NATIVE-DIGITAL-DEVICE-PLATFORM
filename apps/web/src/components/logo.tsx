import { Cpu } from "lucide-react";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Cpu className="size-4" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="text-sm font-semibold">Universal Device Platform</div>
          <div className="text-[11px] text-muted-foreground">Clone · Create · Connect · Customise · Deploy</div>
        </div>
      )}
    </div>
  );
}
