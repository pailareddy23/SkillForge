import {useEffect, useMemo, useState} from 'react';
import {
  Box,
  CheckSquare,
  ClipboardList,
  Download,
  ExternalLink,
  Plus,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import {PROJECT_MAP, PROJECTS} from '../data/projects';
import {Project} from '../types';
import type {TabKey} from './ProjectModal';

type BuildStage = 'Planned' | 'Ordered' | 'Wiring' | 'Testing' | 'Built';

interface SafetyChecks {
  continuity: boolean;
  polarity: boolean;
  logicLevel: boolean;
  commonGnd: boolean;
}

interface NotebookEntry {
  projectId: string;
  stage: BuildStage;
  firmwareVer: string;
  railVoltage: string;
  notes: string;
  safety: SafetyChecks;
  updatedAt: string;
}

interface BuildNotebookProps {
  onOpenProject: (project: Project, tab?: TabKey) => void;
  onNotify: (message: string, tone?: 'cyan' | 'emerald' | 'amber') => void;
}

const NOTEBOOK_KEY = 'skillforge_notebook_v1';

const STAGES: BuildStage[] = ['Planned', 'Ordered', 'Wiring', 'Testing', 'Built'];

const SAFETY_ITEMS: Array<{key: keyof SafetyChecks; label: string}> = [
  {key: 'continuity', label: 'No VCC–GND short'},
  {key: 'polarity', label: 'Polarity verified'},
  {key: 'logicLevel', label: '3.3V / 5V logic safe'},
  {key: 'commonGnd', label: 'Common GND tied'},
];

const DEFAULT_SAFETY: SafetyChecks = {
  continuity: false,
  polarity: false,
  logicLevel: false,
  commonGnd: false,
};

function stageAccent(stage: BuildStage): string {
  switch (stage) {
    case 'Built':
      return 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300';
    case 'Testing':
      return 'border-cyan-400/40 bg-cyan-500/15 text-cyan-300';
    case 'Wiring':
      return 'border-amber-400/40 bg-amber-500/15 text-amber-300';
    case 'Ordered':
      return 'border-sky-400/40 bg-sky-500/15 text-sky-300';
    default:
      return 'border-slate-600/60 bg-slate-800/70 text-slate-300';
  }
}

function loadEntries(): NotebookEntry[] {
  try {
    const raw = window.localStorage.getItem(NOTEBOOK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((e) => e && typeof e.projectId === 'string' && PROJECT_MAP[e.projectId]);
  } catch {
    return [];
  }
}

export function BuildNotebook({onOpenProject, onNotify}: BuildNotebookProps) {
  const [entries, setEntries] = useState<NotebookEntry[]>(() => loadEntries());
  const [stageFilter, setStageFilter] = useState<BuildStage | 'All'>('All');
  const [pickId, setPickId] = useState<string>(PROJECTS[0]?.id ?? 'R01');

  useEffect(() => {
    try {
      window.localStorage.setItem(NOTEBOOK_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors
    }
  }, [entries]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {All: entries.length};
    for (const s of STAGES) map[s] = 0;
    for (const e of entries) map[e.stage] = (map[e.stage] || 0) + 1;
    return map;
  }, [entries]);

  const visibleEntries = useMemo(() => {
    if (stageFilter === 'All') return entries;
    return entries.filter((e) => e.stage === stageFilter);
  }, [entries, stageFilter]);

  const untrackedProjects = useMemo(() => {
    const tracked = new Set(entries.map((e) => e.projectId));
    return PROJECTS.filter((p) => !tracked.has(p.id));
  }, [entries]);

  const addEntry = () => {
    const proj = PROJECT_MAP[pickId];
    if (!proj) return;
    if (entries.some((e) => e.projectId === pickId)) {
      onNotify(`${proj.id} is already in your build notebook`, 'amber');
      return;
    }
    const next: NotebookEntry = {
      projectId: proj.id,
      stage: 'Planned',
      firmwareVer: 'v0.1',
      railVoltage: proj.powerLabel.split(' ')[0] || '5V',
      notes: '',
      safety: {...DEFAULT_SAFETY},
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setEntries((prev) => [next, ...prev]);
    setStageFilter('All');
    const remaining = untrackedProjects.find((p) => p.id !== pickId);
    if (remaining) setPickId(remaining.id);
    onNotify(`Added ${proj.id} · ${proj.title} to Build Notebook`, 'emerald');
  };

  const updateEntry = (projectId: string, patch: Partial<NotebookEntry>) => {
    setEntries((prev) =>
      prev.map((e) =>
        e.projectId === projectId
          ? {...e, ...patch, updatedAt: new Date().toISOString().slice(0, 10)}
          : e
      )
    );
  };

  const toggleSafety = (projectId: string, key: keyof SafetyChecks) => {
    setEntries((prev) =>
      prev.map((e) =>
        e.projectId === projectId
          ? {
              ...e,
              safety: {...e.safety, [key]: !e.safety[key]},
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : e
      )
    );
  };

  const removeEntry = (projectId: string) => {
    setEntries((prev) => prev.filter((e) => e.projectId !== projectId));
    onNotify(`Removed ${projectId} from Build Notebook`, 'cyan');
  };

  const exportMarkdown = () => {
    if (entries.length === 0) {
      onNotify('Add a build first before exporting your notebook', 'amber');
      return;
    }
    const lines: string[] = [
      '# SkillForge Build Notebook',
      '',
      `Exported: ${new Date().toISOString().slice(0, 10)}`,
      '',
    ];
    for (const e of entries) {
      const p = PROJECT_MAP[e.projectId];
      if (!p) continue;
      const checksDone = SAFETY_ITEMS.filter((s) => e.safety[s.key]).length;
      lines.push(`## ${p.id} — ${p.title} (${e.stage})`);
      lines.push(`- **Board**: ${p.boardName} | **Firmware**: ${e.firmwareVer || '-'} | **Rail**: ${e.railVoltage || '-'}`);
      lines.push(`- **Pre-Power Safety**: ${checksDone}/4 checks passed`);
      for (const s of SAFETY_ITEMS) {
        lines.push(`  - [${e.safety[s.key] ? 'x' : ' '}] ${s.label}`);
      }
      if (e.notes.trim()) {
        lines.push(`- **Bench Notes**: ${e.notes.trim().replace(/\n/g, ' ')}`);
      }
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], {type: 'text/markdown;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'skillforge-build-notebook.md';
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${entries.length} build logs as Markdown`, 'emerald');
  };

  return (
    <section
      id="notebook"
      className="scroll-mt-20 border-t border-sky-400/12 bg-[#060C17] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-400">
              <ClipboardList className="h-3.5 w-3.5" />
              <span>Workbench Tracker</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-100 sm:text-3xl">
              Build Notebook &amp; Safety Checklist
            </h2>
            <p className="mt-2 text-sm text-slate-400 sm:text-base">
              Track builds from parts ordered to final power-on across all {PROJECTS.length}{' '}
              projects. Record pin swaps, firmware versions, rail voltages, and pre-power safety
              checks right in your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={pickId}
              onChange={(e) => setPickId(e.target.value)}
              aria-label="Select project to track"
              className="h-9 max-w-[260px] rounded-md border border-slate-700 bg-[#0A1322] px-3 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              {(untrackedProjects.length > 0 ? untrackedProjects : PROJECTS).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} · {p.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addEntry}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-cyan-500 px-3.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400"
            >
              <Plus className="h-3.5 w-3.5" />
              Track Build
            </button>
            <button
              type="button"
              onClick={exportMarkdown}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-700 bg-[#0A1322] px-3 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Export .md
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-800 pb-4">
          {(['All', ...STAGES] as const).map((s) => {
            const active = stageFilter === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStageFilter(s)}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-[#0A1322] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span>{s}</span>
                <span className="font-mono text-[11px] tabular-nums opacity-80">
                  {counts[s] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {visibleEntries.length === 0 ? (
          <div className="mt-8 rounded-lg border border-dashed border-slate-800 bg-[#09111E] px-6 py-12 text-center">
            <ShieldCheck className="mx-auto h-7 w-7 text-cyan-400/70" />
            <p className="mt-3 text-sm font-medium text-slate-200">
              {entries.length === 0
                ? 'Your bench notebook is empty'
                : `No builds in the "${stageFilter}" stage`}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Pick any of the {PROJECTS.length} builds above and click{' '}
              <span className="text-cyan-300">Track Build</span> to start logging wiring notes and
              pre-power checks.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            {visibleEntries.map((entry) => {
              const proj = PROJECT_MAP[entry.projectId];
              if (!proj) return null;
              const passed = SAFETY_ITEMS.filter((s) => entry.safety[s.key]).length;
              return (
                <article
                  key={entry.projectId}
                  className="flex flex-col rounded-lg border border-slate-800 bg-[#0A1322] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums text-slate-400">
                        <span className="text-cyan-400">{proj.id}</span>
                        <span>·</span>
                        <span>{proj.boardName}</span>
                        <span>·</span>
                        <span>Updated {entry.updatedAt}</span>
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-slate-100">{proj.title}</h3>
                    </div>

                    <select
                      value={entry.stage}
                      onChange={(e) =>
                        updateEntry(entry.projectId, {stage: e.target.value as BuildStage})
                      }
                      aria-label={`Build stage for ${proj.title}`}
                      className={`h-8 rounded-md border px-2.5 text-xs font-medium focus:outline-none ${stageAccent(entry.stage)}`}
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st} className="bg-[#0A1322] text-slate-200">
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className="block text-[11px] text-slate-400">
                      <span className="uppercase tracking-[0.12em]">Firmware Tag</span>
                      <input
                        type="text"
                        value={entry.firmwareVer}
                        onChange={(e) =>
                          updateEntry(entry.projectId, {firmwareVer: e.target.value})
                        }
                        placeholder="v1.0"
                        className="mt-1 h-8 w-full rounded-md border border-slate-700/80 bg-[#060C17] px-2.5 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                      />
                    </label>
                    <label className="block text-[11px] text-slate-400">
                      <span className="uppercase tracking-[0.12em]">Measured Rail</span>
                      <input
                        type="text"
                        value={entry.railVoltage}
                        onChange={(e) =>
                          updateEntry(entry.projectId, {railVoltage: e.target.value})
                        }
                        placeholder="5.02V / 3.31V"
                        className="mt-1 h-8 w-full rounded-md border border-slate-700/80 bg-[#060C17] px-2.5 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                      />
                    </label>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium uppercase tracking-[0.12em] text-slate-400">
                        Pre-Power Safety Checks
                      </span>
                      <span
                        className={`font-mono tabular-nums ${passed === 4 ? 'text-emerald-300' : 'text-amber-300'}`}
                      >
                        {passed}/4 passed
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {SAFETY_ITEMS.map((item) => {
                        const checked = entry.safety[item.key];
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => toggleSafety(entry.projectId, item.key)}
                            className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors ${
                              checked
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                                : 'border-slate-800 bg-[#060C17] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                            }`}
                          >
                            {checked ? (
                              <CheckSquare className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            ) : (
                              <Square className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                            )}
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="mt-4 block text-[11px] text-slate-400">
                    <span className="uppercase tracking-[0.12em]">Bench Notes &amp; Pin Swaps</span>
                    <textarea
                      rows={2}
                      value={entry.notes}
                      onChange={(e) => updateEntry(entry.projectId, {notes: e.target.value})}
                      placeholder="Log sensor I2C address, PID gains, calibration offset, or swapped GPIOs..."
                      className="mt-1 w-full rounded-md border border-slate-700/80 bg-[#060C17] p-2.5 text-xs leading-relaxed text-slate-200 focus:border-cyan-400 focus:outline-none"
                    />
                  </label>

                  <div className="mt-auto pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj, 'bom')}
                        className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-700 bg-[#060C17] px-2.5 text-xs text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-white"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Spec
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj, '3d')}
                        className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border border-cyan-500/40 bg-cyan-500/10 px-2.5 text-xs font-medium text-cyan-300 transition-colors hover:bg-cyan-500/20"
                      >
                        <Box className="h-3.5 w-3.5" />
                        3D
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeEntry(entry.projectId)}
                      className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-md px-2 text-xs text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
