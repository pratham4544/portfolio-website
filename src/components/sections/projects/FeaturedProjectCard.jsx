import { FiArrowUpRight } from 'react-icons/fi';
import { Card } from '@astryxdesign/core/Card';
import { Link as DesignLink } from '@astryxdesign/core/Link';
import LiveDomain from '../../ui/LiveDomain';

// Add `image: '/images/projects/<name>.webp'` (1280x800 screenshot) to a project
// in data/projects.js and the card shows the real product above the text.
const FeaturedProjectCard = ({ project }) => {
  return (
    <DesignLink
      href={project.live}
      target="_blank"
      rel="noopener noreferrer"
      className="group block h-full text-inherit no-underline"
    >
      <Card variant="muted" padding={0} className="flex h-full flex-col overflow-hidden border border-chalk/10 bg-night-card text-chalk transition-colors duration-150 ease-out group-hover:border-chalk/20 group-hover:bg-night-raised">
        {project.image && (
          <div className="border-b border-chalk/10 bg-night-raised">
            <img
              src={project.image}
              alt={`${project.title} screenshot`}
              width="1280"
              height="800"
              loading="lazy"
              decoding="async"
              className="aspect-[16/10] w-full object-cover object-top"
            />
          </div>
        )}

        <div className="flex flex-1 flex-col p-6">
          <LiveDomain url={project.live} dark />
          <h3 className="mt-4 text-xl font-medium leading-tight text-chalk">{project.title}</h3>
          <p className="mt-2 flex-1 text-sm leading-[1.6] text-chalk-2">{project.description}</p>

          <div className="mt-6 flex items-center justify-between gap-4">
            <p className="font-mono text-xs text-chalk-3">{project.techStack.join(' · ')}</p>
            <span className="flex shrink-0 items-center gap-1 text-sm text-chalk transition-transform duration-150 ease-out group-hover:translate-x-0.5">
              Visit <FiArrowUpRight size={16} strokeWidth={1.5} />
            </span>
          </div>
        </div>
      </Card>
    </DesignLink>
  );
};

export default FeaturedProjectCard;
