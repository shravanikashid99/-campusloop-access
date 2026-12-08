import { NextResponse } from "next/server";
import { listAssetsWithActiveIssues, RepoError } from "@/lib/campusRepo";
import { isSupabaseConfigured } from "@/lib/supabaseServer";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 },
    );
  }

  try {
    const items = await listAssetsWithActiveIssues();
    return NextResponse.json({ assets: items });
  } catch (err) {
    if (err instanceof RepoError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unexpected error loading assets." },
      { status: 500 },
    );
  }
}
