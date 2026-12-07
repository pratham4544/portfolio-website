import { FiArrowUpRight } from 'react-icons/fi';
import { Card } from '@astryxdesign/core/Card';
import Seo from '../components/ui/Seo';
import BlurFade from '../components/ui/BlurFade';
import SectionHeading from '../components/ui/SectionHeading';
import { certifications } from '../data/certifications';

const Certificates = () => {
  return (
    <main className="bg-paper pb-24 pt-32">
      <Seo
        title="Certificates | Prathamesh Shete, AI/ML Engineer"
        description="Certifications and training completed by Prathamesh Shete, AI/ML engineer in Pune: LangChain, data science, networking and more."
        path="/certificates"
        image="https://www.prathameshshete.in/images/og/certificates.png"
      />

      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading as="h1" title="Certificates" intro="Certifications and training completed over the years" />

        <BlurFade>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {certifications.map((cert) => {
              const content = (
                <Card padding={5} className="flex h-full min-h-24 flex-col gap-4 transition-colors duration-150 group-hover:bg-paper-raised/60">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-base font-medium leading-snug text-ink">{cert.title}</h2>
                      {cert.issuer && <p className="mt-1 text-sm text-ink-2">{cert.issuer}</p>}
                    </div>
                    {cert.fileUrl && <FiArrowUpRight size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-ink-3" />}
                  </div>
                  {(cert.date || cert.grade) && (
                    <p className="mt-auto font-mono text-xs tabular-nums text-ink-3">
                      {[cert.date, cert.grade].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </Card>
              );

              return (
                <li key={cert.title}>
                  {cert.fileUrl ? (
                    <a
                      href={cert.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block h-full"
                    >
                      {content}
                    </a>
                  ) : (
                    content
                  )}
                </li>
              );
            })}
          </ul>
        </BlurFade>
      </div>
    </main>
  );
};

export default Certificates;
