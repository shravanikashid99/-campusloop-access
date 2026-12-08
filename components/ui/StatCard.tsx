import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: number;
  tone?: "slate" | "amber" | "red" | "purple";
  icon?: ReactNode;
}

const TONE_CLASSES: Record<NonNullable<StatCardProps["tone"]>, string> = {
  slate: "bg-white text-slate-950",
  amber: "bg-amber-100 text-slate-950",
  red: "bg-rose-100 text-slate-950",
  purple: "bg-fuchsia-100 text-slate-950",
};

export function StatCard({
  label,
  value,
  tone = "slate",
  icon,
}: StatCardProps) {
  return (
    <div
      className={`rounded-2xl border-2 border-slate-900 p-4 shadow-[4px_4px_0px_0px_#0f172a] ${TONE_CLASSES[tone]}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wide opacity-80">
          {label}
        </p>
        {icon && <span className="opacity-80">{icon}</span>}
      </div>
      <p className="mt-1.5 text-3xl font-bold tracking-tight">{value}</p>
    </div>
  );
}
