"use client";

import * as React from "react";
import { LogOut } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";

interface SignOutButtonProps extends Omit<ButtonProps, "onClick" | "type"> {
  label?: string;
}

export function SignOutButton({
  label = "Sign Out",
  variant = "outline",
  size = "sm",
  ...props
}: SignOutButtonProps) {
  const [loading, setLoading] = React.useState(false);

  return (
    <form
      action="/auth/signout"
      method="post"
      onSubmit={() => setLoading(true)}
    >
      <Button
        type="submit"
        variant={variant}
        size={size}
        disabled={loading}
        {...props}
      >
        <LogOut className="h-3.5 w-3.5" />
        <span>{loading ? "Signing out..." : label}</span>
      </Button>
    </form>
  );
}
