import { useRef, useState, useMemo, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Html, Grid, OrbitControls, useTexture, Sparkles, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { PROFILE } from '../data/terminalCommands';
import SectionPanel from './SectionPanel';

const MONO = "'JetBrains Mono', monospace";

// section "planets" orbiting the AI core (inner radii kept clear of the core so
// labels never collide with the central identity)
const PLANETS = [
  { id: 'about', label: 'about', color: '#00FF41', orbit: 5.4, size: 0.5, speed: 0.22, phase: 0.0, incl: 0.7 },
  { id: 'skills', label: 'skills', color: '#00FFFF', orbit: 7.0, size: 0.62, speed: -0.16, phase: 1.1, incl: 1.2 },
  { id: 'projects', label: 'projects', color: '#00FF41', orbit: 8.7, size: 0.72, speed: 0.13, phase: 2.3, incl: 0.9 },
  { id: 'contact', label: 'contact', color: '#FFB700', orbit: 6.2, size: 0.46, speed: 0.28, phase: 4.0, incl: 1.5 },
  { id: 'terminal', label: 'terminal', color: '#00FFFF', orbit: 10.0, size: 0.56, speed: -0.1, phase: 5.2, incl: 1.0 },
  { id: 'resume', label: 'resume', color: '#00FF41', orbit: 4.7, size: 0.4, speed: 0.34, phase: 3.1, incl: 0.6 },
];

// Pop-culture / tech "influences" floating deep in the galaxy. Drop matching
// PNGs into public/logos/ and set `img` to swap any label for a real logo.
const INFLUENCES = [
  { name: 'STAR WARS', color: '#FFE81F' },
  { name: 'HARRY POTTER', color: '#C8A24B' },
  { name: 'OpenAI', color: '#10A37F' },
  { name: 'Meta', color: '#0866FF' },
  { name: 'NASA', color: '#FC3D21' },
  { name: 'MARVEL', color: '#ED1D24' },
  { name: 'INTERSTELLAR', color: '#9FB4D8' },
  { name: 'THE MATRIX', color: '#00FF41' },
];

// ── A single orbiting planet ──────────────────────────────────────────────
function Planet({ p, onSelect }) {
  const group = useRef();
  const mesh = useRef();
  const [hover, setHover] = useState(false);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const a = t * p.speed + p.phase;
    if (group.current) {
      group.current.position.set(Math.cos(a) * p.orbit, Math.sin(a * 1.3 + p.phase) * p.incl, Math.sin(a) * p.orbit);
    }
    if (mesh.current) mesh.current.rotation.y += 0.01;
  });

  return (
    <group ref={group}>
      <mesh
        ref={mesh}
        scale={hover ? 1.35 : 1}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
        onPointerOut={() => setHover(false)}
        onClick={(e) => { e.stopPropagation(); onSelect(p.id); }}
      >
        <icosahedronGeometry args={[p.size, 1]} />
        <meshBasicMaterial color={p.color} wireframe transparent opacity={hover ? 1 : 0.75} />
      </mesh>

      {/* inner glow */}
      <mesh scale={hover ? 1.35 : 1}>
        <sphereGeometry args={[p.size * 0.85, 16, 16]} />
        <meshBasicMaterial color={p.color} transparent opacity={0.12} />
      </mesh>

      {/* saturn ring */}
      <mesh rotation={[Math.PI / 2.3, 0, 0]}>
        <torusGeometry args={[p.size * 1.7, 0.012, 8, 48]} />
        <meshBasicMaterial color={p.color} transparent opacity={0.5} />
      </mesh>

      <Html center distanceFactor={11} position={[0, p.size + 0.7, 0]} style={{ pointerEvents: 'none' }}>
        <div
          style={{
            fontFamily: MONO,
            fontSize: '13px',
            color: p.color,
            whiteSpace: 'nowrap',
            textShadow: `0 0 8px ${p.color}`,
            opacity: hover ? 1 : 0.8,
            letterSpacing: '0.05em',
          }}
        >
          ~/{p.label}
        </div>
      </Html>
    </group>
  );
}

// ── faint orbit path ring ──────────────────────────────────────────────────
function OrbitPath({ r }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[r - 0.008, r + 0.008, 128]} />
      <meshBasicMaterial color="#0affc0" transparent opacity={0.06} side={THREE.DoubleSide} />
    </mesh>
  );
}

