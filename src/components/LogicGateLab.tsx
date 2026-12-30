import {useEffect, useMemo, useState} from 'react';
import {Check, Copy, Pause, Play, RotateCcw, Trash2} from 'lucide-react';
import {GateType} from '../types';

interface LogicGateLabProps {
  onNotify: (text: string, tone?: 'cyan' | 'emerald' | 'amber' | 'rose') => void;
}

type LabMode = 'single' | 'half-adder' | 'full-adder';

interface WaveSample {
  a: 0 | 1;
  b: 0 | 1;
  cin: 0 | 1;
  out1: 0 | 1; // Y in single gate, Sum in adder
  out2: 0 | 1; // Cout in adder
}

const MAX_SAMPLES = 20;

const GATES: GateType[] = ['AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR'];

function evalGate(gate: GateType, a: 0 | 1, b: 0 | 1): 0 | 1 {
  switch (gate) {
    case 'AND':
      return a && b ? 1 : 0;
    case 'OR':
      return a || b ? 1 : 0;
    case 'XOR':
      return a !== b ? 1 : 0;
    case 'NAND':
      return a && b ? 0 : 1;
    case 'NOR':
      return a || b ? 0 : 1;
    case 'XNOR':
      return a === b ? 1 : 0;
  }
}

function getVerilog(gate: GateType): {expr: string; snippet: string; desc: string} {
  switch (gate) {
    case 'AND':
      return {
        expr: 'A & B',
        desc: 'Outputs HIGH (1) strictly when both A and B are HIGH.',
        snippet: `module gate_and(input logic A, B, output logic Y);\n  assign Y = A & B;\nendmodule`,
      };
    case 'OR':
      return {
        expr: 'A | B',
        desc: 'Outputs HIGH (1) whenever at least one input is HIGH.',
        snippet: `module gate_or(input logic A, B, output logic Y);\n  assign Y = A | B;\nendmodule`,
      };
    case 'XOR':
      return {
        expr: 'A ^ B',
        desc: 'Outputs HIGH (1) when inputs differ — core of binary adders.',
        snippet: `module gate_xor(input logic A, B, output logic Y);\n  assign Y = A ^ B;\nendmodule`,
      };
    case 'NAND':
      return {
        expr: '~(A & B)',
        desc: 'Universal gate — outputs LOW (0) only when both inputs are HIGH.',
        snippet: `module gate_nand(input logic A, B, output logic Y);\n  assign Y = ~(A & B);\nendmodule`,
      };
    case 'NOR':
      return {
        expr: '~(A | B)',
        desc: 'Universal gate — outputs HIGH (1) only when both inputs are LOW.',
        snippet: `module gate_nor(input logic A, B, output logic Y);\n  assign Y = ~(A | B);\nendmodule`,
      };
    case 'XNOR':
      return {
        expr: '~(A ^ B)',
        desc: 'Equivalence comparator — outputs HIGH (1) when A equals B.',
        snippet: `module gate_xnor(input logic A, B, output logic Y);\n  assign Y = ~(A ^ B);\nendmodule`,
      };
  }
}

