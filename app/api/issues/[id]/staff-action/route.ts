import { NextResponse } from "next/server";
import { z } from "zod";
import { performStaffActionOnIssue, RepoError } from "@/lib/campusRepo";
import { staffActionSchema } from "@/lib/schemas";
import { isSupabaseConfigured } from "@/lib/supabaseServer";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid issue ID." }, { status: 400 });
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

  const parsed = staffActionSchema.safeParse(body);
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
    const result = await performStaffActionOnIssue(id, parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof RepoError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unexpected error updating issue." },
      { status: 500 },
    );
  }
}
