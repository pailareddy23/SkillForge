import {useMemo, useState} from 'react';
import {AlertTriangle, Check, CheckCircle2, Copy, RotateCcw} from 'lucide-react';

type ToolTab = 'resistor' | 'led' | 'divider' | 'battery' | 'pwm' | 'trace' | 'i2c';

interface I2cDevice {
  id: string;
  name: string;
  addr: number;
  altAddr?: number;
  fixNote: string;
}

const I2C_DEVICES: I2cDevice[] = [
  {id: 'oled', name: 'OLED SSD1306', addr: 0x3c, altAddr: 0x3d, fixNote: 'Move solder jumper to 0x3D.'},
  {id: 'bme280', name: 'BME280 / BMP280', addr: 0x76, altAddr: 0x77, fixNote: 'Tie SDO HIGH for 0x77.'},
  {id: 'mpu6050', name: 'MPU6050 IMU', addr: 0x68, altAddr: 0x69, fixNote: 'Pull AD0 HIGH to switch to 0x69.'},
  {id: 'ds3231', name: 'DS3231 RTC', addr: 0x68, fixNote: 'Fixed 0x68 — shift MPU6050 AD0 or use TCA9548A mux.'},
  {id: 'pca9685', name: 'PCA9685 Servo', addr: 0x40, altAddr: 0x41, fixNote: 'Bridge A0–A5 pads (0x40–0x7F).'},
  {id: 'ina219', name: 'INA219 Current', addr: 0x40, altAddr: 0x41, fixNote: 'Bridge A0 pad to move to 0x41 / 0x44.'},
  {id: 'lcd1602', name: 'LCD 16×2 (PCF8574)', addr: 0x27, altAddr: 0x3f, fixNote: 'Bridge A0–A2 pads to select 0x20–0x27.'},
  {id: 'bh1750', name: 'BH1750 Lux', addr: 0x23, altAddr: 0x5c, fixNote: 'Pull ADDR HIGH for 0x5C.'},
  {id: 'sht31', name: 'SHT31 Temp/RH', addr: 0x44, altAddr: 0x45, fixNote: 'Pull ADDR HIGH for 0x45.'},
  {id: 'ads1115', name: 'ADS1115 16-bit ADC', addr: 0x48, altAddr: 0x49, fixNote: 'Connect ADDR to VDD for 0x49.'},
  {id: 'max30102', name: 'MAX30102 SpO2', addr: 0x57, fixNote: 'Fixed 0x57 — pair with TCA9548A if stacking 2.'},
  {id: 'mlx90614', name: 'MLX90614 IR Temp', addr: 0x5a, fixNote: 'Fixed default 0x5A (EEPROM reprogrammable).'},
  {id: 'vl53l0x', name: 'VL53L0X ToF Laser', addr: 0x29, fixNote: 'Use XSHUT pin sequence to reassign dynamically.'},
  {id: 'as5600', name: 'AS5600 Mag Encoder', addr: 0x36, fixNote: 'Fixed 0x36 — use TCA9548A mux for multi-motor.'},
  {id: 'pn532', name: 'PN532 NFC Reader', addr: 0x24, fixNote: 'Fixed 0x24 in I2C DIP mode.'},
  {id: 'tca9548', name: 'TCA9548A 8-Ch Mux', addr: 0x70, altAddr: 0x71, fixNote: 'Solves ANY address collision across 8 buses.'},
];

const BAND_COLORS: {
  id: number;
  name: string;
  hex: string;
  text: string;
  multLabel: string;
  mult: number;
  tol?: string;
}[] = [
  {id: 0, name: 'Black', hex: '#1E293B', text: '#E2E8F0', multLabel: '×1Ω', mult: 1},
  {id: 1, name: 'Brown', hex: '#78350F', text: '#FEF3C7', multLabel: '×10Ω', mult: 10, tol: '±1%'},
  {id: 2, name: 'Red', hex: '#DC2626', text: '#FEE2E2', multLabel: '×100Ω', mult: 100, tol: '±2%'},
  {id: 3, name: 'Orange', hex: '#EA580C', text: '#FFEDD5', multLabel: '×1kΩ', mult: 1000},
  {id: 4, name: 'Yellow', hex: '#EAB308', text: '#1E293B', multLabel: '×10kΩ', mult: 10000},
  {id: 5, name: 'Green', hex: '#16A34A', text: '#DCFCE7', multLabel: '×100kΩ', mult: 100000, tol: '±0.5%'},
  {id: 6, name: 'Blue', hex: '#2563EB', text: '#DBEAFE', multLabel: '×1MΩ', mult: 1000000, tol: '±0.25%'},
  {id: 7, name: 'Violet', hex: '#7C3AED', text: '#EDE9FE', multLabel: '×10MΩ', mult: 10000000, tol: '±0.1%'},
  {id: 8, name: 'Gray', hex: '#64748B', text: '#F1F5F9', multLabel: '×100MΩ', mult: 100000000},
  {id: 9, name: 'White', hex: '#F8FAFC', text: '#0F172A', multLabel: '×1GΩ', mult: 1000000000},
];

const TOL_BANDS = [
  {id: 'gold', name: 'Gold', hex: '#CA8A04', tol: '±5%'},
  {id: 'silver', name: 'Silver', hex: '#94A3B8', tol: '±10%'},
  {id: 'brown', name: 'Brown', hex: '#78350F', tol: '±1%'},
  {id: 'red', name: 'Red', hex: '#DC2626', tol: '±2%'},
];

