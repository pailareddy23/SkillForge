import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Cpu,
  Heart,
  Layers,
  Search,
  Shuffle,
  Wrench,
  X,
} from 'lucide-react';
import {BOARDS} from '../data/boards';
import {PROJECTS} from '../data/projects';
import {BoardProfile, Currency, Project} from '../types';
import {formatMoney} from '../utils/format';

interface CommandPaletteProps {
  open: boolean;
  currency: Currency;
  onClose: () => void;
  onSelectProject: (project: Project) => void;
  onSelectBoard: (board: BoardProfile) => void;
  onJumpSection: (sectionId: string) => void;
  onToggleCurrency: () => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onPickRandomProject: () => void;
}

type CommandItem = {
  id: string;
  kind: 'section' | 'action' | 'board' | 'project';
  title: string;
  subtitle: string;
  meta?: string;
  keywords: string;
  run: () => void;
};

const SECTION_LINKS: {id: string; title: string; subtitle: string}[] = [
  {id: 'silicon', title: 'Silicon Fundamentals', subtitle: 'Wafers, MOSFETs, logic gates & SoCs'},
  {id: 'pipeline', title: 'RTL-to-GDSII Pipeline', subtitle: 'Architecture, Verilog, verification & EUV fab'},
  {id: 'logic-lab', title: 'Logic Gate & Analyzer Lab', subtitle: 'Gates, adders, truth table & live waveform'},
  {id: 'register-lab', title: '8-Bit Register & Bitwise Lab', subtitle: 'Toggle GPIO bits, hex/int8/ASCII & bitmasks'},
  {id: 'boards', title: 'MCU Pinout Finder', subtitle: `Compare ${BOARDS.length} boards & level-shifter warnings`},
  {id: 'tools', title: 'Bench Calculators & I2C Checker', subtitle: 'Resistor, LED, divider, battery, PWM, trace & I2C'},
  {id: 'wiring-studio', title: 'Wiring & Voltage Safety Studio', subtitle: 'Interactive hookup diagrams, 5V↔3.3V checks & cart bundles'},
  {id: 'manual', title: 'Code & Upload Manual', subtitle: 'Diagnostic sketches, baud rates & upload guides'},
  {id: 'quiz', title: 'Hardware Mastery Quiz', subtitle: '8-question engineering self-check'},
  {id: 'projects', title: `${PROJECTS.length} Hardware Projects`, subtitle: 'Full BOMs, finished 3D models & .ino/.py code'},
  {id: 'inventory', title: 'My Parts Inventory Matcher', subtitle: 'Check what you own & see ready-to-build projects'},
  {id: 'notebook', title: 'Build Notebook & Safety Checklist', subtitle: 'Track stages, bench notes, rail voltages & export .md'},
  {id: 'shop', title: 'Hardware Parts Shop', subtitle: 'Buy Arduino & dev boards, MCUs, wires, resistors & tools'},
  {id: 'feedback', title: 'Studio Feedback Box', subtitle: 'Save, copy, or export suggestions'},
];

