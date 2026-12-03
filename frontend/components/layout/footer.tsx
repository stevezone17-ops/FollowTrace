import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { SystemStatusIndicator } from "@/components/system-status-indicator";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface/50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <BrandLogo size="sm" />
            <p className="text-xs text-muted leading-relaxed max-w-xs">
              Privacy-first Instagram follower analytics built around
              user-controlled data exports. Not affiliated with Instagram or
              Meta.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-foreground">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link href="/#features" className="hover:text-foreground">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#demo" className="hover:text-foreground">
                  Interactive Demo
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-foreground">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-foreground">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-foreground">
              Legal &amp; Privacy
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <Link href="/#privacy" className="hover:text-foreground">
                  Security Principles
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-foreground">
                  Privacy Policy (Draft)
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-foreground">
                  Terms of Service (Draft)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-wider text-foreground">
              Project &amp; Contact
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>
                <a
                  href="https://github.com/stevezone17-ops/FollowTrace"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground"
                >
                  GitHub Repository
                </a>
              </li>
              <li>
                <span className="text-xs font-mono text-muted">
                  contact@followtrace.example (placeholder)
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} FollowTrace. Phase 1 Foundation.</p>
          <SystemStatusIndicator />
        </div>
      </div>
    </footer>
  );
}
