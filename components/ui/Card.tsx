import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  accentLeft?: "red" | "amber" | "green" | "purple" | "indigo" | "none";
  highlighted?: boolean;
}

const LEFT_BORDER: Record<NonNullable<CardProps["accentLeft"]>, string> = {
  none: "",
  red: "border-l-4 border-l-red-500",
  amber: "border-l-4 border-l-amber-500",
  green: "border-l-4 border-l-green-500",
  purple: "border-l-4 border-l-purple-500",
  indigo: "border-l-4 border-l-indigo-500",
};

export function Card({
  children,
  className = "",
  accentLeft = "none",
  highlighted = false,
}: CardProps) {
  return (
    <div
      className={`rounded-xl border bg-white p-5 shadow-sm ${
        highlighted
          ? "border-purple-300 bg-purple-50/40 ring-1 ring-purple-200"
          : "border-slate-200"
      } ${LEFT_BORDER[accentLeft]} ${className}`}
    >
      {children}
    </div>
  );
}
