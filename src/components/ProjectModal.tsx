import React, {useEffect, useMemo, useState} from 'react';
import {
  Box,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileText,
  Heart,
  ShoppingCart,
  X,
} from 'lucide-react';
import {BOM_GROUPS} from '../data/projects';
import {BomItem, Currency, Project} from '../types';
import {generateFirmwareBundle} from '../utils/codeGen';
import {formatMoney, triggerDownload} from '../utils/format';
import {Project3DViewer} from './Project3DViewer';

interface ProjectModalProps {
  project: Project | null;
  currency: Currency;
  isSaved: boolean;
  isCompleted: boolean;
  initialTab?: TabKey;
  onToggleWishlist: (projectId: string) => void;
  onToggleCompleted: (projectId: string) => void;
  onAddMissingItems: (project: Project, items: BomItem[]) => void;
  onAddProjectKitToCart?: (project: Project) => void;
  onClose: () => void;
  onNotify: (text: string, tone?: 'cyan' | 'emerald' | 'amber' | 'rose') => void;
}

export type TabKey = 'bom' | '3d' | 'code' | 'guide';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function ProjectModal({
  project,
  currency,
  isSaved,
  isCompleted,
  initialTab = 'bom',
  onToggleWishlist,
  onToggleCompleted,
  onAddMissingItems,
  onAddProjectKitToCart,
  onClose,
  onNotify,
}: ProjectModalProps) {
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [ownedIds, setOwnedIds] = useState<Record<string, boolean>>({});
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setOwnedIds({});
    setTab(initialTab);
    setCopiedCode(false);
  }, [project?.id, initialTab]);

  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  const firmware = useMemo(
    () => (project ? generateFirmwareBundle(project) : null),
    [project]
  );

  const missingItems = useMemo(
    () => (project ? project.bom.filter((item) => !ownedIds[item.id]) : []),
    [project, ownedIds]
  );

  const remainingInr = useMemo(
    () => missingItems.reduce((s, item) => s + item.qty * item.priceInr, 0),
    [missingItems]
  );
  const remainingUsd = useMemo(
    () => missingItems.reduce((s, item) => s + item.qty * item.priceUsd, 0),
    [missingItems]
  );

  if (!project || !firmware) return null;

  const downloadSketch = () => {
    triggerDownload(firmware.filename, firmware.fullCode, 'text/plain;charset=utf-8');
    onNotify(`Downloaded ${firmware.filename}`, 'emerald');
  };

  const copyFullSketch = async () => {
    try {
      await navigator.clipboard.writeText(firmware.fullCode);
      setCopiedCode(true);
      onNotify(`Copied full ${firmware.filename} code`, 'emerald');
      setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      onNotify('Copy failed — select code manually', 'amber');
    }
  };

  const downloadGuide = (ext: 'md' | 'txt' | 'html') => {
    const slug = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (ext === 'html') {
      const bomHtml = BOM_GROUPS.map((group) => {
        const items = project.bom.filter((i) => i.group === group);
        return `<h3>${escapeHtml(group)}</h3><ul>${items
          .map(
            (i) =>
              `<li>☐ <strong>${i.qty}×</strong> ${escapeHtml(i.name)} (${escapeHtml(i.unit)}) — ₹${i.qty * i.priceInr} / $${(i.qty * i.priceUsd).toFixed(2)}</li>`
          )
          .join('')}</ul>`;
      }).join('');

      const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(project.id)} — ${escapeHtml(project.title)} Manual</title><style>body{font-family:system-ui,-apple-system,sans-serif;max-width:860px;margin:32px auto;padding:0 20px;color:#0f172a;line-height:1.55}h1{border-bottom:2px solid #06b6d4;padding-bottom:8px}h2{margin-top:28px;border-bottom:1px solid #cbd5e1;padding-bottom:4px}pre{background:#0f172a;color:#a7f3d0;padding:16px;border-radius:8px;overflow:auto;font-size:12.5px}ul,ol{padding-left:22px}.meta{color:#475569;font-size:14px}table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:13px}@media print{pre{white-space:pre-wrap;color:#0f172a;background:#f8fafc;border:1px solid #94a3b8}}</style></head><body>
<h1>${escapeHtml(project.id)} — ${escapeHtml(project.title)}</h1>
<p class="meta"><strong>Category:</strong> ${escapeHtml(project.category)} · <strong>Difficulty:</strong> ${escapeHtml(project.difficulty)} · <strong>Board:</strong> ${escapeHtml(project.boardName)} · <strong>Build Time:</strong> ${escapeHtml(project.buildTime)} · <strong>Total Cost:</strong> ₹${project.totalInr} / $${project.totalUsd.toFixed(2)}</p>
<p>${escapeHtml(project.summary)}</p>
<h2>1. Complete 5-Category Bill of Materials</h2>${bomHtml}
<h2>2. Pin-to-Pin Wiring Notes</h2><ul>${project.wiringNotes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul>
<h2>3. Required Libraries &amp; Upload Guide (${escapeHtml(firmware.boardTarget)})</h2>
<p><strong>Baud Rate:</strong> ${escapeHtml(firmware.baudRate)} · <strong>File:</strong> ${escapeHtml(firmware.filename)}</p>
<h3>Required Libraries</h3><ul>${firmware.libraries.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
<h3>Upload Steps</h3><ol>${firmware.uploadSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
<h2>4. Complete Source Code (${escapeHtml(firmware.filename)})</h2><pre><code>${escapeHtml(firmware.fullCode)}</code></pre>
<h2>5. Expected Serial Output</h2><pre><code>${escapeHtml(firmware.expectedOutput)}</code></pre>
<h2>6. Step-by-Step Assembly</h2><ol>${project.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
<h2>7. Troubleshooting</h2><table><thead><tr><th>Symptom</th><th>Fix</th></tr></thead><tbody>${firmware.troubleshooting.map((t) => `<tr><td>${escapeHtml(t.symptom)}</td><td>${escapeHtml(t.fix)}</td></tr>`).join('')}</tbody></table>
</body></html>`;
      triggerDownload(`${project.id.toLowerCase()}-${slug}-manual.html`, html, 'text/html;charset=utf-8');
      onNotify(`Downloaded printable HTML manual for ${project.id}`, 'emerald');
      return;
    }

    const lines: string[] = [];
    if (ext === 'md') {
      lines.push(`# ${project.id} — ${project.title}`);
      lines.push('');
      lines.push(`- **Category:** ${project.category}`);
      lines.push(`- **Difficulty:** ${project.difficulty}`);
      lines.push(`- **Primary Board:** ${project.boardName}`);
      lines.push(`- **Build Time:** ${project.buildTime}`);
      lines.push(`- **Estimated Total:** ${formatMoney(project.totalInr, project.totalUsd, 'INR')} / ${formatMoney(project.totalInr, project.totalUsd, 'USD')}`);
      lines.push('');
      lines.push(`## Overview`);
      lines.push(project.summary);
      lines.push('');
      lines.push(`## 1. Complete 5-Category Bill of Materials`);
      for (const group of BOM_GROUPS) {
        const items = project.bom.filter((i) => i.group === group);
        lines.push(`### ${group}`);
        for (const i of items) {
          lines.push(`- [ ] ${i.qty}× ${i.name} (${i.unit}) — ₹${i.qty * i.priceInr} / $${(i.qty * i.priceUsd).toFixed(2)}`);
        }
        lines.push('');
      }
      lines.push(`## 2. Pin-to-Pin Wiring Notes`);
      project.wiringNotes.forEach((n) => lines.push(`- ${n}`));
      lines.push('');
      lines.push(`## 3. Libraries & Upload Setup`);
      lines.push(`- **Target:** ${firmware.boardTarget}`);
      lines.push(`- **Baud Rate:** ${firmware.baudRate}`);
      lines.push(`- **Source File:** \`${firmware.filename}\``);
      lines.push('');
      lines.push(`### Required Libraries`);
      firmware.libraries.forEach((l) => lines.push(`- ${l}`));
      lines.push('');
      lines.push(`### Upload Steps`);
      firmware.uploadSteps.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
      lines.push('');
      lines.push(`## 4. Complete Ready-to-Flash Source Code (\`${firmware.filename}\`)`);
      lines.push('```' + firmware.language);
      lines.push(firmware.fullCode.trimEnd());
      lines.push('```');
      lines.push('');
      lines.push(`## 5. Expected Serial Monitor Output`);
      lines.push('```text');
      lines.push(firmware.expectedOutput);
      lines.push('```');
      lines.push('');
      lines.push(`## 6. Step-by-Step Build Guide`);
      project.steps.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
      lines.push('');
      lines.push(`## 7. Troubleshooting`);
      firmware.troubleshooting.forEach((t) => lines.push(`- **${t.symptom}:** ${t.fix}`));
    } else {
      lines.push(`${project.id} - ${project.title.toUpperCase()} (COMPLETE MANUAL & CODE)`);
      lines.push(`Category: ${project.category} | Difficulty: ${project.difficulty} | Board: ${project.boardName} | Time: ${project.buildTime}`);
      lines.push(`Total Cost: INR ${project.totalInr} / USD ${project.totalUsd.toFixed(2)}`);
      lines.push('');
      lines.push(project.summary);
      lines.push('');
      lines.push('1. COMPLETE 5-CATEGORY BOM:');
      for (const group of BOM_GROUPS) {
        lines.push(`\n[${group}]`);
        for (const i of project.bom.filter((x) => x.group === group)) {
          lines.push(`  [ ] ${i.qty}x ${i.name} (${i.unit}) - INR ${i.qty * i.priceInr} / USD ${(i.qty * i.priceUsd).toFixed(2)}`);
        }
      }
      lines.push('\n2. WIRING NOTES:');
      project.wiringNotes.forEach((n) => lines.push(`  - ${n}`));
      lines.push(`\n3. LIBRARIES & UPLOAD (${firmware.boardTarget} | Baud: ${firmware.baudRate}):`);
      firmware.libraries.forEach((l) => lines.push(`  * Lib: ${l}`));
      firmware.uploadSteps.forEach((s, i) => lines.push(`  ${i + 1}. ${s}`));
      lines.push(`\n4. COMPLETE SOURCE CODE (${firmware.filename}):`);
      lines.push('----------------------------------------');
      lines.push(firmware.fullCode.trimEnd());
      lines.push('----------------------------------------');
      lines.push('\n5. EXPECTED SERIAL OUTPUT:');
      lines.push(firmware.expectedOutput);
      lines.push('\n6. BUILD STEPS:');
      project.steps.forEach((s, idx) => lines.push(`  ${idx + 1}. ${s}`));
      lines.push('\n7. TROUBLESHOOTING:');
      firmware.troubleshooting.forEach((t) => lines.push(`  - ${t.symptom}: ${t.fix}`));
    }

    triggerDownload(
      `${project.id.toLowerCase()}-${slug}-manual.${ext}`,
      lines.join('\n'),
      ext === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8'
    );
    onNotify(`Downloaded full manual + code (.${ext})`, 'emerald');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-3 sm:p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} build studio`}
      onClick={onClose}
    >
      <div
        className="cad-panel-solid flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sky-400/15 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-mono text-cyan-400">{project.id}</span>
              <span aria-hidden="true">·</span>
              <span>{project.category}</span>
              <span aria-hidden="true">·</span>
              <span>{project.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>{project.boardName}</span>
              <span aria-hidden="true">·</span>
              <span>{project.buildTime}</span>
            </div>
            <h3 className="mt-1 text-xl font-bold text-white">{project.title}</h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleCompleted(project.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors ${
                isCompleted
                  ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200'
                  : 'border-sky-400/20 bg-slate-900 text-slate-200 hover:border-emerald-400/50 hover:text-emerald-200'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isCompleted ? 'Built' : 'Mark Built'}
            </button>
            <button
              type="button"
              onClick={() => onToggleWishlist(project.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors ${
                isSaved
                  ? 'border-rose-500/60 bg-rose-500/20 text-rose-200'
                  : 'border-sky-400/20 bg-slate-900 text-slate-200 hover:border-rose-400/50 hover:text-rose-200'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-rose-400 text-rose-400' : ''}`} />
              {isSaved ? 'Saved' : 'Save Build'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close project modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Project build tabs"
          className="flex flex-wrap items-center gap-1 border-b border-sky-400/15 bg-[#0A111F] px-5 py-2 sm:px-6"
        >
          {[
            {id: 'bom' as TabKey, label: `Complete BOM (${project.bom.length})`},
            {id: '3d' as TabKey, label: '3D Assembly'},
            {id: 'code' as TabKey, label: `Full Code (${firmware.language === 'python' ? '.py' : '.ino'})`},
            {id: 'guide' as TabKey, label: 'Manual & Wiring Guide'},
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                tab === t.id
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.id === '3d' && <Box className="h-3.5 w-3.5" />}
              {t.id === 'code' && <Code2 className="h-3.5 w-3.5" />}
              {t.id === 'guide' && <FileText className="h-3.5 w-3.5" />}
              {t.label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'bom' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-sky-400/15 bg-[#091221] p-4">
                <div>
                  <div className="text-xs text-slate-400">
                    Check off parts &amp; consumables you already own to recalculate remaining cost:
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-4 font-mono">
                    <span className="text-lg font-bold tabular-nums text-emerald-400">
                      Remaining: {formatMoney(remainingInr, remainingUsd, currency)}
                    </span>
                    <span className="text-xs tabular-nums text-slate-400">
                      Full Kit: {formatMoney(project.totalInr, project.totalUsd, currency)}
                    </span>
                    <span className="text-xs text-cyan-300">
                      {missingItems.length} of {project.bom.length} items needed
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onAddProjectKitToCart && (
                    <button
                      type="button"
                      onClick={() => onAddProjectKitToCart(project)}
                      className="inline-flex h-9 items-center gap-2 rounded-md bg-emerald-500 px-3.5 text-xs font-bold text-slate-950 whitespace-nowrap shrink-0 transition-colors hover:bg-emerald-400"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Add Core Kit to Cart
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={missingItems.length === 0}
                    onClick={() => onAddMissingItems(project, missingItems)}
                    className="inline-flex h-9 items-center gap-2 rounded-md bg-cyan-500 px-3.5 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 transition-colors hover:bg-cyan-400 disabled:opacity-40"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    Add Missing to Wishlist
                  </button>
                </div>
              </div>

              <div className="space-y-6">
                {BOM_GROUPS.map((group) => {
                  const items = project.bom.filter((i) => i.group === group);
                  if (items.length === 0) return null;
                  return (
                    <div key={group}>
                      <h4 className="border-b border-sky-400/15 pb-2 text-xs font-bold text-cyan-300">
                        {group}
                      </h4>
                      <div className="divide-y divide-sky-400/10">
                        {items.map((item) => {
                          const owned = !!ownedIds[item.id];
                          return (
                            <label
                              key={item.id}
                              className={`flex cursor-pointer items-center justify-between gap-3 py-2.5 text-sm transition-opacity ${
                                owned ? 'opacity-50 line-through' : 'hover:bg-slate-800/35'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <input
                                  type="checkbox"
                                  checked={owned}
                                  onChange={() =>
                                    setOwnedIds((prev) => ({...prev, [item.id]: !prev[item.id]}))
                                  }
                                  className="h-4 w-4 shrink-0 accent-emerald-500"
                                />
                                <div className="min-w-0">
                                  <div className="truncate font-medium text-slate-100">
                                    {item.qty}× {item.name}
                                    {owned && (
                                      <span className="ml-2 inline-flex items-center gap-0.5 text-[11px] font-normal text-emerald-400 no-underline">
                                        <Check className="h-3 w-3" /> Owned
                                      </span>
                                    )}
                                  </div>
                                  {item.spec && (
                                    <div className="font-mono text-[11px] text-slate-400">
                                      {item.spec}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="shrink-0 font-mono text-xs tabular-nums text-slate-200">
                                {formatMoney(item.qty * item.priceInr, item.qty * item.priceUsd, currency)}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === '3d' && <Project3DViewer key={project.id} project={project} onNotify={onNotify} />}

          {tab === 'code' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-400/15 bg-[#091221] p-4">
                <div>
                  <div className="font-mono text-xs text-cyan-400">
                    {firmware.filename} · {firmware.languageLabel}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-300">
                    Target: {firmware.boardTarget} · Serial Baud: {firmware.baudRate}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={copyFullSketch}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-sky-400/25 bg-slate-900 px-3.5 text-xs font-semibold text-cyan-300 hover:border-cyan-400/50 hover:text-white"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedCode ? 'Copied Sketch' : 'Copy Full Code'}
                  </button>
                  <button
                    type="button"
                    onClick={downloadSketch}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download {firmware.language === 'python' ? '.py' : '.ino'}
                  </button>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-200">Required Libraries</h4>
                <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-xs text-emerald-300">
                  {firmware.libraries.map((lib) => (
                    <li key={lib}>– {lib}</li>
                  ))}
                </ul>
              </div>

              <pre className="overflow-x-auto rounded-lg border border-sky-400/18 bg-[#07101E] p-4 font-mono text-xs leading-relaxed text-emerald-300">
                <code>{firmware.fullCode}</code>
              </pre>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-lg border border-sky-400/15 bg-[#091221] p-4">
                  <h4 className="text-xs font-bold text-white">Upload Checklist</h4>
                  <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                    {firmware.uploadSteps.map((s, i) => (
                      <li key={s}>
                        <span className="mr-1.5 font-mono text-cyan-400">{i + 1}.</span>
                        {s}
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="rounded-lg border border-sky-400/15 bg-[#091221] p-4">
                  <h4 className="text-xs font-bold text-white">Expected Serial Monitor Output</h4>
                  <pre className="mt-2 overflow-x-auto rounded border border-sky-400/12 bg-[#060B14] p-3 font-mono text-[11px] leading-relaxed text-cyan-200">
                    <code>{firmware.expectedOutput}</code>
                  </pre>
                </div>
              </div>
            </div>
          )}

          {tab === 'guide' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-400/15 bg-[#091221] p-4">
                <p className="text-xs text-slate-300 max-w-md">
                  Every manual export includes all 5 BOM groups, wiring notes, libraries, upload
                  steps, complete runnable code ({firmware.filename}), and troubleshooting.
                </p>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => downloadGuide('html')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Printable .html
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadGuide('md')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-sky-400/25 bg-slate-900 px-3.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Manual .md
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadGuide('txt')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-sky-400/25 bg-slate-900 px-3.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Manual .txt
                  </button>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white">1. Pin-to-Pin Wiring Notes</h4>
                <ul className="mt-2.5 space-y-2">
                  {project.wiringNotes.map((note) => (
                    <li
                      key={note}
                      className="rounded-md border border-sky-400/10 bg-[#0A1322] p-3 text-xs leading-relaxed text-slate-300"
                    >
                      {note}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white">2. Step-by-Step Assembly</h4>
                <ol className="mt-2.5 space-y-2.5">
                  {project.steps.map((step, idx) => (
                    <li
                      key={step}
                      className="flex items-start gap-3 text-sm leading-relaxed text-slate-300"
                    >
                      <span className="mt-0.5 shrink-0 font-mono text-xs font-bold text-cyan-400">
                        {idx + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-white">
                    3. Included Complete Firmware ({firmware.filename})
                  </h4>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={copyFullSketch}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-sky-400/20 bg-slate-900 px-3 text-xs font-medium text-cyan-300 hover:border-cyan-400/50 hover:text-white"
                    >
                      {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedCode ? 'Copied' : 'Copy Code'}
                    </button>
                    <button
                      type="button"
                      onClick={downloadSketch}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-sky-400/20 bg-slate-900 px-3 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {firmware.language === 'python' ? '.py' : '.ino'}
                    </button>
                  </div>
                </div>
                <pre className="mt-2.5 max-h-[300px] overflow-auto rounded-md border border-sky-400/15 bg-[#07101E] p-4 font-mono text-xs leading-relaxed text-emerald-300">
                  <code>{firmware.fullCode}</code>
                </pre>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white">4. Troubleshooting Manual</h4>
                <div className="mt-2.5 divide-y divide-sky-400/12 rounded-lg border border-sky-400/15 bg-[#091221]">
                  {firmware.troubleshooting.map((item) => (
                    <div key={item.symptom} className="p-3.5 text-xs">
                      <div className="font-semibold text-amber-300">▲ {item.symptom}</div>
                      <div className="mt-1 leading-relaxed text-slate-300">{item.fix}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