const E12_BASE = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];

function formatOhms(ohms: number): string {
  if (!Number.isFinite(ohms) || ohms <= 0) return '0 Ω';
  if (ohms >= 1_000_000) return `${(ohms / 1_000_000).toFixed(ohms >= 10_000_000 ? 0 : 2).replace(/\.00$/, '')} MΩ`;
  if (ohms >= 1_000) return `${(ohms / 1_000).toFixed(ohms >= 10_000 ? 1 : 2).replace(/\.0+$/, '')} kΩ`;
  return `${Math.round(ohms * 10) / 10} Ω`;
}

function nearestStandardAbove(value: number): number {
  if (value <= 0) return 10;
  let decade = 1;
  while (decade * 10 < value) decade *= 10;
  while (decade > value && decade >= 0.1) decade /= 10;
  for (const m of E12_BASE) {
    const candidate = (m / 10) * decade;
    if (candidate >= value * 0.999) return Math.round(candidate);
  }
  return Math.round(decade * 10);
}

const LED_PRESETS = [
  {name: 'Red', vf: 2.0, color: '#F43F5E'},
  {name: 'Amber', vf: 2.1, color: '#F59E0B'},
  {name: 'Green', vf: 2.2, color: '#10B981'},
  {name: 'Cyan / Blue', vf: 3.0, color: '#06B6D4'},
  {name: 'White', vf: 3.2, color: '#E2E8F0'},
];

