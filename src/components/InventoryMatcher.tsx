import {useEffect, useMemo, useState} from 'react';
import {Box, Check, PackageCheck, RotateCcw, ShoppingCart} from 'lucide-react';
import {PROJECTS} from '../data/projects';
import {SHOP_ITEMS, ShopItem} from '../data/shop';
import {Currency, Project} from '../types';
import {formatMoney} from '../utils/format';
import {TabKey} from './ProjectModal';

interface InventoryMatcherProps {
  currency: Currency;
  onOpenProject: (project: Project, tab?: TabKey) => void;
  onAddItemsToCart: (items: ShopItem[]) => void;
  onNotify: (text: string, tone?: 'cyan' | 'emerald' | 'amber' | 'rose') => void;
}

const INVENTORY_KEY = 'skillforge_inventory_v1';

interface PartChip {
  id: string;
  label: string;
  group: 'Boards' | 'Sensors' | 'Displays & Output' | 'Passives & Bench';
  keywords: string[];
  shopId?: string;
}

const TRACKED_PARTS: PartChip[] = [
  // Boards
  {id: 'uno', label: 'Arduino Uno R3 / R4', group: 'Boards', keywords: ['uno'], shopId: 'board-uno'},
  {id: 'nano', label: 'Arduino Nano / Pro Mini', group: 'Boards', keywords: ['nano', 'pro mini'], shopId: 'board-nano'},
  {id: 'mega', label: 'Arduino Mega 2560', group: 'Boards', keywords: ['mega'], shopId: 'board-mega'},
  {id: 'esp32', label: 'ESP32 / S3 / C3', group: 'Boards', keywords: ['esp32'], shopId: 'board-esp32'},
  {id: 'esp8266', label: 'ESP8266 NodeMCU', group: 'Boards', keywords: ['esp8266'], shopId: 'board-esp8266'},
  {id: 'pico', label: 'Raspberry Pi Pico / W', group: 'Boards', keywords: ['pico', 'rp2040', 'rp2350'], shopId: 'board-picow'},
  {id: 'stm32', label: 'STM32 Blue / Black Pill', group: 'Boards', keywords: ['stm32'], shopId: 'board-stm32'},
  // Sensors
  {id: 'hcsr04', label: 'HC-SR04 Ultrasonic', group: 'Sensors', keywords: ['hc-sr04', 'ultrasonic'], shopId: 'sen-hcsr04'},
  {id: 'bme280', label: 'BME280 / DHT22 / SHT31', group: 'Sensors', keywords: ['bme280', 'dht22', 'sht31', 'ds18b20'], shopId: 'sen-bme280'},
  {id: 'mpu6050', label: 'MPU6050 6-Axis IMU', group: 'Sensors', keywords: ['mpu6050', 'imu'], shopId: 'sen-mpu6050'},
  {id: 'pir', label: 'PIR Motion / LDR', group: 'Sensors', keywords: ['pir', 'ldr', 'photoresistor'], shopId: 'sen-pir'},
  {id: 'rfid', label: 'RC522 / PN532 RFID', group: 'Sensors', keywords: ['rfid', 'rc522', 'pn532', 'nfc'], shopId: 'sen-rc522'},
  {id: 'lora', label: 'LoRa SX1278 / NRF24', group: 'Sensors', keywords: ['lora', 'sx1278', 'nrf24'], shopId: 'sen-lora'},
  {id: 'soil', label: 'Soil / Rain / Gas Probe', group: 'Sensors', keywords: ['soil', 'rain', 'mq-', 'gas'], shopId: 'sen-soil'},
  {id: 'rtc', label: 'DS3231 RTC Module', group: 'Sensors', keywords: ['ds3231', 'rtc'], shopId: 'sen-ds3231'},
  // Displays & Output
  {id: 'oled', label: '0.96" OLED (SSD1306)', group: 'Displays & Output', keywords: ['oled', 'ssd1306'], shopId: 'dsp-oled'},
  {id: 'lcd', label: '16×2 LCD / TFT Screen', group: 'Displays & Output', keywords: ['lcd', 'tft', 'st7789'], shopId: 'dsp-lcd16'},
  {id: 'matrix', label: 'MAX7219 / WS2812B LEDs', group: 'Displays & Output', keywords: ['max7219', 'ws2812', 'neopixel', 'led strip'], shopId: 'dsp-ws2812'},
  {id: 'servo', label: 'SG90 / MG996R Servo', group: 'Displays & Output', keywords: ['servo', 'sg90', 'mg996', 'mg90'], shopId: 'mot-sg90'},
  {id: 'motor', label: 'L298N / TB6612 / Stepper', group: 'Displays & Output', keywords: ['l298', 'tb6612', 'stepper', 'nema', 'motor', 'tmc2208'], shopId: 'mot-l298n'},
  {id: 'relay', label: 'Relay / Solenoid / Pump', group: 'Displays & Output', keywords: ['relay', 'ssr', 'solenoid', 'pump'], shopId: 'pwr-relay2'},
  {id: 'buzzer', label: 'Piezo Buzzer / Speaker', group: 'Displays & Output', keywords: ['buzzer', 'piezo', 'speaker'], shopId: 'tl-dmm'},
  // Passives & Bench
  {id: 'bb', label: 'Breadboard + Jumper Wires', group: 'Passives & Bench', keywords: ['breadboard', 'dupont', 'jumper'], shopId: 'bb-830'},
  {id: 'res', label: 'Resistor & Capacitor Kit', group: 'Passives & Bench', keywords: ['resistor', 'capacitor', 'Ω', 'µf', 'nf'], shopId: 'res-kit-600'},
  {id: 'lipo', label: 'LiPo / 18650 Battery Pack', group: 'Passives & Bench', keywords: ['18650', 'lipo', 'tp4056', 'battery'], shopId: 'pwr-tp4056'},
];

