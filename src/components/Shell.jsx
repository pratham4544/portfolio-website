import { useState, useEffect, useRef, useCallback } from 'react';
import {
  runCommand,
  COMMAND_NAMES,
  PORTRAIT,
  FASTFETCH_INFO,
  THEMES,
} from '../data/terminalCommands';

const PROMPT = 'prathamesh@dev:~$';
const MONO = "'JetBrains Mono', monospace";

// ── ASCII portrait ──────────────────────────────────────────────────────
const PortraitArt = ({ primary, glow }) => (
  <pre
    style={{
      color: primary,
      margin: 0,
      fontFamily: MONO,
      fontSize: '7px',
      lineHeight: '1.0',
      letterSpacing: '0.5px',
      textShadow: `0 0 6px ${glow}`,
    }}
  >
    {PORTRAIT.join('\n')}
  </pre>
);

// ── fastfetch card: portrait + info rows + color blocks ──────────────────
const FastfetchCard = ({ primary, glow }) => (
  <div style={{ display: 'flex', gap: '24px', marginTop: '10px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
    <PortraitArt primary={primary} glow={glow} />

    <div style={{ minWidth: '240px', flex: 1 }}>
      {FASTFETCH_INFO.map((row, i) => {
        if (row.title) return <div key={i} style={{ color: '#FFB700', fontWeight: 700 }}>{row.val}</div>;
        if (row.sep) return <div key={i} style={{ color: '#4D4D4D' }}>{row.val}</div>;
        const valColor = row.highlight ? '#00FFFF' : '#888888';
        return (
          <div key={i} style={{ display: 'flex' }}>
            <span style={{ color: '#00CC33', fontWeight: 600, minWidth: '92px', flexShrink: 0 }}>{row.key}</span>
            {row.link ? (
              <a
                href={row.link}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#00FFFF', textDecoration: 'none', cursor: 'none', wordBreak: 'break-all' }}
                onMouseEnter={(e) => { e.currentTarget.style.filter = 'brightness(1.4)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
              >
                {row.val}
              </a>
            ) : (
              <span style={{ color: valColor, fontWeight: row.highlight ? 600 : 400 }}>{row.val}</span>
            )}
          </div>
        );
      })}

      <div style={{ display: 'flex', gap: '4px', marginTop: '10px' }}>
        {['#1A1A1A', '#FF5F57', '#00FF41', '#FFB700', '#00FFFF', '#8B5CF6', '#888888', '#FFFFFF'].map((c) => (
          <span key={c} style={{ width: '15px', height: '15px', background: c, borderRadius: '2px' }} />
        ))}
      </div>
    </div>
  </div>
);

// ── single output line ──────────────────────────────────────────────────
const renderCmdLine = (line, i, theme) => {
  if (line.fastfetch) return <FastfetchCard key={i} primary={theme.primary} glow={theme.glow} />;
  if (line.portrait) return <div key={i} style={{ marginTop: '6px' }}><PortraitArt primary={theme.primary} glow={theme.glow} /></div>;
  if (!line.text) return <div key={i} style={{ height: '8px' }} />;

  const style = {
    color: line.color || '#888',
    fontWeight: line.bold ? 700 : 400,
    marginTop: line.mt ? '8px' : 0,
    whiteSpace: 'pre-wrap',
  };

  if (line.link) {
    return (
      <a
        key={i}
        href={line.link}
        target="_blank"
        rel="noopener noreferrer"
        style={{ ...style, textDecoration: 'none', cursor: 'none', display: 'block' }}
        onMouseEnter={(e) => { e.currentTarget.style.filter = 'brightness(1.4)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
      >
        {line.text}
      </a>
    );
  }
  return <div key={i} style={style}>{line.text}</div>;
};

// ── progressively-revealed output (line streaming "typewriter") ──────────
const EntryOutput = ({ lines, theme, onTick }) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= lines.length) return undefined;
    const t = setTimeout(() => { setN((c) => c + 1); onTick?.(); }, 22);
    return () => clearTimeout(t);
  }, [n, lines.length, onTick]);
  return <>{lines.slice(0, n).map((line, i) => renderCmdLine(line, i, theme))}</>;
};

// ── the interactive shell ────────────────────────────────────────────────
const Shell = ({
  initialTheme = 'green',
  autoRun = [],
  idleHint = true,
  onAction,
  autoFocus = true,
}) => {
  const [entries, setEntries] = useState([]); // [{ input, lines }]
  const [input, setInput] = useState('');
  const [cmdLog, setCmdLog] = useState([]);
  const [logIdx, setLogIdx] = useState(-1);
  const [themeKey, setThemeKey] = useState(initialTheme);
  const theme = THEMES[themeKey] || THEMES.green;

  const inputRef = useRef(null);
  const endRef = useRef(null);

  const focusInput = () => inputRef.current?.focus();
  const scrollEnd = useCallback(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, []);

  const dispatch = useCallback(
    (value) => {
      const { lines, action } = runCommand(value);

      if (action?.type === 'clear') {
        setEntries([]);
      } else {
        setEntries((prev) => [...prev, { input: value, lines }]);
      }

      if (action) {
        switch (action.type) {
          case 'theme':
            if (THEMES[action.value]) setThemeKey(action.value);
            break;
          case 'download': {
            try {
              const a = document.createElement('a');
              a.href = action.href;
              a.download = action.name || '';
              document.body.appendChild(a);
              a.click();
              a.remove();
            } catch (e) { /* no-op */ }
            break;
          }
          case 'open':
          case 'exit':
            onAction?.(action);
            break;
          default:
            break;
        }
      }
    },
    [onAction]
  );

  const submit = () => {
    const value = input;
    if (value.trim()) {
      dispatch(value);
      setCmdLog((prev) => [...prev, value]);
    } else {
      setEntries((prev) => [...prev, { input: value, lines: [] }]);
    }
    setLogIdx(-1);
    setInput('');
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!cmdLog.length) return;
      const next = logIdx === -1 ? cmdLog.length - 1 : Math.max(0, logIdx - 1);
      setLogIdx(next);
      setInput(cmdLog[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (logIdx === -1) return;
      const next = logIdx + 1;
      if (next >= cmdLog.length) { setLogIdx(-1); setInput(''); }
      else { setLogIdx(next); setInput(cmdLog[next]); }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const match = COMMAND_NAMES.find((c) => c.startsWith(input.trim().toLowerCase()));
      if (match) setInput(match);
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setEntries([]);
    }
  };

  // Auto-run a startup command (e.g. fastfetch) once on mount.
  useEffect(() => {
    if (autoFocus) focusInput();
    autoRun.forEach((cmd) => dispatch(cmd));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { scrollEnd(); }, [entries, scrollEnd]);

  const cursor = (
    <span
      style={{
        display: 'inline-block',
        width: '8px',
        height: '1em',
        background: theme.primary,
        animation: 'blink 1s step-end infinite',
        verticalAlign: 'text-bottom',
        marginLeft: '2px',
      }}
    />
  );

  return (
    <div onClick={focusInput} style={{ cursor: 'text' }}>
      {idleHint && (
        <div style={{ color: '#4D4D4D', fontSize: '12px', marginBottom: '4px' }}>
          # interactive shell ready — type{' '}
          <span style={{ color: theme.primary }}>help</span>,{' '}
          <span style={{ color: theme.primary }}>call</span> or{' '}
          <span style={{ color: theme.primary }}>fastfetch</span>
        </div>
      )}

      {entries.map((entry, i) => (
        <div key={i} style={{ marginTop: '6px' }}>
          <div>
            <span style={{ color: '#4D4D4D' }}>{PROMPT} </span>
            <span style={{ color: theme.primary }}>{entry.input}</span>
          </div>
          <EntryOutput lines={entry.lines} theme={theme} onTick={scrollEnd} />
        </div>
      ))}

      {/* Live input line */}
      <div style={{ display: 'flex', alignItems: 'center', marginTop: '6px' }}>
        <span style={{ color: '#4D4D4D', whiteSpace: 'pre' }}>{PROMPT} </span>
        <span style={{ color: theme.primary, whiteSpace: 'pre' }}>{input}</span>
        {cursor}
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          aria-label="terminal input"
          style={{ position: 'absolute', opacity: 0, width: '1px', height: '1px', pointerEvents: 'none' }}
        />
      </div>

      <div ref={endRef} />
    </div>
  );
};

export default Shell;
