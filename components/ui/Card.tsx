import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  accentLeft?: "red" | "amber" | "green" | "purple" | "indigo" | "none";
  highlighted?: boolean;
}

const LEFT_BORDER: Record<NonNullable<CardProps["accentLeft"]>, string> = {
  none: "",
  red: "border-l-[6px] border-l-rose-500",
  amber: "border-l-[6px] border-l-amber-400",
  green: "border-l-[6px] border-l-emerald-500",
  purple: "border-l-[6px] border-l-fuchsia-500",
  indigo: "border-l-[6px] border-l-violet-600",
};

export function Card({
  children,
  className = "",
  accentLeft = "none",
  highlighted = false,
}: CardProps) {
  return (
    <div
      className={`rounded-2xl border-2 border-slate-900 p-5 shadow-[4px_4px_0px_0px_#0f172a] ${
        highlighted ? "bg-fuchsia-50" : "bg-white"
      } ${LEFT_BORDER[accentLeft]} ${className}`}
    >
      {children}
    </div>
  );
}
