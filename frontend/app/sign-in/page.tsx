import { Suspense } from "react";
import { Navbar } from "@/components/layout/navbar";
import { SignInForm } from "@/features/auth/sign-in-form";

export const metadata = {
  title: "Sign In",
};

interface SignInPageProps {
  searchParams: Promise<{ next?: string; message?: string }>;
}

async function SignInContent({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  return (
    <SignInForm nextPath={params.next} initialMessage={params.message} />
  );
}

export default function SignInPage({ searchParams }: SignInPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-14 sm:py-20">
        <Suspense
          fallback={
            <div className="h-[380px] w-full max-w-md animate-pulse rounded-xl border border-border bg-surface" />
          }
        >
          <SignInContent searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
