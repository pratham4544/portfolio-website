import BlurFade from '../ui/BlurFade';
import { SOCIAL_ICONS } from '../ui/icons';
import { social, youtubeChannelId } from '../../data/social';
import { Heading } from '@astryxdesign/core/Heading';
import { IconButton } from '@astryxdesign/core/IconButton';

const Follow = () => (
  <section id="follow" className="bg-paper pb-24">
    <div className="mx-auto max-w-6xl px-6">
      <BlurFade>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Heading level={2} className="text-2xl font-medium tracking-[-0.02em] text-ink">Follow my work</Heading>
            <p className="mt-2 text-base text-ink-2">Where I post, build and share in public</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {social.map((s) => {
              const Icon = SOCIAL_ICONS[s.label];
              return (
                <IconButton
                  key={s.label}
                  href={s.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  label={s.label}
                  icon={Icon && <Icon size={16} />}
                  variant="secondary"
                />
              );
            })}
          </div>
        </div>

        <div className="mt-8 overflow-hidden rounded-2xl border border-ink/10 bg-night">
          <iframe
            className="aspect-video w-full"
            src={`https://www.youtube.com/embed/videoseries?list=UU${youtubeChannelId.slice(2)}`}
            title="Latest videos from Prathamesh Shete"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </BlurFade>
    </div>
  </section>
);

export default Follow;
