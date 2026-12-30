import {BOARDS} from './boards';

export type ShopCategory =
  | 'Arduino & Dev Boards'
  | 'MCU Modules'
  | 'SBCs, Shields & Kits'
  | 'ICs & Microchips'
  | 'Resistors & Passives'
  | 'Wires & Breadboards'
  | 'Sensors & Modules'
  | 'Displays, Motors & Power'
  | 'Tools & Consumables';

export interface ShopItem {
  id: string;
  sku: string;
  name: string;
  category: ShopCategory;
  spec: string;
  pack: string;
  priceInr: number;
  priceUsd: number;
  tag?: string;
  inStock: boolean;
}

export const SHOP_CATEGORIES: ShopCategory[] = [
  'Arduino & Dev Boards',
  'MCU Modules',
  'SBCs, Shields & Kits',
  'ICs & Microchips',
  'Resistors & Passives',
  'Wires & Breadboards',
  'Sensors & Modules',
  'Displays, Motors & Power',
  'Tools & Consumables',
];

const DEV_BOARD_IDS = new Set([
  'uno',
  'unor4',
  'nano',
  'nanoevery',
  'mega',
  'due',
  'leonardo',
  'promini',
  'stm32',
  'stm32f411',
  'stm32g431',
  'stm32h743',
  'teensy40',
  'teensy41',
  'microbit',
  'stm32l432',
  'maixbit',
  'feather_m4',
]);

let brdCounter = 0;
let mcuCounter = 0;

const BOARD_ITEMS: ShopItem[] = BOARDS.map((b) => {
  const isDevBoard = DEV_BOARD_IDS.has(b.id);
  const sku = isDevBoard
    ? `BRD-${String(++brdCounter).padStart(2, '0')}`
    : `MCU-${String(++mcuCounter).padStart(2, '0')}`;
  return {
    id: `board-${b.id}`,
    sku,
    name: b.name,
    category: isDevBoard ? 'Arduino & Dev Boards' : 'MCU Modules',
    spec: `${b.mcu} · ${b.operatingVoltage} · ${b.clockSpeed}`,
    pack: '1 Board',
    priceInr: b.priceInr,
    priceUsd: b.priceUsd,
    tag: isDevBoard ? (b.name.toLowerCase().includes('arduino') ? 'Arduino' : b.operatingVoltage) : b.operatingVoltage,
    inStock: true,
  };
});

type PartTuple = [
  string, // id
  string, // name
  ShopCategory,
  string, // spec
  string, // pack
  number, // inr
  number, // usd
  string?, // optional tag
];