function GateSvg({gate, a, b, y}: {gate: GateType; a: 0 | 1; b: 0 | 1; y: 0 | 1}) {
  const highColorA = a ? '#06B6D4' : '#334155';
  const highColorB = b ? '#06B6D4' : '#334155';
  const highColorY = y ? '#10B981' : '#334155';
  const inverted = gate === 'NAND' || gate === 'NOR' || gate === 'XNOR';
  const isOrStyle = gate === 'OR' || gate === 'NOR' || gate === 'XOR' || gate === 'XNOR';
  const isXorStyle = gate === 'XOR' || gate === 'XNOR';

  return (
    <svg
      viewBox="0 0 420 210"
      className="h-auto w-full"
      role="img"
      aria-label={`${gate} gate schematic with A=${a}, B=${b}, output Y=${y}`}
    >
      <defs>
        <filter id="glowCyan" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="glowGreen" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect x="8" y="8" width="404" height="194" rx="8" fill="#07101E" stroke="rgba(56,189,248,0.16)" />

      <line
        x1="56"
        y1="74"
        x2={isOrStyle ? 172 : 160}
        y2="74"
        stroke={highColorA}
        strokeWidth="3.5"
        strokeLinecap="round"
        filter={a ? 'url(#glowCyan)' : undefined}
        className={a ? 'trace-animated' : ''}
      />
      <circle cx="56" cy="74" r="14" fill={a ? 'rgba(6,182,212,0.22)' : '#0F172A'} stroke={highColorA} strokeWidth="2" />
      <text x="56" y="79" textAnchor="middle" fill={a ? '#E0F2FE' : '#64748B'} fontSize="13" fontWeight="700" fontFamily="JetBrains Mono">
        {a}
      </text>
      <text x="56" y="48" textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono">
        IN A
      </text>

      <line
        x1="56"
        y1="136"
        x2={isOrStyle ? 172 : 160}
        y2="136"
        stroke={highColorB}
        strokeWidth="3.5"
        strokeLinecap="round"
        filter={b ? 'url(#glowCyan)' : undefined}
        className={b ? 'trace-animated' : ''}
      />
      <circle cx="56" cy="136" r="14" fill={b ? 'rgba(6,182,212,0.22)' : '#0F172A'} stroke={highColorB} strokeWidth="2" />
      <text x="56" y="141" textAnchor="middle" fill={b ? '#E0F2FE' : '#64748B'} fontSize="13" fontWeight="700" fontFamily="JetBrains Mono">
        {b}
      </text>
      <text x="56" y="168" textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="JetBrains Mono">
        IN B
      </text>

      {isXorStyle && (
        <path
          d="M150 52 Q178 105 150 158"
          fill="none"
          stroke={y ? '#10B981' : '#38BDF8'}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}

      {isOrStyle ? (
        <path
          d="M164 52 Q192 105 164 158 Q226 158 262 105 Q226 52 164 52 Z"
          fill={y ? 'rgba(16,185,129,0.12)' : 'rgba(15,23,42,0.9)'}
          stroke={y ? '#10B981' : '#38BDF8'}
          strokeWidth="2.6"
        />
      ) : (
        <path
          d="M160 52 H208 A53 53 0 0 1 208 158 H160 Z"
          fill={y ? 'rgba(16,185,129,0.12)' : 'rgba(15,23,42,0.9)'}
          stroke={y ? '#10B981' : '#38BDF8'}
          strokeWidth="2.6"
        />
      )}

      {inverted && (
        <circle cx="269" cy="105" r="8" fill="#07101E" stroke={y ? '#10B981' : '#38BDF8'} strokeWidth="2.6" />
      )}

      <text x={isOrStyle ? 208 : 202} y="110" textAnchor="middle" fill="#F8FAFC" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono">
        {gate}
      </text>

      <line
        x1={inverted ? 277 : 262}
        y1="105"
        x2="352"
        y2="105"
        stroke={highColorY}
        strokeWidth="3.8"
        strokeLinecap="round"
        filter={y ? 'url(#glowGreen)' : undefined}
        className={y ? 'trace-animated' : ''}
      />
      <circle cx="364" cy="105" r="18" fill={y ? 'rgba(16,185,129,0.24)' : '#0F172A'} stroke={highColorY} strokeWidth="2.4" />
      <text x="364" y="110" textAnchor="middle" fill={y ? '#D1FAE5' : '#64748B'} fontSize="15" fontWeight="700" fontFamily="JetBrains Mono">
        {y}
      </text>
      <text x="364" y="74" textAnchor="middle" fill={y ? '#34D399' : '#64748B'} fontSize="10.5" fontFamily="JetBrains Mono">
        {y ? 'HIGH' : 'LOW'}
      </text>
    </svg>
  );
}

function AdderSvg({
  full,
  a,
  b,
  cin,
}: {
  full: boolean;
  a: 0 | 1;
  b: 0 | 1;
  cin: 0 | 1;
}) {
  const s1 = (a ^ b) as 0 | 1;
  const c1 = (a & b) as 0 | 1;
  const sum = (full ? s1 ^ cin : s1) as 0 | 1;
  const c2 = (full ? s1 & cin : 0) as 0 | 1;
  const cout = (full ? c1 | c2 : c1) as 0 | 1;
  const c = (v: 0 | 1, activeColor = '#06B6D4') => (v ? activeColor : '#334155');

  return (
    <svg
      viewBox="0 0 420 210"
      className="h-auto w-full"
      role="img"
      aria-label={`${full ? 'Full' : 'Half'} adder schematic`}
    >
      <rect x="8" y="8" width="404" height="194" rx="8" fill="#07101E" stroke="rgba(56,189,248,0.16)" />

      {/* Input nodes */}
      <circle cx="40" cy="52" r="12" fill={a ? 'rgba(6,182,212,0.22)' : '#0F172A'} stroke={c(a)} strokeWidth="2" />
      <text x="40" y="56" textAnchor="middle" fill={a ? '#E0F2FE' : '#64748B'} fontSize="11" fontFamily="JetBrains Mono" fontWeight="700">{a}</text>
      <text x="40" y="34" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="JetBrains Mono">A</text>

      <circle cx="40" cy="108" r="12" fill={b ? 'rgba(6,182,212,0.22)' : '#0F172A'} stroke={c(b)} strokeWidth="2" />
      <text x="40" y="112" textAnchor="middle" fill={b ? '#E0F2FE' : '#64748B'} fontSize="11" fontFamily="JetBrains Mono" fontWeight="700">{b}</text>
      <text x="40" y="90" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="JetBrains Mono">B</text>

      {full && (
        <>
          <circle cx="40" cy="164" r="12" fill={cin ? 'rgba(6,182,212,0.22)' : '#0F172A'} stroke={c(cin)} strokeWidth="2" />
          <text x="40" y="168" textAnchor="middle" fill={cin ? '#E0F2FE' : '#64748B'} fontSize="11" fontFamily="JetBrains Mono" fontWeight="700">{cin}</text>
          <text x="40" y="146" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="JetBrains Mono">Cin</text>
        </>
      )}

      {/* Wires into stage 1 */}
      <path d="M52 52 H118" stroke={c(a)} strokeWidth="2.4" className={a ? 'trace-animated' : ''} />
      <path d="M52 108 H84 V72 H118" fill="none" stroke={c(b)} strokeWidth="2.4" className={b ? 'trace-animated' : ''} />
      <path d="M96 52 V132 H118" fill="none" stroke={c(a)} strokeWidth="2.2" />
      <path d="M84 108 V152 H118" fill="none" stroke={c(b)} strokeWidth="2.2" />

      {/* Stage 1 XOR & AND blocks */}
      <rect x="118" y="42" width="66" height="40" rx="5" fill={s1 ? 'rgba(16,185,129,0.16)' : '#0F172A'} stroke={c(s1, '#10B981')} strokeWidth="1.8" />
      <text x="151" y="66" textAnchor="middle" fill="#F8FAFC" fontSize="11" fontFamily="JetBrains Mono" fontWeight="700">XOR1</text>

      <rect x="118" y="122" width="66" height="40" rx="5" fill={c1 ? 'rgba(245,158,11,0.16)' : '#0F172A'} stroke={c(c1, '#F59E0B')} strokeWidth="1.8" />
      <text x="151" y="146" textAnchor="middle" fill="#F8FAFC" fontSize="11" fontFamily="JetBrains Mono" fontWeight="700">AND1</text>

      {full ? (
        <>
          {/* Stage 2 XOR2 / AND2 / OR */}
          <path d="M184 62 H234" stroke={c(s1, '#10B981')} strokeWidth="2.4" className={s1 ? 'trace-animated' : ''} />
          <path d="M206 62 V104 H234" fill="none" stroke={c(s1, '#10B981')} strokeWidth="2" />
          <path d="M52 164 H216 V78 H234" fill="none" stroke={c(cin)} strokeWidth="2" opacity="0.85" />
          <path d="M216 122 H234" fill="none" stroke={c(cin)} strokeWidth="2" opacity="0.85" />

          <rect x="234" y="42" width="62" height="44" rx="5" fill={sum ? 'rgba(16,185,129,0.18)' : '#0F172A'} stroke={c(sum, '#10B981')} strokeWidth="1.8" />
          <text x="265" y="68" textAnchor="middle" fill="#F8FAFC" fontSize="10.5" fontFamily="JetBrains Mono" fontWeight="700">XOR2</text>

          <rect x="234" y="96" width="62" height="36" rx="5" fill={c2 ? 'rgba(245,158,11,0.18)' : '#0F172A'} stroke={c(c2, '#F59E0B')} strokeWidth="1.8" />
          <text x="265" y="118" textAnchor="middle" fill="#F8FAFC" fontSize="10.5" fontFamily="JetBrains Mono" fontWeight="700">AND2</text>

          <path d="M184 142 H296 V148 H306" fill="none" stroke={c(c1, '#F59E0B')} strokeWidth="2.2" />
          <path d="M296 114 H306 V132" fill="none" stroke={c(c2, '#F59E0B')} strokeWidth="2.2" />

          <rect x="306" y="124" width="44" height="38" rx="5" fill={cout ? 'rgba(245,158,11,0.22)' : '#0F172A'} stroke={c(cout, '#F59E0B')} strokeWidth="1.8" />
          <text x="328" y="147" textAnchor="middle" fill="#F8FAFC" fontSize="10.5" fontFamily="JetBrains Mono" fontWeight="700">OR</text>

          <line x1="296" y1="64" x2="366" y2="64" stroke={c(sum, '#10B981')} strokeWidth="3" className={sum ? 'trace-animated' : ''} />
          <line x1="350" y1="143" x2="366" y2="143" stroke={c(cout, '#F59E0B')} strokeWidth="3" className={cout ? 'trace-animated' : ''} />
        </>
      ) : (
        <>
          <line x1="184" y1="62" x2="366" y2="62" stroke={c(sum, '#10B981')} strokeWidth="3" className={sum ? 'trace-animated' : ''} />
          <line x1="184" y1="142" x2="366" y2="142" stroke={c(cout, '#F59E0B')} strokeWidth="3" className={cout ? 'trace-animated' : ''} />
        </>
      )}

      {/* Output Sum */}
      <circle cx="382" cy="64" r="15" fill={sum ? 'rgba(16,185,129,0.24)' : '#0F172A'} stroke={c(sum, '#10B981')} strokeWidth="2.2" />
      <text x="382" y="68" textAnchor="middle" fill={sum ? '#D1FAE5' : '#64748B'} fontSize="13" fontWeight="700" fontFamily="JetBrains Mono">{sum}</text>
      <text x="382" y="42" textAnchor="middle" fill="#6EE7B7" fontSize="9.5" fontFamily="JetBrains Mono">SUM</text>

      {/* Output Carry */}
      <circle cx="382" cy="143" r="15" fill={cout ? 'rgba(245,158,11,0.24)' : '#0F172A'} stroke={c(cout, '#F59E0B')} strokeWidth="2.2" />
      <text x="382" y="147" textAnchor="middle" fill={cout ? '#FEF3C7' : '#64748B'} fontSize="13" fontWeight="700" fontFamily="JetBrains Mono">{cout}</text>
      <text x="382" y="172" textAnchor="middle" fill="#FCD34D" fontSize="9.5" fontFamily="JetBrains Mono">COUT</text>
    </svg>
  );
}

const TRUTH_ROWS_2: [0 | 1, 0 | 1][] = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];

