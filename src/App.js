import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import TerminalCursor from './components/TerminalCursor';
import SpaceScene from './components/SpaceScene';
import FullscreenTerminal from './components/FullscreenTerminal';

function App() {
  const [terminalOpen, setTerminalOpen] = useState(false);

  return (
    <div style={{ background: '#05060a', minHeight: '100vh', position: 'relative' }}>
      {/* Custom terminal cursor */}
      <TerminalCursor />

      {/* The whole site: a holographic 3D space with orbiting section "planets" */}
      <SpaceScene onOpenTerminal={() => setTerminalOpen(true)} />

      {/* Dedicated, distraction-free fullscreen terminal (reached via the ~/terminal planet) */}
      <AnimatePresence>
        {terminalOpen && <FullscreenTerminal onClose={() => setTerminalOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}

export default App;
