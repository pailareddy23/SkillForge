import {BOARD_MAP} from '../data/boards';
import {Project} from '../types';

export interface FirmwareBundle {
  filename: string;
  language: 'cpp' | 'python';
  languageLabel: string;
  baudRate: string;
  boardTarget: string;
  libraries: string[];
  uploadSteps: string[];
  expectedOutput: string;
  troubleshooting: {symptom: string; fix: string}[];
  fullCode: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36);
}

function detectLibraries(project: Project): string[] {
  const blob = `${project.title} ${project.sensorLabel} ${project.actuatorLabel} ${project.codeSnippet} ${project.bom.map((b) => b.name).join(' ')}`.toLowerCase();
  const isPico = project.boardId === 'pico';
  const libs = new Set<string>();

  if (isPico) {
    libs.add('MicroPython built-ins: machine, time, math');
    if (blob.includes('oled')) libs.add('ssd1306.py (copy to Pico root via Thonny)');
    if (blob.includes('st7789')) libs.add('st7789py.py (SPI IPS display driver)');
    if (blob.includes('servo')) libs.add('machine.PWM (50 Hz standard servo timing)');
    if (blob.includes('hid') || blob.includes('barcode')) libs.add('adafruit_hid (if running CircuitPython)');
    return Array.from(libs);
  }

  if (blob.includes('oled') || blob.includes('ssd1306')) {
    libs.add('Adafruit SSD1306');
    libs.add('Adafruit GFX Library');
  }
  if (blob.includes('lcd')) libs.add('LiquidCrystal_I2C');
  if (blob.includes('servo')) {
    libs.add(project.boardId === 'esp32' ? 'ESP32Servo' : 'Servo (built-in)');
  }
  if (blob.includes('pca9685')) libs.add('Adafruit PWM Servo Driver Library');
  if (blob.includes('bme280')) libs.add('Adafruit BME280 Library');
  if (blob.includes('dht22')) libs.add('DHT sensor library (Adafruit)');
  if (blob.includes('ds18b20')) {
    libs.add('OneWire');
    libs.add('DallasTemperature');
  }
  if (blob.includes('ds3231') || blob.includes('rtc')) libs.add('RTClib (Adafruit)');
  if (blob.includes('mpu6050')) libs.add('Adafruit MPU6050');
  if (blob.includes('sht31')) libs.add('Adafruit SHT31 Library');
  if (blob.includes('max30102')) libs.add('SparkFun MAX3010x Pulse & Proximity');
  if (blob.includes('hx711')) libs.add('HX711 Arduino Library');
  if (blob.includes('ws2812') || blob.includes('neopixel')) libs.add('Adafruit NeoPixel');
  if (blob.includes('max7219')) libs.add('MD_Parola / LedControl');
  if (blob.includes('mfrc522')) libs.add('MFRC522 (GithubCommunity)');
  if (blob.includes('pn532')) libs.add('Adafruit PN532');
  if (blob.includes('r307') || blob.includes('fingerprint')) libs.add('Adafruit Fingerprint Sensor Library');
  if (blob.includes('stepper') || blob.includes('tmc2208') || blob.includes('a4988')) libs.add('AccelStepper');
  if (blob.includes('vl53l0x')) libs.add('Adafruit_VL53L0X');
  if (blob.includes('st7735')) libs.add('Adafruit ST7735 and ST7789 Library');
  if (blob.includes('dfplayer')) libs.add('DFRobotDFPlayerMini');
  if (blob.includes('lora') || blob.includes('sx1278')) libs.add('LoRa (Sandeep Mistry)');
  if (blob.includes('mqtt')) libs.add('PubSubClient');
  if (blob.includes('json')) libs.add('ArduinoJson (v6/v7)');
  if (blob.includes('mh-z19')) libs.add('MHZ19 (WifWaf)');
  if (blob.includes('sd card') || blob.includes('microsd')) libs.add('SD (built-in) + SPI (built-in)');
  if (blob.includes('midi')) libs.add('MIDIUSB (Leonardo/Pro Micro)');
  if (blob.includes('keypad')) libs.add('Keypad (Mark Stanley)');
  if (blob.includes('fft')) libs.add('arduinoFFT');
  if (blob.includes('sct-013')) libs.add('EmonLib');
  if (blob.includes('qmc5883')) libs.add('QMC5883LCompass');
  if (blob.includes('lowpower')) libs.add('Low-Power (RocketScream)');

  if (project.boardId === 'esp32') libs.add('WiFi.h / BLEDevice.h (ESP32 core built-in)');
  if (project.boardId === 'esp8266') libs.add('ESP8266WiFi.h (ESP8266 core built-in)');

  if (libs.size === 0) {
    libs.add('Arduino Core built-in libraries only (no extra installs needed)');
  }
  return Array.from(libs);
}

