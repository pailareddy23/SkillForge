import {useMemo, useState} from 'react';
import {AlertTriangle, Check, CheckCircle2, Copy, ShoppingCart, ShieldCheck} from 'lucide-react';
import {BOARDS} from '../data/boards';
import {SHOP_ITEM_MAP, ShopItem} from '../data/shop';

interface WiringStudioProps {
  onAddItemsToCart: (items: ShopItem[]) => void;
  onNotify: (text: string, tone?: 'cyan' | 'emerald' | 'amber' | 'rose') => void;
}

interface WireSpec {
  boardPin: (logicV: '5V' | '3.3V', isEsp: boolean, isPico: boolean) => string;
  modulePin: string;
  color: string;
  signal: string;
  note?: (logicV: '5V' | '3.3V') => string | undefined;
}

interface ModuleProfile {
  id: string;
  name: string;
  interfaceType: 'I2C' | 'SPI' | 'GPIO' | 'PWM' | '1-Wire' | 'Power';
  supplyV: '5V' | '3.3V' | '3.3V/5V';
  logicV: '5V' | '3.3V';
  currentMa: string;
  shopId: string;
  extraShopIds?: string[];
  wires: WireSpec[];
  warnings: (boardV: '5V' | '3.3V', boardName: string) => string[];
  codeHint: string;
}

