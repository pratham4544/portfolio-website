import BlurFade from '../../ui/BlurFade';
import SectionHeading from '../../ui/SectionHeading';
import ProjectCard from './ProjectCard';
import { projects } from '../../../data/projects';

const Projects = () => {
  const rest = projects
    .filter((p) => !p.featured)
    .sort((a, b) => (a.live ? 0 : 1) - (b.live ? 0 : 1));

  return (
    <section id="projects" className="border-t border-ink/10 bg-paper py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading title="More projects" />

        <BlurFade>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </BlurFade>
      </div>
    </section>
  );
};

export default Projects;
