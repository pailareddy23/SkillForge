import {CheckCircle2, AlertTriangle, Info} from 'lucide-react';
import {ToastMessage} from '../types';

export function ToastStack({toasts}: {toasts: ToastMessage[]}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-[60] flex max-w-sm flex-col gap-2"
    >
      {toasts.map((t) => {
        const toneClasses =
          t.tone === 'emerald'
            ? 'border-emerald-500/45 bg-[#081A16] text-emerald-100'
            : t.tone === 'amber'
            ? 'border-amber-500/45 bg-[#1C1408] text-amber-100'
            : t.tone === 'rose'
            ? 'border-rose-500/45 bg-[#1C0B10] text-rose-100'
            : 'border-cyan-500/45 bg-[#081822] text-cyan-100';

        const Icon =
          t.tone === 'emerald'
            ? CheckCircle2
            : t.tone === 'amber'
            ? AlertTriangle
            : Info;

        return (
          <div
            key={t.id}
            className={`animate-toast pointer-events-auto flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-xs font-medium shadow-xl backdrop-blur-md ${toneClasses}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{t.text}</span>
          </div>
        );
      })}
    </div>
  );
}
