import {useEffect, useMemo, useState} from 'react';
import {AlertTriangle, ArrowUpRight, GitCompare, Heart, Search, ShoppingCart, X} from 'lucide-react';
import {BOARD_MAP, BOARDS} from '../data/boards';
import {PROJECTS} from '../data/projects';
import {Currency, PinCategory, Project} from '../types';
import {formatMoney} from '../utils/format';
import {PinoutVisualizer} from './PinoutVisualizer';

interface BoardFinderProps {
  currency: Currency;
  savedBoardIds: string[];
  onToggleBoardWishlist: (boardId: string) => void;
  onAddBoardToCart: (boardId: string) => void;
  compareBoardIds: string[];
  onToggleCompareBoard: (boardId: string) => void;
  onOpenBoardCompare: () => void;
  onOpenProject: (project: Project) => void;
  externalSelection?: {id: string; seq: number} | null;
}

const PIN_FILTERS: {id: 'All' | PinCategory; label: string}[] = [
  {id: 'All', label: 'All Pins'},
  {id: 'Power', label: 'Power'},
  {id: 'Analog', label: 'Analog'},
  {id: 'Digital', label: 'Digital / PWM'},
  {id: 'Bus', label: 'I2C / SPI / UART'},
];

type BoardFamily = 'All' | 'AVR' | 'ESP' | 'ARM' | 'RP2040 & RISC-V';

const BOARD_FAMILIES: BoardFamily[] = ['All', 'AVR', 'ESP', 'ARM', 'RP2040 & RISC-V'];

function getBoardFamily(id: string): BoardFamily {
  if (['uno', 'nano', 'nanoevery', 'mega', 'leonardo', 'promini', 'attiny85', 'attiny1616'].includes(id)) return 'AVR';
  if (['esp32', 'esp32s3', 'esp32c3', 'esp32cam', 'esp8266', 'esp32c6', 'esp32h2', 'esp32p4', 'wio_esp32s3'].includes(id)) return 'ESP';
  if (['pico', 'picow', 'pico2', 'xiaorp2040', 'ch32v003', 'rp2350b', 'milkv_duo'].includes(id)) return 'RP2040 & RISC-V';
  return 'ARM';
}

