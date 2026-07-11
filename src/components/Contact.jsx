import BlurFade from './BlurFade';
import { contact } from '../data/contact';
import { profile } from '../data/profile';

const Contact = () => {
  return (
    <section id="contact" className="mx-auto max-w-2xl px-6 py-16 pb-32 text-center">
      <BlurFade delay={0.7}>
        <h2 className="mb-3 text-2xl font-semibold">Get in touch</h2>
      </BlurFade>
      <BlurFade delay={0.75}>
        <p className="mb-6 text-muted">
          Want to work together, or just say hi? I'm always open to a conversation.
        </p>
      </BlurFade>
      <BlurFade delay={0.8}>
        <a
          href={contact.find((c) => c.label === 'Email')?.link}
          className="mb-8 inline-block rounded-full bg-foreground px-6 py-2.5 text-sm font-medium text-bg"
        >
          Say hello — {profile.name.split(' ')[0]}
        </a>
      </BlurFade>

      <div className="flex flex-col items-center gap-2 text-sm text-muted">
        {contact.map((c, i) => (
          <BlurFade key={c.label} delay={0.85 + i * 0.05}>
            {c.link ? (
              <a href={c.link} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                {c.value}
              </a>
            ) : (
              <span>{c.value}</span>
            )}
          </BlurFade>
        ))}
      </div>
    </section>
  );
};

export default Contact;
