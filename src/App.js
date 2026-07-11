import { ThemeProvider } from './context/ThemeContext';
import Hero from './components/Hero';
import About from './components/About';
import Skills from './components/Skills';
import Projects from './components/Projects';
import Contact from './components/Contact';
import Dock from './components/Dock';

function App() {
  return (
    <ThemeProvider>
      <div className="min-h-screen bg-bg text-foreground">
        <main>
          <Hero />
          <About />
          <Skills />
          <Projects />
          <Contact />
        </main>
        <Dock />
      </div>
    </ThemeProvider>
  );
}

export default App;
