import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { HeroSection } from "@/features/landing/hero-section";
import { FeaturesSection } from "@/features/landing/features-section";
import { DemoDashboard } from "@/features/demo/demo-dashboard";
import { HowItWorksSection } from "@/features/landing/how-it-works-section";
import { PrivacySection } from "@/features/landing/privacy-section";
import { FaqSection } from "@/features/landing/faq-section";
import { CtaSection } from "@/features/landing/cta-section";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <FeaturesSection />
        <DemoDashboard />
        <HowItWorksSection />
        <PrivacySection />
        <FaqSection />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}
