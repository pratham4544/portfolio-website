import { experience } from '../../data/experience';
import BlurFade from '../ui/BlurFade';
import SectionHeading from '../ui/SectionHeading';
import { Heading } from '@astryxdesign/core/Heading';

// A dated log, like a notebook: dates in a mono column, roles beside them.
const Experience = () => {
  return (
    <section id="experience" className="bg-paper py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading title="Experience" />

        <BlurFade>
          <ol className="border-t border-ink/10">
            {experience.map((job) => (
              <li
                key={`${job.company}-${job.start}`}
                className="grid gap-2 border-b border-ink/10 py-6 md:grid-cols-[200px_1fr] md:gap-8"
              >
                <p className="font-mono text-xs tabular-nums leading-6 text-ink-3">
                  {job.start} – {job.end}
                </p>
                <div>
                  <Heading level={3} className="text-lg font-medium text-ink">{job.title}</Heading>
                  <p className="mt-1 text-sm text-ink-2">
                    {job.company} · {job.location}
                  </p>
                  {job.description && (
                    <p className="mt-3 max-w-2xl text-base leading-[1.6] text-ink-2">{job.description}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </BlurFade>
      </div>
    </section>
  );
};

export default Experience;