export function CommandPalette({
  open,
  currency,
  onClose,
  onSelectProject,
  onSelectBoard,
  onJumpSection,
  onToggleCurrency,
  onOpenWishlist,
  onOpenCart,
  onPickRandomProject,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIdx(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const allItems = useMemo<CommandItem[]>(() => {
    const actions: CommandItem[] = [
      {
        id: 'act-random',
        kind: 'action',
        title: 'Open Random Hardware Project',
        subtitle: `Pick a surprise build from all ${PROJECTS.length} projects`,
        keywords: 'random surprise pick build project',
        run: onPickRandomProject,
      },
      {
        id: 'act-cart',
        kind: 'action',
        title: 'Open Shopping Cart',
        subtitle: 'Review added MCUs, wires, resistors & checkout estimate',
        keywords: 'cart shop buy checkout order boards resistors wires',
        run: onOpenCart,
      },
      {
        id: 'act-wishlist',
        kind: 'action',
        title: 'Open Wishlist & Shopping List',
        subtitle: 'View saved projects, boards, and merged BOM',
        keywords: 'wishlist shopping list cart bom export csv',
        run: onOpenWishlist,
      },
      {
        id: 'act-currency',
        kind: 'action',
        title: `Switch Currency to ${currency === 'INR' ? '$ USD' : '₹ INR'}`,
        subtitle: 'Update all board and project BOM prices',
        keywords: 'currency inr usd rupees dollars price',
        run: onToggleCurrency,
      },
    ];

    const sections: CommandItem[] = SECTION_LINKS.map((s) => ({
      id: `sec-${s.id}`,
      kind: 'section',
      title: s.title,
      subtitle: s.subtitle,
      keywords: `${s.id} ${s.title} ${s.subtitle}`,
      run: () => onJumpSection(s.id),
    }));

    const boards: CommandItem[] = BOARDS.map((b) => ({
      id: `brd-${b.id}`,
      kind: 'board',
      title: b.name,
      subtitle: `${b.mcu} · ${b.operatingVoltage} · ${b.connectivity}`,
      meta: formatMoney(b.priceInr, b.priceUsd, currency),
      keywords: `${b.id} ${b.name} ${b.shortName} ${b.mcu} ${b.architecture} ${b.operatingVoltage} ${b.connectivity}`,
      run: () => onSelectBoard(b),
    }));

    const projects: CommandItem[] = PROJECTS.map((p) => ({
      id: `prj-${p.id}`,
      kind: 'project',
      title: p.title,
      subtitle: `${p.id} · ${p.boardName} · ${p.category}`,
      meta: formatMoney(p.totalInr, p.totalUsd, currency),
      keywords: `${p.id} ${p.title} ${p.category} ${p.difficulty} ${p.boardName} ${p.sensorLabel} ${p.actuatorLabel}`,
      run: () => onSelectProject(p),
    }));

    return [...actions, ...sections, ...boards, ...projects];
  }, [
    currency,
    onJumpSection,
    onOpenCart,
    onOpenWishlist,
    onPickRandomProject,
    onSelectBoard,
    onSelectProject,
    onToggleCurrency,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Curated default view: actions + sections + top popular boards
      return [
        ...allItems.filter((i) => i.kind === 'action'),
        ...allItems.filter((i) => i.kind === 'section').slice(0, 6),
        ...allItems.filter((i) => i.kind === 'board').slice(0, 5),
      ];
    }
    const tokens = q.split(/\s+/);
    const hits = allItems.filter((item) => {
      const hay = item.keywords.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
    return hits.slice(0, 32);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter') {
        const target = filtered[activeIdx];
        if (target) {
          e.preventDefault();
          onClose();
          target.run();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIdx, filtered, onClose, open]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector(`[data-idx="${activeIdx}"]`);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({block: 'nearest'});
    }
  }, [activeIdx, open]);

  if (!open) return null;

  const renderIcon = (item: CommandItem) => {
    if (item.id === 'act-random') return <Shuffle className="h-4 w-4 text-emerald-400" />;
    if (item.id === 'act-wishlist') return <Heart className="h-4 w-4 text-rose-400" />;
    if (item.kind === 'action') return <Wrench className="h-4 w-4 text-amber-300" />;
    if (item.kind === 'board') return <Cpu className="h-4 w-4 text-cyan-400" />;
    if (item.kind === 'project') return <Layers className="h-4 w-4 text-emerald-400" />;
    return <ArrowRight className="h-4 w-4 text-slate-400" />;
  };

  const kindLabel: Record<CommandItem['kind'], string> = {
    action: 'Action',
    section: 'Jump',
    board: 'MCU',
    project: 'Project',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#03060D]/80 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-sky-400/25 bg-[#0A1322] shadow-2xl shadow-cyan-950/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-sky-400/15 px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-cyan-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${PROJECTS.length} projects, ${BOARDS.length} MCUs, tools, or actions…`}
            className="h-7 flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <kbd className="hidden rounded border border-sky-400/20 bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div ref={listRef} className="max-h-[56vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No matches for <span className="font-mono text-slate-200">&ldquo;{query}&rdquo;</span>
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  data-idx={idx}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    onClose();
                    item.run();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    active ? 'bg-cyan-500/15 text-white' : 'text-slate-300 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="shrink-0">{renderIcon(item)}</span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-white">
                        {item.title}
                      </div>
                      <div className="truncate text-[11px] text-slate-400">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    {item.meta && (
                      <span className="font-mono text-[11px] text-cyan-300 tabular-nums">
                        {item.meta}
                      </span>
                    )}
                    <span className="rounded border border-sky-400/15 bg-slate-950/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                      {kindLabel[item.kind]}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-sky-400/12 bg-[#070E1A] px-4 py-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="rounded border border-slate-700 px-1 font-mono text-[10px] text-slate-300">↑↓</kbd> Navigate
            </span>
            <span>
              <kbd className="rounded border border-slate-700 px-1 font-mono text-[10px] text-slate-300">↵</kbd> Select
            </span>
          </div>
          <span className="font-mono tabular-nums text-slate-400">
            {filtered.length} shown
          </span>
        </div>
      </div>
    </div>
  );
}
