// Command engine for the interactive portfolio terminal.
// A command's run() returns either an array of "line" objects, or
// { lines, action } when it needs the shell to do something (clear, theme,
// open/exit the fullscreen terminal, ...).
//
// Line objects:
//   { text, color, bold, mt, link, download }  — a normal/linked line
//   { fastfetch: true }                        — two-column system card
//   { portrait: true }                         — ASCII-art portrait
//   { rule: true }                             — dim horizontal divider

const GREEN = '#00FF41';
const KEY = '#00CC33';
const AMBER = '#FFB700';
const CYAN = '#00FFFF';
const RED = '#FF5F57';
const DIM = '#4D4D4D';
const GRAY = '#888888';

// ── Owner data (single source of truth for command output) ──────────────
export const PROFILE = {
  user: 'prathamesh',
  host: 'portfolio',
  name: 'Prathamesh Shete',
  role: 'AI/ML Engineer & Full-Stack Developer',
  location: 'Pune, Maharashtra, India',
  email: 'prathameshshete609@gmail.com',
  github: 'https://github.com/pratham4544',
  githubShort: 'github.com/pratham4544',
  linkedin: 'https://www.linkedin.com/in/prathameshshete',
  linkedinShort: 'linkedin.com/in/prathameshshete',
  phone: '+91 99709 39341',
  phoneTel: 'tel:+919970939341',
  whatsapp: 'https://wa.me/919970939341',
  resume: '/resume.pdf',
};

// Selectable accent themes for the shell.
export const THEMES = {
  green: { primary: '#00FF41', glow: 'rgba(0,255,65,0.45)' },
  amber: { primary: '#FFB700', glow: 'rgba(255,183,0,0.45)' },
  cyan: { primary: '#00FFFF', glow: 'rgba(0,255,255,0.45)' },
  red: { primary: '#FF5F57', glow: 'rgba(255,95,87,0.45)' },
  white: { primary: '#E6E6E6', glow: 'rgba(230,230,230,0.4)' },
};

// ASCII logo (figlet "PS") shown by the `banner` command.
export const LOGO = [
  '   ____  ____  ',
  '  |  _ \\/ ___| ',
  '  | |_) \\___ \\ ',
  '  |  __/ ___) |',
  '  |_|   |____/ ',
  '               ',
];

// ASCII-art portrait (generated from public/image.png) shown by `fastfetch`.
export const PORTRAIT = [
  '.=:---   -:==:==+*###*+==:-:=:-   --=:-  .',
  '-=:--.   -:=+*#%%%%#######*=::-   -:==-   ',
  '-=:--   --=*#%%##**#%%%####%*:-   --==-   ',
  ':+::-   --#%%#**#%#%%%%%%%#%%*=-  -:==:   ',
  ':=::-   -+%%%%#****++===+#%%%%#=  --==:   ',
  ':+:-.   -*%%%+-         .-+%%%%*   -==:-  ',
  ':+:-    -+%%#.           --*%%%+.  -:=:-  ',
  ':+:-   .::%%: --::-   =+=+=:*%#:-  -:=:-  ',
  '=+:-   -:=*# -==*+=  +*****=-#+=:  -:==:  ',
  '=+:-   -::-=    -    =: -----+=::  .:==:. ',
  '=+:-   -=: =         ==    --+:==.  -==:. ',
  '=+:-   -:+:-=    -=++##=. -=+=:+=-  -:=:- ',
  '=+:-   -:=+=*=- ==:-::+*+:+*+:===-  -:=:- ',
  '=+:-   -:=+++*+=:  .-:::+*#+::=+=-  -:=:- ',
  '=+:-   :==++=+:+**=::+*#%#*:=:=+=:  .:==- ',
  '==:    :==++#*  -:+++***+=+=##++=:.  -==- ',
  '=:-  .=+*##%%::     -:=:-:::%%%%%#*=::::- ',
  '=++*##%%%#%%%=-:        -- *%%%%%%%%%##*+=',
  '%%%%%%%%%#%%%* ::       - :%%%%%#%%#%%%%%%',
  '%%%%%%%%%%%%%#:::-     :=:+%%%%%%%%%%%%%%%',
  '%%%%%#%%%%%%%#:       -:-:#%%%%%%%%##%#%#%',
  '%%%%##%%######:      --- +%%%%%%%%%#%%%%%#',
  '%%%%%%%%######+         -#%%%%%#%#%#%%%%%%',
  '%%%%%%%%#***#**         +#%%%##%#%%%%%%%%%',
  '%%%%%%%%%***#*#:       :##%%##%%%%%%%%%%%#',
  '%%%%%%%%%#+***#=       *####*#%%%%%%%%%%%#',
  '%%%%%%%%%%**#***      :####*#%%%%%%%%%%%#%',
  '%%%%%%%%%%#****#:     *****#%%%%%%%%%%%%#%',
];

