import BlurFade from './BlurFade';

const SectionHeading = ({ title, intro, dark = false, action = null, as: Tag = 'h2' }) => (
  <BlurFade className="mb-10 flex flex-wrap items-end justify-between gap-4">
    <div>
      <Tag className={`text-3xl font-medium tracking-[-0.02em] sm:text-4xl ${dark ? 'text-chalk' : 'text-ink'}`}>
        {title}
      </Tag>
      {intro && (
        <p className={`mt-3 max-w-xl text-base ${dark ? 'text-chalk-2' : 'text-ink-2'}`}>{intro}</p>
      )}
    </div>
    {action}
  </BlurFade>
);

export default SectionHeading;
