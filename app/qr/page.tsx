import { headers } from "next/headers";
import { QrPrintClient } from "@/components/QrPrintClient";
import { listAssetsWithActiveIssues } from "@/lib/campusRepo";
import { isSupabaseConfigured } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export default async function QrPage() {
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

  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const initialOrigin = `${proto}://${host}`;

  const items = await listAssetsWithActiveIssues();
  const assets = items.map((item) => item.asset);

  return <QrPrintClient assets={assets} initialOrigin={initialOrigin} />;
}
