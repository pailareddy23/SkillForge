import {ArrowDownRight, Search} from 'lucide-react';
import {BOARDS} from '../data/boards';
import {CATEGORIES, PROJECTS} from '../data/projects';

interface HeroSectionProps {
  onFocusSearch: () => void;
}

export function HeroSection({onFocusSearch}: HeroSectionProps) {
  return (
    <section
      id="top"
      className="cad-grid-bg relative border-b border-sky-400/12"
    >
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="font-mono text-xs tracking-wide text-cyan-400">
              {BOARDS.length} MCUs &nbsp;·&nbsp; {PROJECTS.length} Verified Builds &nbsp;·&nbsp; Full .ino/.py Code &nbsp;·&nbsp; 3D View &nbsp;·&nbsp; Bench Lab
            </p>

            <h1 className="mt-4 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-white [text-wrap:balance] sm:text-5xl lg:text-[3.4rem]">
              SkillForge: Master Silicon &amp; Hardware Engineering
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Explore semiconductor physics, trace the RTL-to-GDSII chip pipeline, simulate
              Boolean gates and adders in Verilog, inspect {BOARDS.length} interactive MCU pinout maps, and
              build {PROJECTS.length} complete projects with downloadable code, manuals, and BOMs.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#projects"
                className="inline-flex h-11 items-center gap-2 rounded-md bg-cyan-500 px-5 text-sm font-semibold text-slate-950 whitespace-nowrap shrink-0 transition-colors hover:bg-cyan-400"
              >
                Explore {PROJECTS.length} Projects
                <ArrowDownRight className="h-4 w-4" />
              </a>
              <a
                href="#logic-lab"
                className="inline-flex h-11 items-center gap-2 rounded-md border border-sky-400/25 bg-slate-900/80 px-5 text-sm font-semibold text-slate-100 whitespace-nowrap shrink-0 transition-colors hover:border-cyan-400/50 hover:text-cyan-300"
              >
                Launch Logic Lab
              </a>
            </div>

            <div className="mt-8 max-w-lg">
              <button
                type="button"
                onClick={onFocusSearch}
                className="group flex h-11 w-full items-center justify-between gap-3 rounded-md border border-sky-400/20 bg-[#0F172A]/90 px-3.5 text-left text-sm text-slate-400 transition-colors hover:border-cyan-400/45 hover:text-slate-200"
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Search className="h-4 w-4 shrink-0 text-cyan-400" />
                  <span className="truncate">
                    Search {PROJECTS.length} projects across {CATEGORIES.length} categories…
                  </span>
                </span>
                <kbd className="rounded border border-sky-400/20 bg-slate-950 px-2 py-0.5 font-mono text-[11px] text-slate-300 shrink-0">
                  /
                </kbd>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="cad-panel-solid flex h-full min-h-[300px] flex-col justify-between rounded-lg p-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-medium text-slate-200">Silicon Die &amp; PCB Reference</span>
                <span className="font-mono tabular-nums text-cyan-400">300 mm wafer</span>
              </div>

              <svg
                viewBox="0 0 380 260"
                className="my-4 h-auto w-full"
                role="img"
                aria-label="Schematic illustration of a silicon wafer die grid routed to microcontroller traces"
              >
                <defs>
                  <radialGradient id="waferGlow" cx="50%" cy="50%" r="55%">
                    <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.22" />
                    <stop offset="70%" stopColor="#0F172A" stopOpacity="0.1" />
                    <stop offset="100%" stopColor="#060B14" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="190" cy="130" r="118" fill="url(#waferGlow)" />
                <circle
                  cx="190"
                  cy="130"
                  r="102"
                  fill="#0A1424"
                  stroke="rgba(56,189,248,0.4)"
                  strokeWidth="1.5"
                />
                {/* Wafer notch */}
                <path d="M182 232 L190 222 L198 232" fill="#060B14" stroke="rgba(56,189,248,0.5)" strokeWidth="1.2" />
                {/* Die grid inside wafer */}
                {[-64, -32, 0, 32, 64].map((ox) =>
                  [-64, -32, 0, 32, 64].map((oy) => {
                    const dist = Math.hypot(ox, oy);
                    if (dist > 82) return null;
                    const highlight = ox === 0 && oy === 0;
                    const green = (ox === 32 && oy === -32) || (ox === -32 && oy === 32);
                    return (
                      <rect
                        key={`${ox}-${oy}`}
                        x={190 + ox - 13}
                        y={130 + oy - 13}
                        width="26"
                        height="26"
                        rx="2"
                        fill={
                          highlight
                            ? 'rgba(6,182,212,0.28)'
                            : green
                            ? 'rgba(16,185,129,0.22)'
                            : 'rgba(15,23,42,0.95)'
                        }
                        stroke={
                          highlight
                            ? '#06B6D4'
                            : green
                            ? '#10B981'
                            : 'rgba(56,189,248,0.24)'
                        }
                        strokeWidth={highlight ? '1.6' : '0.8'}
                      />
                    );
                  })
                )}
                {/* Center die pinout bus traces */}
                <g stroke="#06B6D4" strokeWidth="1.4" fill="none" strokeLinecap="round">
                  <path d="M177 122 H60 L40 102 H18" opacity="0.7" />
                  <path d="M177 138 H68 L48 158 H18" opacity="0.55" />
                  <path d="M203 122 H320 L340 102 H362" opacity="0.8" />
                  <path d="M203 138 H312 L332 158 H362" opacity="0.6" />
                </g>
                <g stroke="#10B981" strokeWidth="1.4" fill="none" strokeLinecap="round" className="trace-animated">
                  <path d="M190 117 V42 H295" />
                  <path d="M190 143 V212 H88" />
                </g>
                {/* Pads */}
                <circle cx="18" cy="102" r="3.5" fill="#06B6D4" />
                <circle cx="18" cy="158" r="3.5" fill="#06B6D4" opacity="0.7" />
                <circle cx="362" cy="102" r="3.5" fill="#06B6D4" />
                <circle cx="362" cy="158" r="3.5" fill="#06B6D4" opacity="0.7" />
                <circle cx="295" cy="42" r="3.5" fill="#10B981" />
                <circle cx="88" cy="212" r="3.5" fill="#10B981" />
                {/* Internal die core mark */}
                <rect x="183" y="123" width="14" height="14" rx="1" fill="#06B6D4" fillOpacity="0.4" stroke="#E0F2FE" strokeWidth="0.9" />
              </svg>

              <div className="grid grid-cols-3 gap-3 border-t border-sky-400/12 pt-4 text-left">
                <div>
                  <div className="font-mono text-lg font-bold tabular-nums text-white">
                    {BOARDS.length}
                  </div>
                  <div className="text-xs text-slate-400">MCU Profiles</div>
                </div>
                <div>
                  <div className="font-mono text-lg font-bold tabular-nums text-cyan-400">
                    {PROJECTS.length}
                  </div>
                  <div className="text-xs text-slate-400">Verified Builds</div>
                </div>
                <div>
                  <div className="font-mono text-lg font-bold tabular-nums text-emerald-400">5</div>
                  <div className="text-xs text-slate-400">BOM Groups Each</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
