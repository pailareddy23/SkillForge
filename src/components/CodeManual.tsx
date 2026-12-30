import {useState} from 'react';
import {Check, Copy, Download} from 'lucide-react';
import {PROJECTS} from '../data/projects';
import {triggerDownload} from '../utils/format';

interface CodeManualProps {
  onNotify: (text: string, tone?: 'cyan' | 'emerald' | 'amber' | 'rose') => void;
}

interface ReferenceSnippet {
  id: string;
  title: string;
  subtitle: string;
  filename: string;
  lang: 'Arduino C++' | 'MicroPython';
  whenToUse: string;
  code: string;
}

const SNIPPETS: ReferenceSnippet[] = [
  {
    id: 'i2c-ino',
    title: 'Universal I2C Bus Scanner',
    subtitle: 'Find exact hex addresses for OLED (0x3C), LCD (0x27), BME280 (0x76)',
    filename: 'i2c_scanner.ino',
    lang: 'Arduino C++',
    whenToUse: 'Run first whenever an I2C screen or sensor stays blank or prints garbage.',
    code: `#include <Wire.h>

void setup() {
  Wire.begin();
  Serial.begin(115200);
  while (!Serial) {}
  Serial.println("SkillForge I2C Scanner Ready");
}

void loop() {
  byte found = 0;
  for (byte addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      Serial.print("Device found at 0x");
      if (addr < 16) Serial.print("0");
      Serial.println(addr, HEX);
      found++;
    }
  }
  if (found == 0) Serial.println("No I2C devices found — check SDA/SCL & VCC!");
  delay(3000);
}`,
  },
  {
    id: 'i2c-py',
    title: 'MicroPython I2C Scanner (RP2040)',
    subtitle: 'Instant bus probe for Raspberry Pi Pico GP4 (SDA) & GP5 (SCL)',
    filename: 'i2c_scanner.py',
    lang: 'MicroPython',
    whenToUse: 'Verify pull-ups and 3.3V wiring on Pico before importing ssd1306/bme280 drivers.',
    code: `from machine import Pin, I2C
import time

i2c = I2C(0, scl=Pin(5), sda=Pin(4), freq=400_000)

while True:
    devices = i2c.scan()
    if devices:
        print("I2C devices:", [hex(d) for d in devices])
    else:
        print("No I2C device detected — check wiring & 3.3V rail.")
    time.sleep(2)`,
  },
  {
    id: 'debounce',
    title: 'Non-Blocking Button Debounce',
    subtitle: 'Eliminate false double-clicks without freezing your loop with delay()',
    filename: 'button_debounce.ino',
    lang: 'Arduino C++',
    whenToUse: 'Drop into any keypad, reaction game, macro pad, or door-switch project.',
    code: `const byte BTN_PIN = 2; // Wire button between D2 and GND
bool stableState = HIGH;
bool lastRead = HIGH;
unsigned long changedAt = 0;
const unsigned long DEBOUNCE_MS = 35;

void setup() {
  pinMode(BTN_PIN, INPUT_PULLUP);
  Serial.begin(115200);
}

void loop() {
  bool raw = digitalRead(BTN_PIN);
  if (raw != lastRead) {
    lastRead = raw;
    changedAt = millis();
  }
  if ((millis() - changedAt) > DEBOUNCE_MS && raw != stableState) {
    stableState = raw;
    if (stableState == LOW) Serial.println("Clean press event!");
  }
}`,
  },
  {
    id: 'wifi-connect',
    title: 'ESP32 / ESP8266 Resilient Wi-Fi Reconnect',
    subtitle: 'Auto-recovers cleanly when your router reboots without hanging sensors',
    filename: 'wifi_reconnect.ino',
    lang: 'Arduino C++',
    whenToUse: 'Use in every IoT, MQTT, Telegram, or Smart Home node.',
    code: `#ifdef ESP32
  #include <WiFi.h>
#else
  #include <ESP8266WiFi.h>
#endif

const char* SSID = "YOUR_WIFI_NAME";
const char* PASS = "YOUR_WIFI_PASSWORD";

void ensureWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  WiFi.mode(WIFI_STA);
  WiFi.begin(SSID, PASS);
  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 8000) {
    delay(250);
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("IP: "); Serial.println(WiFi.localIP());
  }
}`,
  },
  {
    id: 'csv-logger',
    title: 'Serial CSV Telemetry Format',
    subtitle: 'Print clean timestamped CSV lines directly to spreadsheets or plotters',
    filename: 'serial_csv_template.ino',
    lang: 'Arduino C++',
    whenToUse: 'Great for Weather, Soil, Power Monitor, and ECG/PPG waveform logging.',
    code: `unsigned long lastSample = 0;

void setup() {
  Serial.begin(115200);
  Serial.println("time_ms,sensor_raw,voltage_v");
}

void loop() {
  if (millis() - lastSample >= 500) {
    lastSample = millis();
    int raw = analogRead(A0);
    float volts = raw * (5.0 / 1023.0); // Use 3.3 / 4095.0 on ESP32
    Serial.print(lastSample); Serial.print(',');
    Serial.print(raw);        Serial.print(',');
    Serial.println(volts, 3);
  }
}`,
  },
];

