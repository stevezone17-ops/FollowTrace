import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { isSameOriginPost } from "@/lib/csrf";
import { createSupabaseRouteHandlerClient } from "@/lib/supabase/route-handler";

export async function POST(request: NextRequest) {
  // Standalone Next.js can normalize request.url to its internal hostname.
  // Host is the browser destination, including its port; browser forms cannot
  // forge it. Do not accept a client-controlled X-Forwarded-Host instead.
  const requestUrl = new URL(request.url);
  const destinationHost = request.headers.get("host");
  if (destinationHost) requestUrl.host = destinationHost;
  if (!isSameOriginPost(requestUrl.href, request.headers.get("origin"), request.headers.get("sec-fetch-site"))) {
    return NextResponse.json({ error: "Cross-origin sign-out is not permitted." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const { origin } = requestUrl;
  const response = NextResponse.redirect(`${origin}/sign-in`, { status: 303 });

  if (env.isSupabaseConfigured) {
    const supabase = createSupabaseRouteHandlerClient(request, response);
    await supabase.auth.signOut();
  }

  return response;
}