const TRUTH_ROWS_3: [0 | 1, 0 | 1, 0 | 1][] = [
  [0, 0, 0],
  [0, 0, 1],
  [0, 1, 0],
  [0, 1, 1],
  [1, 0, 0],
  [1, 0, 1],
  [1, 1, 0],
  [1, 1, 1],
];

function LogicAnalyzerStrip({
  mode,
  gate,
  samples,
  onClear,
}: {
  mode: LabMode;
  gate: GateType;
  samples: WaveSample[];
  onClear: () => void;
}) {
  const channels: {label: string; color: string; get: (s: WaveSample) => 0 | 1}[] =
    mode === 'single'
      ? [
          {label: 'A', color: '#06B6D4', get: (s) => s.a},
          {label: 'B', color: '#38BDF8', get: (s) => s.b},
          {label: gate, color: '#10B981', get: (s) => s.out1},
        ]
      : mode === 'half-adder'
      ? [
          {label: 'A', color: '#06B6D4', get: (s) => s.a},
          {label: 'B', color: '#38BDF8', get: (s) => s.b},
          {label: 'SUM', color: '#10B981', get: (s) => s.out1},
          {label: 'COUT', color: '#F59E0B', get: (s) => s.out2},
        ]
      : [
          {label: 'A', color: '#06B6D4', get: (s) => s.a},
          {label: 'B', color: '#38BDF8', get: (s) => s.b},
          {label: 'Cin', color: '#A78BFA', get: (s) => s.cin},
          {label: 'SUM', color: '#10B981', get: (s) => s.out1},
          {label: 'COUT', color: '#F59E0B', get: (s) => s.out2},
        ];

  const rowH = 30;
  const labelW = 54;
  const padX = 12;
  const width = 920;
  const plotW = width - labelW - padX * 2;
  const height = channels.length * rowH + 22;
  const stepW = plotW / MAX_SAMPLES;

  const buildWavePath = (vals: (0 | 1)[], baseY: number) => {
    if (vals.length === 0) return '';
    const hi = baseY + 6;
    const lo = baseY + rowH - 7;
    const startX = labelW + padX + (MAX_SAMPLES - vals.length) * stepW;
    let d = `M ${startX} ${vals[0] ? hi : lo}`;
    for (let i = 0; i < vals.length; i++) {
      const y = vals[i] ? hi : lo;
      const xNext = startX + (i + 1) * stepW;
      if (i > 0 && vals[i] !== vals[i - 1]) {
        d += ` V ${y}`;
      }
      d += ` H ${xNext}`;
    }
    return d;
  };

  const latest = samples[samples.length - 1];

  return (
    <div className="cad-panel-solid mt-6 rounded-lg p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-white">Live Digital Timing Analyzer</h3>
          <p className="text-xs text-slate-400">
            Captures the last {MAX_SAMPLES} input &amp; output transitions in real time. Toggle inputs or start the clock to inspect edges.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {latest && (
            <span className="font-mono text-[11px] text-slate-300 tabular-nums">
              Samples: <strong className="text-cyan-400">{samples.length}/{MAX_SAMPLES}</strong>
            </span>
          )}
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-sky-400/20 bg-slate-900 px-3 text-xs font-medium text-slate-300 whitespace-nowrap shrink-0 transition-colors hover:border-rose-400/50 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Trace
          </button>
        </div>
      </div>

      <div className="mt-3 overflow-x-auto rounded-md border border-sky-400/15 bg-[#07101E] p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[600px]"
          role="img"
          aria-label="Digital timing waveform analyzer"
        >
          {/* Vertical time grid */}
          {Array.from({length: MAX_SAMPLES + 1}).map((_, i) => (
            <line
              key={i}
              x1={labelW + padX + i * stepW}
              y1={6}
              x2={labelW + padX + i * stepW}
              y2={height - 16}
              stroke="rgba(56,189,248,0.08)"
              strokeWidth="1"
            />
          ))}

          {channels.map((ch, rowIdx) => {
            const topY = 6 + rowIdx * rowH;
            const vals = samples.map(ch.get);
            const curr = vals[vals.length - 1] ?? 0;
            const path = buildWavePath(vals, topY);
            return (
              <g key={ch.label}>
                <line
                  x1={labelW + padX}
                  y1={topY + rowH}
                  x2={width - padX}
                  y2={topY + rowH}
                  stroke="rgba(56,189,248,0.12)"
                  strokeWidth="1"
                />
                <text
                  x={10}
                  y={topY + rowH / 2 + 4}
                  fill={ch.color}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="JetBrains Mono"
                >
                  {ch.label}
                </text>
                <text
                  x={labelW - 4}
                  y={topY + rowH / 2 + 4}
                  textAnchor="end"
                  fill={curr ? ch.color : '#64748B'}
                  fontSize="10"
                  fontFamily="JetBrains Mono"
                >
                  {curr}
                </text>
                {path && (
                  <path
                    d={path}
                    fill="none"
                    stroke={ch.color}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                )}
              </g>
            );
          })}

          <text
            x={labelW + padX}
            y={height - 4}
            fill="#64748B"
            fontSize="9.5"
            fontFamily="JetBrains Mono"
          >
            ← OLDER
          </text>
          <text
            x={width - padX}
            y={height - 4}
            textAnchor="end"
            fill="#38BDF8"
            fontSize="9.5"
            fontFamily="JetBrains Mono"
          >
            LATEST EDGE →
          </text>
        </svg>
      </div>
    </div>
  );
}

