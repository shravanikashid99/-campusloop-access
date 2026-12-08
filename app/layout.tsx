import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { DemoProvider } from "@/components/DemoProvider";
import { Footer } from "@/components/Footer";
import { TopBar } from "@/components/TopBar";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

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
    <html lang="en" className={inter.className}>
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-indigo-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <ToastProvider>
          <DemoProvider>
            <TopBar />
            <main
              id="main-content"
              className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8"
            >
              {children}
            </main>
            <Footer />
          </DemoProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
