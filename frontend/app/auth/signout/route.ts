import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { createSupabaseRouteHandlerClient } from "@/lib/supabase/route-handler";

export async function POST(request: NextRequest) {
  const { origin } = new URL(request.url);
  const response = NextResponse.redirect(`${origin}/sign-in`, { status: 303 });

  if (env.isSupabaseConfigured) {
    const supabase = createSupabaseRouteHandlerClient(request, response);
    await supabase.auth.signOut();
  }

  return response;
}
