import type { ReactNode } from "react";

interface BannerProps {
  tone?: "amber" | "indigo" | "red" | "green";
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<BannerProps["tone"]>, string> = {
  amber: "border-amber-200 bg-amber-50 text-amber-950",
  indigo: "border-indigo-200 bg-indigo-50 text-indigo-950",
  red: "border-red-200 bg-red-50 text-red-900",
  green: "border-green-200 bg-green-50 text-green-900",
};

export function Banner({
  tone = "amber",
  children,
  className = "",
}: BannerProps) {
  return (
    <div
      className={`border-b px-4 py-1.5 text-center text-xs font-medium ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </div>
  );
}
