import BlurFade from './BlurFade';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';

const SectionHeading = ({ title, intro, dark = false, action = null, as: Tag = 'h2' }) => (
  <BlurFade className="mb-10 flex flex-wrap items-end justify-between gap-4">
    <div>
      <Heading
        level={Tag === 'h1' ? 1 : 2}
        className={`text-3xl font-medium tracking-[-0.02em] sm:text-4xl ${dark ? 'text-chalk' : 'text-ink'}`}
      >
        {title}
      </Heading>
      {intro && (
        <Text as="p" type="body" color="secondary" className={`mt-3 max-w-xl text-base ${dark ? 'text-chalk-2' : 'text-ink-2'}`}>
          {intro}
        </Text>
      )}
    </div>
    {action}
  </BlurFade>
);

export default SectionHeading;
