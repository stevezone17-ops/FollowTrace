import { Navbar } from "@/components/layout/navbar";
import { HeroSection } from "@/features/landing/hero-section";
import { FeaturesSection } from "@/features/landing/features-section";
import { DemoDashboard } from "@/features/demo/demo-dashboard";
import { HowItWorksSection } from "@/features/landing/how-it-works-section";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <FeaturesSection />
        <DemoDashboard />
        <HowItWorksSection />
      </main>
    </div>
  );
}
