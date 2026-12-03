import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { cn } from "@/lib/utils";

export function CtaSection() {
  return (
    <Section className="border-b-0">
      <div className="rounded-2xl border border-border bg-surface p-8 text-center sm:p-12 lg:p-16">
        <p className="text-xs font-mono uppercase tracking-[0.14em] text-accent">
          Ready to explore
        </p>
        <h2 className="mx-auto mt-3 max-w-2xl text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
          Understand your audience without compromising your account.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm text-muted leading-relaxed sm:text-base">
          Try the interactive demonstration dashboard right now or review the
          export workflow to prepare for upcoming snapshot uploads.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/get-started"
            className={cn(
              buttonVariants({ variant: "primary", size: "lg" }),
              "w-full sm:w-auto"
            )}
          >
            Get Started
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="#demo"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "w-full sm:w-auto"
            )}
          >
            Explore Demo
          </Link>
        </div>
      </div>
    </Section>
  );
}