export const SKILLS = {
  'AI / ML': ['LLMs (GPT, Claude, Gemini, Groq)', 'RAG Pipelines', 'LangChain / LangSmith', 'Hugging Face', 'TensorFlow'],
  Languages: ['Python', 'JavaScript', 'SQL'],
  Backend: ['FastAPI', 'MongoDB', 'WebSockets', 'REST APIs'],
  Frontend: ['React', 'Framer Motion', 'Tailwind'],
  DevOps: ['Docker', 'AWS (EC2/S3/Lambda)', 'Nginx', 'Git'],
};

export const PROJECTS = [
  {
    name: 'Poll Pandit — AI Calling Agent',
    stack: 'FastAPI · Vobiz · Gemini Live · Groq · MongoDB · AWS',
    blurb: 'Autonomous AI that phones farmers and runs a 10-question Marathi survey — 900 calls/day, zero human agents.',
    link: '/poll_pandit_architecture.pdf',
    linkLabel: 'architecture.pdf',
  },
  { name: 'AIETA AI Interviewer', stack: 'FastAPI · React · Groq · AWS', link: 'https://github.com/pratham4544/AI_Interviewer_App' },
  { name: 'RAG Evaluator', stack: 'Streamlit · LangChain · RAGAS', link: 'https://rag-evaluator.streamlit.app' },
  { name: 'Financial Forecasting Agent', stack: 'Python · OpenAI · FAISS', link: 'https://github.com/pratham4544/Financial-Forecasting-Agent-Screener' },
  { name: 'Smart Medical Summarizer', stack: 'Streamlit · Cohere · Chroma', link: 'https://github.com/pratham4544/smart_summarizer_multi_llm' },
  { name: 'Chat with Bhagavad Gita', stack: 'LangChain · FAISS · Google AI', link: 'https://github.com/pratham4544/chat-with-gita' },
  { name: 'Jellyfin Media Server', stack: 'Docker · Nginx · Self-hosted', link: 'https://jellyfin.prathameshshete.in' },
];

// Random "Matrix rain" characters for the `matrix` easter egg.
const MATRIX_CHARS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾ01ﾊﾋﾌﾍﾎ10ﾏﾐﾑﾒﾓ01';
const matrixRow = () =>
  Array.from({ length: 46 }, () => MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)]).join(' ');

// Tiny ASCII steam train for the classic `sl` typo easter egg.
const TRAIN = [
  '      ====        ________                ___________ ',
  '  _D _|  |_______/        \\__I_I_____===__|_________| ',
  '   |(_)---  |   H\\________/ |   |        =|___ ___|   ',
  '   /     |  |   H  |  |     |   |         ||_| |_||   ',
  '  |      |  |   H  |__--------------------| [___] |   ',
  '  | ________|___H__/__|_____/[][]~\\_______|       |   ',
  '  |/ |   |-----------I_____I [][] []  D   |=======|__ ',
];

