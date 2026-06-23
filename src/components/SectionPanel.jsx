import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PROFILE, SKILLS, PROJECTS } from '../data/terminalCommands';

const MONO = "'JetBrains Mono', monospace";
const rowLink = { color: '#00FFFF', textDecoration: 'none', cursor: 'none', wordBreak: 'break-all' };

const PANEL_TITLE = {
  about: '~/about — whoami',
  skills: '~/skills — tech stack',
  projects: '~/projects — featured work',
  contact: '~/contact — get in touch',
};

const PanelBody = ({ id }) => {
  if (id === 'about') {
    return (
      <div style={{ lineHeight: 1.9 }}>
        <div style={{ color: '#FFB700', fontSize: '20px', fontWeight: 700 }}>{PROFILE.name}</div>
        <div style={{ color: '#888', marginBottom: '14px' }}>{PROFILE.role}</div>
        <p style={{ color: '#C8C8C8', margin: 0 }}>
          I build intelligent systems that solve real problems — voice AI agents, RAG pipelines and
          production LLM applications, end to end across FastAPI, React, Docker and AWS.
        </p>
        <div style={{ marginTop: '16px', color: '#00CC33' }}>📍 {PROFILE.location}</div>
        <div style={{ marginTop: '8px', color: '#00FFFF', fontWeight: 600 }}>[ OPEN TO OPPORTUNITIES ]</div>
      </div>
    );
  }
  if (id === 'skills') {
    return (
      <div>
        {Object.entries(SKILLS).map(([group, items]) => (
          <div key={group} style={{ marginBottom: '16px' }}>
            <div style={{ color: '#00CC33', fontWeight: 700, marginBottom: '6px' }}>{group}/</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {items.map((s) => (
                <span
                  key={s}
                  style={{
                    color: '#00FFFF',
                    border: '1px solid rgba(0,255,255,0.25)',
                    background: 'rgba(0,255,255,0.05)',
                    padding: '3px 10px',
                    borderRadius: '3px',
                    fontSize: '12px',
                  }}
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (id === 'projects') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {PROJECTS.map((p, i) => (
          <a
            key={p.name}
            href={p.link}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'block',
              textDecoration: 'none',
              cursor: 'none',
              padding: '12px 14px',
              border: '1px solid rgba(0,255,65,0.18)',
              borderRadius: '5px',
              background: 'rgba(0,255,65,0.03)',
              transition: 'border-color 0.2s, background 0.2s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#00FF41'; e.currentTarget.style.background = 'rgba(0,255,65,0.08)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(0,255,65,0.18)'; e.currentTarget.style.background = 'rgba(0,255,65,0.03)'; }}
          >
            <div style={{ color: '#00FF41', fontWeight: 700 }}>{`[${i + 1}] ${p.name}`}</div>
            {p.blurb && <div style={{ color: '#999', fontSize: '12px', margin: '4px 0' }}>{p.blurb}</div>}
            <div style={{ color: '#4D4D4D', fontSize: '12px' }}>{p.stack}</div>
            <div style={{ color: '#00FFFF', fontSize: '12px', marginTop: '4px' }}>→ {p.linkLabel || p.link}</div>
          </a>
        ))}
      </div>
    );
  }
  if (id === 'contact') {
    const rows = [
      { k: 'phone', v: PROFILE.phone, link: PROFILE.phoneTel },
      { k: 'email', v: PROFILE.email, link: `mailto:${PROFILE.email}` },
      { k: 'github', v: PROFILE.githubShort, link: PROFILE.github },
      { k: 'linkedin', v: PROFILE.linkedinShort, link: PROFILE.linkedin },
      { k: 'whatsapp', v: PROFILE.phone, link: PROFILE.whatsapp },
      { k: 'location', v: PROFILE.location, link: null },
    ];
    return (
      <div style={{ lineHeight: 2 }}>
        {rows.map((r) => (
          <div key={r.k} style={{ display: 'flex', gap: '14px' }}>
            <span style={{ color: '#00CC33', minWidth: '90px' }}>{r.k}</span>
            {r.link ? (
              <a href={r.link} target="_blank" rel="noopener noreferrer" style={rowLink}>{r.v}</a>
            ) : (
              <span style={{ color: '#888' }}>{r.v}</span>
            )}
          </div>
        ))}
        <a
          href={PROFILE.resume}
          download="Prathamesh_Shete_Resume.pdf"
          style={{
            display: 'inline-block',
            marginTop: '18px',
            padding: '9px 18px',
            border: '1px solid #FFB700',
            color: '#FFB700',
            textDecoration: 'none',
            borderRadius: '3px',
            cursor: 'none',
            fontSize: '13px',
          }}
        >
          ↓ download resume.pdf
        </a>
      </div>
    );
  }
  return null;
};

// Modal overlay for a section's content. `id` null = closed.
const SectionPanel = ({ id, onClose }) => {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <AnimatePresence>
      {id && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: 'fixed', inset: 0, zIndex: 50,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
          }}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(92vw, 640px)', maxHeight: '82vh', overflowY: 'auto',
              background: '#0D0D0D', border: '1px solid #1A2A1A', borderRadius: '8px',
              boxShadow: '0 0 50px rgba(0,255,65,0.1)', fontFamily: MONO,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', background: '#111', borderBottom: '1px solid #1A2A1A', position: 'sticky', top: 0 }}>
              <div style={{ display: 'flex', gap: '7px', marginRight: '14px' }}>
                {['#FF5F57', '#FFBD2E', '#28C840'].map((c) => (
                  <div key={c} style={{ width: '12px', height: '12px', borderRadius: '50%', background: c, opacity: 0.85 }} />
                ))}
              </div>
              <span style={{ flex: 1, color: '#888', fontSize: '12px' }}>{PANEL_TITLE[id]}</span>
              <button
                onClick={onClose}
                style={{ background: 'none', border: '1px solid rgba(0,255,65,0.3)', color: '#4D4D4D', fontFamily: 'inherit', fontSize: '11px', padding: '2px 9px', borderRadius: '2px', cursor: 'none' }}
                onMouseEnter={(e) => { e.currentTarget.style.color = '#00FF41'; e.currentTarget.style.borderColor = '#00FF41'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = '#4D4D4D'; e.currentTarget.style.borderColor = 'rgba(0,255,65,0.3)'; }}
              >
                close [esc]
              </button>
            </div>
            <div style={{ padding: '22px 24px', fontSize: '14px' }}>
              <PanelBody id={id} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SectionPanel;
