import { FaCheck, FaExclamationCircle } from 'react-icons/fa';

const words = (text = '') => text.trim().split(/\s+/).filter(Boolean);
const includesPhrase = (text = '', phrase = '') => phrase && text.toLocaleLowerCase().includes(phrase.toLocaleLowerCase());

function scoreChecks(checks) {
  return Math.round((checks.filter((check) => check.pass).length / checks.length) * 100);
}

const toneFor = (score) => score >= 80
  ? { label: 'Good', color: 'text-green-700', badge: 'bg-green-100' }
  : score >= 50
    ? { label: 'Needs work', color: 'text-amber-700', badge: 'bg-amber-100' }
    : { label: 'Poor', color: 'text-red-700', badge: 'bg-red-100' };

const CheckList = ({ checks }) => (
  <ul className="mt-3 divide-y divide-black/5">
    {checks.map((check) => (
      <li key={check.label} className="flex items-start gap-2.5 py-2.5 text-xs leading-relaxed">
        {check.pass
          ? <FaCheck aria-label="Passed" className="mt-0.5 shrink-0 text-green-600" />
          : <FaExclamationCircle aria-label="Needs attention" className="mt-0.5 shrink-0 text-amber-600" />}
        <span><strong className="font-bold">{check.label}</strong><span className="block text-black/50">{check.detail}</span></span>
      </li>
    ))}
  </ul>
);

const ScoreHeader = ({ title, score }) => {
  const tone = toneFor(score);
  return (
    <div className="flex items-center justify-between gap-3">
      <h3 className="text-sm font-black">{title}</h3>
      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${tone.badge} ${tone.color}`}>
        {score}/100 · {tone.label}
      </span>
    </div>
  );
};

const SeoAnalysis = ({ title = '', description = '', slug = '', focusKeyphrase = '', content = '', includeContent = true }) => {
  const phrase = focusKeyphrase.trim();
  const plainContent = content
    .replace(/!?(\[([^\]]*)\])\([^)]*\)/g, '$2')
    .replace(/[#*_`>~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const wordCount = words(plainContent).length;
  const phraseUses = phrase ? plainContent.toLocaleLowerCase().split(phrase.toLocaleLowerCase()).length - 1 : 0;
  const phraseDensity = wordCount && phrase ? ((phraseUses * words(phrase).length / wordCount) * 100) : 0;
  const firstParagraph = content.split(/\n\s*\n/).map((item) => item.trim())
    .find((item) => item && !/^#{1,6}\s/.test(item) && !/^[-*]\s/.test(item)) || '';
  const headingCount = (content.match(/^#{1,6}\s.+/gm) || []).length;
  const seoChecks = [
    { label: 'Focus keyphrase set', pass: Boolean(phrase), detail: phrase ? `Using “${phrase}”.` : 'Add the search phrase this page should target.' },
    { label: 'Keyphrase in SEO title', pass: includesPhrase(title, phrase), detail: 'Include the exact phrase in the SEO title.' },
    { label: 'SEO title length', pass: title.length >= 30 && title.length <= 60, detail: `${title.length} characters. Keep it concise so it is less likely to be cut off.` },
    { label: 'Keyphrase in meta description', pass: includesPhrase(description, phrase), detail: 'Include the phrase naturally in the description.' },
    { label: 'Meta description length', pass: description.length >= 70 && description.length <= 160, detail: `${description.length} characters. Aim for a concise, specific summary.` },
    { label: 'Keyphrase in URL', pass: includesPhrase(slug.replace(/-/g, ' '), phrase), detail: 'Use the phrase or its main words in the page URL.' },
    ...(includeContent ? [
      { label: 'Keyphrase near the beginning', pass: includesPhrase(firstParagraph, phrase), detail: 'Mention the phrase in the opening paragraph.' },
      { label: 'Keyphrase use in content', pass: phraseUses > 0 && phraseDensity <= 3, detail: phraseUses ? `${phraseUses} use${phraseUses === 1 ? '' : 's'}; estimated density ${phraseDensity.toFixed(1)}%. Keep it natural.` : 'Use the phrase naturally in the article.' },
      { label: 'Content length', pass: wordCount >= 300, detail: `${wordCount} words. Aim for at least 300 useful words where the topic needs it.` },
      { label: 'Subheadings', pass: headingCount > 0, detail: headingCount ? `${headingCount} Markdown heading${headingCount === 1 ? '' : 's'} found.` : 'Break longer articles into sections with headings.' },
      { label: 'Internal or external links', pass: /\[[^\]]+\]\([^)]+\)/.test(content), detail: 'Add a relevant link to a useful source or another page.' },
    ] : []),
  ];

  const paragraphs = content.split(/\n\s*\n/).map((paragraph) => words(paragraph.replace(/^#{1,6}\s+/gm, '')).length).filter(Boolean);
  const sentences = plainContent.split(/[.!?]+/).map((sentence) => words(sentence).length).filter(Boolean);
  const longSentences = sentences.filter((length) => length > 25).length;
  const averageSentence = sentences.length ? Math.round(sentences.reduce((sum, length) => sum + length, 0) / sentences.length) : 0;
  const transitions = /\b(however|therefore|also|because|for example|first|next|finally|in addition|as a result|although|meanwhile)\b/i.test(plainContent);
  const readabilityChecks = [
    { label: 'Sentence length', pass: averageSentence > 0 && averageSentence <= 20 && longSentences === 0, detail: `${averageSentence} words per sentence on average${longSentences ? `; ${longSentences} sentence${longSentences === 1 ? '' : 's'} exceed 25 words` : ''}.` },
    { label: 'Paragraph length', pass: paragraphs.length > 0 && Math.max(...paragraphs) <= 150, detail: paragraphs.length ? `${Math.max(...paragraphs)} words in the longest paragraph; aim below 150.` : 'Add a few short paragraphs to make the article easier to scan.' },
    { label: 'Subheadings', pass: headingCount > 0, detail: 'Use descriptive headings to guide readers through the article.' },
    { label: 'Transition words', pass: transitions, detail: 'Connect ideas with words such as “however”, “because”, and “for example”.' },
  ];
  const seoScore = scoreChecks(seoChecks);
  const readabilityScore = scoreChecks(readabilityChecks);

  return (
    <section aria-label="SEO and readability analysis" className={`grid gap-4 ${includeContent ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
      <div className="rounded-xl border border-black/10 bg-white p-4">
        <ScoreHeader title="SEO analysis" score={seoScore} />
        <CheckList checks={seoChecks} />
      </div>
      {includeContent && <div className="rounded-xl border border-black/10 bg-white p-4">
        <ScoreHeader title="Readability" score={readabilityScore} />
        <CheckList checks={readabilityChecks} />
      </div>}
    </section>
  );
};

export default SeoAnalysis;
