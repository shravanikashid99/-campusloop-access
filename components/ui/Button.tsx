import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "success";
export type ButtonSize = "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "border-2 border-slate-900 bg-violet-600 text-white hover:bg-violet-500 shadow-[3px_3px_0px_0px_#0f172a] focus-visible:ring-violet-600",
  secondary:
    "border-2 border-slate-900 bg-white text-slate-900 hover:bg-lime-100 shadow-[3px_3px_0px_0px_#0f172a] focus-visible:ring-violet-600",
  danger:
    "border-2 border-slate-900 bg-rose-500 text-white hover:bg-rose-600 shadow-[3px_3px_0px_0px_#0f172a] focus-visible:ring-rose-600",
  success:
    "border-2 border-slate-900 bg-emerald-400 text-slate-950 hover:bg-emerald-300 shadow-[3px_3px_0px_0px_#0f172a] focus-visible:ring-emerald-600",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-[44px] px-4 py-2 text-sm font-bold",
  lg: "min-h-[48px] px-5 py-3 text-base font-bold",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {loading && (
        <Loader2
          className="h-4 w-4 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}
