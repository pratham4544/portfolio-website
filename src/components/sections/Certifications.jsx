import { Link } from 'react-router-dom';
import { FiArrowUpRight, FiArrowRight } from 'react-icons/fi';
import BlurFade from '../ui/BlurFade';
import SectionHeading from '../ui/SectionHeading';
import { certifications } from '../../data/certifications';

const Row = ({ cert }) => (
  <span className="flex h-full items-center justify-between gap-4 border-b border-ink/10 py-4">
    <span className="text-base text-ink">{cert.title}</span>
    {cert.fileUrl && <FiArrowUpRight size={16} strokeWidth={1.5} className="shrink-0 text-ink-3" />}
  </span>
);

const Certifications = () => {
  return (
    <section id="certifications" className="border-t border-ink/10 bg-paper py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading
          title="Certifications and courses"
          action={
            <Link
              to="/certificates"
              className="flex items-center gap-1 text-sm text-ink-2 transition-colors duration-150 hover:text-ink"
            >
              All certificates <FiArrowRight size={16} strokeWidth={1.5} />
            </Link>
          }
        />

        <BlurFade>
          <ul className="grid grid-cols-1 gap-x-12 border-t border-ink/10 md:grid-cols-2">
            {certifications.map((cert) => (
              <li key={cert.title}>
                {cert.fileUrl ? (
                  <a
                    href={cert.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block h-full transition-colors duration-150 hover:bg-paper-raised/60"
                  >
                    <Row cert={cert} />
                  </a>
                ) : (
                  <Row cert={cert} />
                )}
              </li>
            ))}
          </ul>
        </BlurFade>
      </div>
    </section>
  );
};

export default Certifications;
