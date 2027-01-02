import { BentoSection } from '@/components/landing/BentoSection'
import { CarouselSection } from '@/components/landing/CarouselSection'
import { CredibilitySection } from '@/components/landing/CredibilitySection'
import { DownloadSection } from '@/components/landing/DownloadSection'
import { EcosystemSection } from '@/components/landing/EcosystemSection'
import { FeatureStories } from '@/components/landing/FeatureStories'
import { FaqSection } from '@/components/landing/FaqSection'
import { HeroSection } from '@/components/landing/HeroSection'
import { LatestUpdatesSection } from '@/components/landing/LatestUpdatesSection'
import { PricingSection } from '@/components/landing/PricingSection'
import { SmartToolsSection } from '@/components/landing/SmartToolsSection'
import { TestimonialsSection } from '@/components/landing/TestimonialsSection'
import { TrustStripSection } from '@/components/landing/TrustStripSection'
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
        <TrustStripSection />
        <BentoSection />
        <FeatureStories />
        <CredibilitySection />
        <CarouselSection />
        <SmartToolsSection />
        <EcosystemSection />
        <PricingSection />
        <FaqSection />
        <TestimonialsSection />
        <LatestUpdatesSection />
        <DownloadSection />
      </main>
      <SiteFooter />
    </div>
  )
}
