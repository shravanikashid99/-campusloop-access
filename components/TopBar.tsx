"use client";

import { RefreshCw, RotateCcw } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useDemo } from "@/components/DemoProvider";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { role, setRole, reporterId } = useDemo();
  const { showToast } = useToast();

  const [resetting, setResetting] = useState(false);

  const navLinks = [
    { href: "/", label: "Assets" },
    { href: "/dashboard", label: "Staff Queue" },
    { href: "/qr", label: "QR Codes" },
  ];

  async function handleResetDemo() {
    if (resetting) return;
    const confirmed = window.confirm(
      "Reset all demo assets, issues, reports, and timelines back to the initial simulated state?",
    );
    if (!confirmed) return;

    setResetting(true);

    try {
      const res = await fetch("/api/demo/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });

      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(payload.error ?? "Failed to reset demo data.", "error");
        return;
      }

      showToast("Demo data reset to initial seed state.", "info");
      router.refresh();
    } catch {
      showToast("Network error while resetting demo data.", "error");
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="sticky top-0 z-40 print:hidden">
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <Link
              href="/"
              className="flex min-h-[44px] items-center gap-2 rounded-lg px-1 text-base font-bold tracking-tight text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Campus Loop</span>
            </Link>

            <nav aria-label="Primary" className="flex items-center gap-1">
              {navLinks.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                      active
                        ? "bg-indigo-50 text-indigo-700 font-semibold"
                        : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {role === "reporter" && reporterId && (
              <span
                className="hidden rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-600 md:inline-block"
                title="Anonymous reporter ID stored in your browser"
              >
                {reporterId}
              </span>
            )}

            <div
              role="group"
              aria-label="Demo role view"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 bg-slate-100 p-1"
            >
              <button
                type="button"
                onClick={() => setRole("reporter")}
                aria-pressed={role === "reporter"}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                  role === "reporter"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Reporter view
              </button>
              <button
                type="button"
                onClick={() => setRole("staff")}
                aria-pressed={role === "staff"}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                  role === "staff"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Staff view
              </button>
            </div>

            <Button
              variant="secondary"
              onClick={handleResetDemo}
              loading={resetting}
              className="text-xs"
              aria-label="Reset demo data"
            >
              {!resetting && <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              <span className="hidden sm:inline">Reset demo data</span>
              <span className="sm:hidden">Reset</span>
            </Button>
          </div>
        </div>
      </header>

      <Banner tone="amber">
        Simulated demo data — no login required; switch between Reporter and
        Staff views above.
      </Banner>
    </div>
  );
}
