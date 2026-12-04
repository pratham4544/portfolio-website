import BlurFade from '../ui/BlurFade';
import { profile } from '../../data/profile';

const scrollTo = (id) => document.querySelector(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const Hero = () => {
  return (
    <section id="hero" className="flex min-h-[88svh] items-center bg-paper pb-16 pt-28">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 md:grid-cols-[1fr_auto]">
        <BlurFade>
          <p className="font-mono text-xs text-ink-3">{profile.name} · Pune, India</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-medium leading-[1.05] tracking-[-0.03em] text-ink sm:text-6xl">
            AI engineer building LLM and RAG products
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-[1.6] text-ink-2">
            Recent work includes Vaishali, an AI hiring platform that screens resumes and runs interviews,
            and a multi-phase interview platform with voice, system design and live coding rounds.
            Background in Electrical Engineering.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              onClick={() => scrollTo('#featured-projects')}
              className="h-12 rounded-lg bg-ink px-5 text-sm font-medium text-paper transition-[background-color,transform] duration-150 ease-out hover:bg-ink/90 active:scale-[0.98]"
            >
              See projects
            </button>
            <button
              onClick={() => scrollTo('#contact')}
              className="h-12 rounded-lg border border-ink/15 bg-paper-card px-5 text-sm font-medium text-ink transition-colors duration-150 ease-out hover:bg-paper-raised"
            >
              Get in touch
            </button>
          </div>

          <p className="mt-8 text-sm text-ink-3">{profile.status}</p>
        </BlurFade>

        <BlurFade delay={0.08} className="mx-auto w-64 shrink-0 sm:w-80 md:mx-0">
          <img
            src="/images/hero.webp"
            alt={`${profile.name} illustration`}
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
