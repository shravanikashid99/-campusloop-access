"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { ChronicBadge, ZoneBadge } from "@/components/StatusBadges";
import type { Asset } from "@/lib/types";

interface QrPrintClientProps {
  assets: Asset[];
  initialOrigin: string;
}

export function QrPrintClient({ assets, initialOrigin }: QrPrintClientProps) {
  const [origin, setOrigin] = useState(initialOrigin);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function generateAll() {
      const entries = await Promise.all(
        assets.map(async (asset) => {
          const url = `${origin}/asset/${asset.id}`;
          const dataUrl = await QRCode.toDataURL(url, {
            width: 220,
            margin: 1,
            color: { dark: "#0f172a", light: "#ffffff" },
          });
          return [asset.id, dataUrl] as const;
        }),
      );

      if (!cancelled) {
        setQrMap(Object.fromEntries(entries));
      }
    }

    void generateAll();
    return () => {
      cancelled = true;
    };
  }, [assets, origin]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Printable Asset QR Labels
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Print and stick these labels on campus equipment. Each QR links
            directly to its reporting page.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2"
        >
          Print QR Sheets
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2">
        {assets.map((asset) => {
          const targetPath = `/asset/${asset.id}`;
          const qrSrc = qrMap[asset.id];

          return (
            <article
              key={asset.id}
              className="flex break-inside-avoid flex-col items-center rounded-xl border border-slate-300 bg-white p-5 text-center shadow-sm print:shadow-none"
            >
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <ZoneBadge zone={asset.zone_type} />
                {asset.chronic_flag && <ChronicBadge />}
              </div>

              <h2 className="mt-2 text-base font-bold text-slate-900">
                {asset.name}
              </h2>
              <p className="text-xs text-slate-600">{asset.location}</p>

              <div className="my-4 flex h-[180px] w-[180px] items-center justify-center rounded-lg border border-slate-200 bg-white p-2">
                {qrSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrSrc}
                    alt={`QR code for ${asset.name}`}
                    width={164}
                    height={164}
                  />
                ) : (
                  <span className="text-xs text-slate-400">
                    Generating QR...
                  </span>
                )}
              </div>

              <p className="text-xs font-semibold text-slate-800">
                Scan to report or check status
              </p>
              <Link
                href={targetPath}
                className="mt-1 break-all font-mono text-[11px] text-teal-800 hover:underline print:text-slate-700"
              >
                {origin}
                {targetPath}
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
