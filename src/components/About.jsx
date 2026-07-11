import BlurFade from './BlurFade';
import { profile } from '../data/profile';

const About = () => {
  return (
    <section id="about" className="mx-auto max-w-2xl px-6 py-12">
      <BlurFade delay={0.15}>
        <h2 className="mb-4 text-xl font-semibold">About</h2>
      </BlurFade>
      {profile.bio.map((line, i) => (
        <BlurFade key={i} delay={0.15 + i * 0.05}>
          <p className="mb-2 text-muted">{line}</p>
        </BlurFade>
      ))}
      <BlurFade delay={0.3}>
        <p className="mt-4 inline-block rounded-full border border-border px-3 py-1 text-sm text-muted">
          {profile.status}
        </p>
      </BlurFade>
    </section>
  );
};

export default About;
