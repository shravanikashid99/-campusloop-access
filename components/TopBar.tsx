"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDemo } from "./DemoProvider";

export function TopBar() {
  const pathname = usePathname();
  const { role, setRole, reporterId } = useDemo();

  const navLinks = [
    { href: "/", label: "Assets" },
    { href: "/dashboard", label: "Staff Queue" },
    { href: "/qr", label: "QR Codes" },
  ];

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="bg-amber-100 border-b border-amber-200 px-4 py-1.5 text-center text-xs font-medium text-amber-950">
        Simulated demo data — no login required; use the toggle below to switch
        between Reporter and Staff views.
      </div>

      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900"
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
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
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

        <div className="flex items-center gap-3">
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
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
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
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                role === "staff"
                  ? "bg-teal-700 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Staff view
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
