import { NextResponse } from "next/server";
import {
  createAssetInDb,
  listAssetsWithActiveIssues,
  RepoError,
} from "@/lib/campusRepo";
import { getClientIp, mutationRateLimiter } from "@/lib/rateLimit";
import { createAssetSchema } from "@/lib/schemas";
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

export async function POST(request: Request) {
  const rate = mutationRateLimiter.check(getClientIp(request));
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  }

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

  const parsed = createAssetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const asset = await createAssetInDb(parsed.data);
    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    if (err instanceof RepoError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unexpected error creating campus facility." },
      { status: 500 },
    );
  }
}
