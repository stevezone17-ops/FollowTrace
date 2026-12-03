import { Navbar } from "@/components/layout/navbar";
import { HeroSection } from "@/features/landing/hero-section";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
      </main>
    </div>
  );
}
