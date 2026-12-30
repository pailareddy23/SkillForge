import {RefObject, useEffect, useMemo, useState} from 'react';
import {
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  GitCompare,
  Heart,
  Search,
  Shuffle,
  X,
} from 'lucide-react';
import {CATEGORIES, DIFFICULTIES, PROJECTS} from '../data/projects';
import {Currency, Difficulty, Project, ProjectCategory} from '../types';
import {TabKey} from './ProjectModal';
import {escapeCsvCell, formatMoney, triggerDownload} from '../utils/format';

type SortOption = 'default' | 'cost-asc' | 'cost-desc' | 'time-asc' | 'diff-asc';

interface ProjectBuilderProps {
  currency: Currency;
  searchInputRef: RefObject<HTMLInputElement | null>;
  savedProjectIds: string[];
  completedProjectIds: string[];
  onToggleProjectWishlist: (projectId: string) => void;
  onToggleProjectCompleted: (projectId: string) => void;
  compareProjectIds: string[];
  onToggleCompareProject: (projectId: string) => void;
  onOpenProjectCompare: () => void;
  onClearCompareProjects: () => void;
  onOpenProject: (project: Project, initialTab?: TabKey) => void;
  onNotify: (text: string, tone?: 'cyan' | 'emerald' | 'amber' | 'rose') => void;
}

const PAGE_SIZE = 12;

function parseHours(buildTime: string): number {
  const m = buildTime.match(/[\d.]+/);
  return m ? parseFloat(m[0]) : 99;
}

const DIFF_RANK: Record<Difficulty, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

