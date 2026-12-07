import { FiCpu, FiSearch, FiCode } from 'react-icons/fi';
import { FaAws } from 'react-icons/fa';
import {
  SiPython, SiJavascript, SiFastapi, SiReact, SiDocker,
  SiMongodb, SiGit, SiTensorflow, SiHuggingface, SiLangchain,
} from 'react-icons/si';
import BlurFade from '../ui/BlurFade';
import SectionHeading from '../ui/SectionHeading';
import { skillCategories } from '../../data/skills';

const ICONS = {
  'Large Language Models': FiCpu,
  'RAG Systems': FiSearch,
  LangChain: SiLangchain,
  TensorFlow: SiTensorflow,
  'Hugging Face': SiHuggingface,
  Python: SiPython,
  JavaScript: SiJavascript,
  FastAPI: SiFastapi,
  React: SiReact,
  Docker: SiDocker,
  AWS: FaAws,
  MongoDB: SiMongodb,
  Git: SiGit,
};

const Skills = () => {
  return (
    <section id="skills" className="bg-paper py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading title="Skills" />

        <BlurFade>
          <div className="border-t border-ink/10">
            {skillCategories.map((group) => (
              <div
                key={group.category}
                className="grid gap-4 border-b border-ink/10 py-6 md:grid-cols-[200px_1fr] md:gap-8"
              >
                <h3 className="text-sm leading-6 text-ink-3">{group.category}</h3>
                <ul className="flex flex-wrap gap-x-8 gap-y-3">
                  {group.skills.map((skill) => {
                    const Icon = ICONS[skill] || FiCode;
                    return (
                      <li key={skill} className="flex items-center gap-2 text-base text-ink">
                        <Icon size={16} className="shrink-0 text-ink-3" aria-hidden="true" />
                        {skill}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </BlurFade>
      </div>
    </section>
  );
};

export default Skills;
