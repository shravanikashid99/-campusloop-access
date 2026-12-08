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
    { href: "/my-reports", label: "My Reports" },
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
      <header className="border-b-2 border-slate-900 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <Link
              href="/"
              className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-1 text-base font-bold tracking-tight text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
            >
              <span className="inline-flex h-8 w-8 -rotate-3 items-center justify-center rounded-xl border-2 border-slate-900 bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white shadow-[2px_2px_0px_0px_#0f172a]">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-lg font-bold tracking-tight">
                Campus Loop
              </span>
            </Link>

            <nav aria-label="Primary" className="flex items-center gap-1">
              {navLinks.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
                      active
                        ? "border-2 border-slate-900 bg-lime-200 text-slate-950 shadow-[2px_2px_0px_0px_#0f172a]"
                        : "text-slate-700 hover:bg-violet-50 hover:text-violet-800"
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
                className="hidden rounded-xl border border-slate-900 bg-amber-100 px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-900 md:inline-block"
                title="Anonymous reporter ID stored in your browser"
              >
                {reporterId}
              </span>
            )}

            <div
              role="group"
              aria-label="Demo role view"
              className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-slate-900 bg-slate-100 p-1"
            >
              <button
                type="button"
                onClick={() => setRole("reporter")}
                aria-pressed={role === "reporter"}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
                  role === "reporter"
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Reporter view
              </button>
              <button
                type="button"
                onClick={() => setRole("staff")}
                aria-pressed={role === "staff"}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
                  role === "staff"
                    ? "bg-violet-600 text-white shadow-sm"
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
              {!resetting && (
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Reset demo data</span>
              <span className="sm:hidden">Reset</span>
            </Button>
          </div>
        </div>
      </header>

      <Banner tone="lime">
        Simulated demo data — no login required; switch between Reporter and
        Staff views above.
      </Banner>
    </div>
  );
}
