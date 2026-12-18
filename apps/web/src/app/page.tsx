import React from 'react';
import { LandingNavbar } from '../components/landing/LandingNavbar';
import { HeroSection } from '../components/landing/HeroSection';
import { ShippingCompaniesSection } from '../components/landing/ShippingCompaniesSection';
import { WhyShahnatiSection } from '../components/landing/WhyShahnatiSection';
import { WorkflowSection } from '../components/landing/WorkflowSection';
import { PartnersAndFeaturesSection } from '../components/landing/PartnersAndFeaturesSection';
import { TestimonialsSection } from '../components/landing/TestimonialsSection';
import { AISection } from '../components/landing/AISection';
import { FAQAndCTASection } from '../components/landing/FAQAndCTASection';
import { AccreditationsAndFooter } from '../components/landing/AccreditationsAndFooter';

export default function HomePage() {
  return (
    <div dir="rtl" className="min-h-screen bg-[#EFF5FA] text-[#172536]">
      <LandingNavbar />
      <main>
        <HeroSection />
        <ShippingCompaniesSection />
        <WhyShahnatiSection />
        <WorkflowSection />
        <PartnersAndFeaturesSection />
        <TestimonialsSection />
        <AISection />
        <FAQAndCTASection />
      </main>
      <AccreditationsAndFooter />
    </div>
  );
}
