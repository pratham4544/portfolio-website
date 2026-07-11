import { FaGithub, FaExternalLinkAlt } from 'react-icons/fa';

const ProjectCard = ({ project }) => {
  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-lg">
      <div
        className="flex h-32 items-center justify-center text-4xl"
        style={{ background: `linear-gradient(135deg, ${project.accentColor}33, ${project.accentColor}0D)` }}
      >
        {project.rune}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between">
          <h3 className="font-semibold">{project.title}</h3>
          <span className="text-xs text-muted">{project.month} {project.year}</span>
        </div>
        <p className="mb-3 flex-1 text-sm text-muted">{project.description}</p>

        <div className="mb-3 flex flex-wrap gap-1.5">
          {project.techStack.map((tech) => (
            <span
              key={tech}
              className="rounded-full border border-border px-2 py-0.5 text-xs text-muted"
            >
              {tech}
            </span>
          ))}
        </div>

        <div className="flex gap-3">
          {project.github && (
            <a
              href={project.github}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-muted hover:text-foreground"
            >
              <FaGithub size={13} /> Code
            </a>
          )}
          {project.live && (
            <a
              href={project.live}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-muted hover:text-foreground"
            >
              <FaExternalLinkAlt size={11} /> Live
            </a>
          )}
          {!project.github && !project.live && (
            <span className="text-xs text-muted">Private</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectCard;
