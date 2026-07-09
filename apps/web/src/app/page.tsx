import { AssistantSection } from '@/components/sections/assistant';
import { BillsSection } from '@/components/sections/bills';
import { CalendarSection, ChoresSection } from '@/components/sections/chores';
import { CtaSection } from '@/components/sections/cta';
import { DashboardSection } from '@/components/sections/dashboard';
import { Hero } from '@/components/sections/hero';
import { PricingSection } from '@/components/sections/pricing';
import { TestimonialsSection } from '@/components/sections/testimonials';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';

export default function LandingPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <Hero />
        <DashboardSection />
        <ChoresSection />
        <CalendarSection />
        <BillsSection />
        <AssistantSection />
        <TestimonialsSection />
        <PricingSection />
        <CtaSection />
      </main>
      <SiteFooter />
    </>
  );
}
