import PublicLayout from '../../layouts/PublicLayout';
import HeroSection from '../../components/home/HeroSection';
import FeatureStripSection from '../../components/home/FeatureStripSection';
import WhatIsLumenSection from '../../components/home/WhatIsLumenSection';
import LearnSmarterSection from '../../components/home/LearnSmarterSection';
import HowItWorksSection from '../../components/home/HowItWorksSection';
import WhyChooseLumenSection from '../../components/home/WhyChooseLumenSection';
import FinalCtaSection from '../../components/home/FinalCtaSection';

export default function HomePage() {
  return (
    <PublicLayout>
      <main className="home-main">
        <HeroSection />
        <FeatureStripSection />
        <WhatIsLumenSection />
        <LearnSmarterSection />
        <HowItWorksSection />
        <WhyChooseLumenSection />
        <FinalCtaSection />
      </main>
    </PublicLayout>
  );
}