const UPLOAD_REF = [
  {family: 'Arduino Uno / Nano / Mega', ide: 'Arduino IDE 2.x', driver: 'ATmega16U2 / CH340', baud: '9600 / 115200', note: 'Disconnect RX/TX (D0/D1) devices while uploading.'},
  {family: 'Uno R4 WiFi / Nano Every / Due', ide: 'Arduino IDE 2.x', driver: 'Native USB-C / Renesas', baud: '115200', note: 'Due uses 3.3V logic ONLY; Uno R4 & Every run 5V.'},
  {family: 'ESP32 / S3 / C3 / CAM / XIAO Sense', ide: 'Arduino / PlatformIO', driver: 'CP2102 / Native USB', baud: '115200', note: 'Hold BOOT (or tie GPIO0→GND on CAM) if upload stalls.'},
  {family: 'ESP32-C6 / H2 / P4 (RISC-V)', ide: 'ESP-IDF / Arduino 3.x', driver: 'Native USB-JTAG/Serial', baud: '115200', note: 'P4 uses external C6 radio; C6/H2 support Zigbee & Thread.'},
  {family: 'ESP8266 NodeMCU', ide: 'Arduino / PlatformIO', driver: 'CH340 / CP2102', baud: '115200', note: 'Leave D3 & D8 floating on boot.'},
  {family: 'Pico / Pico W / Pico 2 / RP2350B', ide: 'Thonny / C++ SDK', driver: 'Native USB UF2', baud: '115200 REPL', note: 'Save code as main.py or drag UF2 in BOOTSEL mode.'},
  {family: 'STM32 Blue/Black Pill, G431 & H743', ide: 'Arduino / CubeIDE', driver: 'ST-Link SWD / USB DFU', baud: '115200', note: 'Reset BOOT0=0 after flashing; G4/H7 support CAN-FD.'},
  {family: 'Teensy 4.0 / 4.1 (600 MHz M7)', ide: 'Arduino + Teensyduino', driver: 'Native USB HID', baud: 'USB Serial', note: 'Press onboard Program button if auto-reboot fails.'},
  {family: 'XIAO SAMD21 / nRF52840 / Dongle', ide: 'Arduino / MakeCode / nRF', driver: 'UF2 / DFU Bootloader', baud: '115200', note: 'Double-tap reset for UF2 drive; dongle uses nRF Connect.'},
  {family: 'ATtiny1616 / CH32V003 / ATtiny85', ide: 'megaTinyCore / PlatformIO', driver: 'SerialUPDI / WCH-LinkE / ISP', baud: 'UPDI / SWIO', note: 'Use 4.7kΩ resistor on UPDI; 10µF cap on Uno RESET for ISP.'},
  {family: 'Milk-V Duo 64M (Linux + RTOS)', ide: 'SSH / Python / Buildroot', driver: 'USB-C RNDIS Ethernet', baud: 'SSH / 115200', note: 'ADCs are 1.8V max — divide 3.3V analog signals in half!'},
];

