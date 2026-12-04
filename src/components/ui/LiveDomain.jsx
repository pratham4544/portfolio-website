// Signature detail: a deployed project shows a steady green dot and its domain in mono.
// Used only for live projects, so the dot always means "this is deployed".
const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

const LiveDomain = ({ url, dark = false, className = '' }) => (
  <span className={`flex min-w-0 items-center gap-2 font-mono text-xs ${dark ? 'text-chalk-2' : 'text-ink-2'} ${className}`}>
    <span
      aria-hidden="true"
      className={`h-1.5 w-1.5 shrink-0 rounded-full ${dark ? 'bg-live-dark' : 'bg-live'}`}
    />
    <span className="truncate">{hostOf(url)}</span>
  </span>
);

export default LiveDomain;
