import {BoardProfile, PinCategory} from '../types';

interface PinoutVisualizerProps {
  board: BoardProfile;
  pinFilter: 'All' | PinCategory;
}

const CAT_COLOR: Record<PinCategory, string> = {
  Power: '#F59E0B',
  Analog: '#10B981',
  Digital: '#06B6D4',
  Bus: '#F43F5E',
};

export function PinoutVisualizer({board, pinFilter}: PinoutVisualizerProps) {
  const isDip = board.id === 'attiny85';
  const leftPins = isDip
    ? ['PB5/RST', 'PB3/A3', 'PB4/A2', 'GND']
    : ['VIN/RAW', 'GND', board.operatingVoltage, 'ADC/A0', 'ADC/A1', 'SDA', 'SCL', 'TX'];
  const rightPins = isDip
    ? ['VCC', 'PB2/SCK', 'PB1/MISO', 'PB0/MOSI']
    : ['D2/INT', 'D3/PWM', 'D5/PWM', 'D6/PWM', 'SS/CS', 'SCK', 'MISO', 'MOSI'];

  const pinCategory = (label: string): PinCategory => {
    if (/VIN|RAW|GND|VCC|3\.3V|5V/.test(label)) return 'Power';
    if (/ADC|A0|A1|A2|A3/.test(label)) return 'Analog';
    if (/SDA|SCL|TX|RX|SCK|MISO|MOSI|SS|CS/.test(label)) return 'Bus';
    return 'Digital';
  };

  const boardFill =
    board.id === 'pico' ||
    board.id === 'picow' ||
    board.id === 'pico2' ||
    board.id === 'rp2350b' ||
    board.id === 'teensy41' ||
    board.id === 'teensy40'
      ? '#0E3A2D'
      : board.id.startsWith('esp') ||
        board.id === 'wio_esp32s3' ||
        board.id === 'stm32f411' ||
        board.id === 'nrf52840_dk'
      ? '#161B26'
      : board.id === 'stm32' ||
        board.id === 'stm32g431' ||
        board.id === 'stm32h743' ||
        board.id === 'due'
      ? '#0B2548'
      : board.id === 'microbit' || board.id === 'ch32v003' || board.id === 'milkv_duo'
      ? '#3B121F'
      : '#0A2C3B';

  return (
    <div className="mt-5 rounded-lg border border-sky-400/15 bg-[#07101E] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-slate-200">
          Interactive Footprint Map · {board.shortName}
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono">
          {(['Power', 'Analog', 'Digital', 'Bus'] as PinCategory[]).map((cat) => (
            <span
              key={cat}
              className={`inline-flex items-center gap-1.5 ${
                pinFilter === 'All' || pinFilter === cat ? 'opacity-100' : 'opacity-30'
              }`}
              style={{color: CAT_COLOR[cat]}}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{backgroundColor: CAT_COLOR[cat]}}
              />
              {cat}
            </span>
          ))}
        </div>
      </div>

      <svg
        viewBox="0 0 460 190"
        className="h-auto w-full"
        role="img"
        aria-label={`Top-down pinout footprint diagram for ${board.name}`}
      >
        {/* Subtle PCB Grid */}
        <rect x="4" y="4" width="452" height="182" rx="6" fill="#050B14" stroke="rgba(56,189,248,0.12)" />

        {/* Board body */}
        <rect
          x="130"
          y="22"
          width="200"
          height="146"
          rx={isDip ? '6' : '10'}
          fill={boardFill}
          stroke="rgba(56,189,248,0.5)"
          strokeWidth="1.8"
        />

        {/* Mounting holes */}
        {!isDip && (
          <>
            <circle cx="144" cy="36" r="5" fill="#050B14" stroke="#CA8A04" strokeWidth="1.5" />
            <circle cx="316" cy="36" r="5" fill="#050B14" stroke="#CA8A04" strokeWidth="1.5" />
            <circle cx="144" cy="154" r="5" fill="#050B14" stroke="#CA8A04" strokeWidth="1.5" />
            <circle cx="316" cy="154" r="5" fill="#050B14" stroke="#CA8A04" strokeWidth="1.5" />
          </>
        )}

        {/* USB / RF Shield detail */}
        {!isDip ? (
          <rect
            x="202"
            y="14"
            width="56"
            height="18"
            rx="3"
            fill="#64748B"
            stroke="#CBD5E1"
            strokeWidth="1"
          />
        ) : (
          <path d="M216 22 A14 14 0 0 0 244 22" fill="#050B14" stroke="rgba(56,189,248,0.5)" strokeWidth="1.4" />
        )}

        {/* Main Silicon IC Package */}
        <rect
          x="184"
          y="64"
          width="92"
          height="62"
          rx="4"
          fill="#0F172A"
          stroke="#38BDF8"
          strokeOpacity="0.65"
          strokeWidth="1.2"
        />
        <text x="230" y="90" textAnchor="middle" fill="#F8FAFC" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">
          {board.mcu.split(' ')[0]}
        </text>
        <text x="230" y="106" textAnchor="middle" fill="#38BDF8" fontSize="8.5" fontFamily="JetBrains Mono">
          {board.clockSpeed.split(' ')[0]} · {board.operatingVoltage}
        </text>
        <text x="230" y="148" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="JetBrains Mono">
          {board.flash} FLASH / {board.sram} RAM
        </text>

        {/* Left Pins */}
        {leftPins.map((label, idx) => {
          const y = isDip ? 52 + idx * 30 : 38 + idx * 17;
          const cat = pinCategory(label);
          const highlighted = pinFilter === 'All' || pinFilter === cat;
          const color = CAT_COLOR[cat];
          return (
            <g key={label} opacity={highlighted ? 1 : 0.22}>
              <line x1="116" y1={y} x2="132" y2={y} stroke={color} strokeWidth="2.5" />
              <circle cx="136" cy={y} r="3.4" fill={color} />
              <text
                x="110"
                y={y + 3.5}
                textAnchor="end"
                fill={highlighted ? '#E2E8F0' : '#475569'}
                fontSize="9.5"
                fontFamily="JetBrains Mono"
                fontWeight={highlighted ? '600' : '400'}
              >
                {label}
              </text>
            </g>
          );
        })}

        {/* Right Pins */}
        {rightPins.map((label, idx) => {
          const y = isDip ? 52 + idx * 30 : 38 + idx * 17;
          const cat = pinCategory(label);
          const highlighted = pinFilter === 'All' || pinFilter === cat;
          const color = CAT_COLOR[cat];
          return (
            <g key={label} opacity={highlighted ? 1 : 0.22}>
              <line x1="328" y1={y} x2="344" y2={y} stroke={color} strokeWidth="2.5" />
              <circle cx="324" cy={y} r="3.4" fill={color} />
              <text
                x="350"
                y={y + 3.5}
                textAnchor="start"
                fill={highlighted ? '#E2E8F0' : '#475569'}
                fontSize="9.5"
                fontFamily="JetBrains Mono"
                fontWeight={highlighted ? '600' : '400'}
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