export function CodeManual({onNotify}: CodeManualProps) {
  const [activeId, setActiveId] = useState(SNIPPETS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const active = SNIPPETS.find((s) => s.id === activeId) ?? SNIPPETS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(active.code);
      setCopiedId(active.id);
      onNotify(`Copied ${active.filename}`, 'emerald');
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      onNotify('Copy failed — select code manually', 'amber');
    }
  };

  const handleDownload = () => {
    triggerDownload(active.filename, active.code, 'text/plain;charset=utf-8');
    onNotify(`Downloaded ${active.filename}`, 'emerald');
  };

  return (
    <section
      id="manual"
      className="section-perf border-b border-sky-400/12 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-cyan-400">
            Firmware Reference
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
            Coding &amp; Upload Manual
          </h2>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">
            Reusable diagnostic sketches, board flashing instructions, and baud references — and
            every single one of the {PROJECTS.length} projects includes its own full downloadable sketch inside its
            build guide.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Left selector + code viewer */}
          <div className="lg:col-span-4 space-y-2">
            {SNIPPETS.map((s) => {
              const selected = s.id === active.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveId(s.id)}
                  className={`w-full rounded-lg border p-3.5 text-left transition-colors ${
                    selected
                      ? 'border-cyan-400 bg-cyan-500/12 text-white'
                      : 'border-sky-400/15 bg-[#0F172A] text-slate-300 hover:border-cyan-400/40 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{s.title}</span>
                    <span className="font-mono text-[10px] text-cyan-300 shrink-0">
                      {s.lang}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{s.subtitle}</p>
                </button>
              );
            })}
          </div>

          <div className="cad-panel-solid flex flex-col rounded-lg p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-400/12 pb-3.5">
              <div>
                <div className="font-mono text-xs text-cyan-400">{active.filename}</div>
                <div className="mt-0.5 text-xs text-slate-300">{active.whenToUse}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-sky-400/20 bg-slate-900 px-3 text-xs font-medium text-cyan-300 hover:border-cyan-400/50 hover:text-white"
                >
                  {copiedId === active.id ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === active.id ? 'Copied' : 'Copy Code'}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-cyan-500 px-3 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
              </div>
            </div>

            <pre className="mt-4 flex-1 overflow-x-auto rounded-md border border-sky-400/15 bg-[#07101E] p-4 font-mono text-xs leading-relaxed text-emerald-300">
              <code>{active.code}</code>
            </pre>
          </div>
        </div>

        {/* Upload & Flashing Reference Table */}
        <div className="cad-panel-solid mt-6 rounded-lg p-5 sm:p-6">
          <h3 className="text-sm font-bold text-white">Quick Upload &amp; Serial Baud Reference</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-sky-400/15 text-slate-400">
                  <th className="py-2 pr-4 font-medium">Board Family</th>
                  <th className="py-2 pr-4 font-medium">Recommended IDE</th>
                  <th className="py-2 pr-4 font-medium">USB / Programmer</th>
                  <th className="py-2 pr-4 font-medium">Baud</th>
                  <th className="py-2 font-medium">Critical Upload Tip</th>
                </tr>
              </thead>
              <tbody>
                {UPLOAD_REF.map((r) => (
                  <tr key={r.family} className="border-b border-sky-400/10 last:border-b-0">
                    <td className="py-2.5 pr-4 font-semibold text-white whitespace-nowrap">{r.family}</td>
                    <td className="py-2.5 pr-4 text-slate-300 whitespace-nowrap">{r.ide}</td>
                    <td className="py-2.5 pr-4 font-mono text-cyan-300 whitespace-nowrap">{r.driver}</td>
                    <td className="py-2.5 pr-4 font-mono text-emerald-300 whitespace-nowrap">{r.baud}</td>
                    <td className="py-2.5 text-slate-400">{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
