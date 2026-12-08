import { Navbar } from "@/components/layout/navbar";
import { ResetPasswordForm } from "@/features/auth/reset-password-form";

export const metadata = {
  title: "Reset Password",
};

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-14 sm:py-20">
        <ResetPasswordForm />
      </main>
    </div>
  );
}
