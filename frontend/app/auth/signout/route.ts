import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { isSameOriginPost } from "@/lib/csrf";
import { createSupabaseRouteHandlerClient } from "@/lib/supabase/route-handler";

export async function POST(request: NextRequest) {
  if (!isSameOriginPost(request.url, request.headers.get("origin"), request.headers.get("sec-fetch-site"))) {
    return NextResponse.json({ error: "Cross-origin sign-out is not permitted." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const { origin } = new URL(request.url);
  const response = NextResponse.redirect(`${origin}/sign-in`, { status: 303 });

  if (env.isSupabaseConfigured) {
    const supabase = createSupabaseRouteHandlerClient(request, response);
    await supabase.auth.signOut();
  }

  return response;
}
