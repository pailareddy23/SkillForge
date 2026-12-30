import {useState} from 'react';
import {ChevronDown, ChevronUp} from 'lucide-react';

interface ConceptCard {
  id: string;
  index: string;
  title: string;
  tagline: string;
  summary: string;
  scaleLabel: string;
  scaleDetails: {item: string; size: string; pct: number}[];
  insight: string;
}

const CONCEPTS: ConceptCard[] = [
  {
    id: 'wafer',
    index: '01',
    title: 'Silicon Wafers & Doping',
    tagline: 'Sand → 99.9999999% pure crystal',
    summary:
      'Pure monocrystalline silicon is sliced into 300 mm wafers. Introducing trace Boron (p-type, holes) or Phosphorus (n-type, free electrons) sculpts junctions that steer current precisely.',
    scaleLabel: 'Purity & Wafer Scale',
    scaleDetails: [
      {item: '300 mm Silicon Wafer', size: '300,000,000 nm', pct: 100},
      {item: 'Typical Desktop CPU Die', size: '18,000,000 nm', pct: 64},
      {item: 'Single Dopant Spacing', size: '10 nm', pct: 12},
    ],
    insight: 'One 300 mm wafer holds hundreds of microcontroller dies; doping concentration can be as fine as 1 impurity atom per 10 million silicon atoms.',
  },
  {
    id: 'mosfet',
    index: '02',
    title: 'MOSFET Transistors',
    tagline: 'Voltage-controlled nanoscale switch',
    summary:
      'Applying a voltage to the insulated Gate attracts charge carriers beneath it, forming a conducting channel between Source (S) and Drain (D). Removing the voltage snaps the switch OFF.',
    scaleLabel: '3 nm Gate vs. Everyday Objects',
    scaleDetails: [
      {item: 'Human Hair Diameter', size: '80,000 nm', pct: 100},
      {item: 'Red Blood Cell', size: '7,000 nm', pct: 58},
      {item: 'Modern 3 nm GAA Gate', size: '3–12 nm', pct: 8},
    ],
    insight: 'Roughly 26,000 modern 3 nm transistor pitches placed end-to-end fit across the width of a single human hair.',
  },
  {
    id: 'gates',
    index: '03',
    title: 'Logic Gates & Binary',
    tagline: 'MOSFET pairs → Boolean decisions',
    summary:
      'Complementary NMOS/PMOS pairs form NAND, NOR, and inverter gates representing 0 (0V LOW) and 1 (VDD HIGH). Chaining billions of gates computes addition, memory, and control loops.',
    scaleLabel: 'Switching Time Comparison',
    scaleDetails: [
      {item: 'Human Eye Blink', size: '100,000,000 ns', pct: 100},
      {item: 'Arduino Uno Clock (16 MHz)', size: '62.5 ns', pct: 34},
      {item: 'CMOS Gate Propagation', size: '0.02 ns', pct: 6},
    ],
    insight: 'In the time it takes you to blink once, a single CMOS logic gate can switch state roughly 5 billion times.',
  },
  {
    id: 'soc',
    index: '04',
    title: 'SoCs & Microcontrollers',
    tagline: 'CPU, Flash, SRAM & buses on one die',
    summary:
      'A microcontroller integrates an ALU processor core, non-volatile Flash, SRAM, ADC converters, PWM timers, and I2C/SPI/UART radios inside one plastic epoxy package ready for PCB soldering.',
    scaleLabel: 'Die Area Breakdown (ESP32 Class)',
    scaleDetails: [
      {item: 'Flash / SRAM Memory Arrays', size: '~45% area', pct: 90},
      {item: 'RF / Wi-Fi Analog Transceiver', size: '~28% area', pct: 56},
      {item: 'Dual CPU Cores & Peripherals', size: '~27% area', pct: 54},
    ],
    insight: 'Memory cells dominate silicon real estate on almost every MCU — shrinking SRAM voltage margins is one of chip engineering’s hardest challenges.',
  },
];

