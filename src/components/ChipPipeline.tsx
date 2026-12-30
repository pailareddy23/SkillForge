import {useState} from 'react';
import {ArrowRight} from 'lucide-react';

interface PipelineStage {
  step: number;
  label: string;
  short: string;
  duration: string;
  summary: string;
  tools: string[];
  bugsCaught: string[];
  artifact: string;
}

const STAGES: PipelineStage[] = [
  {
    step: 1,
    label: 'Architecture & Specs',
    short: 'Architecture',
    duration: 'Weeks 1–6',
    summary:
      'System architects define power budgets (mW/W), target clock frequency, memory map, bus interfaces (AXI/I2C/SPI), and silicon die area targets before a single line of RTL exists.',
    tools: ['Python / SystemC', 'gem5 Simulator', 'Excel Power Models', 'Draw.io / Visio'],
    bugsCaught: [
      'Memory bandwidth bottlenecks between CPU and SRAM',
      'Thermal envelope exceeding package dissipation limit',
      'Missing clock-domain synchronization strategy',
    ],
    artifact: 'Microarchitecture Spec (MAS) & Block Diagram',
  },
  {
    step: 2,
    label: 'RTL Coding (Verilog)',
    short: 'RTL Coding',
    duration: 'Months 2–6',
    summary:
      'Hardware engineers describe exact register transfers, finite state machines, and combinational logic using synthesizable SystemVerilog or VHDL — every line maps directly to flip-flops and gates.',
    tools: ['SystemVerilog / VHDL', 'Verilator Lint', 'Synopsys Design Compiler', 'Yosys (Open Source)'],
    bugsCaught: [
      'Unintended inferred latches from missing else branches',
      'Combinational loops and multi-driven nets',
      'Bus bit-width truncation & signed/unsigned mismatches',
    ],
    artifact: 'Synthesizable Gate-Level Netlist (.v)',
  },
  {
    step: 3,
    label: 'Verification & Timing',
    short: 'Verification',
    duration: 'Months 4–10',
    summary:
      'Often 60%+ of chip engineering effort. Constrained-random testbenches, formal proofs, and static timing analysis ensure billions of edge cases match the spec before committing millions to masks.',
    tools: ['UVM Testbenches', 'Cadence Xcelium', 'VCS / Cocotb', 'PrimeTime STA'],
    bugsCaught: [
      'Setup and hold timing violations across PVT corners',
      'Deadlocks inside multi-master bus arbitration FSMs',
      'Metastability on asynchronous reset or CDC crossings',
    ],
    artifact: '100% Coverage Sign-off & Timing Report',
  },
  {
    step: 4,
    label: 'Physical Design & EUV Fab',
    short: 'Physical & Fab',
    duration: 'Months 9–14',
    summary:
      'Place-and-route software lays out millions of standard cells and copper interconnect layers into a GDSII blueprint. Extreme Ultraviolet (13.5 nm) lithography etches those layers onto silicon wafers.',
    tools: ['Cadence Innovus', 'Synopsys ICC2', 'OpenROAD / Magic', 'ASML EUV Scanners'],
    bugsCaught: [
      'Design Rule Check (DRC) spacing/short-circuit violations',
      'IR voltage drop hotspots across power delivery rails',
      'Layout vs. Schematic (LVS) pin mismatch before tape-out',
    ],
    artifact: 'Tape-Out GDSII Mask & Packaged Dies',
  },
];