export function BenchTools() {
  const [tab, setTab] = useState<ToolTab>('resistor');

  // Resistor Color Code state (default: 4.7 kΩ ±5% -> Yellow, Violet, Red, Gold)
  const [b1, setB1] = useState(4);
  const [b2, setB2] = useState(7);
  const [multIdx, setMultIdx] = useState(2);
  const [tolId, setTolId] = useState('gold');

  // LED Series Resistor state
  const [ledVs, setLedVs] = useState(5);
  const [ledVf, setLedVf] = useState(2.0);
  const [ledMa, setLedMa] = useState(15);

  // Voltage Divider state (default: 5V -> ~3.3V using 10k / 20k)
  const [divVin, setDivVin] = useState(5);
  const [divR1, setDivR1] = useState(10000);
  const [divR2, setDivR2] = useState(20000);

  // Battery Life & Ohm's Law state
  const [batMah, setBatMah] = useState(2000);
  const [activeMa, setActiveMa] = useState(80);
  const [sleepUa, setSleepUa] = useState(50);
  const [dutyPct, setDutyPct] = useState(10);

  // PWM Oscilloscope state
  const [pwmFreq, setPwmFreq] = useState(1000);
  const [pwmDuty, setPwmDuty] = useState(35);
  const [pwmRail, setPwmRail] = useState<3.3 | 5>(5);
  const [pwmCopied, setPwmCopied] = useState(false);

  // PCB Trace Width (IPC-2221) state
  const [traceAmps, setTraceAmps] = useState(2.5);
  const [traceOz, setTraceOz] = useState<0.5 | 1 | 2>(1);
  const [traceRiseC, setTraceRiseC] = useState(10);

  // I2C Bus Address Checker state (default: includes a classic 0x68 collision demo!)
  const [selectedI2c, setSelectedI2c] = useState<string[]>(['oled', 'bme280', 'mpu6050', 'ds3231']);

  const tolObj = TOL_BANDS.find((t) => t.id === tolId) ?? TOL_BANDS[0];
  const resistorOhms = (b1 * 10 + b2) * BAND_COLORS[multIdx].mult;

  const ledCalc = useMemo(() => {
    const drop = Math.max(0, ledVs - ledVf);
    const amps = Math.max(0.001, ledMa / 1000);
    const exact = drop / amps;
    const std = drop > 0 ? nearestStandardAbove(exact) : 0;
    const actualMa = std > 0 ? (drop / std) * 1000 : 0;
    const powerMw = std > 0 ? drop * actualMa : 0;
    return {drop, exact, std, actualMa, powerMw, valid: ledVs > ledVf};
  }, [ledVs, ledVf, ledMa]);

  const divCalc = useMemo(() => {
    const total = Math.max(1, divR1 + divR2);
    const vout = (divVin * divR2) / total;
    const currentMa = (divVin / total) * 1000;
    const safe33 = vout <= 3.45;
    const safe5 = vout <= 5.25;
    return {vout, currentMa, safe33, safe5};
  }, [divVin, divR1, divR2]);

  const batCalc = useMemo(() => {
    const avgMa = (activeMa * dutyPct) / 100 + ((sleepUa / 1000) * (100 - dutyPct)) / 100;
    const hours = avgMa > 0 ? (batMah * 0.85) / avgMa : 0; // 85% usable derating
    return {avgMa, hours, days: hours / 24};
  }, [batMah, activeMa, sleepUa, dutyPct]);

  const pwmCalc = useMemo(() => {
    const periodMs = 1000 / Math.max(1, pwmFreq);
    const highMs = periodMs * (pwmDuty / 100);
    const lowMs = periodMs - highMs;
    const avgV = (pwmRail * pwmDuty) / 100;
    const duty8 = Math.round((pwmDuty / 100) * 255);
    const rcTargetHz = Math.max(1, pwmFreq / 20);
    const rcCapUf = 1_000_000 / (2 * Math.PI * 1000 * rcTargetHz);
    const snippet =
      pwmRail === 5
        ? `// Arduino Uno/Nano (~490Hz/980Hz hardware PWM)\nanalogWrite(9, ${duty8}); // ${pwmDuty}% duty (~${avgV.toFixed(2)}V avg)`
        : `// ESP32 LEDC PWM (${pwmFreq} Hz, 8-bit)\nledcAttach(18, ${pwmFreq}, 8);\nledcWrite(18, ${duty8}); // ${pwmDuty}% duty (~${avgV.toFixed(2)}V avg)`;
    const cycles = 3;
    const w = 420;
    const h = 136;
    const left = 18;
    const right = w - 18;
    const span = right - left;
    const cw = span / cycles;
    const hiY = 24;
    const loY = 106;
    const avgY = loY - (loY - hiY) * (pwmDuty / 100);
    let path = '';
    for (let i = 0; i < cycles; i++) {
      const x0 = left + i * cw;
      const xHighEnd = x0 + cw * (pwmDuty / 100);
      const xEnd = x0 + cw;
      if (pwmDuty === 0) {
        path += i === 0 ? `M ${x0} ${loY} H ${xEnd}` : ` H ${xEnd}`;
      } else if (pwmDuty === 100) {
        path += i === 0 ? `M ${x0} ${hiY} H ${xEnd}` : ` H ${xEnd}`;
      } else {
        path +=
          i === 0
            ? `M ${x0} ${loY} V ${hiY} H ${xHighEnd} V ${loY} H ${xEnd}`
            : ` V ${hiY} H ${xHighEnd} V ${loY} H ${xEnd}`;
      }
    }
    return {periodMs, highMs, lowMs, avgV, duty8, rcTargetHz, rcCapUf, snippet, path, avgY, hiY, loY, left, right, w, h};
  }, [pwmDuty, pwmFreq, pwmRail]);

  const traceCalc = useMemo(() => {
    // IPC-2221 formula: Area [mils^2] = (I / (k * dT^0.44))^(1 / 0.725)
    const thicknessMils = traceOz * 1.378;
    const areaExt = Math.pow(traceAmps / (0.048 * Math.pow(traceRiseC, 0.44)), 1 / 0.725);
    const areaInt = Math.pow(traceAmps / (0.024 * Math.pow(traceRiseC, 0.44)), 1 / 0.725);
    const widthExtMil = areaExt / thicknessMils;
    const widthIntMil = areaInt / thicknessMils;
    const widthExtMm = widthExtMil * 0.0254;
    const widthIntMm = widthIntMil * 0.0254;
    // Copper resistance for 10cm (0.1m) external trace at ~25C + dT
    const areaMm2 = widthExtMm * (traceOz * 0.035);
    const rho = 1.72e-8 * (1 + 0.00393 * (traceRiseC + 5));
    const resistanceOhm = areaMm2 > 0 ? (rho * 0.1) / (areaMm2 * 1e-6) : 0;
    const dropMv = resistanceOhm * traceAmps * 1000;
    const powerMw = resistanceOhm * traceAmps * traceAmps * 1000;
    return {widthExtMil, widthIntMil, widthExtMm, widthIntMm, resistanceOhm, dropMv, powerMw};
  }, [traceAmps, traceOz, traceRiseC]);

  const i2cMap = useMemo(() => {
    const map = new Map<number, I2cDevice[]>();
    for (const id of selectedI2c) {
      const dev = I2C_DEVICES.find((d) => d.id === id);
      if (!dev) continue;
      const list = map.get(dev.addr) ?? [];
      list.push(dev);
      map.set(dev.addr, list);
    }
    const conflicts = [...map.entries()].filter(([, list]) => list.length > 1);
    return {map, conflicts};
  }, [selectedI2c]);

  return (
    <section
      id="tools"
      className="section-perf border-b border-sky-400/12 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-cyan-400">
              Hardware Workbench
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              Interactive Bench Calculators
            </h2>
            <p className="mt-2 text-sm text-slate-400 sm:text-base">
              Quickly decode axial resistors, size safe LED current limiters, check 5V-to-3.3V
              divider safety, and estimate Li-ion/AA battery life before soldering.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Workbench calculator tools"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-sky-400/15 bg-[#0F172A] p-1"
          >
            {[
              {id: 'resistor' as ToolTab, label: 'Resistor Bands'},
              {id: 'led' as ToolTab, label: 'LED Resistor'},
              {id: 'divider' as ToolTab, label: 'Voltage Divider'},
              {id: 'battery' as ToolTab, label: 'Battery Runtime'},
              {id: 'pwm' as ToolTab, label: 'PWM Scope'},
              {id: 'trace' as ToolTab, label: 'PCB Trace'},
              {id: 'i2c' as ToolTab, label: 'I2C Checker'},
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  tab === t.id
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="cad-panel-solid mt-7 rounded-lg p-6">
          {tab === 'resistor' && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="flex flex-col justify-between gap-5 lg:col-span-5">
                <div>
                  <div className="text-xs text-slate-400">Decoded Resistance</div>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="font-mono text-4xl font-bold tabular-nums text-white">
                      {formatOhms(resistorOhms)}
                    </span>
                    <span className="font-mono text-lg text-amber-300">{tolObj.tol}</span>
                  </div>
                  <p className="mt-2 font-mono text-xs text-slate-400">
                    {BAND_COLORS[b1].name} ({b1}) · {BAND_COLORS[b2].name} ({b2}) ·{' '}
                    {BAND_COLORS[multIdx].multLabel} · {tolObj.name}
                  </p>
                </div>

                {/* Live Axial Resistor SVG */}
                <svg
                  viewBox="0 0 380 120"
                  className="h-auto w-full rounded-md border border-sky-400/15 bg-[#07101E]"
                  role="img"
                  aria-label={`Resistor with bands ${BAND_COLORS[b1].name}, ${BAND_COLORS[b2].name}, ${BAND_COLORS[multIdx].name}, ${tolObj.name}`}
                >
                  {/* Leads */}
                  <line x1="16" y1="60" x2="364" y2="60" stroke="#94A3B8" strokeWidth="8" strokeLinecap="round" />
                  {/* Body */}
                  <path
                    d="M84 34 Q96 26 116 32 H264 Q284 26 296 34 Q306 60 296 86 Q284 94 264 88 H116 Q96 94 84 86 Q74 60 84 34 Z"
                    fill="#D6C29F"
                    stroke="#A38B62"
                    strokeWidth="2"
                  />
                  {/* Subtle top sheen */}
                  <line x1="108" y1="39" x2="272" y2="39" stroke="rgba(255,255,255,0.28)" strokeWidth="4" strokeLinecap="round" />
                  {/* Band 1 */}
                  <rect x="116" y="32" width="18" height="56" fill={BAND_COLORS[b1].hex} />
                  {/* Band 2 */}
                  <rect x="152" y="32" width="18" height="56" fill={BAND_COLORS[b2].hex} />
                  {/* Multiplier Band */}
                  <rect x="188" y="32" width="18" height="56" fill={BAND_COLORS[multIdx].hex} />
                  {/* Tolerance Band */}
                  <rect x="248" y="32" width="18" height="56" fill={tolObj.hex} />
                </svg>

                <div className="flex flex-wrap gap-2 text-xs">
                  {[
                    {l: '220Ω (LED)', v: [2, 2, 1]},
                    {l: '330Ω (NeoPixel)', v: [3, 3, 1]},
                    {l: '4.7kΩ (I2C/1-Wire)', v: [4, 7, 2]},
                    {l: '10kΩ (Pull-Up)', v: [1, 0, 3]},
                  ].map((p) => (
                    <button
                      key={p.l}
                      type="button"
                      onClick={() => {
                        setB1(p.v[0]);
                        setB2(p.v[1]);
                        setMultIdx(p.v[2]);
                      }}
                      className="rounded border border-sky-400/18 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-cyan-300 hover:border-cyan-400/50"
                    >
                      {p.l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
                {[
                  {label: 'Band 1 (1st Digit)', value: b1, set: setB1, start: 1, mode: 'digit'},
                  {label: 'Band 2 (2nd Digit)', value: b2, set: setB2, start: 0, mode: 'digit'},
                  {label: 'Band 3 (Multiplier)', value: multIdx, set: setMultIdx, start: 0, mode: 'mult'},
                ].map((group) => (
                  <div key={group.label} className={group.mode === 'mult' ? 'sm:col-span-2' : ''}>
                    <div className="mb-2 text-xs font-semibold text-slate-300">{group.label}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {BAND_COLORS.slice(group.start, group.mode === 'mult' ? 8 : 10).map((c) => {
                        const active = group.value === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => group.set(c.id)}
                            className={`rounded px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-transform ${
                              active ? 'ring-2 ring-cyan-400 ring-offset-1 ring-offset-[#0F172A] scale-[1.03]' : 'opacity-85 hover:opacity-100'
                            }`}
                            style={{backgroundColor: c.hex, color: c.text}}
                          >
                            {group.mode === 'mult' ? c.multLabel : `${c.id} ${c.name}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <div className="sm:col-span-2">
                  <div className="mb-2 text-xs font-semibold text-slate-300">Band 4 (Tolerance)</div>
                  <div className="flex flex-wrap gap-2">
                    {TOL_BANDS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTolId(t.id)}
                        className={`rounded px-3 py-1.5 font-mono text-xs font-semibold text-white transition-transform ${
                          tolId === t.id ? 'ring-2 ring-cyan-400 ring-offset-1 ring-offset-[#0F172A]' : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{backgroundColor: t.hex}}
                      >
                        {t.name} {t.tol}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'led' && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200">LED Chemistry Presets</span>
                  <div className="flex flex-wrap gap-1.5">
                    {LED_PRESETS.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => setLedVf(p.vf)}
                        className={`rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          Math.abs(ledVf - p.vf) < 0.05
                            ? 'border-cyan-400 bg-cyan-500/20 text-white'
                            : 'border-sky-400/15 bg-slate-900 text-slate-300 hover:border-cyan-400/40'
                        }`}
                      >
                        {p.name} ({p.vf}V)
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-300">Supply Voltage (V)</span>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="48"
                      value={ledVs}
                      onChange={(e) => setLedVs(Number(e.target.value))}
                      className="h-10 w-full rounded-md border border-sky-400/20 bg-[#07101E] px-3 font-mono text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-300">LED Forward Vf (V)</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0.5"
                      max="12"
                      value={ledVf}
                      onChange={(e) => setLedVf(Number(e.target.value))}
                      className="h-10 w-full rounded-md border border-sky-400/20 bg-[#07101E] px-3 font-mono text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-300">Target Current (mA)</span>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      max="100"
                      value={ledMa}
                      onChange={(e) => setLedMa(Number(e.target.value))}
                      className="h-10 w-full rounded-md border border-sky-400/20 bg-[#07101E] px-3 font-mono text-sm text-white"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[3.3, 5, 9, 12].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setLedVs(v)}
                      className="rounded border border-sky-400/15 bg-slate-900 px-3 py-1 font-mono text-xs text-slate-300 hover:border-cyan-400/50 hover:text-cyan-300"
                    >
                      Set {v}V rail
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-center rounded-lg border border-sky-400/15 bg-[#07101E] p-5 lg:col-span-6">
                {ledCalc.valid ? (
                  <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
                    <div>
                      <div className="text-[11px] text-slate-400">Exact Resistor</div>
                      <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
                        {formatOhms(ledCalc.exact)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Recommended E12</div>
                      <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-cyan-400">
                        {formatOhms(ledCalc.std)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Actual Current</div>
                      <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-400">
                        {ledCalc.actualMa.toFixed(1)} mA
                      </div>
                    </div>
                    <div className="col-span-2 sm:col-span-3 border-t border-sky-400/12 pt-3 text-xs text-slate-300 flex flex-wrap justify-between gap-2">
                      <span>Resistor drop: <strong className="font-mono text-white">{ledCalc.drop.toFixed(2)} V</strong></span>
                      <span>
                        Dissipation:{' '}
                        <strong className={`font-mono ${ledCalc.powerMw > 200 ? 'text-amber-300' : 'text-emerald-300'}`}>
                          {ledCalc.powerMw.toFixed(0)} mW ({ledCalc.powerMw > 250 ? 'use 1/2W+' : '1/4W safe'})
                        </strong>
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-sm text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Supply voltage must exceed LED forward voltage ({ledVf}V) to light the diode.
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'divider' && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-300">Input Vin (V)</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0.5"
                      max="60"
                      value={divVin}
                      onChange={(e) => setDivVin(Number(e.target.value))}
                      className="h-10 w-full rounded-md border border-sky-400/20 bg-[#07101E] px-3 font-mono text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-300">Top R1 (Ω)</span>
                    <input
                      type="number"
                      step="100"
                      min="10"
                      value={divR1}
                      onChange={(e) => setDivR1(Math.max(1, Number(e.target.value)))}
                      className="h-10 w-full rounded-md border border-sky-400/20 bg-[#07101E] px-3 font-mono text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-300">Bottom R2 (Ω)</span>
                    <input
                      type="number"
                      step="100"
                      min="10"
                      value={divR2}
                      onChange={(e) => setDivR2(Math.max(1, Number(e.target.value)))}
                      className="h-10 w-full rounded-md border border-sky-400/20 bg-[#07101E] px-3 font-mono text-sm text-white"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDivVin(5);
                      setDivR1(10000);
                      setDivR2(20000);
                    }}
                    className="rounded border border-cyan-400/35 bg-cyan-500/10 px-3 py-1.5 font-mono text-xs text-cyan-200 hover:bg-cyan-500/20"
                  >
                    5V → 3.33V Shifter (10k / 20k)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDivVin(12);
                      setDivR1(10000);
                      setDivR2(3300);
                    }}
                    className="rounded border border-sky-400/20 bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-300 hover:border-cyan-400/50"
                  >
                    12V → 3.0V ADC Probe (10k / 3.3k)
                  </button>
                </div>
              </div>

              <div className="flex flex-col justify-center rounded-lg border border-sky-400/15 bg-[#07101E] p-5 lg:col-span-6">
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <div>
                    <div className="text-[11px] text-slate-400">Output Voltage (Vout)</div>
                    <div className="mt-1 font-mono text-4xl font-bold tabular-nums text-white">
                      {divCalc.vout.toFixed(2)} V
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs text-slate-400">
                    <div>Divider current: {divCalc.currentMa.toFixed(2)} mA</div>
                    <div>Ratio: {((divCalc.vout / Math.max(0.01, divVin)) * 100).toFixed(1)}%</div>
                  </div>
                </div>

                <div
                  className={`mt-4 flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium ${
                    divCalc.safe33
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : divCalc.safe5
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                  }`}
                >
                  {divCalc.safe33 ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {divCalc.safe33
                      ? 'SAFE for ESP32, ESP8266, RP2040, and STM32 3.3V GPIOs.'
                      : divCalc.safe5
                      ? 'SAFE for 5V Arduino pins ONLY — too high for 3.3V MCUs!'
                      : 'DANGER: Over-voltage for both 3.3V and 5V microcontrollers.'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {tab === 'battery' && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-300">Battery Capacity (mAh)</span>
                    <input
                      type="number"
                      min="50"
                      step="100"
                      value={batMah}
                      onChange={(e) => setBatMah(Math.max(10, Number(e.target.value)))}
                      className="h-10 w-full rounded-md border border-sky-400/20 bg-[#07101E] px-3 font-mono text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-300">Active Current (mA)</span>
                    <input
                      type="number"
                      min="1"
                      step="5"
                      value={activeMa}
                      onChange={(e) => setActiveMa(Math.max(0.1, Number(e.target.value)))}
                      className="h-10 w-full rounded-md border border-sky-400/20 bg-[#07101E] px-3 font-mono text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-300">Deep-Sleep Current (µA)</span>
                    <input
                      type="number"
                      min="1"
                      step="10"
                      value={sleepUa}
                      onChange={(e) => setSleepUa(Math.max(0, Number(e.target.value)))}
                      className="h-10 w-full rounded-md border border-sky-400/20 bg-[#07101E] px-3 font-mono text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1.5 text-xs">
                    <span className="flex justify-between text-slate-300">
                      <span>Active Duty Cycle</span>
                      <span className="font-mono text-cyan-400">{dutyPct}%</span>
                    </span>
                    <input
                      type="range"
                      min="1"
                      max="100"
                      value={dutyPct}
                      onChange={(e) => setDutyPct(Number(e.target.value))}
                      className="cad-slider mt-3 w-full"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBatMah(2200);
                      setActiveMa(160);
                      setSleepUa(15);
                      setDutyPct(2);
                    }}
                    className="rounded border border-sky-400/18 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-cyan-300 hover:border-cyan-400/50"
                  >
                    ESP32 IoT Sleep Node (18650)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBatMah(220);
                      setActiveMa(12);
                      setSleepUa(5);
                      setDutyPct(100);
                    }}
                    className="rounded border border-sky-400/18 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:border-cyan-400/50"
                  >
                    ATtiny85 Coin Cell (CR2032)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBatMah(2000);
                      setActiveMa(80);
                      setSleepUa(50);
                      setDutyPct(10);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-sky-400/15 px-2 py-1 text-[11px] text-slate-400 hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                </div>
              </div>

              <div className="flex flex-col justify-center rounded-lg border border-sky-400/15 bg-[#07101E] p-5 lg:col-span-6">
                <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
                  <div>
                    <div className="text-[11px] text-slate-400">Average Load</div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
                      {batCalc.avgMa.toFixed(2)} mA
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Est. Runtime</div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-cyan-400">
                      {batCalc.hours >= 1000 ? `${Math.round(batCalc.hours)} h` : `${batCalc.hours.toFixed(1)} h`}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Days (85% eff.)</div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-400">
                      {batCalc.days >= 10 ? batCalc.days.toFixed(0) : batCalc.days.toFixed(1)} d
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-xs text-slate-400">
                  Applies a realistic 85% usable capacity factor to account for voltage sag and
                  linear/switching regulator efficiency.
                </p>
              </div>
            </div>
          )}

          {tab === 'pwm' && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200">Logic Rail</span>
                  <div className="flex items-center gap-1.5">
                    {([3.3, 5] as const).map((rail) => (
                      <button
                        key={rail}
                        type="button"
                        onClick={() => setPwmRail(rail)}
                        className={`rounded border px-3 py-1 font-mono text-xs font-semibold transition-colors ${
                          pwmRail === rail
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                            : 'border-sky-400/18 bg-slate-900 text-slate-300 hover:border-cyan-400/45'
                        }`}
                      >
                        {rail}V Logic
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Duty Cycle</span>
                    <span className="font-mono font-semibold text-cyan-400 tabular-nums">
                      {pwmDuty}% ({pwmCalc.duty8}/255)
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={pwmDuty}
                    onChange={(e) => setPwmDuty(Number(e.target.value))}
                    className="cad-slider w-full"
                  />
                </label>

                <label className="block space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-300">PWM Frequency</span>
                    <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                      {pwmFreq >= 1000 ? `${(pwmFreq / 1000).toFixed(1).replace(/\.0$/, '')} kHz` : `${pwmFreq} Hz`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="25000"
                    step="50"
                    value={pwmFreq}
                    onChange={(e) => setPwmFreq(Number(e.target.value))}
                    className="cad-slider w-full"
                  />
                </label>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    {l: 'Servo 50Hz · 7.5%', f: 50, d: 8},
                    {l: 'Uno 490Hz · 50%', f: 490, d: 50},
                    {l: 'LED Dim 1kHz · 25%', f: 1000, d: 25},
                    {l: 'Motor 20kHz · 75%', f: 20000, d: 75},
                  ].map((p) => (
                    <button
                      key={p.l}
                      type="button"
                      onClick={() => {
                        setPwmFreq(p.f);
                        setPwmDuty(p.d);
                      }}
                      className="rounded border border-sky-400/18 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-300 hover:border-cyan-400/50 hover:text-cyan-300"
                    >
                      {p.l}
                    </button>
                  ))}
                </div>

                <div className="rounded-md border border-sky-400/15 bg-[#07101E] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-300">Ready-to-Flash Snippet</span>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(pwmCalc.snippet);
                          setPwmCopied(true);
                          window.setTimeout(() => setPwmCopied(false), 1600);
                        } catch {
                          // ignore clipboard errors
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded border border-sky-400/20 px-2 py-0.5 font-mono text-[10px] text-cyan-300 hover:border-cyan-400/50"
                    >
                      {pwmCopied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      {pwmCopied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-300">
                    <code>{pwmCalc.snippet}</code>
                  </pre>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 rounded-lg border border-sky-400/15 bg-[#07101E] p-5 lg:col-span-7">
                <svg
                  viewBox={`0 0 ${pwmCalc.w} ${pwmCalc.h}`}
                  className="h-auto w-full rounded border border-sky-400/12 bg-[#040A13]"
                  role="img"
                  aria-label={`PWM oscilloscope waveform at ${pwmFreq} Hz and ${pwmDuty}% duty cycle`}
                >
                  {/* Scope graticule */}
                  {[0.25, 0.5, 0.75].map((f) => (
                    <line
                      key={`h-${f}`}
                      x1={pwmCalc.left}
                      y1={pwmCalc.hiY + (pwmCalc.loY - pwmCalc.hiY) * f}
                      x2={pwmCalc.right}
                      y2={pwmCalc.hiY + (pwmCalc.loY - pwmCalc.hiY) * f}
                      stroke="rgba(56,189,248,0.1)"
                      strokeDasharray="3 4"
                    />
                  ))}
                  {/* 3 cycle dividers */}
                  {[0, 1, 2, 3].map((i) => {
                    const x = pwmCalc.left + ((pwmCalc.right - pwmCalc.left) / 3) * i;
                    return (
                      <line
                        key={`v-${i}`}
                        x1={x}
                        y1={12}
                        x2={x}
                        y2={118}
                        stroke="rgba(56,189,248,0.1)"
                      />
                    );
                  })}
                  {/* Average DC line */}
                  <line
                    x1={pwmCalc.left}
                    y1={pwmCalc.avgY}
                    x2={pwmCalc.right}
                    y2={pwmCalc.avgY}
                    stroke="#F59E0B"
                    strokeWidth="1.4"
                    strokeDasharray="6 4"
                  />
                  {/* Square wave trace */}
                  <path
                    d={pwmCalc.path}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                  />
                  <text x={pwmCalc.left} y={16} fill="#94A3B8" fontSize="9.5" fontFamily="JetBrains Mono">
                    {pwmRail.toFixed(1)}V HIGH
                  </text>
                  <text x={pwmCalc.right} y={pwmCalc.avgY - 4} textAnchor="end" fill="#FBBF24" fontSize="9.5" fontFamily="JetBrains Mono">
                    AVG {pwmCalc.avgV.toFixed(2)}V
                  </text>
                  <text x={pwmCalc.left} y={128} fill="#64748B" fontSize="9.5" fontFamily="JetBrains Mono">
                    0V GND · 3 cycles ({(pwmCalc.periodMs * 3).toFixed(pwmCalc.periodMs < 0.5 ? 2 : 1)} ms window)
                  </text>
                </svg>

                <div className="grid grid-cols-2 gap-4 border-t border-sky-400/12 pt-4 sm:grid-cols-4">
                  <div>
                    <div className="text-[11px] text-slate-400">Avg DC Voltage</div>
                    <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-300">
                      {pwmCalc.avgV.toFixed(2)} V
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Period (T)</div>
                    <div className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                      {pwmCalc.periodMs < 1 ? `${(pwmCalc.periodMs * 1000).toFixed(0)} µs` : `${pwmCalc.periodMs.toFixed(2)} ms`}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">HIGH / LOW</div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-emerald-400">
                      {pwmCalc.highMs < 1 ? `${(pwmCalc.highMs * 1000).toFixed(0)}µs` : `${pwmCalc.highMs.toFixed(2)}ms`}
                      <span className="mx-1 text-slate-500">/</span>
                      <span className="text-slate-300">
                        {pwmCalc.lowMs < 1 ? `${(pwmCalc.lowMs * 1000).toFixed(0)}µs` : `${pwmCalc.lowMs.toFixed(2)}ms`}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">RC Filter (1 kΩ)</div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-cyan-400">
                      C ≈ {pwmCalc.rcCapUf >= 1 ? `${pwmCalc.rcCapUf.toFixed(1)} µF` : `${(pwmCalc.rcCapUf * 1000).toFixed(0)} nF`}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'trace' && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-5">
                <label className="block space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Peak Current Load</span>
                    <span className="font-mono font-semibold text-cyan-400 tabular-nums">
                      {traceAmps.toFixed(2)} A
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.25"
                    max="12"
                    step="0.25"
                    value={traceAmps}
                    onChange={(e) => setTraceAmps(Number(e.target.value))}
                    className="cad-slider w-full"
                  />
                </label>

                <label className="block space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Allowed Temp Rise (ΔT)</span>
                    <span className="font-mono font-semibold text-amber-300 tabular-nums">
                      +{traceRiseC} °C
                    </span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="40"
                    step="1"
                    value={traceRiseC}
                    onChange={(e) => setTraceRiseC(Number(e.target.value))}
                    className="cad-slider w-full"
                  />
                </label>

                <div>
                  <span className="text-xs font-semibold text-slate-200">Copper Weight</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {([0.5, 1, 2] as const).map((oz) => (
                      <button
                        key={oz}
                        type="button"
                        onClick={() => setTraceOz(oz)}
                        className={`rounded border px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                          traceOz === oz
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                            : 'border-sky-400/18 bg-slate-900 text-slate-300 hover:border-cyan-400/45'
                        }`}
                      >
                        {oz} oz/ft² ({(oz * 35).toFixed(0)}µm)
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 rounded-lg border border-sky-400/15 bg-[#07101E] p-5 lg:col-span-7">
                <svg
                  viewBox="0 0 420 118"
                  className="h-auto w-full rounded border border-sky-400/12 bg-[#040A13]"
                  role="img"
                  aria-label={`Scaled PCB cross-section for ${traceCalc.widthExtMm.toFixed(2)} mm external trace`}
                >
                  {/* FR-4 substrate */}
                  <rect x="24" y="62" width="372" height="36" rx="2" fill="#0B2E26" stroke="#10B981" strokeOpacity="0.4" />
                  <text x="210" y="84" textAnchor="middle" fill="#6EE7B7" fontSize="10" fontFamily="JetBrains Mono">
                    FR-4 Fiberglass Substrate (1.6 mm)
                  </text>
                  {/* Copper trace */}
                  <rect
                    x={210 - Math.min(165, Math.max(14, traceCalc.widthExtMm * 28))}
                    y={58 - traceOz * 4}
                    width={Math.min(330, Math.max(28, traceCalc.widthExtMm * 56))}
                    height={Math.max(4, traceOz * 4 + 2)}
                    rx="1"
                    fill="#D97706"
                    stroke="#FBBF24"
                    strokeWidth="0.9"
                  />
                  <text x="210" y="34" textAnchor="middle" fill="#FCD34D" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono">
                    Outer Copper: {traceCalc.widthExtMm.toFixed(2)} mm ({traceCalc.widthExtMil.toFixed(0)} mil)
                  </text>
                </svg>

                <div className="grid grid-cols-2 gap-4 border-t border-sky-400/12 pt-4 sm:grid-cols-4">
                  <div>
                    <div className="text-[11px] text-slate-400">External Width</div>
                    <div className="mt-1 font-mono text-xl font-bold tabular-nums text-cyan-400">
                      {traceCalc.widthExtMm.toFixed(2)} mm
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Internal Layer</div>
                    <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-300">
                      {traceCalc.widthIntMm.toFixed(2)} mm
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Drop / 10 cm</div>
                    <div className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                      {traceCalc.dropMv.toFixed(0)} mV
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Loss / 10 cm</div>
                    <div className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-400">
                      {traceCalc.powerMw.toFixed(0)} mW
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'i2c' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">Select Modules on Shared Bus</span>
                  <button
                    type="button"
                    onClick={() => setSelectedI2c([])}
                    className="text-slate-400 hover:text-cyan-300"
                  >
                    Clear
                  </button>
                </div>
                <div className="grid max-h-[290px] grid-cols-2 gap-1.5 overflow-y-auto pr-1">
                  {I2C_DEVICES.map((dev) => {
                    const active = selectedI2c.includes(dev.id);
                    const collided =
                      active && (i2cMap.map.get(dev.addr)?.length ?? 0) > 1;
                    return (
                      <button
                        key={dev.id}
                        type="button"
                        onClick={() =>
                          setSelectedI2c((prev) =>
                            prev.includes(dev.id)
                              ? prev.filter((id) => id !== dev.id)
                              : [...prev, dev.id]
                          )
                        }
                        className={`rounded-md border px-2.5 py-2 text-left text-[11px] transition-colors ${
                          collided
                            ? 'border-rose-500 bg-rose-500/18 text-rose-100'
                            : active
                            ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                            : 'border-sky-400/15 bg-[#07101E] text-slate-300 hover:border-cyan-400/40'
                        }`}
                      >
                        <div className="truncate font-semibold">{dev.name}</div>
                        <div className="font-mono text-[10px] opacity-80">
                          0x{dev.addr.toString(16).toUpperCase()}
                          {dev.altAddr ? ` / 0x${dev.altAddr.toString(16).toUpperCase()}` : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4 lg:col-span-7">
                <div className="overflow-x-auto rounded-lg border border-sky-400/15 bg-[#07101E] p-3">
                  <div className="grid min-w-[440px] grid-cols-16 gap-1 font-mono text-[9px]">
                    {Array.from({length: 128}).map((_, addr) => {
                      const devs = i2cMap.map.get(addr);
                      const isHit = devs && devs.length === 1;
                      const isConflict = devs && devs.length > 1;
                      return (
                        <div
                          key={addr}
                          title={
                            devs?.length
                              ? `0x${addr.toString(16).toUpperCase().padStart(2, '0')}: ${devs.map((d) => d.name).join(' + ')}`
                              : `0x${addr.toString(16).toUpperCase().padStart(2, '0')}`
                          }
                          className={`flex h-6 items-center justify-center rounded-sm border tabular-nums ${
                            isConflict
                              ? 'border-rose-400 bg-rose-500/35 font-bold text-rose-100'
                              : isHit
                              ? 'border-emerald-400 bg-emerald-500/25 font-bold text-emerald-100'
                              : 'border-slate-800/70 text-slate-600'
                          }`}
                        >
                          {addr.toString(16).toUpperCase().padStart(2, '0')}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {i2cMap.conflicts.length > 0 ? (
                  <div className="space-y-2 rounded-md border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-100">
                    {i2cMap.conflicts.map(([addr, devs]) => (
                      <div key={addr} className="flex items-start gap-2">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                        <div>
                          <strong className="font-mono">
                            COLLISION at 0x{addr.toString(16).toUpperCase()}:
                          </strong>{' '}
                          {devs.map((d) => d.name).join(' + ')} share this address. Fix:{' '}
                          <span className="text-rose-200">
                            {devs.map((d) => d.fixNote).join(' ')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-md border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      {selectedI2c.length === 0
                        ? 'Pick modules on the left to check for I2C address collisions.'
                        : `All ${selectedI2c.length} selected I2C modules occupy unique addresses with zero conflicts!`}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
