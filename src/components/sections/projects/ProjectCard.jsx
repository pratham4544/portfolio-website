import { FiGithub } from 'react-icons/fi';
import { Card } from '@astryxdesign/core/Card';
import { Badge } from '@astryxdesign/core/Badge';
import LiveDomain from '../../ui/LiveDomain';

const ProjectCard = ({ project }) => {
  return (
    <article className="h-full">
      <Card padding={5} className="flex h-full flex-col">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-base font-medium leading-snug text-ink">{project.title}</h3>
        <span className="shrink-0 font-mono text-xs tabular-nums text-ink-3">{project.year}</span>
      </div>
      <p className="mt-2 flex-1 text-sm leading-[1.6] text-ink-2">{project.description}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {project.techStack.map((technology) => <Badge key={technology} label={technology} variant="neutral" />)}
      </div>

      <div className="mt-4 flex min-h-5 items-center gap-4 border-t border-ink/10 pt-4">
        {project.live && (
          <a
            href={project.live}
            target="_blank"
            rel="noopener noreferrer"
            className="group min-w-0"
          >
            <LiveDomain url={project.live} className="transition-colors duration-150 group-hover:text-ink" />
          </a>
        )}
        {project.github && (
          <a
            href={project.github}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto flex shrink-0 items-center gap-1.5 text-xs text-ink-2 transition-colors duration-150 hover:text-ink"
          >
            <FiGithub size={16} strokeWidth={1.5} /> Code
          </a>
        )}
        {!project.github && !project.live && <span className="text-xs text-ink-3">Private</span>}
      </div>
      </Card>
    </article>
  );
};

export default ProjectCard;
