import { FiArrowUpRight } from 'react-icons/fi';
import { Link as DesignLink } from '@astryxdesign/core/Link';
import Seo from '../components/ui/Seo';
import BlurFade from '../components/ui/BlurFade';
import SectionHeading from '../components/ui/SectionHeading';
import { social } from '../data/social';
import { SOCIAL_ICONS } from '../components/ui/icons';

const Social = () => {
  return (
    <main className="bg-paper pb-24 pt-32">
      <Seo
        title="Social Profiles | Prathamesh Shete, AI Engineer"
        description="Follow Prathamesh Shete, AI engineer in Pune, on LinkedIn, GitHub, YouTube, X, Instagram, Facebook and Pinterest."
        path="/social"
        image="https://www.prathameshshete.in/images/og/social.png"
      />

      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading as="h1" title="Social" intro="Find me on these platforms" />

        <BlurFade>
          <ul className="grid grid-cols-1 gap-x-12 border-t border-ink/10 sm:grid-cols-2">
            {social.map(({ label, link }) => {
              const Icon = SOCIAL_ICONS[label];
              return (
                <li key={label}>
                  <DesignLink
                    href={link}
                    isExternalLink
                    className="group flex h-14 items-center gap-3 border-b border-ink/10 text-base text-ink transition-colors duration-150 hover:bg-paper-raised/60"
                  >
                    {Icon && <Icon size={16} className="shrink-0 text-ink-3" aria-hidden="true" />}
                    {label}
                    <FiArrowUpRight size={16} strokeWidth={1.5} className="ml-auto text-ink-3 transition-colors duration-150 group-hover:text-ink" />
                  </DesignLink>
                </li>
              );
            })}
          </ul>
        </BlurFade>
      </div>
    </main>
  );
};

export default Social;
