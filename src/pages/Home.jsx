import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Seo from '../components/ui/Seo';
import Hero from '../components/sections/Hero';
import About from '../components/sections/About';
import Experience from '../components/sections/Experience';
import FeaturedProjects from '../components/sections/projects/FeaturedProjects';
import Skills from '../components/sections/Skills';
import Education from '../components/sections/Education';
import Certifications from '../components/sections/Certifications';
import Projects from '../components/sections/projects/Projects';
import Contact from '../components/sections/Contact';
import Follow from '../components/sections/Follow';
import { profile } from '../data/profile';

const Home = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Section links from other pages arrive as router state; old "/#about" links still work.
  // Either way, scroll to the section and leave a clean "/" in the address bar.
  useEffect(() => {
    const target = location.state?.scrollTo || location.hash;
    if (!target) return;
    const el = document.querySelector(target);
    if (el) {
      // wait a tick for layout to settle after route change
      requestAnimationFrame(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
    navigate('/', { replace: true, state: null });
  }, [location.state, location.hash, navigate]);

  return (
    <main>
      <Seo
        title={`${profile.name} | AI Engineer in Pune, Open to Hire`}
        description="Experienced AI Engineer in Pune, open to hire. Prathamesh Shete builds production LLM, RAG and AI agent systems with Python, FastAPI and LangChain."
        path="/"
        image="https://www.prathameshshete.in/images/og/home.png"
      />
      <Hero />
      <About />
      <Experience />
      <FeaturedProjects />
      <Skills />
      <Education />
      <Certifications />
      <Projects />
      <Contact />
      <Follow />
    </main>
  );
};

export default Home;
