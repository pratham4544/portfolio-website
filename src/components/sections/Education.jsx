import { FiArrowUpRight } from 'react-icons/fi';
import { education } from '../../data/education';
import BlurFade from '../ui/BlurFade';
import SectionHeading from '../ui/SectionHeading';
import { Badge } from '@astryxdesign/core/Badge';
import { Heading } from '@astryxdesign/core/Heading';

const Education = () => {
  return (
    <section id="education" className="border-t border-ink/10 bg-paper py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading title="Education" />

        <BlurFade>
          <ol className="border-t border-ink/10">
            {education.map((edu) => (
              <li
                key={edu.school}
                className="grid gap-2 border-b border-ink/10 py-6 md:grid-cols-[200px_1fr] md:gap-8"
              >
                <p className="font-mono text-xs tabular-nums leading-6 text-ink-3">
                  {edu.start === edu.end ? edu.end : `${edu.start} – ${edu.end}`}
                </p>
                <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
                  <div className="max-w-2xl">
                    <Heading level={3} className="text-lg font-medium text-ink">{edu.degree}</Heading>
                    <p className="mt-1 text-sm text-ink-2">{edu.school}</p>
                    {edu.grade && <Badge label={edu.grade} variant="neutral" className="mt-2" />}
                  </div>
                  {edu.certificateUrl && (
                    <a
                      href={edu.certificateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-sm text-ink-2 transition-colors duration-150 hover:text-ink"
                    >
                      Certificate <FiArrowUpRight size={16} strokeWidth={1.5} />
                    </a>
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

export default Education;
