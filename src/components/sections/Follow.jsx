import BlurFade from '../ui/BlurFade';
import { SOCIAL_ICONS } from '../ui/icons';
import { social, youtubeChannelId } from '../../data/social';

const Follow = () => (
  <section id="follow" className="bg-paper pb-24">
    <div className="mx-auto max-w-6xl px-6">
      <BlurFade>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="text-2xl font-medium tracking-[-0.02em] text-ink">Follow my work</h2>
            <p className="mt-2 text-base text-ink-2">Where I post, build and share in public</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {social.map((s) => {
              const Icon = SOCIAL_ICONS[s.label];
              return (
                <a
                  key={s.label}
                  href={s.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-ink/10 bg-paper-card text-ink-2 transition-colors duration-150 hover:bg-paper-raised hover:text-ink"
                >
                  {Icon && <Icon size={16} />}
                </a>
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
