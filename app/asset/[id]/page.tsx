import { notFound } from "next/navigation";
import { z } from "zod";
import { AssetReportClient } from "@/components/AssetReportClient";
import { getAssetDetail } from "@/lib/campusRepo";
import { isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export default async function AssetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  if (!isSupabaseConfigured()) {
    return (
      <section className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-sm text-slate-800">
        Supabase environment variables are not configured. Please add{" "}
        <code className="rounded bg-white px-1">SUPABASE_URL</code> and{" "}
        <code className="rounded bg-white px-1">SUPABASE_SERVICE_ROLE_KEY</code>{" "}
        in <code className="rounded bg-white px-1">.env.local</code>.
      </section>
    );
  }

  const detail = await getAssetDetail(id);
  if (!detail) {
    notFound();
  }

  return (
    <AssetReportClient
      asset={detail.asset}
      initialIssue={detail.activeIssue}
      initialReports={detail.reports}
    />
  );
}
