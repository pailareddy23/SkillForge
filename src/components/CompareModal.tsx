import {useEffect} from 'react';
import {AlertTriangle, X} from 'lucide-react';
import {BOARD_MAP} from '../data/boards';
import {PROJECT_MAP} from '../data/projects';
import {Currency} from '../types';
import {formatMoney} from '../utils/format';

interface CompareModalProps {
  mode: 'boards' | 'projects' | null;
  ids: string[];
  currency: Currency;
  onClose: () => void;
  onRemoveId: (id: string) => void;
}

export function CompareModal({mode, ids, currency, onClose, onRemoveId}: CompareModalProps) {
  useEffect(() => {
    if (!mode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, onClose]);

  if (!mode || ids.length === 0) return null;

  if (mode === 'boards') {
    const boards = ids.map((id) => BOARD_MAP[id]).filter(Boolean);
    const hasVoltageMismatch =
      boards.length === 2 && boards[0].operatingVoltage !== boards[1].operatingVoltage;

    const rows: {label: string; render: (b: (typeof boards)[number]) => string}[] = [
      {label: 'MCU Silicon', render: (b) => b.mcu},
      {label: 'Architecture', render: (b) => b.architecture},
      {label: 'Clock Speed', render: (b) => b.clockSpeed},
      {label: 'Flash / SRAM', render: (b) => `${b.flash} / ${b.sram}`},
      {label: 'Logic Voltage', render: (b) => b.operatingVoltage},
      {label: 'Input Supply', render: (b) => b.inputVoltage},
      {label: 'Digital / PWM Pins', render: (b) => `${b.digitalPins} / ${b.pwmPins}`},
      {label: 'Analog ADC Pins', render: (b) => `${b.analogPins}`},
      {label: 'I2C / SPI / UART', render: (b) => `${b.i2cCount} / ${b.spiCount} / ${b.uartCount}`},
      {label: 'Connectivity', render: (b) => b.connectivity},
      {label: 'Form Factor', render: (b) => b.formFactor},
      {label: 'Estimated Price', render: (b) => formatMoney(b.priceInr, b.priceUsd, currency)},
    ];

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label="Compare microcontrollers"
        onClick={onClose}
      >
        <div
          className="cad-panel-solid max-h-[88vh] w-full max-w-4xl overflow-hidden rounded-xl shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-sky-400/15 px-6 py-4">
            <div>
              <h3 className="text-lg font-bold text-white">Side-by-Side Board Comparison</h3>
              <p className="text-xs text-slate-400">
                Compare up to 2 microcontrollers head-to-head.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close comparison"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[calc(88vh-76px)] overflow-auto p-6">
            {hasVoltageMismatch && (
              <div className="mb-5 flex items-start gap-2.5 rounded-md border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  <strong className="text-amber-300">Logic Voltage Difference Detected:</strong>{' '}
                  {boards[0].name} operates at {boards[0].operatingVoltage} while {boards[1].name}{' '}
                  operates at {boards[1].operatingVoltage}. Use a bidirectional level shifter or
                  voltage divider when connecting signals between them.
                </span>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-sky-400/20">
                    <th className="py-3 pr-4 text-xs font-medium text-slate-400">Specification</th>
                    {boards.map((b) => (
                      <th key={b.id} className="py-3 px-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white">{b.name}</span>
                          <button
                            type="button"
                            onClick={() => onRemoveId(b.id)}
                            className="text-xs font-normal text-slate-400 hover:text-rose-300"
                          >
                            Remove
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.label} className="border-b border-sky-400/10 last:border-b-0">
                      <td className="py-2.5 pr-4 text-xs font-medium text-slate-400 whitespace-nowrap">
                        {row.label}
                      </td>
                      {boards.map((b) => (
                        <td
                          key={b.id}
                          className="py-2.5 px-4 font-mono text-xs tabular-nums text-slate-100"
                        >
                          {row.render(b)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Projects comparison (up to 3)
  const projects = ids.map((id) => PROJECT_MAP[id]).filter(Boolean);

  const projectRows: {label: string; render: (p: (typeof projects)[number]) => string}[] = [
    {label: 'Category', render: (p) => p.category},
    {label: 'Difficulty', render: (p) => p.difficulty},
    {label: 'Primary Board', render: (p) => p.boardName},
    {label: 'Est. Build Time', render: (p) => p.buildTime},
    {label: 'Estimated Total Cost', render: (p) => formatMoney(p.totalInr, p.totalUsd, currency)},
    {label: 'Total BOM Line Items', render: (p) => `${p.bom.length} items (5 groups)`},
    {label: 'Key Sensor / Input', render: (p) => p.sensorLabel},
    {label: 'Output / Actuator', render: (p) => p.actuatorLabel},
    {label: 'Power Requirement', render: (p) => p.powerLabel},
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Compare projects"
      onClick={onClose}
    >
      <div
        className="cad-panel-solid max-h-[88vh] w-full max-w-5xl overflow-hidden rounded-xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-sky-400/15 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-white">Side-by-Side Project Comparison</h3>
            <p className="text-xs text-slate-400">
              Comparing {projects.length} of up to 3 selected builds.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close comparison"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[calc(88vh-76px)] overflow-auto p-6">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sky-400/20">
                  <th className="py-3 pr-4 text-xs font-medium text-slate-400">Attribute</th>
                  {projects.map((p) => (
                    <th key={p.id} className="min-w-[210px] py-3 px-4 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono text-[11px] text-cyan-400">{p.id}</div>
                          <div className="text-sm font-bold text-white">{p.title}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveId(p.id)}
                          className="text-xs font-normal text-slate-400 hover:text-rose-300 shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {projectRows.map((row) => (
                  <tr key={row.label} className="border-b border-sky-400/10 last:border-b-0">
                    <td className="py-2.5 pr-4 text-xs font-medium text-slate-400 whitespace-nowrap">
                      {row.label}
                    </td>
                    {projects.map((p) => (
                      <td
                        key={p.id}
                        className="py-2.5 px-4 text-xs text-slate-200 tabular-nums"
                      >
                        {row.render(p)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="py-3 pr-4 align-top text-xs font-medium text-slate-400 whitespace-nowrap">
                    Top Chips &amp; Modules
                  </td>
                  {projects.map((p) => (
                    <td key={p.id} className="py-3 px-4 align-top">
                      <ul className="space-y-1 text-xs text-slate-300">
                        {p.bom
                          .filter((b) => b.group === 'Chips & Modules')
                          .map((b) => (
                            <li key={b.id} className="font-mono text-[11px]">
                              {b.qty}× {b.name}
                            </li>
                          ))}
                      </ul>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
