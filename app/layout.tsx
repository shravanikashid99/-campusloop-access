import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Campus Loop",
  description: "Closed-loop campus facility reporting and fix verification",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