// ── The AI core: portrait hologram + wireframe shells ──────────────────────
function Core({ onSelect }) {
  const tex = useTexture('/image.png');
  const shellA = useRef();
  const shellB = useRef();

  useFrame(() => {
    if (shellA.current) { shellA.current.rotation.y += 0.004; shellA.current.rotation.x += 0.0018; }
    if (shellB.current) { shellB.current.rotation.y -= 0.006; }
  });

  return (
    <group>
      <mesh ref={shellA}>
        <icosahedronGeometry args={[2.2, 1]} />
        <meshBasicMaterial color="#00FFFF" wireframe transparent opacity={0.22} />
      </mesh>
      <mesh ref={shellB}>
        <icosahedronGeometry args={[1.75, 0]} />
        <meshBasicMaterial color="#00FF41" wireframe transparent opacity={0.3} />
      </mesh>

      {/* holographic portrait */}
      <Billboard>
        <mesh onClick={(e) => { e.stopPropagation(); onSelect('about'); }}>
          <planeGeometry args={[2.2, 2.6]} />
          <meshBasicMaterial map={tex} transparent opacity={0.92} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[2.2, 2.6]} />
          <meshBasicMaterial color="#00FFFF" transparent opacity={0.12} blending={THREE.AdditiveBlending} />
        </mesh>
      </Billboard>

      <Sparkles count={50} scale={6} size={3} speed={0.3} color="#00FFFF" opacity={0.6} />
    </group>
  );
}

