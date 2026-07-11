import BlurFade from './BlurFade';
import ProjectCard from './ProjectCard';
import { projects } from '../data/projects';

const Projects = () => {
  return (
    <section id="projects" className="mx-auto max-w-2xl px-6 py-12">
      <BlurFade delay={0.5}>
        <h2 className="mb-6 text-xl font-semibold">Projects</h2>
      </BlurFade>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {projects.map((project, i) => (
          <BlurFade key={project.id} delay={0.5 + i * 0.05}>
            <ProjectCard project={project} />
          </BlurFade>
        ))}
      </div>
    </section>
  );
};

export default Projects;
