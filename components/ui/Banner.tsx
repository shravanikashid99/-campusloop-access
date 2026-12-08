import type { ReactNode } from "react";

interface BannerProps {
  tone?: "amber" | "indigo" | "red" | "green" | "lime";
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<BannerProps["tone"]>, string> = {
  amber: "border-slate-900 bg-amber-200 text-slate-950",
  lime: "border-slate-900 bg-lime-200 text-slate-950",
  indigo: "border-slate-900 bg-violet-200 text-slate-950",
  red: "border-slate-900 bg-rose-200 text-slate-950",
  green: "border-slate-900 bg-emerald-200 text-slate-950",
};

export function Banner({
  tone = "lime",
  children,
  className = "",
}: BannerProps) {
  return (
    <div
      className={`border-b-2 px-4 py-1.5 text-center text-xs font-bold ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </div>
  );
}
