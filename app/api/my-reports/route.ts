import { NextResponse } from "next/server";
import { z } from "zod";
import { listIssuesByReporter, RepoError } from "@/lib/campusRepo";
import { getClientIp, mutationRateLimiter } from "@/lib/rateLimit";
import { isSupabaseConfigured } from "@/lib/supabaseServer";

const querySchema = z.object({
  reporterId: z.string().trim().min(4).max(100),
});

export async function GET(request: Request) {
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

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    reporterId: url.searchParams.get("reporterId") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid reporterId query parameter is required." },
      { status: 400 },
    );
  }

  try {
    const items = await listIssuesByReporter(parsed.data.reporterId);
    return NextResponse.json({ items });
  } catch (err) {
    if (err instanceof RepoError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unexpected error loading your reports." },
      { status: 500 },
    );
  }
}
