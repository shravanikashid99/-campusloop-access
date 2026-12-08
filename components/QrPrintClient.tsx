"use client";

import { MapPin, Printer } from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { ChronicBadge, ZoneBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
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
      <div className="print:hidden">
        <PageHeader
          title="Printable Asset QR Labels"
          description="Print and attach these labels to campus equipment. Each QR links directly to its reporting page."
          actions={
            <Button onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print
            </Button>
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2">
        {assets.map((asset) => {
          const targetPath = `/asset/${asset.id}`;
          const qrSrc = qrMap[asset.id];

          return (
            <Card
              key={asset.id}
              highlighted={asset.chronic_flag}
              className="flex break-inside-avoid flex-col items-center text-center print:shadow-none"
            >
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <ZoneBadge zone={asset.zone_type} />
                {asset.chronic_flag && <ChronicBadge />}
              </div>

              <h2 className="mt-2.5 text-base font-bold text-slate-900">
                {asset.name}
              </h2>
              <p className="mt-0.5 flex items-center justify-center gap-1 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{asset.location}</span>
              </p>

              <div className="my-4 flex h-[180px] w-[180px] items-center justify-center rounded-xl border border-slate-200 bg-white p-2">
                {qrSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrSrc}
                    alt={`QR code for ${asset.name}`}
                    width={164}
                    height={164}
                  />
                ) : (
                  <Skeleton className="h-[164px] w-[164px]" />
                )}
              </div>

              <p className="text-xs font-semibold text-slate-800">
                Scan to report or check status
              </p>
              <Link
                href={targetPath}
                className="mt-1 break-all font-mono text-[11px] text-indigo-700 hover:underline print:text-slate-700"
              >
                {origin}
                {targetPath}
              </Link>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
