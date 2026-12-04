import BlurFade from '../../ui/BlurFade';
import SectionHeading from '../../ui/SectionHeading';
import FeaturedProjectCard from './FeaturedProjectCard';
import { projects } from '../../../data/projects';

const FeaturedProjects = () => {
  const featured = projects.filter((p) => p.featured);

  return (
    <section id="featured-projects" className="bg-night py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading dark title="Featured projects" intro="Products I designed, built and deployed" />

        <BlurFade>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((project) => (
              <FeaturedProjectCard key={project.id} project={project} />
            ))}
          </div>
        </BlurFade>
      </div>
    </section>
  );
};

export default FeaturedProjects;
