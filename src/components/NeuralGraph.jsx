import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PROFILE, SKILLS, PROJECTS } from '../data/terminalCommands';

const VW = 1000;
const VH = 680;
const MONO = "'JetBrains Mono', monospace";

// ── Graph topology ───────────────────────────────────────────────────────
const CENTER = { id: 'you', label: 'PRATHAMESH', sub: 'AI/ML Engineer', glyph: 'PS', x: 500, y: 330, color: '#FFB700', r: 46 };

const NODES = [
  { id: 'about', label: 'about', glyph: 'i', x: 500, y: 96, color: '#00FF41', r: 34 },
  { id: 'skills', label: 'skills', glyph: 'λ', x: 838, y: 212, color: '#00FFFF', r: 34 },
  { id: 'projects', label: 'projects', glyph: '{ }', x: 820, y: 474, color: '#00FF41', r: 34 },
  { id: 'contact', label: 'contact', glyph: '@', x: 500, y: 592, color: '#FFB700', r: 34 },
  { id: 'terminal', label: 'terminal', glyph: '>_', x: 180, y: 474, color: '#00FFFF', r: 34 },
  { id: 'resume', label: 'resume', glyph: '↓', x: 162, y: 212, color: '#00FF41', r: 34 },
];

const POS = Object.fromEntries([CENTER, ...NODES].map((n) => [n.id, n]));

// satellite ring (in NODES order) + spokes to center
const RING = ['about', 'skills', 'projects', 'contact', 'terminal', 'resume'];
const RING_EDGES = RING.map((id, i) => [id, RING[(i + 1) % RING.length]]);
const SPOKES = RING.map((id) => ['you', id]);

