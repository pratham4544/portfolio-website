import { motion, useReducedMotion } from 'framer-motion';

// One short fade-and-rise when a block enters view. No blur, no springs.
const EASE = [0.22, 1, 0.36, 1];

const BlurFade = ({ children, delay = 0, className = '' }) => {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ delay: Math.min(delay, 0.24), duration: 0.4, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export default BlurFade;
