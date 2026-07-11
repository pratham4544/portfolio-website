import BlurFade from './BlurFade';
import { skillCategories } from '../data/skills';

const Skills = () => {
  return (
    <section id="skills" className="mx-auto max-w-2xl px-6 py-12">
      <BlurFade delay={0.35}>
        <h2 className="mb-6 text-xl font-semibold">Skills</h2>
      </BlurFade>

      <div className="flex flex-col gap-6">
        {skillCategories.map((group, gi) => (
          <div key={group.category}>
            <BlurFade delay={0.4 + gi * 0.05}>
              <h3 className="mb-3 text-sm font-medium text-muted">{group.category}</h3>
            </BlurFade>
            <div className="flex flex-wrap gap-2">
              {group.skills.map((skill, si) => (
                <BlurFade key={skill.name} delay={0.4 + gi * 0.05 + si * 0.03}>
                  <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: skill.color }}
                    />
                    {skill.name}
                  </span>
                </BlurFade>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Skills;