const PART_TUPLES: PartTuple[] = [
  // Extra Arduino & Dev Boards
  ['brd-uno-r4-minima', 'Arduino Uno R4 Minima', 'Arduino & Dev Boards', 'Renesas RA4M1 · 5V · 48 MHz USB-C', '1 Board', 1650, 20.0, 'Arduino'],
  ['brd-nano-esp32', 'Arduino Nano ESP32', 'Arduino & Dev Boards', 'ESP32-S3 · 3.3V · WiFi/BLE USB-C', '1 Board', 1850, 22.0, 'Arduino'],
  ['brd-nano-33-ble', 'Arduino Nano 33 BLE Sense Rev2', 'Arduino & Dev Boards', 'nRF52840 · IMU/Temp/Mic · 3.3V', '1 Board', 3200, 39.0, 'Arduino'],
  ['brd-giga-r1', 'Arduino GIGA R1 WiFi', 'Arduino & Dev Boards', 'STM32H747 Dual · 76 GPIO · USB-C', '1 Board', 5900, 69.0, 'Arduino'],
  ['brd-mkr-1010', 'Arduino MKR WiFi 1010', 'Arduino & Dev Boards', 'SAMD21 + U-blox NINA · LiPo Charger', '1 Board', 2850, 34.0, 'Arduino'],
  ['brd-micro', 'Arduino Micro (with Headers)', 'Arduino & Dev Boards', 'ATmega32U4 · 5V · Native USB HID', '1 Board', 1650, 21.0, 'Arduino'],
  ['brd-mega-pro', 'Arduino Mega 2560 Pro Embed', 'Arduino & Dev Boards', 'ATmega2560 · Compact 54 Digital I/O', '1 Board', 1150, 14.0, 'Arduino'],

  // SBCs, Shields & Starter Kits
  ['sbc-rpi5-4g', 'Raspberry Pi 5 (4GB RAM)', 'SBCs, Shields & Kits', 'Quad Cortex-A76 2.4GHz · PCIe · 2×4K', '1 Board', 5499, 60.0, 'SBC'],
  ['sbc-rpi5-8g', 'Raspberry Pi 5 (8GB RAM)', 'SBCs, Shields & Kits', 'Quad Cortex-A76 2.4GHz · PCIe · 2×4K', '1 Board', 7499, 80.0, 'Popular'],
  ['sbc-rpi4-4g', 'Raspberry Pi 4 Model B (4GB)', 'SBCs, Shields & Kits', 'Quad Cortex-A72 · WiFi/BT · GbE', '1 Board', 4799, 55.0, 'SBC'],
  ['sbc-rpizero2w', 'Raspberry Pi Zero 2 W', 'SBCs, Shields & Kits', 'Quad Cortex-A53 1GHz · WiFi/BT', '1 Board', 1650, 15.0, 'Compact'],
  ['sbc-bbb', 'BeagleBone Black Rev C', 'SBCs, Shields & Kits', 'AM335x Cortex-A8 · 4GB eMMC · 65 I/O', '1 Board', 5400, 62.0, 'SBC'],
  ['sbc-opi-zero3', 'Orange Pi Zero 3 (2GB)', 'SBCs, Shields & Kits', 'Allwinner H618 · WiFi/BT · GbE', '1 Board', 2250, 24.0, 'SBC'],
  ['sbc-jetson-nano', 'NVIDIA Jetson Orin Nano Super', 'SBCs, Shields & Kits', '67 TOPS AI · 8GB LPDDR5 · Dev Kit', '1 Kit', 22900, 249.0, 'Edge AI'],
  ['kit-uno-starter', 'Arduino Uno R3 Starter Kit', 'SBCs, Shields & Kits', 'Uno R3 + 830BB + Wires + Sensors', '1 Kit', 1450, 19.0, 'Bestseller'],
  ['shd-sensor-v5', 'Arduino Sensor Shield v5.0', 'SBCs, Shields & Kits', 'Uno/Mega · Plug-in GVS 3-Pin Rails', '1 Shield', 180, 2.5, 'Shield'],
  ['shd-motor-r3', 'Arduino Motor Shield R3 (L298P)', 'SBCs, Shields & Kits', '2× DC / 1× Stepper · 2A/Ch Uno Form', '1 Shield', 390, 5.2, 'Shield'],
  ['shd-proto', 'Arduino Proto Shield + Mini BB', 'SBCs, Shields & Kits', 'Solder Grid + 170-Pt Breadboard', '1 Shield', 190, 2.7, 'Shield'],
  ['shd-cnc-v3', 'Arduino CNC Shield v3 + 4× A4988', 'SBCs, Shields & Kits', 'GRBL 4-Axis Stepper Driver Stack', '1 Kit', 520, 7.2, 'Shield'],
  ['shd-rpi-tcobbler', 'Raspberry Pi GPIO T-Cobbler', 'SBCs, Shields & Kits', '40-Pin Ribbon + Breadboard Breakout', '1 Kit', 240, 3.4, 'Breakout'],

  // ICs & Microchips
  ['ic-ne555', 'NE555P Precision Timer IC', 'ICs & Microchips', 'DIP-8 · 4.5–16V Astables & PWM', '5 pcs', 45, 0.65, 'Classic'],
  ['ic-lm358', 'LM358 Dual Op-Amp IC', 'ICs & Microchips', 'DIP-8 · 3–32V Single Supply', '5 pcs', 55, 0.8, 'Classic'],
  ['ic-lm324', 'LM324N Quad Op-Amp IC', 'ICs & Microchips', 'DIP-14 · 4× Low-Power Op-Amps', '4 pcs', 60, 0.85],
  ['ic-lm393', 'LM393 Dual Voltage Comparator', 'ICs & Microchips', 'DIP-8 · Open-Collector Output', '5 pcs', 55, 0.8],
  ['ic-lm386', 'LM386N Low-Voltage Audio Amp', 'ICs & Microchips', 'DIP-8 · 0.5W Speaker Driver', '4 pcs', 65, 0.9],
  ['ic-74hc595', '74HC595 8-Bit Shift Register', 'ICs & Microchips', 'DIP-16 · SPI GPIO Output Expander', '5 pcs', 75, 1.1, 'Bestseller'],
  ['ic-74hc165', '74HC165 Parallel-In Shift Reg', 'ICs & Microchips', 'DIP-16 · Add 8 Digital Inputs', '5 pcs', 85, 1.2],
  ['ic-74hc00', '74HC00 Quad 2-Input NAND Gate', 'ICs & Microchips', 'DIP-14 · 2–6V High-Speed CMOS', '5 pcs', 65, 0.9],
  ['ic-74hc04', '74HC04 Hex Inverter (NOT Gate)', 'ICs & Microchips', 'DIP-14 · 6× Logic Inverters', '5 pcs', 65, 0.9],
  ['ic-74hc08', '74HC08 Quad 2-Input AND Gate', 'ICs & Microchips', 'DIP-14 · 2–6V Logic Gate IC', '5 pcs', 65, 0.9],
  ['ic-74hc32', '74HC32 Quad 2-Input OR Gate', 'ICs & Microchips', 'DIP-14 · 2–6V Logic Gate IC', '5 pcs', 65, 0.9],
  ['ic-74hc86', '74HC86 Quad 2-Input XOR Gate', 'ICs & Microchips', 'DIP-14 · Adders & Comparators', '5 pcs', 70, 1.0],
  ['ic-cd4017', 'CD4017BE Decade Counter IC', 'ICs & Microchips', 'DIP-16 · 10-Output LED Chaser', '4 pcs', 65, 0.9],
  ['ic-l293d', 'L293D Dual H-Bridge Motor IC', 'ICs & Microchips', 'DIP-16 · 600mA/Ch 4.5–36V', '2 pcs', 95, 1.35, 'Motor IC'],
  ['ic-uln2003', 'ULN2003A Darlington Driver Array', 'ICs & Microchips', 'DIP-16 · 7× 500mA Relay/Stepper', '4 pcs', 65, 0.9],
  ['ic-lm7805', 'LM7805 +5V Linear Regulator', 'ICs & Microchips', 'TO-220 · 1.5A Fixed 5V Output', '4 pcs', 60, 0.85, 'Power IC'],
  ['ic-ams1117', 'AMS1117-3.3V Voltage Regulator', 'ICs & Microchips', 'SOT-223 · 1A Low-Dropout LDO', '10 pcs', 55, 0.8],
  ['ic-pc817', 'PC817 Optocoupler Isolator IC', 'ICs & Microchips', 'DIP-4 · 5kV Signal Isolation', '10 pcs', 65, 0.9],
  ['ic-dip-kit', 'DIP IC Socket Assortment Kit', 'ICs & Microchips', '8 / 14 / 16 / 28-Pin Sockets', '40 pcs', 120, 1.7, 'Essential'],

  // Resistors & Passives
  ['res-kit-600', '600-Pc Metal Film Resistor Kit', 'Resistors & Passives', '10Ω to 1MΩ · 1/4W ±1%', '600 pcs', 180, 2.5, 'Bestseller'],
  ['res-220', '220Ω Resistors (LED Limiter)', 'Resistors & Passives', '1/4W ±1% Axial Metal Film', '20 pcs', 20, 0.3],
  ['res-330', '330Ω Resistors (NeoPixel Data)', 'Resistors & Passives', '1/4W ±1% Axial Metal Film', '20 pcs', 20, 0.3],
  ['res-1k', '1kΩ Resistors (Base / Pull-Up)', 'Resistors & Passives', '1/4W ±1% Axial Metal Film', '20 pcs', 20, 0.3],
  ['res-4k7', '4.7kΩ Resistors (I2C / 1-Wire)', 'Resistors & Passives', '1/4W ±1% Axial Metal Film', '20 pcs', 20, 0.3],
  ['res-10k', '10kΩ Resistors (Pull-Up / Divider)', 'Resistors & Passives', '1/4W ±1% Axial Metal Film', '20 pcs', 20, 0.3],
  ['res-20k', '20kΩ Resistors (5V→3.3V Pair)', 'Resistors & Passives', '1/4W ±1% Axial Metal Film', '20 pcs', 22, 0.32],
  ['res-100k', '100kΩ Resistors (Battery ADC)', 'Resistors & Passives', '1/4W ±1% Axial Metal Film', '20 pcs', 20, 0.3],
  ['res-1m', '1MΩ Resistors (Low-Power Pull)', 'Resistors & Passives', '1/4W ±1% Axial Metal Film', '20 pcs', 22, 0.32],
  ['res-120', '120Ω Resistors (CAN / RS-485 Term)', 'Resistors & Passives', '1/4W ±1% Axial Metal Film', '10 pcs', 18, 0.25],
  ['pot-10k', '10kΩ Linear Rotary Potentiometer', 'Resistors & Passives', 'B10K Shaft + Knob Cap', '2 pcs', 50, 0.7],
  ['cap-100nf', '100nF Ceramic Decoupling Caps', 'Resistors & Passives', '50V X7R · Code 104', '25 pcs', 35, 0.5],
  ['cap-10uf', '10µF Electrolytic Capacitors', 'Resistors & Passives', '25V Radial Low-ESR', '10 pcs', 28, 0.4],
  ['cap-100uf', '100µF Electrolytic Capacitors', 'Resistors & Passives', '25V Radial Supply Filter', '10 pcs', 35, 0.5],
  ['cap-470uf', '470µF Electrolytic Capacitors', 'Resistors & Passives', '16V Servo / LED Bulk Cap', '5 pcs', 45, 0.65],
  ['cap-1000uf', '1000µF Electrolytic Capacitors', 'Resistors & Passives', '16V High-Ripple Bulk Cap', '5 pcs', 65, 0.9],
  ['dio-1n4007', '1N4007 Flyback / Rectifier Diodes', 'Resistors & Passives', '1A 1000V DO-41', '10 pcs', 25, 0.35],
  ['dio-1n5819', '1N5819 Schottky Barrier Diodes', 'Resistors & Passives', '1A 40V Low Forward Drop', '10 pcs', 40, 0.55],
  ['bjt-2n2222', '2N2222A NPN Transistors', 'Resistors & Passives', '40V 600mA TO-92 Switch', '10 pcs', 35, 0.5],
  ['mos-irlz44n', 'IRLZ44N Logic-Level N-MOSFET', 'Resistors & Passives', '55V 47A TO-220 (3.3/5V Gate)', '2 pcs', 70, 1.0, 'Essential'],
  ['ic-bss138', '4-Ch Bidirectional Level Shifter', 'Resistors & Passives', 'BSS138 · 5V ↔ 3.3V Safe I2C', '2 pcs', 85, 1.2, '5V↔3.3V'],
  ['led-kit', '5mm LED Assortment Kit', 'Resistors & Passives', 'Red, Green, Yellow, Blue, White', '50 pcs', 75, 1.1],

  // Wires & Breadboards
  ['bb-400', '400-Point Solderless Breadboard', 'Wires & Breadboards', 'Half-Size + Power Rails', '1 pc', 85, 1.2],
  ['bb-830', '830-Point Full Breadboard', 'Wires & Breadboards', 'Full-Size MB-102 + Tape Base', '1 pc', 145, 2.0, 'Bestseller'],
  ['wire-mm', 'Dupont Jumper Wires (M-M)', 'Wires & Breadboards', '20 cm · 40-Pin Rainbow Ribbon', '40 pcs', 75, 1.1],
  ['wire-mf', 'Dupont Jumper Wires (M-F)', 'Wires & Breadboards', '20 cm · 40-Pin Rainbow Ribbon', '40 pcs', 75, 1.1],
  ['wire-ff', 'Dupont Jumper Wires (F-F)', 'Wires & Breadboards', '20 cm · 40-Pin Rainbow Ribbon', '40 pcs', 75, 1.1],
  ['wire-kit-120', 'Complete Dupont Combo Bundle', 'Wires & Breadboards', 'M-M + M-F + F-F (20 cm)', '120 pcs', 195, 2.8, 'Bundle'],
  ['wire-22awg', '22AWG Solid-Core Hookup Spool', 'Wires & Breadboards', '6 Colors · Tinned Copper', '1 Box', 340, 4.8],
  ['wire-alligator', 'Alligator Clip Test Leads', 'Wires & Breadboards', '50 cm Insulated 5 Colors', '10 pcs', 110, 1.5],
  ['cable-usbc', 'Braided USB-C Data Cable', 'Wires & Breadboards', '1m · Data + 3A Fast Charge', '1 pc', 120, 1.7],
  ['cable-micro', 'Micro-USB Data Sync Cable', 'Wires & Breadboards', '1m · Shielded for ESP/Nano', '1 pc', 85, 1.2],
  ['hdr-male', '2.54mm Male Pin Header Strip', 'Wires & Breadboards', '40-Pin Breakaway Gold', '5 strips', 40, 0.55],
  ['hdr-female', '2.54mm Female Header Strip', 'Wires & Breadboards', '40-Pin Straight Socket', '5 strips', 60, 0.85],
  ['proto-pcb', 'Double-Sided Perfboard Set', 'Wires & Breadboards', '5×7 cm FR-4 Green Solderable', '5 pcs', 130, 1.85],
  ['jst-kit', 'JST-PH 2.0mm Connector Kit', 'Wires & Breadboards', '2-Pin LiPo / Sensor Plugs', '10 sets', 95, 1.35],

  // Sensors & Modules
  ['sen-hcsr04', 'HC-SR04 Ultrasonic Sensor', 'Sensors & Modules', '2–400 cm Range · 5V TTL', '1 pc', 80, 1.2],
  ['sen-bme280', 'BME280 Temp/Humidity/Pressure', 'Sensors & Modules', 'I2C/SPI · 3.3V Precision', '1 pc', 260, 3.7, 'Popular'],
  ['sen-mpu6050', 'MPU6050 6-Axis IMU Module', 'Sensors & Modules', '3-Axis Gyro + Accel · I2C', '1 pc', 120, 1.8],
  ['sen-dht22', 'DHT22 (AM2302) Climate Sensor', 'Sensors & Modules', '±0.5°C Temp · 0–100% RH', '1 pc', 210, 3.0],
  ['sen-sht31', 'SHT31-D High-Accuracy Sensor', 'Sensors & Modules', '±0.2°C · I2C 0x44/0x45', '1 pc', 240, 3.4],
  ['sen-ds3231', 'DS3231 Precision RTC Module', 'Sensors & Modules', 'I2C 0x68 + Battery Holder', '1 pc', 140, 2.0],
  ['sen-ina219', 'INA219 Current / Voltage Sensor', 'Sensors & Modules', 'Up to 26V 3.2A · I2C', '1 pc', 145, 2.0],
  ['sen-vl53l0x', 'VL53L0X ToF Laser Ranging', 'Sensors & Modules', 'Up to 2m · 940nm I2C', '1 pc', 240, 3.4],
  ['sen-max30102', 'MAX30102 Pulse & SpO2 Sensor', 'Sensors & Modules', 'PPG Optical · I2C 0x57', '1 pc', 260, 3.7],
  ['sen-mlx90614', 'MLX90614 IR Non-Contact Temp', 'Sensors & Modules', '-70°C to 380°C · I2C 0x5A', '1 pc', 490, 6.9],
  ['sen-bh1750', 'BH1750 Digital Lux Sensor', 'Sensors & Modules', '1–65535 lx · I2C 0x23', '1 pc', 110, 1.6],
  ['sen-ldr', 'GL5528 LDR Photoresistors', 'Sensors & Modules', '5mm Light-Dependent Pack', '10 pcs', 60, 0.85],
  ['sen-soil', 'Capacitive Soil Moisture v1.2', 'Sensors & Modules', 'Corrosion-Free Analog Probe', '1 pc', 95, 1.4],
  ['sen-pir', 'HC-SR501 PIR Motion Sensor', 'Sensors & Modules', '7m Cone · Adjustable Delay', '1 pc', 85, 1.2],
  ['sen-mq135', 'MQ-135 Air Quality Gas Sensor', 'Sensors & Modules', 'VOC / CO2 / Smoke Analog', '1 pc', 135, 1.9],
  ['sen-rc522', 'RC522 13.56MHz RFID Reader Kit', 'Sensors & Modules', 'SPI + Card + Key Fob', '1 kit', 145, 2.1],
  ['sen-pn532', 'PN532 NFC/RFID Breakout', 'Sensors & Modules', 'I2C/SPI/UART + Tag', '1 pc', 420, 5.9],
  ['sen-lora', 'SX1278 Ra-02 433MHz LoRa', 'Sensors & Modules', 'Long-Range SPI + Antenna', '1 pc', 410, 5.8, 'RF'],
  ['sen-as5600', 'AS5600 12-Bit Magnetic Encoder', 'Sensors & Modules', 'I2C + Diametric Magnet', '1 pc', 260, 3.7],

  // Displays, Motors & Power
  ['dsp-oled', '0.96" OLED Display (SSD1306)', 'Displays, Motors & Power', '128×64 Blue/Cyan · I2C 0x3C', '1 pc', 180, 2.5, 'Popular'],
  ['dsp-lcd16', '16×2 LCD with I2C Backpack', 'Displays, Motors & Power', 'Backlit HD44780 · 0x27', '1 pc', 165, 2.3],
  ['dsp-st7789', '2.0" ST7789 IPS Color Screen', 'Displays, Motors & Power', '240×320 SPI · 3.3V', '1 pc', 440, 6.2],
  ['dsp-ws2812', 'WS2812B Addressable LED Strip', 'Displays, Motors & Power', '1m · 30 RGB Pixels · 5V', '1 m', 290, 4.1],
  ['mot-sg90', 'SG90 9g Micro Servo Motor', 'Displays, Motors & Power', '180° · 4.8–6V Nylon Gear', '2 pcs', 210, 3.0],
  ['mot-mg996r', 'MG996R Metal Gear High-Torque', 'Displays, Motors & Power', '11 kg·cm · 180° RC Servo', '1 pc', 320, 4.5],
  ['mot-l298n', 'L298N Dual H-Bridge Driver', 'Displays, Motors & Power', '2A/Ch · DC & Stepper', '1 pc', 150, 2.2],
  ['mot-tb6612', 'TB6612FNG Compact Motor Driver', 'Displays, Motors & Power', '1.2A/Ch Efficient MOSFET', '1 pc', 180, 2.6],
  ['mot-tmc2208', 'TMC2208 Silent Stepper Driver', 'Displays, Motors & Power', 'StealthChop 256 Microstep', '1 pc', 310, 4.4],
  ['mot-nema17', 'NEMA 17 Bipolar Stepper Motor', 'Displays, Motors & Power', '1.8°/Step · 4.2 kg·cm', '1 pc', 680, 9.5],
  ['mot-pca9685', 'PCA9685 16-Ch 12-Bit PWM Board', 'Displays, Motors & Power', 'I2C 0x40 Servo Controller', '1 pc', 220, 3.2],
  ['pwr-tp4056', 'TP4056 USB-C LiPo Charger', 'Displays, Motors & Power', '1A Protected · DW01A', '2 pcs', 80, 1.15],
  ['pwr-lm2596', 'LM2596 Buck DC-DC Converter', 'Displays, Motors & Power', '4–35V In → Adj. 1.2–30V', '2 pcs', 180, 2.6],
  ['pwr-18650', '2-Slot 18650 Battery Holder', 'Displays, Motors & Power', '7.4V Series + Switch', '1 pc', 65, 0.9],
  ['pwr-relay2', '2-Channel 5V Relay Module', 'Displays, Motors & Power', 'Opto-Isolated · 10A Contacts', '1 pc', 120, 1.7],
  ['pwr-12v2a', '12V 2A Regulated DC Adapter', 'Displays, Motors & Power', '5.5×2.1mm Barrel Plug', '1 pc', 240, 3.4],

  // Tools & Consumables
  ['tl-dmm', 'Digital Bench Multimeter', 'Tools & Consumables', 'Auto-Range V/A/Ω + Continuity', '1 pc', 590, 8.3, 'Essential'],
  ['tl-iron', '60W Adjustable Soldering Iron', 'Tools & Consumables', '200–450°C + 5 Tips + Stand', '1 kit', 680, 9.6],
  ['tl-solder', 'Lead-Free Rosin Solder Wire', 'Tools & Consumables', '0.8mm Sn99.3Cu0.7 · 50g', '1 roll', 220, 3.1],
  ['tl-strip', 'Precision Wire Stripper/Cutter', 'Tools & Consumables', '10–24AWG Spring Return', '1 pc', 290, 4.1],
  ['tl-heatshrink', 'Heat-Shrink Tubing Assortment', 'Tools & Consumables', '2:1 Ratio · 1.5–10mm', '120 pcs', 165, 2.3],
  ['tl-zipties', 'Nylon Cable Zip Ties (100mm)', 'Tools & Consumables', 'Black UV-Resistant', '100 pcs', 55, 0.8],
  ['tl-glue', 'Hot Glue Sticks (11mm Clear)', 'Tools & Consumables', 'Universal Craft & Mount', '10 pcs', 95, 1.35],
  ['tl-tape', 'Double-Sided Acrylic Foam Tape', 'Tools & Consumables', '12mm × 3m High-Bond', '1 roll', 75, 1.05],
  ['tl-standoff', 'M3 Brass Standoff & Nut Kit', 'Tools & Consumables', '6–20mm Spacers + Screws', '120 pcs', 260, 3.7],
  ['tl-acrylic', 'A5 Clear Acrylic Base Sheets', 'Tools & Consumables', '3mm Protective Film', '2 sheets', 140, 2.0],
];

