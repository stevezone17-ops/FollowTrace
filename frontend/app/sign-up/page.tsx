import { Navbar } from "@/components/layout/navbar";
import { SignUpForm } from "@/features/auth/sign-up-form";

export const metadata = {
  title: "Create Account",
};

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-14 sm:py-20">
        <SignUpForm />
      </main>
    </div>
  );
}
