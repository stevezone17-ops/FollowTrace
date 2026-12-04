"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { env } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface SignOutButtonProps extends Omit<ButtonProps, "onClick"> {
  label?: string;
}

export function SignOutButton({
  label = "Sign Out",
  variant = "outline",
  size = "sm",
  ...props
}: SignOutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  async function handleSignOut() {
    setLoading(true);
    try {
      if (env.isSupabaseConfigured) {
        const supabase = createSupabaseBrowserClient();
        await supabase.auth.signOut();
      }
      router.push("/sign-in");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleSignOut}
      disabled={loading}
      {...props}
    >
      <LogOut className="h-3.5 w-3.5" />
      <span>{loading ? "Signing out..." : label}</span>
    </Button>
  );
}
