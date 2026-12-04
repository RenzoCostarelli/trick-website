import { About } from "@/components/About";
import { CaseStudies } from "@/components/CaseStudies";
import { ClientLogos } from "@/components/ClientLogos";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { LiveBanner } from "@/components/LiveBanner";
import { Portfolio } from "@/components/Portfolio";
import { Services } from "@/components/Services";
import { SmoothScroll } from "@/components/SmoothScroll";

/** The previous version of the site, served at /v2 */
export function HomeV2() {
  return (
    <SmoothScroll>
      <Header />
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
    </SmoothScroll>
  );
}