function ConceptDiagram({id}: {id: string}) {
  if (id === 'wafer') {
    return (
      <svg viewBox="0 0 220 110" className="h-28 w-full" aria-hidden="true">
        <rect x="8" y="8" width="204" height="94" rx="6" fill="#08101E" stroke="rgba(56,189,248,0.14)" />
        {/* P-N junction cross-section */}
        <rect x="34" y="42" width="76" height="44" rx="2" fill="rgba(244,63,94,0.16)" stroke="#F43F5E" strokeOpacity="0.5" />
        <rect x="110" y="42" width="76" height="44" rx="2" fill="rgba(6,182,212,0.18)" stroke="#06B6D4" strokeOpacity="0.6" />
        <rect x="102" y="42" width="16" height="44" fill="rgba(245,158,11,0.22)" stroke="#F59E0B" strokeDasharray="3 2" strokeWidth="1" />
        <text x="68" y="68" textAnchor="middle" fill="#FDA4AF" fontSize="10" fontFamily="JetBrains Mono">p-type (+)</text>
        <text x="150" y="68" textAnchor="middle" fill="#67E8F9" fontSize="10" fontFamily="JetBrains Mono">n-type (-)</text>
        <text x="110" y="28" textAnchor="middle" fill="#FCD34D" fontSize="9" fontFamily="JetBrains Mono">Depletion Zone</text>
        <line x1="110" y1="32" x2="110" y2="42" stroke="#F59E0B" strokeWidth="1" />
      </svg>
    );
  }
  if (id === 'mosfet') {
    return (
      <svg viewBox="0 0 220 110" className="h-28 w-full" aria-hidden="true">
        <rect x="8" y="8" width="204" height="94" rx="6" fill="#08101E" stroke="rgba(56,189,248,0.14)" />
        <rect x="32" y="56" width="156" height="34" rx="2" fill="rgba(30,41,59,0.9)" stroke="rgba(148,163,184,0.35)" />
        {/* N+ Source / Drain wells */}
        <rect x="44" y="56" width="36" height="18" fill="rgba(16,185,129,0.28)" stroke="#10B981" />
        <rect x="140" y="56" width="36" height="18" fill="rgba(16,185,129,0.28)" stroke="#10B981" />
        {/* Channel */}
        <rect x="80" y="56" width="60" height="5" fill="#06B6D4" opacity="0.85" />
        {/* Oxide + Gate */}
        <rect x="78" y="48" width="64" height="7" fill="rgba(245,158,11,0.35)" stroke="#F59E0B" strokeWidth="0.9" />
        <rect x="84" y="34" width="52" height="13" fill="#06B6D4" fillOpacity="0.35" stroke="#06B6D4" />
        <line x1="110" y1="18" x2="110" y2="34" stroke="#06B6D4" strokeWidth="1.5" />
        <line x1="62" y1="30" x2="62" y2="56" stroke="#10B981" strokeWidth="1.5" />
        <line x1="158" y1="30" x2="158" y2="56" stroke="#10B981" strokeWidth="1.5" />
        <text x="110" y="28" dx="22" fill="#67E8F9" fontSize="9" fontFamily="JetBrains Mono">GATE</text>
        <text x="62" y="25" textAnchor="middle" fill="#6EE7B7" fontSize="9" fontFamily="JetBrains Mono">SRC</text>
        <text x="158" y="25" textAnchor="middle" fill="#6EE7B7" fontSize="9" fontFamily="JetBrains Mono">DRN</text>
        <text x="110" y="81" textAnchor="middle" fill="#94A3B8" fontSize="8.5" fontFamily="JetBrains Mono">p-substrate channel</text>
      </svg>
    );
  }
  if (id === 'gates') {
    return (
      <svg viewBox="0 0 220 110" className="h-28 w-full" aria-hidden="true">
        <rect x="8" y="8" width="204" height="94" rx="6" fill="#08101E" stroke="rgba(56,189,248,0.14)" />
        <line x1="28" y1="40" x2="78" y2="40" stroke="#10B981" strokeWidth="2" />
        <line x1="28" y1="70" x2="78" y2="70" stroke="#06B6D4" strokeWidth="2" />
        <path d="M78 28 H114 A27 27 0 0 1 114 82 H78 Z" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="1.8" />
        <circle cx="146" cy="55" r="5" fill="#08101E" stroke="#10B981" strokeWidth="1.8" />
        <line x1="151" y1="55" x2="192" y2="55" stroke="#10B981" strokeWidth="2" className="trace-animated" />
        <text x="24" y="34" fill="#6EE7B7" fontSize="9" fontFamily="JetBrains Mono">A=1</text>
        <text x="24" y="85" fill="#67E8F9" fontSize="9" fontFamily="JetBrains Mono">B=1</text>
        <text x="108" y="59" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontFamily="JetBrains Mono">NAND</text>
        <text x="172" y="45" fill="#6EE7B7" fontSize="9" fontFamily="JetBrains Mono">Y=0</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 110" className="h-28 w-full" aria-hidden="true">
      <rect x="8" y="8" width="204" height="94" rx="6" fill="#08101E" stroke="rgba(56,189,248,0.14)" />
      {/* IC pins */}
      {[42, 62, 82, 102, 122, 142, 162, 178].map((x) => (
        <g key={x}>
          <rect x={x - 2} y="20" width="4" height="10" fill="#64748B" />
          <rect x={x - 2} y="80" width="4" height="10" fill="#64748B" />
        </g>
      ))}
      <rect x="36" y="30" width="148" height="50" rx="4" fill="#0F172A" stroke="#06B6D4" strokeWidth="1.4" />
      <rect x="44" y="38" width="42" height="34" rx="2" fill="rgba(6,182,212,0.18)" stroke="#06B6D4" strokeWidth="0.9" />
      <text x="65" y="58" textAnchor="middle" fill="#E0F2FE" fontSize="9" fontFamily="JetBrains Mono">CPU</text>
      <rect x="92" y="38" width="40" height="34" rx="2" fill="rgba(16,185,129,0.16)" stroke="#10B981" strokeWidth="0.9" />
      <text x="112" y="58" textAnchor="middle" fill="#A7F3D0" fontSize="8.5" fontFamily="JetBrains Mono">FLASH</text>
      <rect x="138" y="38" width="38" height="15" rx="2" fill="rgba(245,158,11,0.16)" stroke="#F59E0B" strokeWidth="0.9" />
      <text x="157" y="49" textAnchor="middle" fill="#FDE68A" fontSize="8" fontFamily="JetBrains Mono">SRAM</text>
      <rect x="138" y="57" width="38" height="15" rx="2" fill="rgba(148,163,184,0.14)" stroke="#94A3B8" strokeWidth="0.9" />
      <text x="157" y="68" textAnchor="middle" fill="#CBD5E1" fontSize="8" fontFamily="JetBrains Mono">I/O</text>
    </svg>
  );
}

export function SiliconFundamentals() {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggle = (id: string) =>
    setExpanded((prev) => ({...prev, [id]: !prev[id]}));

  return (
    <section
      id="silicon"
      className="section-perf border-b border-sky-400/12 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-cyan-400">
            Foundations
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
            How Semiconductors &amp; Microchips Work
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-400 sm:text-base">
            Trace how purified silicon crystals turn into voltage-controlled switches, logic gates,
            and complete microcontrollers powering modern hardware builds.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CONCEPTS.map((c) => {
            const isOpen = !!expanded[c.id];
            return (
              <article
                key={c.id}
                className="cad-panel-solid flex flex-col rounded-lg p-5 transition-colors hover:border-cyan-400/35"
              >
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-mono text-cyan-400">{c.index}.</span>
                  <span className="text-slate-400 truncate pl-2">{c.tagline}</span>
                </div>

                <h3 className="mt-2 text-base font-bold text-white">{c.title}</h3>

                <div className="mt-3">
                  <ConceptDiagram id={c.id} />
                </div>

                <p className="mt-3.5 text-sm leading-relaxed text-slate-300">
                  {c.summary}
                </p>

                <button
                  type="button"
                  onClick={() => toggle(c.id)}
                  aria-expanded={isOpen}
                  className="mt-auto inline-flex h-9 w-full items-center justify-between border-t border-sky-400/12 pt-3 text-xs font-semibold text-cyan-300 transition-colors hover:text-cyan-200"
                >
                  <span>{isOpen ? 'Hide Deep Dive' : 'Deep Dive Scale'}</span>
                  {isOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>

                {isOpen && (
                  <div className="mt-3 space-y-2.5 border-t border-sky-400/10 pt-3">
                    <div className="text-[11px] font-semibold text-slate-300">
                      {c.scaleLabel}
                    </div>
                    {c.scaleDetails.map((row) => (
                      <div key={row.item} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-slate-300 truncate">{row.item}</span>
                          <span className="font-mono tabular-nums text-cyan-400 shrink-0">
                            {row.size}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400"
                            style={{width: `${row.pct}%`}}
                          />
                        </div>
                      </div>
                    ))}
                    <p className="pt-1 text-xs leading-relaxed text-slate-400">
                      {c.insight}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
