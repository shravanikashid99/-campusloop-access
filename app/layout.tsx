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
        <DemoProvider>
          <TopBar />
          <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
        </DemoProvider>
      </body>
    </html>
  );
}