export function ProjectBuilder({
  currency,
  searchInputRef,
  savedProjectIds,
  completedProjectIds,
  onToggleProjectWishlist,
  onToggleProjectCompleted,
  compareProjectIds,
  onToggleCompareProject,
  onOpenProjectCompare,
  onClearCompareProjects,
  onOpenProject,
  onNotify,
}: ProjectBuilderProps) {
  const [rawQuery, setRawQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [category, setCategory] = useState<'All' | ProjectCategory>('All');
  const [difficulty, setDifficulty] = useState<'All' | Difficulty>('All');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [showBuiltOnly, setShowBuiltOnly] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedQuery(rawQuery.trim().toLowerCase());
      setPage(1);
    }, 150);
    return () => window.clearTimeout(t);
  }, [rawQuery]);

  const filtered = useMemo(() => {
    const base = PROJECTS.filter((p) => {
      if (showBuiltOnly && !completedProjectIds.includes(p.id)) return false;
      if (category !== 'All' && p.category !== category) return false;
      if (difficulty !== 'All' && p.difficulty !== difficulty) return false;
      if (!debouncedQuery) return true;
      const haystack = `${p.id} ${p.title} ${p.category} ${p.difficulty} ${p.boardName} ${p.sensorLabel} ${p.actuatorLabel} ${p.summary}`.toLowerCase();
      return haystack.includes(debouncedQuery);
    });
    if (sortBy === 'cost-asc') return [...base].sort((a, b) => a.totalInr - b.totalInr);
    if (sortBy === 'cost-desc') return [...base].sort((a, b) => b.totalInr - a.totalInr);
    if (sortBy === 'time-asc') return [...base].sort((a, b) => parseHours(a.buildTime) - parseHours(b.buildTime));
    if (sortBy === 'diff-asc') return [...base].sort((a, b) => DIFF_RANK[a.difficulty] - DIFF_RANK[b.difficulty]);
    return base;
  }, [category, completedProjectIds, difficulty, debouncedQuery, showBuiltOnly, sortBy]);

  const handlePickRandom = () => {
    const pool = filtered.length > 0 ? filtered : PROJECTS;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    onOpenProject(pick);
    onNotify(`Picked random build: ${pick.title}`, 'cyan');
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      onNotify('No filtered projects to export', 'amber');
      return;
    }
    const header = [
      'ID',
      'Title',
      'Category',
      'Difficulty',
      'Primary Board',
      'Build Time',
      'Key Sensor',
      'Actuator/Output',
      'Total INR',
      'Total USD',
      'BOM Item Count',
    ];
    const rows = filtered.map((p) => [
      p.id,
      p.title,
      p.category,
      p.difficulty,
      p.boardName,
      p.buildTime,
      p.sensorLabel,
      p.actuatorLabel,
      p.totalInr,
      p.totalUsd.toFixed(2),
      p.bom.length,
    ]);
    const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n');
    triggerDownload(`skillforge-projects-${filtered.length}.csv`, csv, 'text/csv;charset=utf-8');
    onNotify(`Exported ${filtered.length} projects to CSV`, 'emerald');
  };

  return (
    <section
      id="projects"
      className="section-perf py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-cyan-400">
              Complete BOM Catalog
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              {PROJECTS.length}-Project Hardware Builder &amp; 3D Studio
            </h2>
            <p className="mt-2 text-sm text-slate-400 sm:text-base">
              Every build prices out all 5 BOM groups — chips, passives, jumpers &amp; breadboard,
              power/mechanical hardware, and workshop consumables (glue sticks, foam tape, zip ties,
              heat-shrink, base sheets).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setShowBuiltOnly((v) => !v);
                setPage(1);
              }}
              aria-pressed={showBuiltOnly}
              className={`inline-flex h-10 items-center gap-2 rounded-md border px-3.5 font-mono text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                showBuiltOnly
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-emerald-500/30 bg-[#0F172A] text-emerald-400 hover:border-emerald-400/60'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {completedProjectIds.length}/{PROJECTS.length} Built
            </button>
            <button
              type="button"
              onClick={handlePickRandom}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-3.5 text-xs font-semibold text-emerald-300 whitespace-nowrap shrink-0 transition-colors hover:bg-emerald-500/20 hover:text-white"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Random Build
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-sky-400/25 bg-[#0F172A] px-4 text-xs font-semibold text-cyan-300 whitespace-nowrap shrink-0 transition-colors hover:border-cyan-400/60 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV ({filtered.length})
            </button>
          </div>
        </div>

        {/* Multi-filter bar */}
        <div className="mt-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[240px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={rawQuery}
                onChange={(e) => setRawQuery(e.target.value)}
                placeholder={`Search ${PROJECTS.length} projects, drones, meters, ESP32… (press /)`}
                aria-label={`Search ${PROJECTS.length} hardware projects`}
                className="h-10 w-full rounded-md border border-sky-400/20 bg-[#0F172A] pl-9 pr-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              {rawQuery && (
                <button
                  type="button"
                  onClick={() => setRawQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-white"
                  aria-label="Clear project search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as SortOption);
                  setPage(1);
                }}
                aria-label="Sort projects"
                className="h-10 rounded-md border border-sky-400/20 bg-[#0F172A] px-3 text-xs font-medium text-slate-200 focus:border-cyan-400 focus:outline-none"
              >
                <option value="default">Sort: Featured</option>
                <option value="cost-asc">Cost: Low → High</option>
                <option value="cost-desc">Cost: High → Low</option>
                <option value="time-asc">Build Time: Fastest</option>
                <option value="diff-asc">Difficulty: Easiest</option>
              </select>

              <div className="flex flex-wrap items-center gap-1 rounded-md border border-sky-400/15 bg-[#0F172A] p-1">
                {(['All', ...DIFFICULTIES] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setDifficulty(d);
                      setPage(1);
                    }}
                    className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      difficulty === d
                        ? 'bg-cyan-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {d === 'All' ? 'All Levels' : d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Category filter bar */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setPage(1);
              }}
              className={`h-9 rounded-md border px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                category === 'All'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-sky-400/15 bg-[#0F172A] text-slate-300 hover:border-cyan-400/40 hover:text-white'
              }`}
            >
              All ({PROJECTS.length})
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`h-9 rounded-md border px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  category === cat
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-sky-400/15 bg-[#0F172A] text-slate-300 hover:border-cyan-400/40 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Active compare bar */}
        {compareProjectIds.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-4 py-3">
            <span className="text-xs font-medium text-cyan-100">
              {compareProjectIds.length} of 3 projects selected for side-by-side comparison.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenProjectCompare}
                className="inline-flex h-8 items-center gap-1.5 rounded bg-cyan-500 px-3 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 hover:bg-cyan-400"
              >
                <GitCompare className="h-3.5 w-3.5" />
                Compare Selected
              </button>
              <button
                type="button"
                onClick={onClearCompareProjects}
                className="h-8 rounded px-2.5 text-xs text-slate-300 hover:text-white"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* 12-card paginated grid */}
        {pageItems.length > 0 ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {pageItems.map((proj) => {
              const saved = savedProjectIds.includes(proj.id);
              const compared = compareProjectIds.includes(proj.id);
              return (
                <article
                  key={proj.id}
                  className="cad-panel-solid flex flex-col rounded-lg p-5 transition-colors hover:border-cyan-400/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 text-[11px] text-slate-400">
                      <span className="font-mono text-cyan-400">{proj.id}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{proj.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span
                        className={
                          proj.difficulty === 'Beginner'
                            ? 'text-emerald-400'
                            : proj.difficulty === 'Intermediate'
                            ? 'text-amber-300'
                            : 'text-rose-300'
                        }
                      >
                        {proj.difficulty}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleProjectCompleted(proj.id)}
                        aria-label={
                          completedProjectIds.includes(proj.id)
                            ? `Unmark ${proj.title} as built`
                            : `Mark ${proj.title} as built`
                        }
                        title={completedProjectIds.includes(proj.id) ? 'Built' : 'Mark as built'}
                        className={`rounded p-1 transition-colors ${
                          completedProjectIds.includes(proj.id)
                            ? 'text-emerald-400 hover:bg-emerald-500/15'
                            : 'text-slate-500 hover:bg-emerald-500/10 hover:text-emerald-300'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleProjectWishlist(proj.id)}
                        aria-label={
                          saved
                            ? `Remove ${proj.title} from wishlist`
                            : `Save ${proj.title} to wishlist`
                        }
                        aria-pressed={saved}
                        className="rounded p-1 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Heart
                          className={`h-4 w-4 ${saved ? 'fill-rose-500 text-rose-500' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenProject(proj)}
                    className="mt-2 text-left text-base font-bold leading-snug text-white transition-colors hover:text-cyan-300"
                  >
                    {proj.title}
                  </button>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400">
                    {proj.summary}
                  </p>

                  <div className="mb-4 mt-3.5 text-xs text-slate-300">
                    <span className="font-mono text-cyan-300">{proj.boardName}</span>
                    <span className="text-slate-500"> · </span>
                    <span>{proj.buildTime}</span>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-sky-400/12 pt-3.5">
                    <div>
                      <div className="font-mono text-base font-bold tabular-nums text-white">
                        {formatMoney(proj.totalInr, proj.totalUsd, currency)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {proj.bom.length} parts &amp; consumables
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-sky-400/15 px-2 py-1.5 text-[11px] text-slate-300 hover:border-cyan-400/40">
                        <input
                          type="checkbox"
                          checked={compared}
                          onChange={() => onToggleCompareProject(proj.id)}
                          className="h-3.5 w-3.5 accent-cyan-500"
                        />
                        <span className="hidden sm:inline">Compare</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj, '3d')}
                        title="Open interactive 3D hardware model"
                        aria-label={`Open 3D model for ${proj.title}`}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/12 px-2.5 text-xs font-semibold text-emerald-300 whitespace-nowrap shrink-0 transition-colors hover:bg-emerald-500 hover:text-slate-950"
                      >
                        <Box className="h-3.5 w-3.5" />
                        <span>3D</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj, 'bom')}
                        className="h-8 rounded-md bg-cyan-500/15 px-3 text-xs font-semibold text-cyan-300 whitespace-nowrap shrink-0 transition-colors hover:bg-cyan-500 hover:text-slate-950"
                      >
                        Open
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="cad-panel-solid mt-6 rounded-lg p-12 text-center">
            <p className="text-base font-semibold text-white">No projects match those filters</p>
            <p className="mt-1 text-sm text-slate-400">
              Try clearing your search keyword or switching back to All Categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setRawQuery('');
                setCategory('All');
                setDifficulty('All');
                setPage(1);
              }}
              className="mt-4 h-9 rounded-md bg-cyan-500 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-sky-400/12 pt-5">
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} builds
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-9 items-center gap-1 rounded-md border border-sky-400/20 bg-[#0F172A] px-3 text-xs font-medium text-slate-200 disabled:cursor-not-allowed disabled:opacity-40 hover:border-cyan-400/50"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              {Array.from({length: totalPages}, (_, idx) => idx + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={`h-9 w-9 rounded-md font-mono text-xs font-semibold tabular-nums transition-colors ${
                    n === safePage
                      ? 'bg-cyan-500 text-slate-950'
                      : 'border border-sky-400/15 bg-[#0F172A] text-slate-300 hover:border-cyan-400/40 hover:text-white'
                  }`}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-9 items-center gap-1 rounded-md border border-sky-400/20 bg-[#0F172A] px-3 text-xs font-medium text-slate-200 disabled:cursor-not-allowed disabled:opacity-40 hover:border-cyan-400/50"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