// command name -> { desc, run }
const COMMANDS = {
  help: {
    desc: 'List all available commands',
    run: () => [
      { text: 'Available commands:', color: GRAY },
      { text: '' },
      ...Object.entries(COMMANDS).map(([name, { desc }]) => ({
        text: `  ${name.padEnd(11)} ${desc}`,
        color: GREEN,
      })),
      { text: '' },
      { text: "Try 'fastfetch' \u{1F440}  ·  'call' to ring me  ·  'theme amber'  ·  'matrix'", color: DIM, mt: true },
      { text: '↑/↓ history · Tab autocomplete · Ctrl+L clear', color: DIM },
    ],
  },

  fastfetch: {
    desc: 'Show profile & system info',
    run: () => [{ fastfetch: true }],
  },

  whoami: {
    desc: 'Print the current user',
    run: () => [{ text: PROFILE.user + '_shete', color: AMBER, bold: true }],
  },

  about: {
    desc: 'A short bio',
    run: () => [
      { text: PROFILE.name, color: AMBER, bold: true },
      { text: `> ${PROFILE.role}`, color: GRAY, mt: true },
      { text: '> Building intelligent systems that solve real problems.', color: GRAY },
      { text: '> Specialized in LLMs, RAG pipelines, voice AI and production systems.', color: GRAY },
    ],
  },

  skills: {
    desc: 'List technical skills',
    run: () =>
      Object.entries(SKILLS).flatMap(([group, items]) => [
        { text: `${group}/`, color: KEY, bold: true, mt: true },
        ...items.map((s) => ({ text: `  - ${s}`, color: GRAY })),
      ]),
  },

  projects: {
    desc: 'List featured projects',
    run: () =>
      PROJECTS.flatMap((p, i) => [
        { text: `[${i + 1}] ${p.name}`, color: GREEN, bold: true, mt: i > 0 },
        ...(p.blurb ? [{ text: `    ${p.blurb}`, color: GRAY }] : []),
        { text: `    ${p.stack}`, color: DIM },
        { text: `    ${p.linkLabel || p.link}`, color: CYAN, link: p.link },
      ]),
  },

  call: {
    desc: 'Ring my phone \u{1F4DE}',
    run: () => [
      { text: '   dialing prathamesh ...', color: DIM },
      { text: '   ┌─ contact card ──────────────────────────┐', color: KEY, mt: true },
      { text: `   │  \u{1F4DE}  ${PROFILE.phone}`, color: GREEN, bold: true },
      { text: '   │', color: KEY },
      { text: `   │  \u{2192} tap to call`, color: CYAN, link: PROFILE.phoneTel },
      { text: `   │  \u{2192} WhatsApp`, color: CYAN, link: PROFILE.whatsapp },
      { text: '   └──────────────────────────────────────────┘', color: KEY },
      { text: '   Available 9 AM – 9 PM IST. Say hi \u{1F44B}', color: DIM, mt: true },
    ],
  },

  contact: {
    desc: 'Show all contact channels',
    run: () => [
      { text: `phone     ${PROFILE.phone}`, color: GREEN, link: PROFILE.phoneTel },
      { text: `email     ${PROFILE.email}`, color: GREEN, link: `mailto:${PROFILE.email}` },
      { text: `github    ${PROFILE.githubShort}`, color: GREEN, link: PROFILE.github },
      { text: `linkedin  ${PROFILE.linkedinShort}`, color: GREEN, link: PROFILE.linkedin },
      { text: `whatsapp  ${PROFILE.phone}`, color: GREEN, link: PROFILE.whatsapp },
      { text: `location  ${PROFILE.location}`, color: GRAY },
    ],
  },

  hire: {
    desc: 'Why you should hire me \u{1F680}',
    run: () => ({
      lines: [
        { text: '★ OPEN TO OPPORTUNITIES — AI/ML Engineering roles', color: CYAN, bold: true },
        { text: '' },
        { text: '  Why me:', color: KEY, bold: true },
        { text: '  - Ships production AI: voice agents, RAG, LLM pipelines', color: GRAY },
        { text: '  - Full-stack: FastAPI + React + Docker + AWS, end to end', color: GRAY },
        { text: '  - Built Poll Pandit: 900 autonomous AI calls/day in Marathi', color: GRAY },
        { text: '  - Fast learner, ownership mindset, strong communicator', color: GRAY },
        { text: '' },
        { text: '  Next steps:', color: KEY, bold: true, mt: true },
        { text: `  \u{2192} call ${PROFILE.phone}`, color: CYAN, link: PROFILE.phoneTel },
        { text: `  \u{2192} email ${PROFILE.email}`, color: CYAN, link: `mailto:${PROFILE.email}?subject=Opportunity for Prathamesh` },
        { text: '  \u{2192} downloading resume.pdf ...', color: AMBER },
      ],
      action: { type: 'download', href: PROFILE.resume, name: 'Prathamesh_Shete_Resume.pdf' },
    }),
  },

  resume: {
    desc: 'Download my resume (PDF)',
    run: () => ({
      lines: [
        { text: 'Fetching resume.pdf ...', color: DIM },
        { text: '✓ download started — check your downloads folder.', color: GREEN },
      ],
      action: { type: 'download', href: PROFILE.resume, name: 'Prathamesh_Shete_Resume.pdf' },
    }),
  },

  social: {
    desc: 'Open social profiles',
    run: () => [
      { text: `→ ${PROFILE.githubShort}`, color: CYAN, link: PROFILE.github },
      { text: `→ ${PROFILE.linkedinShort}`, color: CYAN, link: PROFILE.linkedin },
    ],
  },

  theme: {
    desc: 'Switch accent: green|amber|cyan|red|white',
    run: (args) => {
      const choice = (args[0] || '').toLowerCase();
      if (!choice) {
        return [
          { text: 'usage: theme <name>', color: GRAY },
          { text: `available: ${Object.keys(THEMES).join(' · ')}`, color: DIM },
        ];
      }
      if (!THEMES[choice]) {
        return [{ text: `unknown theme: ${choice}`, color: RED }];
      }
      return {
        lines: [{ text: `✓ theme set to ${choice}`, color: THEMES[choice].primary, bold: true }],
        action: { type: 'theme', value: choice },
      };
    },
  },

  matrix: {
    desc: 'Enter the Matrix',
    run: () => [
      { text: 'Wake up, Neo...', color: GREEN, bold: true },
      { text: 'The Matrix has you...', color: GREEN },
      { text: 'Follow the white rabbit. \u{1F407}', color: GREEN },
      { text: '' },
      ...Array.from({ length: 7 }, () => ({ text: matrixRow(), color: '#00CC33' })),
    ],
  },

  banner: {
    desc: 'Print my initials as a banner',
    run: () => LOGO.map((l) => ({ text: l, color: GREEN, bold: true })),
  },

  portrait: {
    desc: 'Render my ASCII-art portrait',
    run: () => [{ portrait: true }],
  },

  echo: {
    desc: 'Print the given text',
    run: (args) => [{ text: args.join(' '), color: GRAY }],
  },

  date: {
    desc: 'Show the current date',
    run: () => [{ text: new Date().toString(), color: GRAY }],
  },

  sudo: {
    desc: 'Run a command as superuser',
    run: (args) => [
      { text: `[sudo] password for guest: `, color: GRAY },
      { text: `${args[0] || 'guest'} is not in the sudoers file. This incident will be reported. \u{1F600}`, color: RED },
    ],
  },

  sl: {
    desc: 'You meant ls, right? \u{1F682}',
    run: () => TRAIN.map((l) => ({ text: l, color: AMBER })),
  },

  terminal: {
    desc: 'Open the distraction-free fullscreen terminal',
    run: () => ({
      lines: [{ text: 'launching fullscreen terminal ...', color: DIM }],
      action: { type: 'open' },
    }),
  },

  exit: {
    desc: 'Close the fullscreen terminal',
    run: () => ({
      lines: [{ text: 'logout', color: GRAY }],
      action: { type: 'exit' },
    }),
  },

  clear: {
    desc: 'Clear the terminal',
    run: () => ({ lines: [], action: { type: 'clear' } }),
  },
};

