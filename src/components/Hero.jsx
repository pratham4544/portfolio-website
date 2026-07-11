import BlurFade from './BlurFade';
import { profile } from '../data/profile';

const Hero = () => {
  return (
    <section id="hero" className="mx-auto max-w-2xl px-6 pt-32 pb-16">
      <div className="flex items-center justify-between gap-6">
        <div>
          <BlurFade delay={0.05}>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Hi, I'm {profile.name.split(' ')[0]} 👋
            </h1>
          </BlurFade>
          <BlurFade delay={0.1}>
            <p className="mt-3 text-lg text-muted">{profile.title}</p>
          </BlurFade>
        </div>
        <BlurFade delay={0.05} className="shrink-0">
          <img
            src="/programmer.png"
            alt={profile.name}
            className="h-24 w-24 rounded-full border border-border object-cover sm:h-32 sm:w-32"
          />
        </BlurFade>
      </div>
    </section>
  );
};

export default Hero;