function getUploadSteps(project: Project): {boardTarget: string; baudRate: string; steps: string[]} {
  switch (project.boardId) {
    case 'pico':
      return {
        boardTarget: 'Raspberry Pi Pico (MicroPython UF2)',
        baudRate: '115200 (USB REPL)',
        steps: [
          'Hold BOOTSEL while plugging the Pico into USB so it mounts as RPI-RP2.',
          'Flash the latest MicroPython UF2 firmware file (drag-and-drop onto RPI-RP2).',
          'Open Thonny IDE, select interpreter "MicroPython (Raspberry Pi Pico)".',
          'Save this script as main.py directly on the Pico to auto-run on every power-up.',
        ],
      };
    case 'esp32':
      return {
        boardTarget: 'DOIT ESP32 DEVKIT V1 (esp32 core)',
        baudRate: '115200',
        steps: [
          'Arduino IDE → Boards Manager → install "esp32 by Espressif Systems".',
          'Select Board: "DOIT ESP32 DEVKIT V1" and set Upload Speed to 921600 (or 115200 if flaky).',
          'If IDE hangs on "Connecting...", hold the BOOT button for 2 seconds when dots appear.',
          'Open Serial Monitor at 115200 baud to inspect live sensor logs and IP address.',
        ],
      };
    case 'esp8266':
      return {
        boardTarget: 'NodeMCU 1.0 (ESP-12E Module)',
        baudRate: '115200',
        steps: [
          'Add ESP8266 JSON URL in Preferences and install "esp8266 by ESP8266 Community".',
          'Select Board: "NodeMCU 1.0 (ESP-12E Module)" and confirm COM port (CH340/CP2102 driver).',
          'Keep GPIO0/D3 and D8 unloaded during flashing so boot mode stays valid.',
          'Verify live output at 115200 baud in Serial Monitor.',
        ],
      };
    case 'promini':
      return {
        boardTarget: 'Arduino Pro Mini (ATmega328P, 5V 16MHz)',
        baudRate: '9600',
        steps: [
          'Connect FTDI USB-to-TTL adapter: DTR→DTR, TX→RX, RX→TX, VCC→VCC, GND→GND.',
          'Verify adapter voltage jumper matches your Pro Mini (5V vs 3.3V).',
          'Select Tools → Board → Arduino Pro Mini → Processor: ATmega328P (5V, 16 MHz).',
          'Upload sketch, then open Serial Monitor at 9600 baud.',
        ],
      };
    case 'stm32':
      return {
        boardTarget: 'Generic STM32F103C8T6 (Blue Pill)',
        baudRate: '115200',
        steps: [
          'Install "STM32 MCU based boards" via Arduino Boards Manager.',
          'Connect ST-Link V2 SWD pins (SWDIO, SWCLK, GND, 3.3V) or set BOOT0=1 for UART flashing.',
          'Select Upload Method: "STM32CubeProgrammer (SWD)".',
          'After upload, switch BOOT0 back to 0 and press RESET.',
        ],
      };
    case 'attiny85':
      return {
        boardTarget: 'ATtiny85 (Internal 8 MHz Clock)',
        baudRate: 'N/A (no hardware UART)',
        steps: [
          'Install ATTinyCore via Boards Manager URL.',
          'First upload "ArduinoISP" example sketch onto an Arduino Uno.',
          'Wire Uno D10→ATtiny Pin 1 (RESET), D11→Pin 5, D12→Pin 6, D13→Pin 7, plus 10µF cap on Uno RESET-GND.',
          'Select Programmer "Arduino as ISP", run "Burn Bootloader" once, then "Upload Using Programmer".',
        ],
      };
    case 'leonardo':
      return {
        boardTarget: 'Arduino Leonardo / SparkFun Pro Micro',
        baudRate: '9600 (Native USB)',
        steps: [
          'Select Board: "Arduino Leonardo" (uses ATmega32U4 native USB HID/MIDI).',
          'Wait for the COM port to re-enumerate cleanly after clicking Upload.',
          'Safety tip: add a startup delay or kill-switch pin before Keyboard.print() loops!',
          'Open Serial Monitor at 9600 baud to verify triggers.',
        ],
      };
    default:
      return {
        boardTarget: project.boardName,
        baudRate: project.boardId === 'mega' ? '115200' : '9600',
        steps: [
          `Connect ${project.boardName} over USB data cable (avoid charge-only cables).`,
          `In Arduino IDE, choose Tools → Board → ${project.boardName} and select the active COM/tty port.`,
          'Install the required libraries listed above via Sketch → Include Library → Manage Libraries.',
          `Click Upload, wait for "Done uploading", then open Serial Monitor at ${project.boardId === 'mega' ? '115200' : '9600'} baud.`,
        ],
      };
  }
}

