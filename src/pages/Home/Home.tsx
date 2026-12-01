import { About } from "@/components/About";
import { Achievements } from "@/components/Achievements";
import { Careers } from "@/components/Careers";
import { CaseStudies } from "@/components/CaseStudies";
import { ClientLogos } from "@/components/ClientLogos";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { LiveBanner } from "@/components/LiveBanner";
import { Portfolio } from "@/components/Portfolio";
import { Services } from "@/components/Services";

export function Home() {
  return (
    <main>
      <Hero />
      {/* <Achievements /> */}
      <ClientLogos />
      <Services />
      <CaseStudies />
      <LiveBanner />
      <About />
      <Portfolio />
      {/* <Careers /> */}
      <Footer />
    </main>
  );
}
