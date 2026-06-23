import { useEffect } from 'react';
import { motion } from 'framer-motion';
import Shell from './Shell';

// A distraction-free, fullscreen terminal: pure black, no nav, no matrix rain,
// no other sections — just the shell. Boots straight into `fastfetch`.
const FullscreenTerminal = ({ onClose }) => {
  // Lock page scroll + close on Escape while open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const handleAction = (action) => {
    if (action.type === 'exit') onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 5000,
        background: '#000000',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: "'JetBrains Mono', monospace",
      }}
    >
      {/* subtle CRT scanline overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'repeating-linear-gradient(rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,255,65,0.025) 3px, rgba(0,0,0,0) 4px)',
          zIndex: 2,
        }}
      />

      {/* Minimal title bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '12px 18px',
          borderBottom: '1px solid #122012',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', gap: '7px', marginRight: '14px' }}>
          {['#FF5F57', '#FFBD2E', '#28C840'].map((c) => (
            <div key={c} style={{ width: '12px', height: '12px', borderRadius: '50%', background: c, opacity: 0.85 }} />
          ))}
        </div>
        <span style={{ flex: 1, textAlign: 'center', color: '#4D4D4D', fontSize: '12px' }}>
          prathamesh@portfolio: ~ — fullscreen
        </span>
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: '1px solid rgba(0,255,65,0.3)',
            color: '#4D4D4D',
            fontFamily: 'inherit',
            fontSize: '11px',
            padding: '3px 10px',
            borderRadius: '2px',
            cursor: 'none',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = '#00FF41'; e.currentTarget.style.borderColor = '#00FF41'; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = '#4D4D4D'; e.currentTarget.style.borderColor = 'rgba(0,255,65,0.3)'; }}
        >
          exit [esc]
        </button>
      </div>

      {/* Shell body */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '24px 28px 60px',
          fontSize: '14px',
          lineHeight: '1.85',
          scrollbarWidth: 'thin',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div style={{ color: '#4D4D4D', marginBottom: '6px' }}>
          Welcome to prathamesh.sh — a distraction-free shell. Type{' '}
          <span style={{ color: '#FFB700' }}>help</span> to begin.
        </div>
        <Shell autoRun={['fastfetch']} idleHint={false} onAction={handleAction} />
      </div>
    </motion.div>
  );
};

export default FullscreenTerminal;
