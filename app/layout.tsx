import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import { DemoProvider } from "@/components/DemoProvider";
import { Footer } from "@/components/Footer";
import { TopBar } from "@/components/TopBar";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
    <html lang="en" className={spaceGrotesk.className}>
      <body className="flex min-h-screen flex-col text-slate-900 antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:border-2 focus:border-slate-900 focus:bg-lime-300 focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-slate-950"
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