export function generateFirmwareBundle(project: Project): FirmwareBundle {
  const board = BOARD_MAP[project.boardId];
  const isPico = project.boardId === 'pico';
  const ext = isPico ? 'py' : 'ino';
  const slug = slugify(project.title);
  const filename = `${project.id.toLowerCase()}_${slug}.${ext}`;
  const libraries = detectLibraries(project);
  const uploadInfo = getUploadSteps(project);

  const expectedOutput = isPico
    ? `[SkillForge ${project.id}] Booting ${project.title}...\n[OK] ${board.name} running at ${board.operatingVoltage}\n[SENSOR] ${project.sensorLabel} -> Ready\n[LOOP] Active cycle running — press Ctrl+C to stop`
    : `[SkillForge ${project.id}] ${project.title}\nBoard: ${board.name} (${board.operatingVoltage} logic)\nWiring: ${project.wiringNotes[1] ?? 'Refer to guide'}\nStatus: NOMINAL | Loop active`;

  const troubleshooting: {symptom: string; fix: string}[] = [
    {
      symptom: 'No output / blank OLED or LCD screen',
      fix: 'Run the I2C Bus Scanner in the Coding Manual below to verify address (0x3C/0x3D for OLED, 0x27/0x3F for LCD, 0x76/0x77 for BME280).',
    },
    {
      symptom: 'Brownouts, random resets, or jittering servos/relays',
      fix: `Power heavy actuators (${project.actuatorLabel}) from an external 5V/12V supply — share GND with ${board.shortName} GND.`,
    },
    {
      symptom: 'Erratic analog readings or sensor heating up',
      fix: `Double-check ${board.operatingVoltage} logic compatibility. Never feed 5V signals straight into 3.3V-only GPIOs without a divider.`,
    },
  ];

  const coreIndented = project.codeSnippet
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n');

  const fullCode = isPico
    ? `"""
SkillForge Verified Firmware — ${project.id}: ${project.title}
Board:    ${board.name} (${board.mcu}, ${board.operatingVoltage})
Category: ${project.category} | Difficulty: ${project.difficulty}
Wiring:   ${project.wiringNotes[1] ?? ''}
Libs:     ${libraries.join(', ')}
"""

from machine import Pin, ADC, I2C, PWM
import time
import math

# --- Hardware Config ---
STATUS_LED = Pin(25, Pin.OUT)
SAMPLE_INTERVAL_MS = 250

# Example ADC / I2C helper objects (adjust pins to match your wiring)
# adc = ADC(26)  # GP26 (ADC0, max 3.3V!)
# i2c = I2C(0, scl=Pin(5), sda=Pin(4), freq=400000)

def init_hardware():
    print("[SkillForge ${project.id}] Booting ${project.title}...")
    print("Board:", "${board.name}", "| Logic:", "${board.operatingVoltage}")
    print("Sensor:", "${project.sensorLabel}")
    print("Actuator:", "${project.actuatorLabel}")
    STATUS_LED.value(1)

def run_cycle():
    # --- Core ${project.id} Logic (adapt pin names/constants to your modules) ---
${project.codeSnippet
  .split('\n')
  .map((l) => `    ${l}`)
  .join('\n')}

def main():
    init_hardware()
    while True:
        try:
            run_cycle()
            STATUS_LED.toggle()
            time.sleep_ms(SAMPLE_INTERVAL_MS)
        except KeyboardInterrupt:
            STATUS_LED.value(0)
            print("[STOP] Halted by user.")
            break
        except Exception as err:
            print("[WARN] Loop error:", err)
            time.sleep_ms(500)

if __name__ == "__main__":
    main()
`
    : `/*
 * SkillForge Verified Firmware — ${project.id}: ${project.title}
 * Board:    ${board.name} (${board.mcu}, ${board.operatingVoltage} logic)
 * Category: ${project.category} | Difficulty: ${project.difficulty}
 * Power:    ${project.powerLabel}
 * Wiring:   ${project.wiringNotes[1] ?? ''}
 *
 * Required Libraries:
 *   - ${libraries.join('\n *   - ')}
 */

#include <Arduino.h>
${project.boardId === 'esp32' ? '#include <WiFi.h>' : project.boardId === 'esp8266' ? '#include <ESP8266WiFi.h>' : '// Include sensor/display headers listed above here'}

// --- Configuration Constants ---
const unsigned long SERIAL_BAUD = ${uploadInfo.baudRate === '115200' ? '115200' : '9600'};
const unsigned long LOOP_INTERVAL_MS = 200;
unsigned long lastTickMs = 0;

// --- Optional Non-Blocking Heartbeat ---
#ifndef LED_BUILTIN
  #define LED_BUILTIN ${project.boardId === 'esp32' ? '2' : project.boardId === 'attiny85' ? '1' : '13'}
#endif

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
${
  project.boardId === 'attiny85'
    ? '  // ATtiny85 has no native hardware Serial UART'
    : `  Serial.begin(SERIAL_BAUD);
  while (!Serial && millis() < 1500) { /* wait for native USB */ }
  Serial.println(F("[SkillForge ${project.id}] ${project.title}"));
  Serial.println(F("Board: ${board.name} (${board.operatingVoltage} logic)"));
  Serial.println(F("Sensor: ${project.sensorLabel} | Output: ${project.actuatorLabel}"));`
}

  // Initialize sensors, displays, servos, or Wi-Fi here
}

void runProjectLogic() {
  // --- Core ${project.id} Logic (adapt pin defines & objects to match your wiring) ---
${coreIndented}
}

void loop() {
  unsigned long nowMs = millis();
  if (nowMs - lastTickMs >= LOOP_INTERVAL_MS) {
    lastTickMs = nowMs;
    digitalWrite(LED_BUILTIN, !digitalRead(LED_BUILTIN));
    runProjectLogic();
  }
}
`;

  return {
    filename,
    language: isPico ? 'python' : 'cpp',
    languageLabel: isPico ? 'MicroPython (.py)' : 'Arduino C++ (.ino)',
    baudRate: uploadInfo.baudRate,
    boardTarget: uploadInfo.boardTarget,
    libraries,
    uploadSteps: uploadInfo.steps,
    expectedOutput,
    troubleshooting,
    fullCode,
  };
}
