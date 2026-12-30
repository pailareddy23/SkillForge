import {useEffect, useMemo, useState} from 'react';
import {Download, Trash2, X} from 'lucide-react';
import {BOARD_MAP} from '../data/boards';
import {BOM_GROUPS, PROJECT_MAP} from '../data/projects';
import {BomGroup, Currency, Project, WishlistState} from '../types';
import {escapeCsvCell, formatMoney, normalizePartKey, triggerDownload} from '../utils/format';

interface WishlistDrawerProps {
  open: boolean;
  currency: Currency;
  wishlist: WishlistState;
  onClose: () => void;
  onRemoveProject: (id: string) => void;
  onRemoveBoard: (id: string) => void;
  onClearCustomItems: () => void;
  onToggleBought: (key: string) => void;
  onClearBought: () => void;
  onOpenProject: (project: Project) => void;
  onNotify: (text: string, tone?: 'cyan' | 'emerald' | 'amber' | 'rose') => void;
}

interface MergedItem {
  key: string;
  name: string;
  group: BomGroup;
  qty: number;
  unit: string;
  priceInr: number;
  priceUsd: number;
  sources: string[];
}

export function WishlistDrawer({
  open,
  currency,
  wishlist,
  onClose,
  onRemoveProject,
  onRemoveBoard,
  onClearCustomItems,
  onToggleBought,
  onClearBought,
  onOpenProject,
  onNotify,
}: WishlistDrawerProps) {
  const [tab, setTab] = useState<'list' | 'projects' | 'boards'>('list');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const savedProjects = useMemo(
    () => wishlist.projectIds.map((id) => PROJECT_MAP[id]).filter(Boolean),
    [wishlist.projectIds]
  );

  const savedBoards = useMemo(
    () => wishlist.boardIds.map((id) => BOARD_MAP[id]).filter(Boolean),
    [wishlist.boardIds]
  );

  const mergedList = useMemo(() => {
    const map = new Map<string, MergedItem>();

    const addPart = (
      name: string,
      group: BomGroup,
      qty: number,
      unit: string,
      priceInr: number,
      priceUsd: number,
      source: string
    ) => {
      const key = normalizePartKey(name);
      const existing = map.get(key);
      if (existing) {
        existing.qty += qty;
        if (!existing.sources.includes(source)) {
          existing.sources.push(source);
        }
      } else {
        map.set(key, {
          key,
          name,
          group,
          qty,
          unit,
          priceInr,
          priceUsd,
          sources: [source],
        });
      }
    };

    for (const proj of savedProjects) {
      for (const item of proj.bom) {
        addPart(
          item.name,
          item.group,
          item.qty,
          item.unit,
          item.priceInr,
          item.priceUsd,
          proj.id
        );
      }
    }

    for (const custom of wishlist.customItems) {
      addPart(
        custom.name,
        custom.group,
        custom.qty,
        custom.unit,
        custom.priceInr,
        custom.priceUsd,
        custom.sourceTitle
      );
    }

    for (const board of savedBoards) {
      addPart(
        board.name,
        'Chips & Modules',
        1,
        'pcs',
        board.priceInr,
        board.priceUsd,
        'Board'
      );
    }

    return Array.from(map.values());
  }, [savedProjects, savedBoards, wishlist.customItems]);

  const totals = useMemo(() => {
    let totalInr = 0;
    let totalUsd = 0;
    let remInr = 0;
    let remUsd = 0;
    for (const item of mergedList) {
      const lineInr = item.qty * item.priceInr;
      const lineUsd = item.qty * item.priceUsd;
      totalInr += lineInr;
      totalUsd += lineUsd;
      if (!wishlist.boughtKeys.includes(item.key)) {
        remInr += lineInr;
        remUsd += lineUsd;
      }
    }
    return {totalInr, totalUsd, remInr, remUsd};
  }, [mergedList, wishlist.boughtKeys]);

  const downloadList = (ext: 'txt' | 'csv') => {
    if (mergedList.length === 0) {
      onNotify('Shopping list is empty', 'amber');
      return;
    }
    if (ext === 'csv') {
      const header = ['Bought', 'Category', 'Part / Consumable', 'Qty', 'Unit', 'Total INR', 'Total USD', 'Sources'];
      const rows = mergedList.map((item) => [
        wishlist.boughtKeys.includes(item.key) ? 'Yes' : 'No',
        item.group,
        item.name,
        item.qty,
        item.unit,
        Math.round(item.qty * item.priceInr),
        (item.qty * item.priceUsd).toFixed(2),
        item.sources.join(' '),
      ]);
      const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n');
      triggerDownload('skillforge-shopping-list.csv', csv, 'text/csv;charset=utf-8');
    } else {
      const lines = [
        'SKILLFORGE — AUTO-MERGED MASTER SHOPPING LIST',
        `Total Estimate: ₹${Math.round(totals.totalInr)} / $${totals.totalUsd.toFixed(2)}`,
        `Remaining to Buy: ₹${Math.round(totals.remInr)} / $${totals.remUsd.toFixed(2)}`,
        '',
      ];
      for (const group of BOM_GROUPS) {
        const items = mergedList.filter((i) => i.group === group);
        if (items.length === 0) continue;
        lines.push(`[${group}]`);
        for (const item of items) {
          const mark = wishlist.boughtKeys.includes(item.key) ? 'x' : ' ';
          lines.push(
            `  [${mark}] ${item.qty}x ${item.name} (${item.unit}) - INR ${Math.round(item.qty * item.priceInr)} / USD ${(item.qty * item.priceUsd).toFixed(2)}  [${item.sources.join(', ')}]`
          );
        }
        lines.push('');
      }
      triggerDownload('skillforge-shopping-list.txt', lines.join('\n'), 'text/plain;charset=utf-8');
    }
    onNotify(`Exported shopping list (.${ext})`, 'emerald');
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Wishlist and master shopping list"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col border-l border-sky-400/20 bg-[#080F1C] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-sky-400/15 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-white">Wishlist &amp; Master Shopping List</h2>
            <p className="text-xs text-slate-400">
              Auto-merges duplicate parts &amp; consumables across saved builds.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close wishlist drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Tabs */}
        <div className="flex items-center gap-1 border-b border-sky-400/15 bg-[#0A1324] px-5 py-2">
          <button
            type="button"
            onClick={() => setTab('list')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === 'list' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-white'
            }`}
          >
            Shopping List ({mergedList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('projects')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === 'projects' ? 'bg-rose-500/20 text-rose-200' : 'text-slate-400 hover:text-white'
            }`}
          >
            Projects ({savedProjects.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('boards')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === 'boards' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-white'
            }`}
          >
            Boards ({savedBoards.length})
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'list' && (
            <>
              {mergedList.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="text-sm font-semibold text-white">Your shopping list is empty</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Click the heart on any project or board, or add missing items from a project
                    BOM to merge duplicates automatically here.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-lg border border-sky-400/15 bg-[#0F172A] p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs text-slate-400">Remaining to Buy</span>
                      <span className="font-mono text-lg font-bold tabular-nums text-emerald-400">
                        {formatMoney(totals.remInr, totals.remUsd, currency)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between gap-2 text-xs text-slate-400">
                      <span>Merged Total ({mergedList.length} unique lines)</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {formatMoney(totals.totalInr, totals.totalUsd, currency)}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => downloadList('txt')}
                        className="inline-flex h-8 items-center gap-1.5 rounded bg-cyan-500 px-3 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                      >
                        <Download className="h-3 w-3" />
                        Download .txt
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadList('csv')}
                        className="inline-flex h-8 items-center gap-1.5 rounded border border-sky-400/25 bg-slate-900 px-3 text-xs font-semibold text-slate-200 hover:border-cyan-400/50"
                      >
                        <Download className="h-3 w-3" />
                        Download .csv
                      </button>
                      {wishlist.boughtKeys.length > 0 && (
                        <button
                          type="button"
                          onClick={onClearBought}
                          className="h-8 rounded px-2 text-xs text-slate-400 hover:text-white"
                        >
                          Reset Bought
                        </button>
                      )}
                      {wishlist.customItems.length > 0 && (
                        <button
                          type="button"
                          onClick={onClearCustomItems}
                          className="h-8 rounded px-2 text-xs text-rose-300 hover:text-rose-200"
                        >
                          Clear Added BOMs
                        </button>
                      )}
                    </div>
                  </div>

                  {BOM_GROUPS.map((group) => {
                    const items = mergedList.filter((i) => i.group === group);
                    if (items.length === 0) return null;
                    return (
                      <div key={group}>
                        <h3 className="border-b border-sky-400/15 pb-1.5 text-xs font-bold text-cyan-300">
                          {group}
                        </h3>
                        <div className="divide-y divide-sky-400/10">
                          {items.map((item) => {
                            const bought = wishlist.boughtKeys.includes(item.key);
                            return (
                              <label
                                key={item.key}
                                className={`flex cursor-pointer items-center justify-between gap-3 py-2.5 text-xs transition-opacity ${
                                  bought ? 'opacity-45 line-through' : ''
                                }`}
                              >
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={bought}
                                    onChange={() => onToggleBought(item.key)}
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-emerald-500"
                                  />
                                  <div className="min-w-0">
                                    <div className="font-medium text-slate-100">
                                      <span className="font-mono text-cyan-300">{item.qty}×</span>{' '}
                                      {item.name}
                                    </div>
                                    <div className="font-mono text-[10px] text-slate-500">
                                      From: {item.sources.join(', ')}
                                    </div>
                                  </div>
                                </div>
                                <span className="font-mono tabular-nums text-slate-200 shrink-0">
                                  {formatMoney(item.qty * item.priceInr, item.qty * item.priceUsd, currency)}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'projects' && (
            <div className="space-y-3">
              {savedProjects.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-400">
                  No wishlisted projects yet.
                </p>
              ) : (
                savedProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-sky-400/15 bg-[#0F172A] p-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProject(proj);
                      }}
                      className="min-w-0 text-left"
                    >
                      <div className="font-mono text-[11px] text-cyan-400">{proj.id}</div>
                      <div className="truncate text-sm font-semibold text-white hover:text-cyan-300">
                        {proj.title}
                      </div>
                      <div className="text-xs text-slate-400">
                        {proj.boardName} · {formatMoney(proj.totalInr, proj.totalUsd, currency)}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveProject(proj.id)}
                      className="rounded p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 shrink-0"
                      aria-label={`Remove ${proj.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'boards' && (
            <div className="space-y-3">
              {savedBoards.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-400">
                  No saved boards yet.
                </p>
              ) : (
                savedBoards.map((board) => (
                  <div
                    key={board.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-sky-400/15 bg-[#0F172A] p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">{board.name}</div>
                      <div className="font-mono text-xs text-slate-400">
                        {board.mcu} · {board.operatingVoltage} ·{' '}
                        {formatMoney(board.priceInr, board.priceUsd, currency)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveBoard(board.id)}
                      className="rounded p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 shrink-0"
                      aria-label={`Remove ${board.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
