import BlurFade from '../ui/BlurFade';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { profile } from '../../data/profile';

const scrollTo = (id) => document.querySelector(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const Hero = () => {
  return (
    <section id="hero" className="flex min-h-[88svh] items-center bg-paper pb-16 pt-28">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 md:grid-cols-[1fr_auto]">
        <BlurFade>
          <p className="font-mono text-xs text-ink-3">{profile.name} · Pune, India</p>
          <Heading level={1} type="display-1" className="mt-4 max-w-2xl text-4xl font-medium leading-[1.05] tracking-[-0.03em] text-ink sm:text-6xl">
            AI engineer in Pune building LLM and RAG products
          </Heading>
          <p className="mt-6 max-w-xl text-lg leading-[1.6] text-ink-2">
            I build production AI systems: AI voice agents, RAG pipelines and Vaishali, an AI hiring
            platform that screens resumes and runs interviews. Working in data and AI since 2022,
            with a background in Electrical Engineering.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              label="See projects"
              variant="primary"
              size="lg"
              onClick={() => scrollTo('#featured-projects')}
              className="h-12 px-5"
            />
            <Button
              label="Get in touch"
              variant="secondary"
              size="lg"
              onClick={() => scrollTo('#contact')}
              className="h-12 px-5"
            />
          </div>

          <p className="mt-8 text-sm text-ink-3">{profile.status}</p>
        </BlurFade>

        <BlurFade delay={0.08} className="mx-auto w-64 shrink-0 sm:w-80 md:mx-0">
          <img
            src="/images/hero.webp"
            alt={`${profile.name}, AI engineer in Pune, working on a laptop`}
            width="720"
            height="630"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="w-full"
          />
        </BlurFade>
      </div>
    </section>
  );
};

export default Hero;