const PRESETS: Array<{label: string; ids: string[]}> = [
  {label: 'Arduino Starter Kit', ids: ['uno', 'hcsr04', 'oled', 'servo', 'buzzer', 'bb', 'res']},
  {label: 'ESP32 IoT Kit', ids: ['esp32', 'bme280', 'oled', 'relay', 'pir', 'bb', 'res', 'lipo']},
  {label: 'Robotics Kit', ids: ['uno', 'nano', 'hcsr04', 'mpu6050', 'servo', 'motor', 'bb', 'res', 'lipo']},
];

function loadInventory(): string[] {
  try {
    const raw = localStorage.getItem(INVENTORY_KEY);
    if (!raw) return ['uno', 'bb', 'res', 'oled', 'hcsr04'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return ['uno', 'bb', 'res', 'oled', 'hcsr04'];
  }
}

export function InventoryMatcher({
  currency,
  onOpenProject,
  onAddItemsToCart,
  onNotify,
}: InventoryMatcherProps) {
  const [ownedIds, setOwnedIds] = useState<string[]>(loadInventory);
  const [showAllMatches, setShowAllMatches] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(INVENTORY_KEY, JSON.stringify(ownedIds));
    } catch {
      // ignore
    }
  }, [ownedIds]);

  const togglePart = (id: string) => {
    setOwnedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const matchResults = useMemo(() => {
    const ownedChips = TRACKED_PARTS.filter((p) => ownedIds.includes(p.id));
    const hasBoard = (proj: Project) => {
      const bLow = proj.boardName.toLowerCase();
      return ownedChips.some((c) => c.group === 'Boards' && c.keywords.some((k) => bLow.includes(k)));
    };
    const isMatchedText = (text: string) => {
      const low = text.toLowerCase();
      return ownedChips.some((c) => c.keywords.some((k) => low.includes(k)));
    };

    return PROJECTS.map((proj) => {
      const keyComponents = [
        {label: proj.boardName, owned: hasBoard(proj)},
        {label: proj.sensorLabel, owned: isMatchedText(proj.sensorLabel)},
        {label: proj.actuatorLabel, owned: isMatchedText(proj.actuatorLabel)},
        {label: 'Breadboard & Wires', owned: ownedIds.includes('bb')},
        {label: 'Resistors & Passives', owned: ownedIds.includes('res')},
      ];
      const matched = keyComponents.filter((k) => k.owned).length;
      const pct = Math.round((matched / keyComponents.length) * 100);
      const missing = keyComponents.filter((k) => !k.owned);
      return {proj, pct, matched, total: keyComponents.length, missing};
    }).sort((a, b) => b.pct - a.pct || a.proj.totalInr - b.proj.totalInr);
  }, [ownedIds]);

  const readyCount = useMemo(() => matchResults.filter((m) => m.pct === 100).length, [matchResults]);
  const closeCount = useMemo(() => matchResults.filter((m) => m.pct >= 80 && m.pct < 100).length, [matchResults]);
  const displayedMatches = showAllMatches ? matchResults.slice(0, 18) : matchResults.slice(0, 6);

  const addMissingToCart = (proj: Project, missingLabels: string[]) => {
    const items: ShopItem[] = [];
    const pushShop = (item?: ShopItem) => {
      if (item && !items.some((x) => x.id === item.id)) items.push(item);
    };
    missingLabels.forEach((lbl) => {
      const low = lbl.toLowerCase();
      if (low.includes('breadboard')) pushShop(SHOP_ITEMS.find((s) => s.id === 'bb-830'));
      else if (low.includes('resistor')) pushShop(SHOP_ITEMS.find((s) => s.id === 'res-kit-600'));
      else if (lbl === proj.boardName) pushShop(SHOP_ITEMS.find((s) => s.id === `board-${proj.boardId}`));
      else {
        const hit = TRACKED_PARTS.find((t) => t.keywords.some((k) => low.includes(k)));
        if (hit?.shopId) pushShop(SHOP_ITEMS.find((s) => s.id === hit.shopId));
      }
    });
    if (items.length > 0) onAddItemsToCart(items);
    else onNotify(`Open ${proj.id} BOM to pick specialty items`, 'cyan');
  };

  const groups: PartChip['group'][] = ['Boards', 'Sensors', 'Displays & Output', 'Passives & Bench'];

  return (
    <section
      id="inventory"
      className="section-perf border-t border-sky-400/12 bg-[#060B14] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-cyan-400">
              My Lab Drawer · Live Build Matcher
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              What Can I Build Right Now?
            </h2>
            <p className="mt-2 text-sm text-slate-400 sm:text-base">
              Check off the boards and modules already sitting on your desk. SkillForge scans all
              180 builds instantaneously to show what you can assemble today and what parts to add
              to your cart.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 font-semibold text-emerald-300 tabular-nums">
              {readyCount} Ready Now
            </span>
            <span className="rounded-md border border-amber-500/35 bg-amber-500/10 px-3 py-2 font-semibold text-amber-300 tabular-nums">
              {closeCount} Almost Ready
            </span>
          </div>
        </div>

        {/* Presets */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-400">Quick Load:</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setOwnedIds(p.ids);
                onNotify(`Loaded ${p.label} into your parts drawer`, 'cyan');
              }}
              className="h-8 rounded-md border border-sky-400/20 bg-[#0F172A] px-3 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 transition-colors hover:border-cyan-400/50 hover:text-white"
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOwnedIds([])}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-sky-400/15 bg-transparent px-2.5 text-xs text-slate-400 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Clear All
          </button>
        </div>

        {/* Inventory Checklists */}
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {groups.map((grp) => (
            <div key={grp} className="cad-panel-solid rounded-lg p-4">
              <div className="flex items-center justify-between border-b border-sky-400/12 pb-2">
                <h3 className="font-mono text-xs font-bold text-cyan-300">{grp}</h3>
                <PackageCheck className="h-3.5 w-3.5 text-slate-500" />
              </div>
              <div className="mt-3 space-y-2">
                {TRACKED_PARTS.filter((p) => p.group === grp).map((part) => {
                  const active = ownedIds.includes(part.id);
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => togglePart(part.id)}
                      aria-pressed={active}
                      className={`flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors ${
                        active
                          ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-100'
                          : 'border-sky-400/12 bg-[#060B14]/70 text-slate-300 hover:border-cyan-400/35'
                      }`}
                    >
                      <span className="truncate font-medium">{part.label}</span>
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          active
                            ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                            : 'border-slate-600'
                        }`}
                      >
                        {active && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Top Build Matches */}
        <div className="mt-8">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-base font-bold text-white">
              Best Build Matches ({ownedIds.length} items checked)
            </h3>
            <button
              type="button"
              onClick={() => setShowAllMatches((v) => !v)}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              {showAllMatches ? 'Show Top 6' : 'Show Top 18'}
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {displayedMatches.map(({proj, pct, matched, total, missing}) => (
              <article
                key={proj.id}
                className={`cad-panel-solid flex flex-col rounded-lg p-4 ${
                  pct === 100 ? 'border-emerald-500/45' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-cyan-400">{proj.id}</span>
                  <span
                    className={`font-bold tabular-nums ${
                      pct === 100
                        ? 'text-emerald-400'
                        : pct >= 60
                        ? 'text-amber-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {pct}% match ({matched}/{total})
                  </span>
                </div>
                <h4 className="mt-1.5 text-sm font-bold text-white">{proj.title}</h4>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all duration-300 ${
                      pct === 100 ? 'bg-emerald-400' : pct >= 60 ? 'bg-amber-400' : 'bg-cyan-500'
                    }`}
                    style={{width: `${pct}%`}}
                  />
                </div>
                <div className="mt-2.5 text-xs text-slate-400">
                  {missing.length === 0 ? (
                    <span className="font-medium text-emerald-300">
                      All core parts in your drawer — ready to build!
                    </span>
                  ) : (
                    <span>
                      Missing:{' '}
                      <span className="text-slate-200">
                        {missing.map((m) => m.label).join(', ')}
                      </span>
                    </span>
                  )}
                </div>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-sky-400/12 pt-3">
                  <span className="font-mono text-xs font-bold tabular-nums text-white">
                    {formatMoney(proj.totalInr, proj.totalUsd, currency)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {missing.length > 0 && (
                      <button
                        type="button"
                        onClick={() => addMissingToCart(proj, missing.map((m) => m.label))}
                        className="inline-flex h-7 items-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/10 px-2 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500 hover:text-slate-950"
                      >
                        <ShoppingCart className="h-3 w-3" />
                        <span>+ Missing</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj, '3d')}
                      className="inline-flex h-7 items-center gap-1 rounded border border-cyan-500/30 bg-cyan-500/10 px-2 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500 hover:text-slate-950"
                    >
                      <Box className="h-3 w-3" />
                      <span>3D</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