export const COMMAND_NAMES = Object.keys(COMMANDS);

// Returns { lines, action }.
export function runCommand(raw) {
  const input = raw.trim();
  if (!input) return { lines: [], action: null };

  const [name, ...args] = input.split(/\s+/);
  const cmd = COMMANDS[name.toLowerCase()];

  if (!cmd) {
    return {
      lines: [
        { text: `command not found: ${name}`, color: RED },
        { text: "Type 'help' to see what you can run.", color: DIM },
      ],
      action: null,
    };
  }

  const result = cmd.run(args);
  if (Array.isArray(result)) return { lines: result, action: null };
  return { lines: result.lines || [], action: result.action || null };
}

export const FASTFETCH_INFO = [
  { key: '', val: `${PROFILE.user}@${PROFILE.host}`, title: true },
  { key: '', val: '--------------------', sep: true },
  { key: 'OS', val: PROFILE.role },
  { key: 'Host', val: `${PROFILE.location} \u{1F1EE}\u{1F1F3}` },
  { key: 'Kernel', val: 'LLMs · RAG · Voice AI · LangChain' },
  { key: 'Uptime', val: '3+ years building AI systems' },
  { key: 'Shell', val: 'bash / python3' },
  { key: 'Packages', val: 'Python, FastAPI, React, Docker, AWS' },
  { key: 'Editor', val: 'VS Code · Neovim' },
  { key: 'Status', val: '[ OPEN TO OPPORTUNITIES ]', highlight: true },
  { key: 'Phone', val: PROFILE.phone, link: PROFILE.phoneTel },
  { key: 'Email', val: PROFILE.email, link: `mailto:${PROFILE.email}` },
  { key: 'GitHub', val: PROFILE.githubShort, link: PROFILE.github },
  { key: 'LinkedIn', val: PROFILE.linkedinShort, link: PROFILE.linkedin },
];