export function BoardFinder({
  currency,
  savedBoardIds,
  onToggleBoardWishlist,
  onAddBoardToCart,
  compareBoardIds,
  onToggleCompareBoard,
  onOpenBoardCompare,
  onOpenProject,
  externalSelection,
}: BoardFinderProps) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [family, setFamily] = useState<BoardFamily>('All');
  const [selectedId, setSelectedId] = useState('uno');
  const [pinFilter, setPinFilter] = useState<'All' | PinCategory>('All');

  useEffect(() => {
    if (!externalSelection?.id) return;
    setFamily('All');
    setQuery('');
    setDebouncedQuery('');
    setSelectedId(externalSelection.id);
    setPinFilter('All');
  }, [externalSelection]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query.trim().toLowerCase()), 150);
    return () => window.clearTimeout(t);
  }, [query]);

  const matchingBoards = useMemo(() => {
    return BOARDS.filter((b) => {
      if (family !== 'All' && getBoardFamily(b.id) !== family) return false;
      if (!debouncedQuery) return true;
      return `${b.name} ${b.mcu} ${b.architecture} ${b.operatingVoltage} ${b.connectivity} ${b.bestFor}`
        .toLowerCase()
        .includes(debouncedQuery);
    });
  }, [debouncedQuery, family]);

  const board = BOARD_MAP[selectedId] ?? BOARDS[0];
  const isSaved = savedBoardIds.includes(board.id);
  const isCompared = compareBoardIds.includes(board.id);

  const filteredPins = useMemo(() => {
    if (pinFilter === 'All') return board.pinout;
    return board.pinout.filter((p) => p.category === pinFilter);
  }, [board, pinFilter]);

  const compatibleProjects = useMemo(
    () => PROJECTS.filter((p) => p.boardId === board.id),
    [board.id]
  );

  return (
    <section
      id="boards"
      className="section-perf border-b border-sky-400/12 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-cyan-400">
              Hardware Compatibility Engine
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              Smart Microcontroller Pinout &amp; Replacement Finder
            </h2>
            <p className="mt-2 text-sm text-slate-400 sm:text-base">
              Inspect specs, filter pin buses, catch 5V ↔ 3.3V logic shifter warnings, compare
              boards head-to-head, and jump straight to compatible builds.
            </p>
          </div>

          {compareBoardIds.length > 0 && (
            <button
              type="button"
              onClick={onOpenBoardCompare}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-cyan-400/50 bg-cyan-500/15 px-4 text-xs font-semibold text-cyan-200 whitespace-nowrap shrink-0 transition-colors hover:bg-cyan-500/25 hover:text-white"
            >
              <GitCompare className="h-3.5 w-3.5" />
              Compare Boards ({compareBoardIds.length}/2)
            </button>
          )}
        </div>

        {/* Search & Clear */}
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search boards by MCU, Wi-Fi, 3.3V, RP2040…"
              aria-label="Search microcontrollers"
              className="h-10 w-full rounded-md border border-sky-400/20 bg-[#0F172A] pl-9 pr-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-white"
                aria-label="Clear board search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <span className="font-mono text-xs text-slate-400">
            {matchingBoards.length} of {BOARDS.length} boards shown
          </span>
        </div>

        {/* Ecosystem family selector */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {BOARD_FAMILIES.map((fam) => {
            const count =
              fam === 'All'
                ? BOARDS.length
                : BOARDS.filter((b) => getBoardFamily(b.id) === fam).length;
            return (
              <button
                key={fam}
                type="button"
                onClick={() => setFamily(fam)}
                className={`rounded-md border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  family === fam
                    ? 'border-emerald-400/70 bg-emerald-500/18 text-emerald-200'
                    : 'border-sky-400/15 bg-[#0F172A] text-slate-300 hover:border-emerald-400/40 hover:text-white'
                }`}
              >
                {fam} ({count})
              </button>
            );
          })}
        </div>

        {/* Quick-pick board selector bar */}
        <div className="mt-4 flex flex-wrap gap-2">
          {matchingBoards.map((b) => {
            const active = b.id === board.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setSelectedId(b.id);
                  setPinFilter('All');
                }}
                className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-sky-400/15 bg-[#0F172A] text-slate-300 hover:border-cyan-400/40 hover:text-white'
                }`}
              >
                <span>{b.shortName}</span>
                <span className={`font-mono text-[10px] ${b.operatingVoltage === '3.3V' ? 'text-amber-300' : 'text-emerald-300'}`}>
                  {b.operatingVoltage}
                </span>
              </button>
            );
          })}
          {matchingBoards.length === 0 && (
            <div className="text-sm text-slate-400">
              No boards match &ldquo;{query}&rdquo;. Clear the search to browse all {BOARDS.length} profiles.
            </div>
          )}
        </div>

        {/* Rich output dashboard */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left: Spec Sheet & Pinout */}
          <div className="cad-panel-solid rounded-lg p-6 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sky-400/12 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono text-cyan-400">{board.mcu}</span>
                  <span aria-hidden="true">·</span>
                  <span>{board.architecture}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-mono font-semibold ${
                      board.operatingVoltage === '3.3V' ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    {board.operatingVoltage} logic
                  </span>
                </div>
                <h3 className="mt-1.5 text-2xl font-bold text-white">{board.name}</h3>
                <p className="mt-1.5 text-sm text-slate-300">{board.bestFor}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="mr-1 text-right">
                  <div className="font-mono text-lg font-bold tabular-nums text-white">
                    {formatMoney(board.priceInr, board.priceUsd, currency)}
                  </div>
                  <div className="text-[11px] text-slate-400">Typical street price</div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleCompareBoard(board.id)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isCompared
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-sky-400/20 bg-slate-900 text-slate-300 hover:border-cyan-400/50 hover:text-white'
                  }`}
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  {isCompared ? 'Selected' : 'Compare'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleBoardWishlist(board.id)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isSaved
                      ? 'border-rose-500/60 bg-rose-500/20 text-rose-200'
                      : 'border-sky-400/20 bg-slate-900 text-slate-300 hover:border-rose-400/50 hover:text-rose-200'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-rose-400 text-rose-400' : ''}`} />
                  {isSaved ? 'Saved' : 'Save Board'}
                </button>
                <button
                  type="button"
                  onClick={() => onAddBoardToCart(board.id)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-emerald-500/45 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-200 whitespace-nowrap shrink-0 transition-colors hover:bg-emerald-500 hover:text-slate-950"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  Add to Cart
                </button>
              </div>
            </div>

            {/* Hardware Spec Grid */}
            <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              <div>
                <div className="text-[11px] text-slate-400">Clock Speed</div>
                <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                  {board.clockSpeed}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Flash / SRAM</div>
                <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                  {board.flash} / {board.sram}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Digital / PWM</div>
                <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-cyan-300">
                  {board.digitalPins} / {board.pwmPins}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Analog ADC</div>
                <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-cyan-300">
                  {board.analogPins} ch
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">I2C / SPI / UART</div>
                <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-emerald-300">
                  {board.i2cCount} / {board.spiCount} / {board.uartCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Power Input</div>
                <div className="mt-0.5 font-mono text-xs text-slate-200">{board.inputVoltage}</div>
              </div>
              <div className="col-span-2">
                <div className="text-[11px] text-slate-400">Connectivity &amp; Form Factor</div>
                <div className="mt-0.5 text-xs text-slate-200">
                  {board.connectivity} · {board.formFactor}
                </div>
              </div>
            </div>

            {/* Pinout & Bus Filter */}
            <div className="mt-7 border-t border-sky-400/12 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="text-sm font-bold text-white">Pinout &amp; Bus Summary</h4>
                <div className="flex flex-wrap items-center gap-1 rounded-md bg-slate-950/70 p-0.5">
                  {PIN_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPinFilter(f.id)}
                      className={`rounded px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                        pinFilter === f.id
                          ? 'bg-cyan-500/20 text-cyan-300'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <PinoutVisualizer board={board} pinFilter={pinFilter} />

              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-sky-400/15 text-slate-400">
                      <th className="py-2 pr-3 font-medium">Pin(s)</th>
                      <th className="py-2 pr-3 font-medium">Function</th>
                      <th className="py-2 pr-3 font-medium">Voltage</th>
                      <th className="py-2 font-medium">Engineering Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPins.map((p) => (
                      <tr
                        key={p.pin + p.role}
                        className="border-b border-sky-400/8 last:border-b-0"
                      >
                        <td className="py-2.5 pr-3 font-mono font-semibold text-cyan-300 whitespace-nowrap">
                          {p.pin}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-200 whitespace-nowrap">
                          {p.role}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-slate-300 whitespace-nowrap">
                          {p.voltage}
                        </td>
                        <td className="py-2.5 text-slate-400">{p.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right: Replacements & Compatible Projects */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="cad-panel-solid rounded-lg p-6">
              <h4 className="text-sm font-bold text-white">
                Drop-In &amp; Upgrade Replacements
              </h4>
              <p className="mt-1 text-xs text-slate-400">
                Compatible alternatives with automatic 5V ↔ 3.3V logic checks.
              </p>

              <div className="mt-4 divide-y divide-sky-400/12">
                {board.replacements.map((rep) => {
                  const target = BOARD_MAP[rep.boardId];
                  if (!target) return null;
                  return (
                    <div key={rep.boardId} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-medium text-cyan-400">
                            {rep.badge}
                          </div>
                          <div className="mt-0.5 text-sm font-bold text-white">
                            {target.name}
                            <span className="ml-2 font-mono text-xs font-normal text-slate-400">
                              {target.operatingVoltage} · {formatMoney(target.priceInr, target.priceUsd, currency)}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(target.id);
                            setPinFilter('All');
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded border border-sky-400/20 px-2.5 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 transition-colors hover:border-cyan-400/50 hover:text-cyan-300"
                        >
                          Inspect
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </div>

                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {rep.reason}
                      </p>

                      {rep.levelShifterNeeded && (
                        <div className="mt-2.5 flex items-start gap-2 rounded-md border border-amber-500/35 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                          <span>
                            <strong className="font-semibold text-amber-300">
                              Level Shifter Alert ({board.operatingVoltage} ↔ {target.operatingVoltage}):
                            </strong>{' '}
                            {rep.shiftNote}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="cad-panel-solid rounded-lg p-6">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white">
                  Compatible Projects ({compatibleProjects.length})
                </h4>
                <a href="#projects" className="text-xs text-cyan-400 hover:underline">
                  View all {PROJECTS.length}
                </a>
              </div>

              <div className="mt-3 divide-y divide-sky-400/10 max-h-[290px] overflow-y-auto pr-1">
                {compatibleProjects.length > 0 ? (
                  compatibleProjects.map((proj) => (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => onOpenProject(proj)}
                      className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:text-cyan-300"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-slate-100">
                          {proj.title}
                        </div>
                        <div className="truncate text-[11px] text-slate-400">
                          {proj.category} · {proj.difficulty} · {proj.buildTime}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-cyan-300">
                        {formatMoney(proj.totalInr, proj.totalUsd, currency)}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="py-3 text-xs leading-relaxed text-slate-400">
                    This board acts as a pin-compatible upgrade or drop-in replacement for its
                    listed sister boards above. Click <strong className="text-cyan-300">Inspect</strong>{' '}
                    on any replacement card to open matching builds and adapt them with its
                    operating voltage notes.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
