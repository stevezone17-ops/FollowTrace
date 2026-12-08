import { Navbar } from "@/components/layout/navbar";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";

export const metadata = {
  title: "Forgot Password",
};

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-14 sm:py-20">
        <ForgotPasswordForm />
      </main>
    </div>
  );
}
