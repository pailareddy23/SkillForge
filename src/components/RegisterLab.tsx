import {useMemo, useState} from 'react';
import {Check, Copy, RotateCcw} from 'lucide-react';

interface RegisterLabProps {
  onNotify: (text: string, tone?: 'cyan' | 'emerald' | 'amber' | 'rose') => void;
}

type BitOp = 'AND' | 'OR' | 'XOR';

const BITS = [7, 6, 5, 4, 3, 2, 1, 0] as const;

function toBin8(n: number): string {
  return (n & 0xff).toString(2).padStart(8, '0');
}

function toHex8(n: number): string {
  return `0x${(n & 0xff).toString(16).toUpperCase().padStart(2, '0')}`;
}

function toSigned8(n: number): number {
  const v = n & 0xff;
  return v >= 128 ? v - 256 : v;
}

export function RegisterLab({onNotify}: RegisterLabProps) {
  const [regA, setRegA] = useState(0b00101010); // 42 = 0x2A
  const [regB, setRegB] = useState(0b00110011); // 51 = 0x33
  const [op, setOp] = useState<BitOp>('OR');
  const [copied, setCopied] = useState(false);

  const toggleBitA = (bit: number) => setRegA((v) => v ^ (1 << bit));
  const toggleBitB = (bit: number) => setRegB((v) => v ^ (1 << bit));

  const result = useMemo(() => {
    if (op === 'AND') return (regA & regB) & 0xff;
    if (op === 'XOR') return (regA ^ regB) & 0xff;
    return (regA | regB) & 0xff;
  }, [op, regA, regB]);

  const opSymbol = op === 'AND' ? '&' : op === 'XOR' ? '^' : '|';
  const asciiChar =
    regA >= 32 && regA <= 126 ? `'${String.fromCharCode(regA)}'` : 'non-print';

  const cSnippet = [
    `// AVR / Arduino Hardware Register Bitwise Operation`,
    `uint8_t PORTB_VAL = ${toHex8(regA)};  // 0b${toBin8(regA)} (${regA})`,
    `uint8_t MASK      = ${toHex8(regB)};  // 0b${toBin8(regB)} (${regB})`,
    `PORTB_VAL ${opSymbol}= MASK;          // -> ${toHex8(result)} (0b${toBin8(result)})`,
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cSnippet);
      setCopied(true);
      onNotify('Copied C register snippet', 'emerald');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      onNotify('Clipboard unavailable — select code manually', 'amber');
    }
  };

  return (
    <section
      id="register-lab"
      className="section-perf border-b border-sky-400/12 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-cyan-400">
              Low-Level Firmware Studio
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              Interactive 8-Bit Register &amp; Bitwise Lab
            </h2>
            <p className="mt-2 text-sm text-slate-400 sm:text-base">
              Flip individual GPIO register bits, convert between binary, hex, signed int8, and
              ASCII live, and preview bitmasks before writing bare-metal C or Verilog.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              {label: '<< 1', fn: () => setRegA((v) => (v << 1) & 0xff)},
              {label: '>> 1', fn: () => setRegA((v) => (v >>> 1) & 0xff)},
              {label: '~ NOT', fn: () => setRegA((v) => (~v) & 0xff)},
              {label: '0xFF', fn: () => setRegA(0xff)},
              {label: '0x00', fn: () => setRegA(0x00)},
            ]).map((act) => (
              <button
                key={act.label}
                type="button"
                onClick={act.fn}
                className="h-9 rounded-md border border-sky-400/20 bg-[#0F172A] px-3 font-mono text-xs font-semibold text-cyan-300 whitespace-nowrap shrink-0 transition-colors hover:border-cyan-400/60 hover:text-white"
              >
                {act.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setRegA(0b00101010);
                setRegB(0b00110011);
                setOp('OR');
              }}
              aria-label="Reset register bits"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-sky-400/18 bg-slate-900 text-slate-400 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-7 grid gap-6 lg:grid-cols-12">
          <div className="cad-panel-solid space-y-6 rounded-lg p-5 lg:col-span-8">
            {/* Register A */}
            <div>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-white">
                  Register A <span className="font-mono text-cyan-400">(PORTB)</span>
                </span>
                <span className="font-mono text-slate-300 tabular-nums">
                  {toHex8(regA)} · {regA} dec · {toSigned8(regA)} int8 · {asciiChar}
                </span>
              </div>
              <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
                {BITS.map((bit) => {
                  const on = Boolean((regA >> bit) & 1);
                  return (
                    <button
                      key={`a-${bit}`}
                      type="button"
                      onClick={() => toggleBitA(bit)}
                      aria-pressed={on}
                      className={`flex flex-col items-center justify-center rounded-md border py-2.5 font-mono transition-colors ${
                        on
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                          : 'border-sky-400/15 bg-[#07101E] text-slate-500 hover:border-cyan-400/40 hover:text-slate-300'
                      }`}
                    >
                      <span className="text-[10px] text-slate-400">b{bit}</span>
                      <span className="mt-0.5 text-lg font-bold tabular-nums">{on ? 1 : 0}</span>
                      <span className="text-[9px] opacity-75">{1 << bit}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Operator Selector */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-sky-400/12 py-3">
              <span className="text-xs font-medium text-slate-300">Bitwise Mask Operation</span>
              <div className="flex items-center gap-1.5">
                {(['AND', 'OR', 'XOR'] as BitOp[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setOp(m)}
                    className={`rounded-md border px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                      op === m
                        ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                        : 'border-sky-400/18 bg-[#091221] text-slate-300 hover:border-emerald-400/45'
                    }`}
                  >
                    {m} ({m === 'AND' ? '&' : m === 'XOR' ? '^' : '|'})
                  </button>
                ))}
              </div>
            </div>

            {/* Register B Mask */}
            <div>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-white">
                  Mask B <span className="font-mono text-amber-300">(Bitmask)</span>
                </span>
                <span className="font-mono text-slate-300 tabular-nums">
                  {toHex8(regB)} · 0b{toBin8(regB)} · {regB} dec
                </span>
              </div>
              <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
                {BITS.map((bit) => {
                  const on = Boolean((regB >> bit) & 1);
                  return (
                    <button
                      key={`b-${bit}`}
                      type="button"
                      onClick={() => toggleBitB(bit)}
                      aria-pressed={on}
                      className={`flex flex-col items-center justify-center rounded-md border py-2 font-mono transition-colors ${
                        on
                          ? 'border-amber-400 bg-amber-500/18 text-amber-100'
                          : 'border-sky-400/15 bg-[#07101E] text-slate-500 hover:border-amber-400/40 hover:text-slate-300'
                      }`}
                    >
                      <span className="text-[10px] text-slate-400">b{bit}</span>
                      <span className="mt-0.5 text-base font-bold tabular-nums">{on ? 1 : 0}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Result Strip */}
            <div className="rounded-md border border-emerald-500/30 bg-[#07131A] p-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-emerald-300">
                  Result (A {opSymbol} B)
                </span>
                <span className="font-mono text-sm font-bold text-white tabular-nums">
                  {toHex8(result)} <span className="text-slate-500">|</span> 0b{toBin8(result)}{' '}
                  <span className="text-slate-500">|</span> {result}
                </span>
              </div>
              <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
                {BITS.map((bit) => {
                  const on = Boolean((result >> bit) & 1);
                  return (
                    <div
                      key={`r-${bit}`}
                      className={`flex h-9 items-center justify-center rounded border font-mono text-sm font-bold tabular-nums ${
                        on
                          ? 'border-emerald-400 bg-emerald-500/22 text-emerald-200'
                          : 'border-slate-800 bg-[#060C15] text-slate-600'
                      }`}
                    >
                      {on ? 1 : 0}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="cad-panel-solid flex flex-col justify-between gap-5 rounded-lg p-5 lg:col-span-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">C / Arduino Snippet</h3>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-sky-400/20 bg-slate-900 px-3 text-xs font-medium text-cyan-300 whitespace-nowrap shrink-0 hover:border-cyan-400/50 hover:text-white"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy C'}
                </button>
              </div>
              <pre className="mt-3 overflow-x-auto rounded-md border border-sky-400/15 bg-[#07101E] p-3.5 font-mono text-[11px] leading-relaxed text-emerald-300">
                <code>{cSnippet}</code>
              </pre>
            </div>

            <div className="space-y-2.5 border-t border-sky-400/12 pt-4 text-xs text-slate-400">
              <div className="flex justify-between">
                <span>Set bit(s) safely</span>
                <code className="font-mono text-cyan-300">REG |= (1 &lt;&lt; n)</code>
              </div>
              <div className="flex justify-between">
                <span>Clear bit(s) safely</span>
                <code className="font-mono text-amber-300">REG &amp;= ~(1 &lt;&lt; n)</code>
              </div>
              <div className="flex justify-between">
                <span>Toggle pin / flag</span>
                <code className="font-mono text-emerald-300">REG ^= (1 &lt;&lt; n)</code>
              </div>
              <div className="flex justify-between">
                <span>Read bit state</span>
                <code className="font-mono text-sky-300">(REG &gt;&gt; n) &amp; 1</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
