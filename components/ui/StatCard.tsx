import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: number;
  tone?: "slate" | "amber" | "red" | "purple";
  icon?: ReactNode;
}

const TONE_CLASSES: Record<NonNullable<StatCardProps["tone"]>, string> = {
  slate: "border-slate-200 bg-white text-slate-900",
  amber: "border-amber-200 bg-amber-50/70 text-amber-950",
  red: "border-red-200 bg-red-50/70 text-red-950",
  purple: "border-purple-200 bg-purple-50/80 text-purple-950",
};

export function StatCard({
  label,
  value,
  tone = "slate",
  icon,
}: StatCardProps) {
  return (
    <div
      className={`rounded-xl border p-4 shadow-sm ${TONE_CLASSES[tone]}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium opacity-80">{label}</p>
        {icon && <span className="opacity-70">{icon}</span>}
      </div>
      <p className="mt-1.5 text-2xl font-bold tracking-tight">{value}</p>
    </div>
  );
}
