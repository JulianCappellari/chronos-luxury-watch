import { OriginScene } from '@/scenes/origin/OriginScene';
import { HeartScene } from '@/scenes/heart/HeartScene';
import { CraftScene } from '@/scenes/craft/CraftScene';
import { PrecisionScene } from '@/scenes/precision/PrecisionScene';
import { ConfiguratorScene } from '@/scenes/configurator/ConfiguratorScene';
import { FinaleScene } from '@/scenes/finale/FinaleScene';
import { MeridianLine } from '@/components/ui/MeridianLine';
import { Header } from '@/components/shell/Header';
import { Footer, SkipLinks } from '@/components/shell/Footer';
import { c01DiagramMarkup, wordmarkMarkup } from '@/lib/inline-svg';

export default function Page() {
  // SVGs are read and validated at build time (Server Component) and inlined.
  const c01 = c01DiagramMarkup();
  const wordmark = wordmarkMarkup();
  return (
    <>
      <SkipLinks />
      <Header />
      <main id="main">
        <OriginScene />
        <HeartScene />
        <MeridianLine />
        <CraftScene />
        <PrecisionScene c01Svg={c01} />
        <MeridianLine tone="cool" />
        <ConfiguratorScene />
        <FinaleScene wordmark={wordmark} />
      </main>
      <Footer />
    </>
  );
}
