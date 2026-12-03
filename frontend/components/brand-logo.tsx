import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md";
}

/**
 * Original FollowTrace geometric mark representing two overlapping
 * connection rings (followers & following) with a restrained violet accent.
 */
export function BrandLogo({
  className,
  showWordmark = true,
  size = "md",
}: BrandLogoProps) {
  const iconSize = size === "sm" ? "h-6 w-6" : "h-7 w-7";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={cn(iconSize, "shrink-0")}
      >
        <rect
          width="32"
          height="32"
          rx="8"
          className="fill-foreground"
        />
        <circle
          cx="13.5"
          cy="16"
          r="5.75"
          className="stroke-background"
          strokeWidth="2.2"
        />
        <circle
          cx="19.25"
          cy="16"
          r="5.75"
          className="stroke-accent"
          strokeWidth="2.2"
        />
      </svg>
      {showWordmark && (
        <span
          className={cn(
            "font-semibold tracking-tight text-foreground",
            size === "sm" ? "text-base" : "text-[17px]"
          )}
        >
          FollowTrace
        </span>
      )}
    </span>
  );
}
