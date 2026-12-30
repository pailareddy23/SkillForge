export type Currency = 'INR' | 'USD';

export type ProjectCategory =
  | 'Robotics & Motors'
  | 'IoT & Wi-Fi'
  | 'Smart Home & Security'
  | 'Weather & Environment'
  | 'Health & Wearables'
  | 'Audio, Games & Display'
  | 'Drones, RC & Telemetry'
  | 'Lab Instruments & Test Gear'
  | 'Wireless, LoRa & Mesh'
  | 'DSP, Power & Automation';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type BomGroup =
  | 'Chips & Modules'
  | 'Resistors, Capacitors & Passives'
  | 'Jumper Wires & Breadboards'
  | 'Power & Mechanical Hardware'
  | 'Workshop Consumables & Craft Supplies';

export interface BomItem {
  id: string;
  name: string;
  group: BomGroup;
  qty: number;
  unit: string;
  priceInr: number;
  priceUsd: number;
  spec?: string;
}

export interface Project {
  id: string;
  title: string;
  category: ProjectCategory;
  difficulty: Difficulty;
  boardId: string;
  boardName: string;
  buildTime: string;
  summary: string;
  wiringNotes: string[];
  codeSnippet: string;
  steps: string[];
  sensorLabel: string;
  actuatorLabel: string;
  powerLabel: string;
  bom: BomItem[];
  totalInr: number;
  totalUsd: number;
}

export type PinCategory = 'Power' | 'Analog' | 'Digital' | 'Bus';

export interface PinInfo {
  pin: string;
  role: string;
  category: PinCategory;
  voltage: string;
  notes: string;
}

export interface BoardReplacement {
  boardId: string;
  badge: 'Exact Pin-for-Pin' | 'Smaller Footprint' | 'Wi-Fi/Bluetooth Upgrade' | 'High-Performance Upgrade' | 'Ultra-Low Power';
  reason: string;
  levelShifterNeeded: boolean;
  shiftNote?: string;
}

export interface BoardProfile {
  id: string;
  name: string;
  shortName: string;
  mcu: string;
  architecture: string;
  clockSpeed: string;
  flash: string;
  sram: string;
  eeprom: string;
  operatingVoltage: '5V' | '3.3V';
  inputVoltage: string;
  digitalPins: number;
  pwmPins: number;
  analogPins: number;
  i2cCount: number;
  spiCount: number;
  uartCount: number;
  connectivity: string;
  formFactor: string;
  priceInr: number;
  priceUsd: number;
  bestFor: string;
  pinout: PinInfo[];
  replacements: BoardReplacement[];
}

export interface CustomShoppingItem {
  key: string;
  name: string;
  group: BomGroup;
  qty: number;
  unit: string;
  priceInr: number;
  priceUsd: number;
  sourceTitle: string;
}

export interface WishlistState {
  projectIds: string[];
  boardIds: string[];
  customItems: CustomShoppingItem[];
  boughtKeys: string[];
}

export type GateType = 'AND' | 'OR' | 'XOR' | 'NAND' | 'NOR' | 'XNOR';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'cyan' | 'emerald' | 'amber' | 'rose';
}
