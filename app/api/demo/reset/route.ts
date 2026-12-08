import { NextResponse } from "next/server";
import { RepoError, resetDemoData } from "@/lib/campusRepo";
import { resetDemoSchema } from "@/lib/schemas";
import { isSupabaseConfigured } from "@/lib/supabaseServer";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = resetDemoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Confirmation flag { confirm: true } is required." },
      { status: 400 },
    );
  }

  try {
    await resetDemoData();
    return NextResponse.json({ reset: true });
  } catch (err) {
    if (err instanceof RepoError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unexpected error resetting demo data." },
      { status: 500 },
    );
  }
}
