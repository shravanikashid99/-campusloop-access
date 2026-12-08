import type { Metadata } from "next";
import { DemoProvider } from "@/components/DemoProvider";
import { TopBar } from "@/components/TopBar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Campus Loop — Closed-Loop Facility Reporting",
  description:
    "Report broken or unsafe campus facilities, merge duplicate reports, and verify fixes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <DemoProvider>
          <TopBar />
          <main id="main-content" className="mx-auto max-w-5xl px-4 py-6">
            {children}
          </main>
        </DemoProvider>
      </body>
    </html>
  );
}