const WIRING_MODULES: ModuleProfile[] = [
  {
    id: 'hcsr04',
    name: 'HC-SR04 Ultrasonic Sensor',
    interfaceType: 'GPIO',
    supplyV: '5V',
    logicV: '5V',
    currentMa: '15 mA',
    shopId: 'sen-hcsr04',
    extraShopIds: ['res-10k', 'res-20k', 'wire-mf'],
    wires: [
      {boardPin: (v) => (v === '5V' ? '5V' : 'VBUS / 5V'), modulePin: 'VCC', color: '#F43F5E', signal: 'Power'},
      {boardPin: () => 'GND', modulePin: 'GND', color: '#64748B', signal: 'Ground'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 5' : pico ? 'GP2' : 'D9'), modulePin: 'TRIG', color: '#06B6D4', signal: 'Trigger Out'},
      {
        boardPin: (_v, esp, pico) => (esp ? 'GPIO 18' : pico ? 'GP3' : 'D10'),
        modulePin: 'ECHO',
        color: '#F59E0B',
        signal: 'Echo In',
        note: (v) => (v === '3.3V' ? 'Use 10kΩ + 20kΩ divider!' : undefined),
      },
    ],
    warnings: (v, b) =>
      v === '3.3V'
        ? [`ECHO outputs 5V — ${b} GPIOs are 3.3V max! Insert a 10kΩ / 20kΩ voltage divider on ECHO.`]
        : [],
    codeHint: 'pulseIn(ECHO_PIN, HIGH, 30000) * 0.0343 / 2.0  // cm',
  },
  {
    id: 'oled',
    name: '0.96" OLED (SSD1306 I2C)',
    interfaceType: 'I2C',
    supplyV: '3.3V/5V',
    logicV: '3.3V',
    currentMa: '20 mA',
    shopId: 'dsp-oled',
    extraShopIds: ['res-4k7', 'wire-mf'],
    wires: [
      {boardPin: (v) => (v === '5V' ? '3.3V / 5V' : '3.3V'), modulePin: 'VCC', color: '#F43F5E', signal: 'Power'},
      {boardPin: () => 'GND', modulePin: 'GND', color: '#64748B', signal: 'Ground'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 22' : pico ? 'GP5' : 'SCL / A5'), modulePin: 'SCL', color: '#F59E0B', signal: 'I2C Clock'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 21' : pico ? 'GP4' : 'SDA / A4'), modulePin: 'SDA', color: '#10B981', signal: 'I2C Data'},
    ],
    warnings: () => ['Default I2C address is 0x3C (some modules use 0x3D). Run an I2C scanner if screen stays blank.'],
    codeHint: 'display.begin(SSD1306_SWITCHCAPVCC, 0x3C);',
  },
  {
    id: 'bme280',
    name: 'BME280 Temp / Humidity / Pressure',
    interfaceType: 'I2C',
    supplyV: '3.3V',
    logicV: '3.3V',
    currentMa: '3.6 mA',
    shopId: 'sen-bme280',
    extraShopIds: ['ic-bss138', 'wire-mf'],
    wires: [
      {boardPin: () => '3.3V', modulePin: 'VIN', color: '#F43F5E', signal: 'Power (3.3V)'},
      {boardPin: () => 'GND', modulePin: 'GND', color: '#64748B', signal: 'Ground'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 22' : pico ? 'GP5' : 'SCL / A5'), modulePin: 'SCL', color: '#F59E0B', signal: 'I2C Clock', note: (v) => (v === '5V' ? 'Use BSS138 shifter' : undefined)},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 21' : pico ? 'GP4' : 'SDA / A4'), modulePin: 'SDA', color: '#10B981', signal: 'I2C Data', note: (v) => (v === '5V' ? 'Use BSS138 shifter' : undefined)},
    ],
    warnings: (v, b) =>
      v === '5V'
        ? [`Bare 3.3V BME280 breakouts can be damaged by 5V I2C from ${b}. Use the 3.3V rail and a BSS138 level shifter.`]
        : [],
    codeHint: 'bme.begin(0x76); // or 0x77 if SDO is pulled HIGH',
  },
  {
    id: 'sg90',
    name: 'SG90 / MG996R Servo Motor',
    interfaceType: 'PWM',
    supplyV: '5V',
    logicV: '3.3V',
    currentMa: '250–900 mA',
    shopId: 'mot-sg90',
    extraShopIds: ['cap-470uf', 'wire-mm'],
    wires: [
      {boardPin: () => 'EXT 5V PSU (+)', modulePin: 'RED (VCC)', color: '#F43F5E', signal: 'High-Current 5V'},
      {boardPin: () => 'GND (Common)', modulePin: 'BROWN (GND)', color: '#64748B', signal: 'Shared Ground'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 13' : pico ? 'GP15' : 'D9 (PWM)'), modulePin: 'ORANGE (SIG)', color: '#F59E0B', signal: '50 Hz PWM'},
    ],
    warnings: () => [
      'Power servos from an external 5V 2A rail (not the MCU 3.3V pin) and ALWAYS tie PSU GND to MCU GND.',
      'Place a 470µF electrolytic capacitor across servo 5V/GND to stop brown-out resets.',
    ],
    codeHint: 'servo.attach(9); servo.write(90); // 1.5ms neutral pulse',
  },
  {
    id: 'mpu6050',
    name: 'MPU6050 6-Axis IMU (Gyro + Accel)',
    interfaceType: 'I2C',
    supplyV: '3.3V/5V',
    logicV: '3.3V',
    currentMa: '3.9 mA',
    shopId: 'sen-mpu6050',
    extraShopIds: ['wire-mf'],
    wires: [
      {boardPin: (v) => (v === '5V' ? '5V (if reg)' : '3.3V'), modulePin: 'VCC', color: '#F43F5E', signal: 'Power'},
      {boardPin: () => 'GND', modulePin: 'GND', color: '#64748B', signal: 'Ground'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 22' : pico ? 'GP5' : 'SCL / A5'), modulePin: 'SCL', color: '#F59E0B', signal: 'I2C Clock'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 21' : pico ? 'GP4' : 'SDA / A4'), modulePin: 'SDA', color: '#10B981', signal: 'I2C Data'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 19' : pico ? 'GP6' : 'D2 (INT)'), modulePin: 'INT', color: '#38BDF8', signal: 'Data Ready'},
    ],
    warnings: () => ['Keep MPU6050 address at 0x68 (AD0 = GND). Mount flat and run a 2-second calibration at boot.'],
    codeHint: 'Wire.beginTransmission(0x68); // WHO_AM_I = 0x75',
  },
  {
    id: 'ws2812',
    name: 'WS2812B Addressable RGB LED Strip',
    interfaceType: 'GPIO',
    supplyV: '5V',
    logicV: '5V',
    currentMa: '60 mA / LED',
    shopId: 'dsp-ws2812',
    extraShopIds: ['res-330', 'cap-1000uf'],
    wires: [
      {boardPin: () => 'EXT 5V PSU (+)', modulePin: '5V', color: '#F43F5E', signal: 'External 5V'},
      {boardPin: () => 'GND (Common)', modulePin: 'GND', color: '#64748B', signal: 'Shared Ground'},
      {
        boardPin: (_v, esp, pico) => (esp ? 'GPIO 16' : pico ? 'GP16' : 'D6'),
        modulePin: 'DIN',
        color: '#10B981',
        signal: '800 kHz Data',
        note: () => '330Ω series resistor',
      },
    ],
    warnings: (v) => [
      'Always add a 330Ω series resistor on DIN and a 1000µF bulk cap across 5V/GND at the strip start.',
      ...(v === '3.3V' ? ['Long strips may flicker with 3.3V data — use a 74AHCT125 level shifter for 5V DIN.'] : []),
    ],
    codeHint: 'strip.setBrightness(80); strip.setPixelColor(0, strip.Color(0,255,200));',
  },
  {
    id: 'rc522',
    name: 'RC522 13.56MHz RFID Reader (SPI)',
    interfaceType: 'SPI',
    supplyV: '3.3V',
    logicV: '3.3V',
    currentMa: '26 mA',
    shopId: 'sen-rc522',
    extraShopIds: ['wire-mf', 'ic-bss138'],
    wires: [
      {boardPin: () => '3.3V ONLY', modulePin: '3.3V', color: '#F43F5E', signal: '3.3V Power'},
      {boardPin: () => 'GND', modulePin: 'GND', color: '#64748B', signal: 'Ground'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 5' : pico ? 'GP17' : 'D10'), modulePin: 'SDA / SS', color: '#A855F7', signal: 'Chip Select'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 18' : pico ? 'GP18' : 'D13'), modulePin: 'SCK', color: '#F59E0B', signal: 'SPI Clock'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 23' : pico ? 'GP19' : 'D11'), modulePin: 'MOSI', color: '#06B6D4', signal: 'SPI Out'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 19' : pico ? 'GP16' : 'D12'), modulePin: 'MISO', color: '#10B981', signal: 'SPI In'},
    ],
    warnings: (v, b) => [
      'NEVER power RC522 from 5V — it will instantly destroy the MFRC522 chip.',
      ...(v === '5V' ? [`Use a voltage divider or level shifter on SCK/MOSI/SS when driving from 5V ${b}.`] : []),
    ],
    codeHint: 'mfrc522.PCD_Init(); // Check firmware version = 0x91 / 0x92',
  },
  {
    id: 'lora',
    name: 'SX1278 Ra-02 433MHz LoRa Radio',
    interfaceType: 'SPI',
    supplyV: '3.3V',
    logicV: '3.3V',
    currentMa: '120 mA TX',
    shopId: 'sen-lora',
    extraShopIds: ['wire-mf'],
    wires: [
      {boardPin: () => '3.3V (≥200mA)', modulePin: '3.3V', color: '#F43F5E', signal: 'RF Power'},
      {boardPin: () => 'GND', modulePin: 'GND', color: '#64748B', signal: 'Ground'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 5' : pico ? 'GP17' : 'D10'), modulePin: 'NSS', color: '#A855F7', signal: 'Chip Select'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 18' : pico ? 'GP18' : 'D13'), modulePin: 'SCK', color: '#F59E0B', signal: 'SPI Clock'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 23' : pico ? 'GP19' : 'D11'), modulePin: 'MOSI', color: '#06B6D4', signal: 'SPI Out'},
      {boardPin: (_v, esp, pico) => (esp ? 'GPIO 19' : pico ? 'GP16' : 'D12'), modulePin: 'MISO', color: '#10B981', signal: 'SPI In'},
    ],
    warnings: () => ['ALWAYS screw on the 433MHz antenna BEFORE transmitting — firing with no antenna can burn the PA!'],
    codeHint: 'LoRa.begin(433E6); LoRa.setSyncWord(0xF3);',
  },
];

const FEATURED_BOARD_IDS = ['uno', 'nano', 'mega', 'esp32', 'esp32s3', 'esp32c3', 'picow', 'pico', 'stm32', 'teensy41'];

export function WiringStudio({onAddItemsToCart, onNotify}: WiringStudioProps) {
  const [boardId, setBoardId] = useState('esp32');
  const [moduleId, setModuleId] = useState('hcsr04');
  const [copied, setCopied] = useState(false);

  const boardOptions = useMemo(
    () => BOARDS.filter((b) => FEATURED_BOARD_IDS.includes(b.id)),
    []
  );
  const board = useMemo(
    () => BOARDS.find((b) => b.id === boardId) ?? BOARDS[0],
    [boardId]
  );
  const mod = useMemo(
    () => WIRING_MODULES.find((m) => m.id === moduleId) ?? WIRING_MODULES[0],
    [moduleId]
  );

  const isEsp = board.id.startsWith('esp');
  const isPico = board.id.startsWith('pico') || board.id === 'rp2350b';
  const warnings = mod.warnings(board.operatingVoltage, board.shortName);
  const isSafe = warnings.length === 0;

  const resolvedWires = mod.wires.map((w) => ({
    ...w,
    bPin: w.boardPin(board.operatingVoltage, isEsp, isPico),
    inlineNote: w.note?.(board.operatingVoltage),
  }));

  const copyPinTable = async () => {
    const lines = [
      `SkillForge Wiring Table: ${board.name} (${board.operatingVoltage}) -> ${mod.name}`,
      '------------------------------------------------------------',
      ...resolvedWires.map(
        (w) => `${w.bPin.padEnd(16)} ---> ${w.modulePin.padEnd(14)} [${w.signal}]${w.inlineNote ? ` (${w.inlineNote})` : ''}`
      ),
      ...(warnings.length ? ['', 'SAFETY WARNINGS:', ...warnings.map((x) => `- ${x}`)] : []),
      '',
      `Snippet: ${mod.codeHint}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      onNotify(`Copied pin table for ${board.shortName} + ${mod.name}`, 'emerald');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      onNotify('Copy failed — please select text manually', 'amber');
    }
  };

  const addHarnessToCart = () => {
    const items: ShopItem[] = [];
    const boardShop = SHOP_ITEM_MAP[`board-${board.id}`];
    if (boardShop) items.push(boardShop);
    const modShop = SHOP_ITEM_MAP[mod.shopId];
    if (modShop) items.push(modShop);
    (mod.extraShopIds ?? []).forEach((id) => {
      const it = SHOP_ITEM_MAP[id];
      if (it) items.push(it);
    });
    if (items.length > 0) {
      onAddItemsToCart(items);
    }
  };

  return (
    <section
      id="wiring-studio"
      className="section-perf border-t border-sky-400/12 bg-[#070D19]/70 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-amber-300">
              Pin-to-Pin Safety Lab
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              Interactive Wiring Studio &amp; Voltage Checker
            </h2>
            <p className="mt-2 text-sm text-slate-400 sm:text-base">
              Pick any board and module to generate a color-coded hookup harness, catch 5V ↔ 3.3V
              hazards before powering on, and send the exact parts straight to your cart.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyPinTable}
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-sky-400/25 bg-[#0F172A] px-3.5 text-xs font-semibold text-cyan-300 whitespace-nowrap shrink-0 transition-colors hover:border-cyan-400/60 hover:text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Pin Table'}</span>
            </button>
            <button
              type="button"
              onClick={addHarnessToCart}
              className="inline-flex h-10 items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 text-xs font-bold text-slate-950 whitespace-nowrap shrink-0 transition-colors hover:bg-emerald-400"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>Add Parts to Cart</span>
            </button>
          </div>
        </div>

        {/* Selectors */}
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          <div className="cad-panel-solid rounded-lg p-4">
            <label htmlFor="wire-board-sel" className="block font-mono text-[11px] font-semibold uppercase tracking-wide text-cyan-400">
              1. Controller Board
            </label>
            <select
              id="wire-board-sel"
              value={boardId}
              onChange={(e) => setBoardId(e.target.value)}
              className="mt-2 h-11 w-full rounded-md border border-sky-400/20 bg-[#060B14] px-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
            >
              {boardOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.operatingVoltage} logic)
                </option>
              ))}
            </select>
            <div className="mt-2.5 flex flex-wrap gap-3 font-mono text-[11px] text-slate-400">
              <span>Logic: <strong className="text-slate-100">{board.operatingVoltage}</strong></span>
              <span>Clock: <strong className="text-slate-100">{board.clockSpeed}</strong></span>
              <span>MCU: <strong className="text-slate-100">{board.mcu}</strong></span>
            </div>
          </div>

          <div className="cad-panel-solid rounded-lg p-4">
            <label htmlFor="wire-mod-sel" className="block font-mono text-[11px] font-semibold uppercase tracking-wide text-emerald-400">
              2. External Module / Sensor
            </label>
            <select
              id="wire-mod-sel"
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
              className="mt-2 h-11 w-full rounded-md border border-sky-400/20 bg-[#060B14] px-3 text-sm text-white focus:border-emerald-400 focus:outline-none"
            >
              {WIRING_MODULES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.interfaceType} · {m.supplyV})
                </option>
              ))}
            </select>
            <div className="mt-2.5 flex flex-wrap gap-3 font-mono text-[11px] text-slate-400">
              <span>Bus: <strong className="text-slate-100">{mod.interfaceType}</strong></span>
              <span>Supply: <strong className="text-slate-100">{mod.supplyV}</strong></span>
              <span>Draw: <strong className="text-slate-100">{mod.currentMa}</strong></span>
            </div>
          </div>
        </div>

        {/* Interactive SVG Wiring Harness + Safety Panel */}
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <div className="cad-panel-solid overflow-hidden rounded-lg p-5 lg:col-span-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-semibold text-slate-200">
                Color-Coded Wiring Harness
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold ${
                  isSafe ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {isSafe ? <ShieldCheck className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                {isSafe ? 'Logic Levels Compatible' : `${warnings.length} Safety Check${warnings.length > 1 ? 's' : ''}`}
              </span>
            </div>

            <div className="mt-4 overflow-x-auto rounded-md border border-sky-400/15 bg-[#050A13] p-3">
              <svg
                viewBox={`0 0 680 ${Math.max(210, resolvedWires.length * 46 + 52)}`}
                className="w-full min-w-[520px]"
                role="img"
                aria-label={`Wiring diagram connecting ${board.name} to ${mod.name}`}
              >
                {/* Board Box */}
                <rect x="20" y="20" width="175" height={resolvedWires.length * 46 + 16} rx="8" fill="#0B2540" stroke="#06B6D4" strokeWidth="2" />
                <text x="107" y="42" textAnchor="middle" fill="#67E8F9" fontSize="11" fontWeight="700" fontFamily="monospace">
                  {board.shortName.toUpperCase()}
                </text>

                {/* Module Box */}
                <rect x="485" y="20" width="175" height={resolvedWires.length * 46 + 16} rx="8" fill="#0C2C26" stroke="#10B981" strokeWidth="2" />
                <text x="572" y="42" textAnchor="middle" fill="#6EE7B7" fontSize="11" fontWeight="700" fontFamily="monospace">
                  {mod.name.split(' ')[0].toUpperCase()} ({mod.interfaceType})
                </text>

                {/* Wires */}
                {resolvedWires.map((w, idx) => {
                  const y = 66 + idx * 46;
                  return (
                    <g key={w.modulePin}>
                      {/* Wire bezier */}
                      <path
                        d={`M 195 ${y} C 285 ${y}, 395 ${y}, 485 ${y}`}
                        fill="none"
                        stroke={w.color}
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                      {/* Signal label badge */}
                      <rect x="282" y={y - 12} width="116" height="22" rx="4" fill="#070E1A" stroke={w.color} strokeWidth="1" />
                      <text x="340" y={y + 3} textAnchor="middle" fill="#E2E8F0" fontSize="9.5" fontFamily="monospace">
                        {w.inlineNote ?? w.signal}
                      </text>
                      {/* Board Pin */}
                      <circle cx="195" cy={y} r="5.5" fill="#EAB308" />
                      <text x="182" y={y + 4} textAnchor="end" fill="#F8FAFC" fontSize="11" fontFamily="monospace">
                        {w.bPin}
                      </text>
                      {/* Module Pin */}
                      <circle cx="485" cy={y} r="5.5" fill="#EAB308" />
                      <text x="498" y={y + 4} textAnchor="start" fill="#F8FAFC" fontSize="11" fontFamily="monospace">
                        {w.modulePin}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="mt-3 rounded-md border border-sky-400/12 bg-[#060B14] px-3.5 py-2.5 font-mono text-xs text-emerald-300 overflow-x-auto">
              <span className="mr-2 text-slate-500">Quick Init:</span>
              {mod.codeHint}
            </div>
          </div>

          {/* Safety & Parts Checklist */}
          <div className="cad-panel-solid flex flex-col rounded-lg p-5">
            <h3 className="text-sm font-bold text-white">Pre-Power Checklist</h3>

            <div className="mt-3 space-y-2.5">
              {warnings.length > 0 ? (
                warnings.map((w) => (
                  <div
                    key={w}
                    className="flex items-start gap-2.5 rounded-md border border-amber-500/35 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <span>{w}</span>
                  </div>
                ))
              ) : (
                <div className="flex items-start gap-2.5 rounded-md border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs leading-relaxed text-emerald-100">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    Direct connection looks safe between {board.shortName} ({board.operatingVoltage})
                    and {mod.name}. Verify GND continuity before powering up.
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 border-t border-sky-400/12 pt-4">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Required Parts in Bundle
              </div>
              <ul className="mt-2.5 space-y-1.5 text-xs text-slate-300">
                {[SHOP_ITEM_MAP[`board-${board.id}`], SHOP_ITEM_MAP[mod.shopId], ...(mod.extraShopIds ?? []).map((id) => SHOP_ITEM_MAP[id])]
                  .filter(Boolean)
                  .map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">– {item.name}</span>
                      <span className="font-mono text-[10px] text-slate-500 shrink-0">{item.sku}</span>
                    </li>
                  ))}
              </ul>
            </div>

            <div className="mt-auto pt-4">
              <button
                type="button"
                onClick={addHarnessToCart}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-emerald-500 px-4 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                Add Full Harness Bundle to Cart
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
