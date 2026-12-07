import BlurFade from '../ui/BlurFade';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { profile } from '../../data/profile';

const EMPHASIZE = [
  'LLMs', 'RAG pipelines', 'production AI', 'PyTorch', 'TensorFlow', 'Hugging Face',
  'Electrical Engineering', "'Chat with Krishna'", "'Chat with Docs'",
];

// Emphasis comes from color, not weight: key terms use the primary text role.
const emphasize = (text) => {
  const pattern = new RegExp(`(${EMPHASIZE.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
  return text.split(pattern).map((part, i) =>
    EMPHASIZE.includes(part) ? (
      <strong key={i} className="font-medium text-chalk">{part}</strong>
    ) : (
      <span key={i}>{part}</span>
    )
  );
};

const About = () => {
  return (
    <section id="about" className="bg-night py-24 text-chalk">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 md:grid-cols-[auto_1fr] md:gap-16">
        <BlurFade className="mx-auto w-48 sm:w-60 md:mx-0">
          <div className="overflow-hidden rounded-2xl border border-chalk/10 bg-white">
            <img
              src="/images/about.webp"
              alt={`${profile.name} portrait illustration`}
              width="600"
              height="750"
              loading="lazy"
              decoding="async"
              className="w-full"
            />
          </div>
        </BlurFade>

        <BlurFade delay={0.08}>
          <Heading level={2} className="text-3xl font-medium tracking-[-0.02em] sm:text-4xl">About</Heading>
          <div className="mt-8 flex max-w-2xl flex-col gap-5">
            {profile.bio.map((line, i) => (
              <Text key={i} as="p" type="large" color="secondary" className="text-lg leading-[1.6] text-chalk-2 sm:text-xl">
                {emphasize(line)}
              </Text>
            ))}
          </div>
        </BlurFade>
      </div>
    </section>
  );
};

export default About;
