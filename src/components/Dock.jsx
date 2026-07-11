import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { FaGithub, FaLinkedin, FaEnvelope, FaWhatsapp, FaUser, FaLightbulb, FaFolderOpen, FaAddressCard, FaFileDownload, FaSun, FaMoon } from 'react-icons/fa';
import { contact } from '../data/contact';
import { profile } from '../data/profile';
import { useTheme } from '../context/ThemeContext';

const NAV_ITEMS = [
  { href: '#about', label: 'About', icon: FaUser },
  { href: '#skills', label: 'Skills', icon: FaLightbulb },
  { href: '#projects', label: 'Projects', icon: FaFolderOpen },
  { href: '#contact', label: 'Contact', icon: FaAddressCard },
];

const SOCIAL_ICONS = {
  GitHub: FaGithub,
  LinkedIn: FaLinkedin,
  Email: FaEnvelope,
  WhatsApp: FaWhatsapp,
};

const DockIcon = ({ mouseX, children, label, onClick }) => {
  const ref = useRef(null);
  const [hovered, setHovered] = useState(false);

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect();
    if (!bounds) return 0;
    return val - (bounds.x + bounds.width / 2);
  });

  const widthSync = useTransform(distance, [-140, 0, 140], [36, 56, 36]);
  const width = useSpring(widthSync, { mass: 0.1, stiffness: 200, damping: 15 });

  return (
    <div className="relative flex flex-col items-center">
      {hovered && (
        <span className="absolute -top-8 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs text-bg shadow">
          {label}
        </span>
      )}
      <motion.button
        ref={ref}
        style={{ width, height: width }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={onClick}
        className="flex items-center justify-center rounded-full border border-border bg-card text-foreground hover:text-accent transition-colors"
        aria-label={label}
      >
        {children}
      </motion.button>
    </div>
  );
};

const Dock = () => {
  const mouseX = useMotionValue(Infinity);
  const { theme, toggleTheme } = useTheme();

  const scrollTo = (href) => {
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      <motion.div
        onMouseMove={(e) => mouseX.set(e.clientX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="pointer-events-auto flex items-end gap-2 rounded-2xl border border-border bg-card/80 px-3 py-2 shadow-lg backdrop-blur-md"
      >
        {NAV_ITEMS.map((item) => (
          <DockIcon key={item.href} mouseX={mouseX} label={item.label} onClick={() => scrollTo(item.href)}>
            <item.icon size={16} />
          </DockIcon>
        ))}

        <div className="mx-1 h-8 w-px self-center bg-border" />

        {contact
          .filter((c) => SOCIAL_ICONS[c.label] && c.link)
          .map((c) => {
            const Icon = SOCIAL_ICONS[c.label];
            return (
              <DockIcon key={c.label} mouseX={mouseX} label={c.label} onClick={() => window.open(c.link, '_blank', 'noopener,noreferrer')}>
                <Icon size={16} />
              </DockIcon>
            );
          })}

        <DockIcon mouseX={mouseX} label="Resume" onClick={() => window.open(profile.resumeUrl, '_blank', 'noopener,noreferrer')}>
          <FaFileDownload size={16} />
        </DockIcon>

        <div className="mx-1 h-8 w-px self-center bg-border" />

        <DockIcon mouseX={mouseX} label="Theme" onClick={toggleTheme}>
          {theme === 'dark' ? <FaSun size={16} /> : <FaMoon size={16} />}
        </DockIcon>
      </motion.div>
    </div>
  );
};

export default Dock;
