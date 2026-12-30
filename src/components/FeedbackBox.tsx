import {FormEvent, useEffect, useState} from 'react';
import {
  Check,
  Copy,
  Download,
  MessageSquarePlus,
  Send,
  Star,
  Trash2,
} from 'lucide-react';
import {ToastMessage} from '../types';
import {triggerDownload} from '../utils/format';

type FeedbackCategory =
  | 'Feature Idea'
  | 'New Board / MCU'
  | 'Project Request'
  | 'Bug Report'
  | 'General';

interface FeedbackEntry {
  id: string;
  category: FeedbackCategory;
  rating: number;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

interface FeedbackBoxProps {
  onNotify: (text: string, tone?: ToastMessage['tone']) => void;
}

const FEEDBACK_KEY = 'skillforge_feedback_v1';
const MAX_MESSAGE_LEN = 1000;

const CATEGORIES: FeedbackCategory[] = [
  'Feature Idea',
  'New Board / MCU',
  'Project Request',
  'Bug Report',
  'General',
];

const CATEGORY_COLORS: Record<FeedbackCategory, string> = {
  'Feature Idea': 'border-cyan-500/35 text-cyan-300 bg-cyan-500/10',
  'New Board / MCU': 'border-emerald-500/35 text-emerald-300 bg-emerald-500/10',
  'Project Request': 'border-sky-500/35 text-sky-300 bg-sky-500/10',
  'Bug Report': 'border-rose-500/35 text-rose-300 bg-rose-500/10',
  General: 'border-amber-500/35 text-amber-300 bg-amber-500/10',
};

function loadFeedback(): FeedbackEntry[] {
  try {
    const raw = localStorage.getItem(FEEDBACK_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatEntryText(entry: FeedbackEntry): string {
  const date = new Date(entry.createdAt).toLocaleString();
  const stars = entry.rating > 0 ? `${'★'.repeat(entry.rating)}${'☆'.repeat(5 - entry.rating)} (${entry.rating}/5)` : 'Not rated';
  const author = entry.name.trim() || 'Anonymous';
  const emailPart = entry.email.trim() ? ` <${entry.email.trim()}>` : '';
  return [
    `[${entry.category}] ${date}`,
    `From: ${author}${emailPart}`,
    `Rating: ${stars}`,
    '',
    entry.message,
  ].join('\n');
}

function isValidEmail(email: string): boolean {
  if (!email.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function FeedbackBox({onNotify}: FeedbackBoxProps) {
  const [entries, setEntries] = useState<FeedbackEntry[]>(loadFeedback);
  const [category, setCategory] = useState<FeedbackCategory>('Feature Idea');
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(FEEDBACK_KEY, JSON.stringify(entries));
    } catch {
      // ignore storage quota errors
    }
  }, [entries]);

  useEffect(() => {
    if (!justSubmitted) return;
    const t = window.setTimeout(() => setJustSubmitted(false), 3200);
    return () => window.clearTimeout(t);
  }, [justSubmitted]);

  useEffect(() => {
    if (!confirmClearAll) return;
    const t = window.setTimeout(() => setConfirmClearAll(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmClearAll]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedMsg = message.trim();
    if (trimmedMsg.length < 5) {
      setError('Please enter at least 5 characters describing your feedback.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address or leave the field blank.');
      return;
    }

    const entry: FeedbackEntry = {
      id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      category,
      rating,
      name: name.trim().slice(0, 60),
      email: email.trim().slice(0, 120),
      message: trimmedMsg.slice(0, MAX_MESSAGE_LEN),
      createdAt: new Date().toISOString(),
    };

    setEntries((prev) => [entry, ...prev]);
    setMessage('');
    setRating(0);
    setError('');
    setJustSubmitted(true);
    onNotify('Feedback saved to your local studio log', 'emerald');
  };

  const handleCopyEntry = async (entry: FeedbackEntry) => {
    try {
      await navigator.clipboard.writeText(formatEntryText(entry));
      setCopiedId(entry.id);
      onNotify('Copied feedback entry', 'cyan');
      window.setTimeout(() => setCopiedId((id) => (id === entry.id ? null : id)), 1800);
    } catch {
      onNotify('Clipboard unavailable in this browser context', 'amber');
    }
  };

  const handleDeleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
    onNotify('Removed feedback entry', 'rose');
  };

  const handleExportMarkdown = () => {
    const body = entries
      .map((entry, idx) => `## ${idx + 1}. ${entry.category}\n\n\`\`\`\n${formatEntryText(entry)}\n\`\`\``)
      .join('\n\n---\n\n');
    const md = `# SkillForge Feedback Export\n\nTotal entries: ${entries.length}\n\n---\n\n${body}\n`;
    triggerDownload('skillforge-feedback.md', md, 'text/markdown;charset=utf-8');
    onNotify('Exported feedback as Markdown', 'emerald');
  };

  const handleExportJson = () => {
    triggerDownload(
      'skillforge-feedback.json',
      JSON.stringify(entries, null, 2),
      'application/json;charset=utf-8'
    );
    onNotify('Exported feedback as JSON', 'emerald');
  };

  const handleClearAll = () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    setEntries([]);
    setConfirmClearAll(false);
    onNotify('Cleared all saved feedback entries', 'cyan');
  };

  const activeStar = hoverRating || rating;

  return (
    <section
      id="feedback"
      className="section-perf border-t border-sky-400/12 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-wide text-cyan-400">
              Studio Feedback
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Suggest a Board, Project, or Fix
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Share missing MCUs, build requests, bugs, or bench tool ideas. Submissions are saved locally on this device so you can copy or export them anytime.
            </p>
          </div>
          <div className="font-mono text-xs text-slate-300 tabular-nums">
            Saved locally: <span className="font-bold text-cyan-400">{entries.length}</span>
          </div>
        </div>

        <div className="mt-7 grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            className="cad-panel-solid rounded-lg p-6 lg:col-span-7"
            noValidate
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <MessageSquarePlus className="h-4 w-4 text-cyan-400" />
              <span>Write Feedback</span>
            </div>

            <div className="mt-5">
              <label className="block text-xs font-medium text-slate-300">
                Category
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const selected = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`h-8 rounded-md border px-3 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        selected
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-sky-400/18 bg-[#091221] text-slate-300 hover:border-cyan-400/45 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              <label className="block text-xs font-medium text-slate-300">
                Experience Rating <span className="text-slate-500">(optional)</span>
              </label>
              <div
                className="mt-2 flex items-center gap-1"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = star <= activeStar;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onClick={() => setRating((prev) => (prev === star ? 0 : star))}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className="rounded p-1 transition-transform hover:scale-110 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                    >
                      <Star
                        className={`h-5 w-5 transition-colors ${
                          filled
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-600 hover:text-amber-300'
                        }`}
                      />
                    </button>
                  );
                })}
                {rating > 0 && (
                  <span className="ml-2 font-mono text-xs text-amber-300 tabular-nums">
                    {rating}/5
                  </span>
                )}
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="feedback-name"
                  className="block text-xs font-medium text-slate-300"
                >
                  Name / Handle <span className="text-slate-500">(optional)</span>
                </label>
                <input
                  id="feedback-name"
                  type="text"
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Alex"
                  className="mt-1.5 h-10 w-full rounded-md border border-sky-400/20 bg-[#091221] px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="feedback-email"
                  className="block text-xs font-medium text-slate-300"
                >
                  Email <span className="text-slate-500">(optional)</span>
                </label>
                <input
                  id="feedback-email"
                  type="email"
                  maxLength={120}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="you@example.com"
                  className="mt-1.5 h-10 w-full rounded-md border border-sky-400/20 bg-[#091221] px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="feedback-message"
                  className="text-xs font-medium text-slate-300"
                >
                  Message
                </label>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  {message.length}/{MAX_MESSAGE_LEN}
                </span>
              </div>
              <textarea
                id="feedback-message"
                rows={4}
                maxLength={MAX_MESSAGE_LEN}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Tell us which MCU board, sensor project, pinout fix, or tool would make SkillForge better..."
                className="mt-1.5 w-full resize-y rounded-md border border-sky-400/20 bg-[#091221] px-3 py-2.5 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="mt-3 text-xs font-medium text-rose-300">
                {error}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500">
                Stored in browser storage on this device.
              </span>
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-2 rounded-md bg-cyan-500 px-5 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 transition-colors hover:bg-cyan-400"
              >
                {justSubmitted ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Saved!
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    Save Feedback
                  </>
                )}
              </button>
            </div>
          </form>

          <aside className="cad-panel-solid flex flex-col rounded-lg p-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">
                Saved Feedback Log
              </h3>
              {entries.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleExportMarkdown}
                    className="inline-flex h-7 items-center gap-1 rounded border border-sky-400/20 bg-[#091221] px-2 text-[11px] font-medium text-slate-300 whitespace-nowrap shrink-0 hover:border-cyan-400/50 hover:text-cyan-300"
                    title="Download feedback as Markdown"
                  >
                    <Download className="h-3 w-3" />
                    .md
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex h-7 items-center gap-1 rounded border border-sky-400/20 bg-[#091221] px-2 text-[11px] font-medium text-slate-300 whitespace-nowrap shrink-0 hover:border-cyan-400/50 hover:text-cyan-300"
                    title="Download feedback as JSON"
                  >
                    <Download className="h-3 w-3" />
                    .json
                  </button>
                </div>
              )}
            </div>

            {entries.length === 0 ? (
              <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-md border border-dashed border-sky-400/18 bg-[#08101C] p-6 text-center">
                <p className="text-xs font-medium text-slate-300">
                  No feedback entries yet
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                  Entries you submit appear here so you can copy them into an issue or export your full list.
                </p>
              </div>
            ) : (
              <>
                <div className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
                  {entries.map((entry) => (
                    <article
                      key={entry.id}
                      className="rounded-md border border-sky-400/15 bg-[#091221] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`inline-block rounded border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${CATEGORY_COLORS[entry.category]}`}
                        >
                          {entry.category}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyEntry(entry)}
                            aria-label="Copy feedback entry"
                            className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-cyan-300"
                          >
                            {copiedId === entry.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(entry.id)}
                            aria-label="Delete feedback entry"
                            className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-200">
                        {entry.message}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="truncate">
                          {entry.name || 'Anonymous'}
                          {entry.rating > 0 && (
                            <span className="ml-2 font-mono text-amber-300 tabular-nums">
                              {'★'.repeat(entry.rating)}
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-[10px] tabular-nums">
                          {new Date(entry.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="mt-4 flex justify-end border-t border-sky-400/12 pt-3">
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className={`text-[11px] font-medium transition-colors ${
                      confirmClearAll
                        ? 'text-rose-300 hover:text-rose-200'
                        : 'text-slate-500 hover:text-rose-400'
                    }`}
                  >
                    {confirmClearAll ? 'Click again to clear all' : 'Clear all entries'}
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