function StageVisual({step}: {step: number}) {
  if (step === 1) {
    return (
      <svg viewBox="0 0 360 200" className="h-full w-full" aria-hidden="true">
        <rect x="6" y="6" width="348" height="188" rx="6" fill="#07101E" stroke="rgba(56,189,248,0.16)" />
        <rect x="28" y="34" width="110" height="58" rx="4" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" />
        <text x="83" y="60" textAnchor="middle" fill="#E0F2FE" fontSize="11" fontWeight="600" fontFamily="Plus Jakarta Sans">ALU / Core</text>
        <text x="83" y="76" textAnchor="middle" fill="#67E8F9" fontSize="9" fontFamily="JetBrains Mono">240 MHz · 3.3V</text>

        <rect x="222" y="34" width="110" height="58" rx="4" fill="rgba(16,185,129,0.12)" stroke="#10B981" />
        <text x="277" y="60" textAnchor="middle" fill="#D1FAE5" fontSize="11" fontWeight="600" fontFamily="Plus Jakarta Sans">SRAM Bank</text>
        <text x="277" y="76" textAnchor="middle" fill="#6EE7B7" fontSize="9" fontFamily="JetBrains Mono">520 KB Dual-Port</text>

        <rect x="96" y="128" width="168" height="44" rx="4" fill="rgba(245,158,11,0.12)" stroke="#F59E0B" />
        <text x="180" y="148" textAnchor="middle" fill="#FEF3C7" fontSize="10.5" fontWeight="600" fontFamily="Plus Jakarta Sans">AXI Crossbar Bus</text>
        <text x="180" y="162" textAnchor="middle" fill="#FCD34D" fontSize="8.5" fontFamily="JetBrains Mono">I2C · SPI · UART · DMA</text>

        <path d="M138 63 H222" stroke="#06B6D4" strokeWidth="1.8" className="trace-animated" />
        <path d="M83 92 V112 H140 V128" stroke="#F59E0B" strokeWidth="1.5" fill="none" />
        <path d="M277 92 V112 H220 V128" stroke="#10B981" strokeWidth="1.5" fill="none" />
      </svg>
    );
  }
  if (step === 2) {
    return (
      <div className="flex h-full flex-col justify-center rounded-md border border-sky-400/18 bg-[#07101E] p-5 font-mono text-xs leading-relaxed">
        <div className="mb-2 text-[11px] text-slate-400">alu_stage.sv</div>
        <pre className="overflow-x-auto text-slate-200">
          <code>
            <span className="text-cyan-400">module</span> alu_core (
            {'\n'}  <span className="text-cyan-400">input  logic</span> [7:0] a, b,
            {'\n'}  <span className="text-cyan-400">input  logic</span>       sel,
            {'\n'}  <span className="text-cyan-400">output logic</span> [7:0] y
            {'\n'});
            {'\n'}  <span className="text-emerald-400">assign</span> y = sel ? (a + b) : (a &amp; b);
            {'\n'}<span className="text-cyan-400">endmodule</span>
          </code>
        </pre>
      </div>
    );
  }
  if (step === 3) {
    return (
      <svg viewBox="0 0 360 200" className="h-full w-full" aria-hidden="true">
        <rect x="6" y="6" width="348" height="188" rx="6" fill="#07101E" stroke="rgba(56,189,248,0.16)" />
        {/* Grid lines */}
        {[60, 120, 180, 240, 300].map((x) => (
          <line key={x} x1={x} y1="22" x2={x} y2="178" stroke="rgba(56,189,248,0.08)" strokeDasharray="3 3" />
        ))}
        {/* CLK */}
        <text x="18" y="54" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono">CLK</text>
        <path d="M60 60 V36 H90 V60 H120 V36 H150 V60 H180 V36 H210 V60 H240 V36 H270 V60 H300 V36 H330" fill="none" stroke="#06B6D4" strokeWidth="2" />
        {/* REQ */}
        <text x="18" y="106" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono">REQ</text>
        <path d="M60 112 H112 V88 H232 V112 H330" fill="none" stroke="#10B981" strokeWidth="2" />
        {/* ACK */}
        <text x="18" y="158" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono">ACK</text>
        <path d="M60 164 H150 V140 H210 V164 H330" fill="none" stroke="#F59E0B" strokeWidth="2" />
        <rect x="148" y="28" width="64" height="146" fill="rgba(16,185,129,0.07)" stroke="rgba(16,185,129,0.35)" strokeDasharray="4 3" />
        <text x="180" y="185" textAnchor="middle" fill="#6EE7B7" fontSize="9" fontFamily="JetBrains Mono">Timing slack +0.18 ns</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 360 200" className="h-full w-full" aria-hidden="true">
      <rect x="6" y="6" width="348" height="188" rx="6" fill="#07101E" stroke="rgba(56,189,248,0.16)" />
      {/* GDSII metal layer floorplan */}
      <rect x="28" y="24" width="304" height="152" rx="3" fill="#0B1628" stroke="rgba(56,189,248,0.35)" strokeWidth="1.2" />
      <rect x="42" y="38" width="84" height="62" fill="rgba(6,182,212,0.22)" stroke="#06B6D4" />
      <rect x="42" y="108" width="84" height="54" fill="rgba(16,185,129,0.18)" stroke="#10B981" />
      <rect x="138" y="38" width="108" height="124" fill="rgba(244,63,94,0.12)" stroke="#F43F5E" strokeOpacity="0.65" />
      <rect x="258" y="38" width="60" height="124" fill="rgba(245,158,11,0.16)" stroke="#F59E0B" />
      {/* Power rails M6 */}
      {[48, 72, 96, 120, 144, 168].map((y) => (
        <line key={y} x1="28" y1={y} x2="332" y2={y} stroke="rgba(56,189,248,0.16)" strokeWidth="0.9" />
      ))}
      <text x="84" y="72" textAnchor="middle" fill="#E0F2FE" fontSize="9.5" fontFamily="JetBrains Mono">SRAM_0</text>
      <text x="84" y="138" textAnchor="middle" fill="#D1FAE5" fontSize="9.5" fontFamily="JetBrains Mono">PLL/CLK</text>
      <text x="192" y="103" textAnchor="middle" fill="#FECDD3" fontSize="9.5" fontFamily="JetBrains Mono">STD_CELL_SEA</text>
      <text x="288" y="103" textAnchor="middle" fill="#FDE68A" fontSize="9" fontFamily="JetBrains Mono">I/O</text>
    </svg>
  );
}

export function ChipPipeline() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = STAGES[activeIdx];

  return (
    <section
      id="pipeline"
      className="section-perf border-b border-sky-400/12 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-cyan-400">
            RTL to GDSII
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
            Interactive Chip Design Pipeline
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-400 sm:text-base">
            Select any engineering phase below to inspect industry EDA tools, failure modes caught
            before silicon tape-out, and output deliverables.
          </p>
        </div>

        {/* 4-stage horizontal stepper */}
        <div
          role="tablist"
          aria-label="Chip design pipeline stages"
          className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {STAGES.map((stage, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={stage.step}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveIdx(idx)}
                className={`group flex items-center justify-between gap-2 rounded-lg border px-4 py-3.5 text-left transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/12 text-white'
                    : 'border-sky-400/15 bg-[#0F172A] text-slate-300 hover:border-cyan-400/40 hover:text-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-cyan-400">
                    <span>Stage {stage.step}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-400">{stage.duration}</span>
                  </div>
                  <div className="mt-1 truncate text-sm font-semibold">
                    {stage.label}
                  </div>
                </div>
                {idx < STAGES.length - 1 && (
                  <ArrowRight
                    className={`hidden h-4 w-4 shrink-0 lg:block ${
                      active ? 'text-cyan-400' : 'text-slate-600'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Dynamic detail panel */}
        <div className="cad-panel-solid mt-5 grid gap-8 rounded-lg p-6 lg:grid-cols-12 lg:p-7">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xl font-bold text-white">
                {current.step}. {current.label}
              </h3>
              <span className="font-mono text-xs text-cyan-400">
                Output: {current.artifact}
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {current.summary}
            </p>

            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <div>
                <h4 className="text-xs font-semibold text-slate-200">
                  Industry Tools
                </h4>
                <ul className="mt-2.5 space-y-1.5 text-sm text-slate-300">
                  {current.tools.map((t) => (
                    <li key={t} className="font-mono text-xs text-cyan-300/95">
                      – {t}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-200">
                  Typical Bugs Caught
                </h4>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-300">
                  {current.bugsCaught.map((b) => (
                    <li key={b}>
                      <span className="mr-1.5 text-amber-400">▲</span>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="flex min-h-[210px] flex-col lg:col-span-5">
            <StageVisual step={current.step} />
          </div>
        </div>
      </div>
    </section>
  );
}
