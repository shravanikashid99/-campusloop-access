"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card accentLeft="red" className="bg-red-50/40">
      <div role="alert" className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
          aria-hidden="true"
        />
        <div className="space-y-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Something went wrong
            </h1>
            <p className="mt-1 text-sm text-slate-700">
              {error.message ||
                "An unexpected error occurred while loading this page."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="danger" onClick={() => reset()}>
              Try again
            </Button>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Back to Assets
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}