export function LogicGateLab({onNotify}: LogicGateLabProps) {
  const [mode, setMode] = useState<LabMode>('single');
  const [gate, setGate] = useState<GateType>('AND');
  const [a, setA] = useState<0 | 1>(1);
  const [b, setB] = useState<0 | 1>(1);
  const [cin, setCin] = useState<0 | 1>(0);
  const [cycling, setCycling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [samples, setSamples] = useState<WaveSample[]>([
    {a: 0, b: 0, cin: 0, out1: 0, out2: 0},
    {a: 0, b: 1, cin: 0, out1: 0, out2: 0},
    {a: 1, b: 0, cin: 0, out1: 0, out2: 0},
  ]);

  const y = evalGate(gate, a, b);
  const sum = (mode === 'full-adder' ? a ^ b ^ cin : a ^ b) as 0 | 1;
  const cout = (mode === 'full-adder' ? (a & b) | (cin & (a ^ b)) : a & b) as 0 | 1;

  useEffect(() => {
    const out1: 0 | 1 = mode === 'single' ? evalGate(gate, a, b) : ((mode === 'full-adder' ? a ^ b ^ cin : a ^ b) as 0 | 1);
    const out2: 0 | 1 = mode === 'single' ? 0 : ((mode === 'full-adder' ? (a & b) | (cin & (a ^ b)) : a & b) as 0 | 1);
    setSamples((prev) => {
      const next = [...prev, {a, b, cin, out1, out2}];
      return next.length > MAX_SAMPLES ? next.slice(next.length - MAX_SAMPLES) : next;
    });
  }, [a, b, cin, gate, mode]);

  const verilog = useMemo(() => {
    if (mode === 'half-adder') {
      return {
        expr: 'S = A ^ B, Cout = A & B',
        desc: 'Adds two 1-bit inputs to produce Sum and Carry-Out bits.',
        snippet: `module half_adder(input logic A, B, output logic Sum, Cout);\n  assign Sum  = A ^ B;\n  assign Cout = A & B;\nendmodule`,
      };
    }
    if (mode === 'full-adder') {
      return {
        expr: 'S = A ^ B ^ Cin',
        desc: 'Chains 3 bits (A, B, Carry-In) — the core building block of CPU ALUs.',
        snippet: `module full_adder(input logic A, B, Cin, output logic Sum, Cout);\n  assign Sum  = A ^ B ^ Cin;\n  assign Cout = (A & B) | (Cin & (A ^ B));\nendmodule`,
      };
    }
    return getVerilog(gate);
  }, [mode, gate]);

  useEffect(() => {
    if (!cycling) return;
    const isFull = mode === 'full-adder';
    const maxMask = isFull ? 7 : 3;
    let step = isFull ? (a << 2) | (b << 1) | cin : (a << 1) | b;
    const id = window.setInterval(() => {
      step = (step + 1) & maxMask;
      if (isFull) {
        setA(((step >> 2) & 1) as 0 | 1);
        setB(((step >> 1) & 1) as 0 | 1);
        setCin((step & 1) as 0 | 1);
      } else {
        setA(((step >> 1) & 1) as 0 | 1);
        setB((step & 1) as 0 | 1);
      }
    }, 950);
    return () => window.clearInterval(id);
  }, [cycling, mode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(verilog.snippet);
      setCopied(true);
      onNotify(
        `Copied ${mode === 'single' ? gate : mode === 'half-adder' ? 'Half Adder' : 'Full Adder'} Verilog HDL`,
        'emerald'
      );
      setTimeout(() => setCopied(false), 1600);
    } catch {
      onNotify('Copy failed — select code manually', 'amber');
    }
  };

  return (
    <section
      id="logic-lab"
      className="section-perf border-b border-sky-400/12 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-cyan-400">
              Boolean &amp; Arithmetic Simulator
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              Interactive Logic Gate &amp; Verilog Lab
            </h2>
            <p className="mt-2 text-sm text-slate-400 sm:text-base">
              Test all 6 fundamental gates or switch into multi-gate Half Adder and Full Adder
              circuits with live glowing traces and synthesizable Verilog HDL.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-sky-400/15 bg-[#0F172A] p-1">
            {[
              {id: 'single' as LabMode, label: 'Single Gate'},
              {id: 'half-adder' as LabMode, label: 'Half Adder'},
              {id: 'full-adder' as LabMode, label: 'Full Adder'},
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setCycling(false);
                  setMode(m.id);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  mode === m.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {mode === 'single' && (
          <div className="mt-5 flex flex-wrap items-center gap-1.5">
            {GATES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGate(g)}
                className={`rounded-md border px-3.5 py-1.5 font-mono text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  gate === g
                    ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                    : 'border-sky-400/15 bg-[#0F172A] text-slate-300 hover:border-cyan-400/40 hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="cad-panel-solid flex flex-col justify-between rounded-lg p-5 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">{verilog.desc}</span>
              <span className="font-mono text-emerald-400">
                {mode === 'single'
                  ? `Y = ${verilog.expr} → ${y} (${y ? 'HIGH' : 'LOW'})`
                  : `Sum = ${sum}, Cout = ${cout} (${(cout << 1) | sum}₂)`}
              </span>
            </div>

            {mode === 'single' ? (
              <GateSvg gate={gate} a={a} b={b} y={y} />
            ) : (
              <AdderSvg full={mode === 'full-adder'} a={a} b={b} cin={cin} />
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-sky-400/12 pt-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setCycling(false);
                    setA((prev) => (prev ? 0 : 1));
                  }}
                  aria-pressed={a === 1}
                  className={`inline-flex h-10 items-center gap-2 rounded-md border px-3.5 font-mono text-xs font-semibold transition-colors ${
                    a
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  <span>A</span>
                  <span className="rounded bg-slate-950/70 px-1.5 py-0.5 tabular-nums">
                    {a} {a ? 'HIGH' : 'LOW'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCycling(false);
                    setB((prev) => (prev ? 0 : 1));
                  }}
                  aria-pressed={b === 1}
                  className={`inline-flex h-10 items-center gap-2 rounded-md border px-3.5 font-mono text-xs font-semibold transition-colors ${
                    b
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  <span>B</span>
                  <span className="rounded bg-slate-950/70 px-1.5 py-0.5 tabular-nums">
                    {b} {b ? 'HIGH' : 'LOW'}
                  </span>
                </button>

                {mode === 'full-adder' && (
                  <button
                    type="button"
                    onClick={() => {
                      setCycling(false);
                      setCin((prev) => (prev ? 0 : 1));
                    }}
                    aria-pressed={cin === 1}
                    className={`inline-flex h-10 items-center gap-2 rounded-md border px-3.5 font-mono text-xs font-semibold transition-colors ${
                      cin
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    <span>Cin</span>
                    <span className="rounded bg-slate-950/70 px-1.5 py-0.5 tabular-nums">
                      {cin}
                    </span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCycling((c) => !c)}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-md border px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    cycling
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                      : 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300 hover:bg-emerald-500/20'
                  }`}
                >
                  {cycling ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {cycling ? 'Stop Clock' : 'Clock Pulse Auto-Cycle'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCycling(false);
                    setA(0);
                    setB(0);
                    setCin(0);
                  }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-sky-400/15 bg-slate-900 text-slate-400 hover:text-white"
                  aria-label="Reset inputs"
                  title="Reset inputs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-5 lg:col-span-5">
            <div className="cad-panel-solid rounded-lg p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Live Truth Table</h3>
                <span className="font-mono text-xs text-slate-400">
                  {mode === 'full-adder' ? '8 states' : '4 states'}
                </span>
              </div>

              <div className="mt-3 max-h-[195px] overflow-y-auto pr-1">
                {mode === 'single' ? (
                  <table className="w-full border-collapse text-left font-mono text-xs tabular-nums">
                    <thead>
                      <tr className="border-b border-sky-400/15 text-slate-400">
                        <th className="py-2 font-medium">A</th>
                        <th className="py-2 font-medium">B</th>
                        <th className="py-2 font-medium">Y</th>
                        <th className="py-2 text-right font-medium">State</th>
                      </tr>
                    </thead>
                    <tbody>
                      {TRUTH_ROWS_2.map(([ra, rb]) => {
                        const ry = evalGate(gate, ra, rb);
                        const active = ra === a && rb === b;
                        return (
                          <tr
                            key={`${ra}${rb}`}
                            onClick={() => {
                              setCycling(false);
                              setA(ra);
                              setB(rb);
                            }}
                            className={`cursor-pointer border-b border-sky-400/10 last:border-b-0 transition-colors ${
                              active
                                ? 'bg-cyan-500/15 text-white'
                                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                            }`}
                          >
                            <td className="py-2 font-semibold">{ra}</td>
                            <td className="py-2 font-semibold">{rb}</td>
                            <td className={`py-2 font-bold ${ry ? 'text-emerald-400' : 'text-slate-400'}`}>{ry}</td>
                            <td className="py-2 text-right">
                              {active ? <span className="text-cyan-300">Active · {ry ? 'HIGH' : 'LOW'}</span> : ry ? 'HIGH' : 'LOW'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : mode === 'half-adder' ? (
                  <table className="w-full border-collapse text-left font-mono text-xs tabular-nums">
                    <thead>
                      <tr className="border-b border-sky-400/15 text-slate-400">
                        <th className="py-2 font-medium">A</th>
                        <th className="py-2 font-medium">B</th>
                        <th className="py-2 font-medium">Sum</th>
                        <th className="py-2 font-medium">Cout</th>
                        <th className="py-2 text-right font-medium">Dec</th>
                      </tr>
                    </thead>
                    <tbody>
                      {TRUTH_ROWS_2.map(([ra, rb]) => {
                        const rs = ra ^ rb;
                        const rc = ra & rb;
                        const active = ra === a && rb === b;
                        return (
                          <tr
                            key={`${ra}${rb}`}
                            onClick={() => {
                              setCycling(false);
                              setA(ra);
                              setB(rb);
                            }}
                            className={`cursor-pointer border-b border-sky-400/10 last:border-b-0 transition-colors ${
                              active ? 'bg-cyan-500/15 text-white' : 'text-slate-400 hover:bg-slate-800/60'
                            }`}
                          >
                            <td className="py-2 font-semibold">{ra}</td>
                            <td className="py-2 font-semibold">{rb}</td>
                            <td className={`py-2 font-bold ${rs ? 'text-emerald-400' : ''}`}>{rs}</td>
                            <td className={`py-2 font-bold ${rc ? 'text-amber-300' : ''}`}>{rc}</td>
                            <td className="py-2 text-right text-cyan-300">{ra + rb}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full border-collapse text-left font-mono text-xs tabular-nums">
                    <thead>
                      <tr className="border-b border-sky-400/15 text-slate-400">
                        <th className="py-1.5 font-medium">A</th>
                        <th className="py-1.5 font-medium">B</th>
                        <th className="py-1.5 font-medium">Cin</th>
                        <th className="py-1.5 font-medium">Sum</th>
                        <th className="py-1.5 font-medium">Cout</th>
                      </tr>
                    </thead>
                    <tbody>
                      {TRUTH_ROWS_3.map(([ra, rb, rcin]) => {
                        const total = ra + rb + rcin;
                        const rs = total & 1;
                        const rc = total >> 1;
                        const active = ra === a && rb === b && rcin === cin;
                        return (
                          <tr
                            key={`${ra}${rb}${rcin}`}
                            onClick={() => {
                              setCycling(false);
                              setA(ra);
                              setB(rb);
                              setCin(rcin);
                            }}
                            className={`cursor-pointer border-b border-sky-400/10 last:border-b-0 transition-colors ${
                              active ? 'bg-cyan-500/15 text-white' : 'text-slate-400 hover:bg-slate-800/60'
                            }`}
                          >
                            <td className="py-1.5 font-semibold">{ra}</td>
                            <td className="py-1.5 font-semibold">{rb}</td>
                            <td className="py-1.5 font-semibold">{rcin}</td>
                            <td className={`py-1.5 font-bold ${rs ? 'text-emerald-400' : ''}`}>{rs}</td>
                            <td className={`py-1.5 font-bold ${rc ? 'text-amber-300' : ''}`}>{rc}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="cad-panel-solid flex-1 rounded-lg p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">Verilog HDL Output</h3>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-sky-400/20 bg-slate-900 px-3 text-xs font-medium text-cyan-300 whitespace-nowrap shrink-0 transition-colors hover:border-cyan-400/50 hover:text-white"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy Verilog'}
                </button>
              </div>
              <pre className="mt-3 overflow-x-auto rounded-md border border-sky-400/15 bg-[#07101E] p-3.5 font-mono text-xs leading-relaxed text-emerald-300">
                <code>{verilog.snippet}</code>
              </pre>
            </div>
          </div>
        </div>

        <LogicAnalyzerStrip
          mode={mode}
          gate={gate}
          samples={samples}
          onClear={() =>
            setSamples([
              {
                a,
                b,
                cin,
                out1: mode === 'single' ? y : sum,
                out2: mode === 'single' ? 0 : cout,
              },
            ])
          }
        />
      </div>
    </section>
  );
}
