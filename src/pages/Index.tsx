import Hero from "@/components/landing/Hero";
import Services from "@/components/landing/Services";
import Results from "@/components/landing/Results";
import PromoSteps from "@/components/landing/PromoSteps";
import Pricing from "@/components/landing/Pricing";
import Extra from "@/components/landing/Extra";
import FreeAudit from "@/components/landing/FreeAudit";
import Guarantees from "@/components/landing/Guarantees";
import StickyCta from "@/components/landing/StickyCta";
import Team from "@/components/landing/Team";
import Reviews from "@/components/landing/Reviews";
import Faq from "@/components/landing/Faq";
import LeadForm from "@/components/landing/LeadForm";
import Contacts from "@/components/landing/Contacts";
import ToolsHub from "@/components/landing/ToolsHub";
import NewYearGreeting from "@/components/landing/NewYearGreeting";

const Index = () => {
  return (
    <main className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <Hero />
      <NewYearGreeting className="pb-10 pt-10 md:pb-10 md:pt-16" />
      <Results />
      <Services />
      <Pricing />
      <Extra />
      <Team />
      <Reviews />
      <Guarantees />
      <FreeAudit />
      <LeadForm />
      <Faq />
      <PromoSteps />
      <ToolsHub />
      <Contacts />
      <StickyCta />
    </main>
  );
};

export default Index;