// ── Node ─────────────────────────────────────────────────────────────────
const GraphNode = ({ node, center, onSelect }) => {
  const fontSize = center ? 17 : 13;
  return (
    <motion.g
      style={{ cursor: 'none', transformOrigin: `${node.x}px ${node.y}px`, transformBox: 'fill-box' }}
      animate={{ y: [0, center ? 0 : -6, 0] }}
      transition={{ duration: 5 + node.x / 400, repeat: Infinity, ease: 'easeInOut' }}
      whileHover={{ scale: 1.14 }}
      onClick={() => onSelect(node.id)}
    >
      {/* glow */}
      <motion.circle
        cx={node.x}
        cy={node.y}
        r={node.r + 10}
        fill={node.color}
        style={{ filter: 'blur(14px)' }}
        animate={{ opacity: [0.18, 0.4, 0.18] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      {/* core */}
      <circle cx={node.x} cy={node.y} r={node.r} fill="#0A0A0A" stroke={node.color} strokeWidth={center ? 2.5 : 2} />
      <circle cx={node.x} cy={node.y} r={node.r - 6} fill="none" stroke={node.color} strokeWidth={1} opacity={0.25} />
      {/* glyph */}
      <text
        x={node.x}
        y={node.y + (center ? 1 : 1)}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={node.color}
        fontFamily={MONO}
        fontSize={fontSize}
        fontWeight={700}
      >
        {node.glyph}
      </text>
      {/* label */}
      <text
        x={node.x}
        y={node.y + node.r + 18}
        textAnchor="middle"
        fill={node.color}
        fontFamily={MONO}
        fontSize={center ? 15 : 13}
        fontWeight={center ? 700 : 500}
        letterSpacing="0.05em"
      >
        {center ? node.label : `~/${node.label}`}
      </text>
      {center && (
        <text x={node.x} y={node.y + node.r + 36} textAnchor="middle" fill="#888" fontFamily={MONO} fontSize={11}>
          {node.sub}
        </text>
      )}
    </motion.g>
  );
};

// ── Panel content ────────────────────────────────────────────────────────
const rowLink = { color: '#00FFFF', textDecoration: 'none', cursor: 'none', wordBreak: 'break-all' };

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

const PANEL_TITLE = {
  about: '~/about — whoami',
  skills: '~/skills — tech stack',
  projects: '~/projects — featured work',
  contact: '~/contact — get in touch',
};

// ── Main component ─────────────────────────────────────────────────────────
const NeuralGraph = ({ onOpenTerminal }) => {
  const [active, setActive] = useState(null); // panel node id
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setBooted(true), 400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setActive(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onSelect = (id) => {
    if (id === 'terminal') { onOpenTerminal?.(); return; }
    if (id === 'resume') {
      try {
        const a = document.createElement('a');
        a.href = PROFILE.resume;
        a.download = 'Prathamesh_Shete_Resume.pdf';
        document.body.appendChild(a); a.click(); a.remove();
      } catch (e) { /* no-op */ }
      return;
    }
    setActive(id);
  };

  // Decorative background "neurons" (generated once)
  const { neurons, neuronEdges } = useMemo(() => {
    const rng = () => Math.random();
    const pts = Array.from({ length: 38 }, () => ({
      x: rng() * VW,
      y: rng() * VH,
      r: 0.8 + rng() * 1.8,
      delay: rng() * 3,
    }));
    const edges = [];
    pts.forEach((p, i) => {
      let nearest = -1;
      let best = Infinity;
      pts.forEach((q, j) => {
        if (i === j) return;
        const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
        if (d < best) { best = d; nearest = j; }
      });
      if (nearest > i) edges.push([p, pts[nearest]]);
    });
    return { neurons: pts, neuronEdges: edges };
  }, []);

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#070707', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ position: 'absolute', top: 22, left: 26, zIndex: 3, fontFamily: MONO }}>
        <div style={{ fontSize: '14px', fontWeight: 700 }}>
          <span style={{ color: '#4D4D4D' }}>[</span>
          <span style={{ color: '#00FF41' }}>prathamesh</span>
          <span style={{ color: '#4D4D4D' }}>@</span>
          <span style={{ color: '#FFB700' }}>neural</span>
          <span style={{ color: '#4D4D4D' }}>]$</span>
        </div>
        <div style={{ color: '#4D4D4D', fontSize: '11px', marginTop: '4px' }}>{'// interactive neural interface'}</div>
      </div>

      {/* Hint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: booted ? 1 : 0 }}
        transition={{ delay: 0.8 }}
        style={{ position: 'absolute', bottom: 22, left: 0, right: 0, textAlign: 'center', zIndex: 3, fontFamily: MONO, color: '#4D4D4D', fontSize: '12px' }}
      >
        click a node to explore · <span style={{ color: '#00FFFF' }}>~/terminal</span> for the full shell
      </motion.div>

      {/* Graph */}
      <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid meet" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        {/* background neurons */}
        <g opacity={0.5}>
          {neuronEdges.map(([a, b], i) => (
            <line key={`ne${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#00FF41" strokeWidth={0.4} opacity={0.08} />
          ))}
          {neurons.map((p, i) => (
            <circle key={`n${i}`} className="neuron-twinkle" cx={p.x} cy={p.y} r={p.r} fill="#00FF41" style={{ animationDelay: `${p.delay}s` }} />
          ))}
        </g>

        {/* ring edges */}
        {RING_EDGES.map(([a, b], i) => {
          const p = POS[a];
          const q = POS[b];
          return (
            <motion.line
              key={`re${i}`}
              x1={p.x} y1={p.y} x2={q.x} y2={q.y}
              stroke="#00FF41" strokeWidth={1} strokeDasharray="3 6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.18 }}
              transition={{ delay: 0.3 + i * 0.08, duration: 0.6 }}
            />
          );
        })}

        {/* spokes + signal pulses */}
        {SPOKES.map(([a, b], i) => {
          const p = POS[a];
          const q = POS[b];
          return (
            <g key={`sp${i}`}>
              <motion.line
                x1={p.x} y1={p.y} x2={q.x} y2={q.y}
                stroke={q.color} strokeWidth={1.4}
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.35 }}
                transition={{ delay: 0.15 + i * 0.07, duration: 0.6 }}
              />
              <motion.circle
                r={3} fill={q.color}
                initial={{ cx: p.x, cy: p.y, opacity: 0 }}
                animate={{ cx: [p.x, q.x], cy: [p.y, q.y], opacity: [0, 1, 1, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.4, ease: 'linear' }}
              />
            </g>
          );
        })}

        {/* nodes */}
        {NODES.map((n) => (
          <GraphNode key={n.id} node={n} onSelect={onSelect} />
        ))}
        <GraphNode node={CENTER} center onSelect={() => setActive('about')} />
      </svg>

      {/* Content panel */}
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActive(null)}
            style={{
              position: 'fixed', inset: 0, zIndex: 10,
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
              {/* title bar */}
              <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', background: '#111', borderBottom: '1px solid #1A2A1A', position: 'sticky', top: 0 }}>
                <div style={{ display: 'flex', gap: '7px', marginRight: '14px' }}>
                  {['#FF5F57', '#FFBD2E', '#28C840'].map((c) => (
                    <div key={c} style={{ width: '12px', height: '12px', borderRadius: '50%', background: c, opacity: 0.85 }} />
                  ))}
                </div>
                <span style={{ flex: 1, color: '#888', fontSize: '12px' }}>{PANEL_TITLE[active]}</span>
                <button
                  onClick={() => setActive(null)}
                  style={{ background: 'none', border: '1px solid rgba(0,255,65,0.3)', color: '#4D4D4D', fontFamily: 'inherit', fontSize: '11px', padding: '2px 9px', borderRadius: '2px', cursor: 'none' }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = '#00FF41'; e.currentTarget.style.borderColor = '#00FF41'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = '#4D4D4D'; e.currentTarget.style.borderColor = 'rgba(0,255,65,0.3)'; }}
                >
                  close [esc]
                </button>
              </div>
              <div style={{ padding: '22px 24px', fontSize: '14px' }}>
                <PanelBody id={active} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NeuralGraph;
