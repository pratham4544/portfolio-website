import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiMenu, FiX, FiArrowUpRight } from 'react-icons/fi';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Link as DesignLink } from '@astryxdesign/core/Link';
import { profile } from '../../data/profile';

const SECTION_ITEMS = [
  { href: '#about', label: 'About' },
  { href: '#experience', label: 'Experience' },
  { href: '#featured-projects', label: 'Projects' },
  { href: '#contact', label: 'Contact' },
];

const ROUTE_ITEMS = [
  { path: '/blog', label: 'Blog' },
  { path: '/certificates', label: 'Certificates' },
  { path: '/social', label: 'Social' },
];

const EASE = [0.22, 1, 0.36, 1];

const linkClass = 'relative py-1 text-sm text-ink-2 transition-colors duration-150 ease-out hover:text-ink';

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const onHome = location.pathname === '/';

  useEffect(() => {
    if (!onHome) {
      setScrolled(false);
      return;
    }
    const onScroll = () => {
      setScrolled(window.scrollY > 20);
      const current = SECTION_ITEMS.find((item) => {
        const rect = document.querySelector(item.href)?.getBoundingClientRect();
        return rect && rect.top <= 140 && rect.bottom >= 140;
      });
      setActive(current ? current.href : '');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [onHome]);

  const goToSection = (href) => {
    if (onHome) {
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      // Go home and scroll there, without putting "#section" in the URL.
      navigate('/', { state: { scrollTo: href } });
    }
    setMenuOpen(false);
  };

  const Underline = () => (
    <motion.span layoutId="nav-underline" className="absolute inset-x-0 -bottom-1 h-px bg-ink" />
  );

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b bg-paper/90 backdrop-blur transition-colors duration-150 ${
        scrolled || !onHome ? 'border-ink/10' : 'border-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <RouterLink to="/" className="flex items-center gap-2 text-ink">
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-ink/20 font-mono text-xs">
            PS
          </span>
          <span className="hidden text-base font-medium sm:inline">{profile.name}</span>
        </RouterLink>

        <div className="hidden items-center gap-6 md:flex">
          {onHome && SECTION_ITEMS.map((item) => (
            <Button
              key={item.href}
              label={item.label}
              variant="ghost"
              size="sm"
              onClick={() => goToSection(item.href)}
              className={linkClass}
            >
              {item.label}
              {active === item.href && <Underline />}
            </Button>
          ))}
          {ROUTE_ITEMS.map((item) => (
            <DesignLink
              key={item.path}
              href={item.path}
              className={linkClass}
              aria-current={location.pathname.startsWith(item.path) ? 'page' : undefined}
            >
              {item.label}
              {location.pathname.startsWith(item.path) && <Underline />}
            </DesignLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button
            label="Resume"
            href={profile.resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="secondary"
            size="sm"
            endContent={<FiArrowUpRight size={16} strokeWidth={1.5} />}
            className="hidden sm:inline-flex"
          />
          <IconButton
            label={menuOpen ? 'Close menu' : 'Open menu'}
            icon={menuOpen ? <FiX size={18} strokeWidth={1.5} /> : <FiMenu size={18} strokeWidth={1.5} />}
            variant="secondary"
            size="sm"
            onClick={() => setMenuOpen((v) => !v)}
            className="md:hidden"
            aria-expanded={menuOpen}
          />
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="border-t border-ink/10 bg-paper md:hidden"
          >
            <div className="flex flex-col px-6 py-3">
              {onHome && SECTION_ITEMS.map((item) => (
                <Button
                  key={item.href}
                  label={item.label}
                  variant="ghost"
                  size="md"
                  onClick={() => goToSection(item.href)}
                  className="h-11 justify-start text-left text-base text-ink"
                />
              ))}
              {ROUTE_ITEMS.map((item) => (
                <DesignLink
                  key={item.path}
                  href={item.path}
                  onClick={() => setMenuOpen(false)}
                  className="flex h-11 items-center text-base text-ink"
                >
                  {item.label}
                </DesignLink>
              ))}
              <Button
                label="Resume"
                href={profile.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="ghost"
                size="md"
                endContent={<FiArrowUpRight size={16} strokeWidth={1.5} />}
                className="h-11 justify-start text-base text-ink"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
