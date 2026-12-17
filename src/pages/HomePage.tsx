import { AiToolsSection } from '@/components/landing/AiToolsSection'
import { BentoSection } from '@/components/landing/BentoSection'
import { CtaSection } from '@/components/landing/CtaSection'
import { EcosystemSection } from '@/components/landing/EcosystemSection'
import { FaqSection } from '@/components/landing/FaqSection'
import { HeroSection } from '@/components/landing/HeroSection'
import { HowItWorksSection } from '@/components/landing/HowItWorksSection'
import { InvestorSection } from '@/components/landing/InvestorSection'
import { MediaShowcaseSection } from '@/components/landing/MediaShowcaseSection'
import { PricingSection } from '@/components/landing/PricingSection'
import { ProductTourSection } from '@/components/landing/ProductTourSection'
import { TestimonialsSection } from '@/components/landing/TestimonialsSection'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function HomePage() {
  usePageTitle('The home for ambitious startups')

  return (
    <div className="min-h-screen overflow-x-clip bg-white">
      <SiteHeader />
      <main>
        <HeroSection />
        <EcosystemSection />
        <BentoSection />
        <HowItWorksSection />
        <ProductTourSection />
        <MediaShowcaseSection />
        <InvestorSection />
        <PricingSection />
        <FaqSection />
        <TestimonialsSection />
        <AiToolsSection />
        <CtaSection />
      </main>
      <SiteFooter />
    </div>
  )
}