// ── Procedural galaxy / Milky-Way backdrop (no external assets) ─────────────
function GalaxyBackground() {
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1024;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#05060a';
    ctx.fillRect(0, 0, c.width, c.height);

    // nebula clouds
    const cols = ['#3b1d6e', '#0e3b6e', '#1d6e5a', '#6e1d4f', '#241a5e', '#13324f'];
    for (let i = 0; i < 28; i++) {
      const x = Math.random() * c.width;
      const y = Math.random() * c.height;
      const r = 120 + Math.random() * 380;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, cols[i % cols.length]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.22 + Math.random() * 0.28;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // stars, denser along a diagonal "milky way" band
    for (let i = 0; i < 11000; i++) {
      const band = Math.random() < 0.55;
      let x;
      let y;
      if (band) {
        const u = Math.random();
        x = u * c.width;
        y = u * c.height * 0.55 + c.height * 0.22 + (Math.random() - 0.5) * 200;
      } else {
        x = Math.random() * c.width;
        y = Math.random() * c.height;
      }
      const s = Math.random();
      const size = s < 0.9 ? 0.7 : 1.6;
      ctx.fillStyle =
        s < 0.7
          ? `rgba(255,255,255,${0.35 + Math.random() * 0.6})`
          : s < 0.85
          ? 'rgba(150,200,255,0.85)'
          : 'rgba(255,220,180,0.85)';
      ctx.fillRect(((x % c.width) + c.width) % c.width, ((y % c.height) + c.height) % c.height, size, size);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  return (
    <mesh>
      <sphereGeometry args={[90, 48, 48]} />
      <meshBasicMaterial map={texture} side={THREE.BackSide} fog={false} />
    </mesh>
  );
}

// ── Floating "influences" billboards deep in space ─────────────────────────
function Influences() {
  const group = useRef();
  const items = useMemo(
    () =>
      INFLUENCES.map((it, i) => {
        const ang = (i / INFLUENCES.length) * Math.PI * 2 + Math.random() * 0.4;
        const rad = 17 + Math.random() * 9;
        return { ...it, pos: [Math.cos(ang) * rad, (Math.random() - 0.5) * 12, Math.sin(ang) * rad] };
      }),
    []
  );

  useFrame(() => { if (group.current) group.current.rotation.y += 0.0004; });

  return (
    <group ref={group}>
      {items.map((it) => (
        <Html key={it.name} center position={it.pos} style={{ pointerEvents: 'none' }} distanceFactor={26}>
          {it.img ? (
            <img
              src={it.img}
              alt={it.name}
              style={{ width: '120px', opacity: 0.5, filter: `drop-shadow(0 0 14px ${it.color})` }}
            />
          ) : (
            <div
              style={{
                fontFamily: MONO,
                fontSize: '18px',
                fontWeight: 700,
                color: it.color,
                opacity: 0.4,
                whiteSpace: 'nowrap',
                letterSpacing: '0.12em',
                textShadow: `0 0 14px ${it.color}`,
              }}
            >
              {it.name}
            </div>
          )}
        </Html>
      ))}
    </group>
  );
}

// ── Scene graph ────────────────────────────────────────────────────────────
function Scene({ onSelect }) {
  return (
    <>
      <color attach="background" args={['#05060a']} />
      <fog attach="fog" args={['#05060a', 22, 48]} />
      <ambientLight intensity={0.6} />

      <GalaxyBackground />
      <Stars radius={120} depth={60} count={5000} factor={4} saturation={0} fade speed={1} />
      <Influences />

      <Suspense fallback={null}>
        <Core onSelect={onSelect} />
      </Suspense>

      {PLANETS.map((p) => <OrbitPath key={`${p.id}-o`} r={p.orbit} />)}
      {PLANETS.map((p) => <Planet key={p.id} p={p} onSelect={onSelect} />)}

      <Grid
        position={[0, -5, 0]}
        args={[60, 60]}
        cellSize={1.2}
        cellThickness={0.6}
        cellColor="#0a4d3a"
        sectionSize={6}
        sectionThickness={1}
        sectionColor="#00ffaa"
        fadeDistance={42}
        fadeStrength={1.5}
        infiniteGrid
      />

      <OrbitControls
        enablePan={false}
        enableZoom
        minDistance={8}
        maxDistance={20}
        autoRotate
        autoRotateSpeed={0.35}
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI / 1.9}
      />
    </>
  );
}

// ── Public component ───────────────────────────────────────────────────────
const SpaceScene = ({ onOpenTerminal }) => {
  const [active, setActive] = useState(null);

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

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#05060a' }}>
      <Canvas camera={{ position: [0, 4, 13], fov: 50 }} dpr={[1, 2]} gl={{ antialias: true }}>
        <Scene onSelect={onSelect} />
      </Canvas>

      {/* holographic scanline overlay */}
      <div
        style={{
          position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2,
          background: 'repeating-linear-gradient(rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,255,170,0.02) 3px, rgba(0,0,0,0) 4px)',
        }}
      />

      {/* Header */}
      <div style={{ position: 'absolute', top: 22, left: 26, zIndex: 3, fontFamily: MONO, pointerEvents: 'none' }}>
        <div style={{ fontSize: '14px', fontWeight: 700 }}>
          <span style={{ color: '#4D4D4D' }}>[</span>
          <span style={{ color: '#00FF41' }}>prathamesh</span>
          <span style={{ color: '#4D4D4D' }}>@</span>
          <span style={{ color: '#FFB700' }}>orbit</span>
          <span style={{ color: '#4D4D4D' }}>]$</span>
        </div>
        <div style={{ color: '#4D4D4D', fontSize: '11px', marginTop: '4px' }}>{'// holographic interface'}</div>
      </div>

      {/* Identity HUD title (fixed — always readable, never overlapped) */}
      <div style={{ position: 'absolute', top: 26, left: 0, right: 0, textAlign: 'center', zIndex: 3, fontFamily: MONO, pointerEvents: 'none' }}>
        <div style={{ color: '#FFB700', fontWeight: 700, fontSize: '18px', letterSpacing: '0.12em', textShadow: '0 0 14px rgba(255,183,0,0.6)' }}>
          PRATHAMESH SHETE
        </div>
        <div style={{ color: '#8aa', fontSize: '11px', marginTop: '3px', letterSpacing: '0.08em' }}>
          AI/ML ENGINEER
        </div>
      </div>

      {/* Hint */}
      <div style={{ position: 'absolute', bottom: 22, left: 0, right: 0, textAlign: 'center', zIndex: 3, fontFamily: MONO, color: '#4D4D4D', fontSize: '12px', pointerEvents: 'none' }}>
        drag to orbit · scroll to zoom · click a planet · <span style={{ color: '#00FFFF' }}>~/terminal</span> for the shell
      </div>

      <SectionPanel id={active} onClose={() => setActive(null)} />
    </div>
  );
};

export default SpaceScene;
