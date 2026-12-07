import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import BlurFade from '../ui/BlurFade';
import { contact } from '../../data/contact';
import { CONTACT_ICONS } from '../ui/icons';

const fieldClass =
  'w-full rounded-lg border border-ink/15 bg-paper-card px-4 text-base text-ink outline-none transition-colors duration-150 placeholder:text-ink-3 focus:border-ink/40';

const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const targetEmail = contact.find((c) => c.label === 'Email')?.value;

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const subject = encodeURIComponent(`Portfolio contact from ${form.name || 'website visitor'}`);
    const body = encodeURIComponent(
      `${form.message}\n\n— ${form.name}${form.email ? ` (${form.email})` : ''}`
    );
    window.location.href = `mailto:${targetEmail}?subject=${subject}&body=${body}`;
  };

  return (
    <section id="contact" className="border-t border-ink/10 bg-paper py-24">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 md:grid-cols-2 md:gap-16">
        <BlurFade>
          <Heading level={2} className="text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">
            Hiring an AI engineer in Pune? Let's talk
          </Heading>
          <p className="mt-4 max-w-md text-base leading-[1.6] text-ink-2">
            Looking for an AI/ML engineer for LLM, RAG or AI agent work, or have a project in mind? Send a message and I'll get back to you.
          </p>

          <ul className="mt-8 flex flex-col">
            {contact.map((c) => {
              const Icon = CONTACT_ICONS[c.label];
              const inner = (
                <>
                  {Icon && <Icon size={16} strokeWidth={1.5} className="shrink-0 text-ink-3" aria-hidden="true" />}
                  <span className="truncate">{c.value}</span>
                </>
              );
              return (
                <li key={c.label}>
                  {c.link ? (
                    <a
                      href={c.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-10 items-center gap-3 text-sm text-ink-2 transition-colors duration-150 hover:text-ink"
                    >
                      {inner}
                    </a>
                  ) : (
                    <span className="flex h-10 items-center gap-3 text-sm text-ink-2">{inner}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </BlurFade>

        <BlurFade delay={0.08}>
          <Card padding={6}>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-2 text-sm text-ink-2">
                Name
                <input name="name" value={form.name} onChange={handleChange} required autoComplete="name" className={`${fieldClass} h-11`} />
              </label>
              <label className="flex flex-col gap-2 text-sm text-ink-2">
                Email
                <input type="email" name="email" value={form.email} onChange={handleChange} required autoComplete="email" className={`${fieldClass} h-11`} />
              </label>
              <label className="flex flex-col gap-2 text-sm text-ink-2">
                Message
                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  placeholder="What are you working on"
                  required
                  rows={5}
                  className={`${fieldClass} resize-none py-3`}
                />
              </label>
              <Button
                label="Send message"
                variant="primary"
                size="lg"
                type="submit"
                className="mt-2 h-11"
              />
            </form>
          </Card>
        </BlurFade>
      </div>
    </section>
  );
};

export default Contact;
