"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useDemo } from "./DemoProvider";

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { role, setRole, reporterId } = useDemo();

  const [resetting, setResetting] = useState(false);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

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
    setResetNotice(null);

    try {
      const res = await fetch("/api/demo/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });

      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setResetNotice(payload.error ?? "Failed to reset demo data.");
        return;
      }

      setResetNotice("Demo data reset to initial seed state.");
      router.refresh();
    } catch {
      setResetNotice("Network error while resetting demo data.");
    } finally {
      setResetting(false);
    }
  }

  return (
    <header className="border-b border-slate-200 bg-white print:hidden">
      <div className="border-b border-amber-200 bg-amber-100 px-4 py-1.5 text-center text-xs font-medium text-amber-950">
        Simulated demo data — no login required; use the toggle below to switch
        between Reporter and Staff views.
      </div>

      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 rounded-md"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-teal-700 text-xs font-bold text-white">
              CL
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
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-1 ${
                    active
                      ? "bg-slate-900 text-white"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {role === "reporter" && reporterId && (
            <span
              className="hidden rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700 sm:inline-block"
              title="Anonymous reporter ID stored in your browser"
            >
              ID: {reporterId}
            </span>
          )}

          <div
            role="group"
            aria-label="Demo role view"
            className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5"
          >
            <button
              type="button"
              onClick={() => setRole("reporter")}
              aria-pressed={role === "reporter"}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                role === "reporter"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              Reporter view
            </button>
            <button
              type="button"
              onClick={() => setRole("staff")}
              aria-pressed={role === "staff"}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                role === "staff"
                  ? "bg-teal-700 text-white shadow-sm"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              Staff view
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetDemo}
            disabled={resetting}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-60"
          >
            {resetting ? "Resetting..." : "Reset demo data"}
          </button>
        </div>
      </div>

      <div aria-live="polite" className="mx-auto max-w-5xl px-4">
        {resetNotice && (
          <p className="pb-2 text-xs font-medium text-teal-800">
            {resetNotice}
          </p>
        )}
      </div>
    </header>
  );
}