let sbcCounter = 0;
let kitCounter = 0;
let shdCounter = 0;
let icCounter = 0;
let prtCounter = 0;

const EXTRA_ITEMS: ShopItem[] = PART_TUPLES.map(([id, name, category, spec, pack, priceInr, priceUsd, tag]) => {
  let sku: string;
  if (category === 'Arduino & Dev Boards') {
    sku = `BRD-${String(++brdCounter).padStart(2, '0')}`;
  } else if (category === 'ICs & Microchips') {
    sku = `IC-${String(++icCounter).padStart(2, '0')}`;
  } else if (category === 'SBCs, Shields & Kits') {
    sku = id.startsWith('shd-')
      ? `SHD-${String(++shdCounter).padStart(2, '0')}`
      : id.startsWith('kit-')
      ? `KIT-${String(++kitCounter).padStart(2, '0')}`
      : `SBC-${String(++sbcCounter).padStart(2, '0')}`;
  } else {
    sku = `PRT-${String(++prtCounter).padStart(3, '0')}`;
  }
  return {
    id,
    sku,
    name,
    category,
    spec,
    pack,
    priceInr,
    priceUsd,
    tag,
    inStock: true,
  };
});

export const SHOP_ITEMS: ShopItem[] = [
  ...BOARD_ITEMS.filter((i) => i.category === 'Arduino & Dev Boards'),
  ...EXTRA_ITEMS.filter((i) => i.category === 'Arduino & Dev Boards'),
  ...BOARD_ITEMS.filter((i) => i.category === 'MCU Modules'),
  ...EXTRA_ITEMS.filter((i) => i.category !== 'Arduino & Dev Boards'),
];

export const SHOP_ITEM_MAP: Record<string, ShopItem> = Object.fromEntries(
  SHOP_ITEMS.map((item) => [item.id, item])
);
