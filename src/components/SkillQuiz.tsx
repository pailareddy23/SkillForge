import {useEffect, useState} from 'react';
import {CheckCircle2, RotateCcw, XCircle} from 'lucide-react';

interface QuizQuestion {
  id: string;
  topic: string;
  prompt: string;
  options: string[];
  answerIdx: number;
  explanation: string;
}

const QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    topic: 'Logic Levels',
    prompt: 'You connect an Arduino Uno 5V TX pin directly to an ESP32 RX pin (3.3V-only). What should you add in between?',
    options: [
      'A 1000µF electrolytic capacitor in series',
      'A bidirectional level shifter or 10kΩ / 20kΩ resistor divider',
      'Nothing — all modern MCUs safely handle 5V',
      'A 100Ω pull-up resistor straight to 5V',
    ],
    answerIdx: 1,
    explanation: 'ESP32 and RP2040 GPIOs are not 5V-tolerant. A resistor divider (e.g., 10kΩ top / 20kΩ bottom) scales 5V down to a safe ~3.33V.',
  },
  {
    id: 'q2',
    topic: 'Boolean Logic',
    prompt: 'Which two-input logic gate outputs HIGH (1) strictly when inputs A and B are different?',
    options: ['NAND', 'NOR', 'XOR', 'XNOR'],
    answerIdx: 2,
    explanation: 'XOR (A ^ B) produces 1 only for (0,1) and (1,0), which makes it the Sum output of a binary Half Adder.',
  },
  {
    id: 'q3',
    topic: 'MOSFET Physics',
    prompt: 'In an N-channel enhancement MOSFET, applying a positive voltage above threshold at the Gate creates what?',
    options: [
      'A conducting channel between Source and Drain',
      'An open insulating barrier stopping all current',
      'A reverse magnetic field across the PCB',
      'An automatic 3.3V regulated supply',
    ],
    answerIdx: 0,
    explanation: 'Gate voltage pulls electrons under the thin gate oxide, turning the p-substrate into an n-type conducting channel from Source to Drain.',
  },
  {
    id: 'q4',
    topic: 'I2C Bus',
    prompt: 'Which external components are required on I2C SDA and SCL lines if your breakout modules lack them?',
    options: [
      'Series 1N4007 flyback diodes',
      'Pull-up resistors (typically 4.7kΩ) to VCC',
      'Pull-down resistors to GND',
      '220Ω series LED limiters',
    ],
    answerIdx: 1,
    explanation: 'I2C uses open-drain drivers that can only pull lines LOW. Pull-up resistors restore the bus to HIGH when released.',
  },
  {
    id: 'q5',
    topic: 'Motor Control',
    prompt: 'Why is a flyback diode (like 1N4007) wired across a DC motor or relay coil?',
    options: [
      'To double motor RPM under load',
      'To convert AC into DC smoothly',
      'To clamp inductive voltage spikes when the coil switches off',
      'To reduce breadboard wire length',
    ],
    answerIdx: 2,
    explanation: 'Inductive coils kick back a large negative voltage spike when de-energized; the flyback diode safely recirculates that current.',
  },
  {
    id: 'q6',
    topic: 'RTL to GDSII',
    prompt: 'What does GDSII represent at the end of the chip design pipeline?',
    options: [
      'A Python script for flashing Arduino Uno',
      'The final geometric polygon layout sent to the semiconductor foundry for lithography masks',
      'A USB serial baud rate standard',
      'The battery safety certification PDF',
    ],
    answerIdx: 1,
    explanation: 'GDSII is the binary mask blueprint defining every transistor, via, and copper metal layer fabricated onto silicon wafers.',
  },
  {
    id: 'q7',
    topic: 'Microcontrollers',
    prompt: 'Which Arduino-family board natively enumerates as a USB keyboard, mouse, or MIDI device without an extra chip?',
    options: [
      'Arduino Uno R3 (ATmega328P)',
      'Arduino Pro Mini',
      'Arduino Leonardo / Pro Micro (ATmega32U4)',
      'ATtiny85 bare DIP-8 chip',
    ],
    answerIdx: 2,
    explanation: 'The ATmega32U4 includes built-in native USB hardware, letting it act directly as HID keyboard/mouse or MIDIUSB.',
  },
  {
    id: 'q8',
    topic: 'LED Sizing',
    prompt: 'With a 5V rail, a 2.0V red LED, and a target current of 15 mA, what series resistor value is closest?',
    options: ['10 Ω', '220 Ω', '4.7 kΩ', '100 kΩ'],
    answerIdx: 1,
    explanation: 'R = (5V − 2.0V) / 0.015A = 200Ω. The next safe standard E12 value is 220Ω, yielding ~13.6 mA.',
  },
];

const QUIZ_KEY = 'skillforge_quiz_best_v1';

export function SkillQuiz() {
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(QUIZ_KEY)) || 0;
    } catch {
      return 0;
    }
  });

  const q = QUESTIONS[idx];

  useEffect(() => {
    if (finished && score > best) {
      setBest(score);
      try {
        localStorage.setItem(QUIZ_KEY, String(score));
      } catch {
        // ignore
      }
    }
  }, [finished, score, best]);

  const handleSelect = (optIdx: number) => {
    if (chosen !== null) return;
    setChosen(optIdx);
    if (optIdx === q.answerIdx) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (idx + 1 >= QUESTIONS.length) {
      setFinished(true);
    } else {
      setIdx((i) => i + 1);
      setChosen(null);
    }
  };

  const handleReset = () => {
    setIdx(0);
    setChosen(null);
    setScore(0);
    setFinished(false);
  };

  return (
    <section
      id="quiz"
      className="section-perf border-b border-sky-400/12 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-wide text-cyan-400">
              Engineering Self-Check
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Hardware &amp; Silicon Mastery Quiz
            </h2>
          </div>
          <div className="font-mono text-xs text-slate-300 tabular-nums">
            Score: <span className="font-bold text-emerald-400">{score}/{QUESTIONS.length}</span>
            <span className="mx-2 text-slate-600">·</span>
            Best: <span className="font-bold text-cyan-400">{best}/{QUESTIONS.length}</span>
          </div>
        </div>

        <div className="cad-panel-solid mt-7 rounded-lg p-6">
          {!finished ? (
            <div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono text-cyan-400">
                  Question {idx + 1} of {QUESTIONS.length} · {q.topic}
                </span>
                <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-cyan-500 transition-all duration-300"
                    style={{width: `${((idx + 1) / QUESTIONS.length) * 100}%`}}
                  />
                </div>
              </div>

              <h3 className="mt-4 text-lg font-bold leading-snug text-white">
                {q.prompt}
              </h3>

              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => {
                  const isPicked = chosen === optIdx;
                  const isCorrect = optIdx === q.answerIdx;
                  let cls =
                    'border-sky-400/18 bg-[#091221] text-slate-200 hover:border-cyan-400/50 hover:text-white';
                  if (chosen !== null) {
                    if (isCorrect) {
                      cls = 'border-emerald-500 bg-emerald-500/18 text-emerald-100';
                    } else if (isPicked && !isCorrect) {
                      cls = 'border-rose-500 bg-rose-500/18 text-rose-100';
                    } else {
                      cls = 'border-slate-800 bg-[#08101C] text-slate-500';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={chosen !== null}
                      onClick={() => handleSelect(optIdx)}
                      className={`flex min-h-[52px] items-center gap-2.5 rounded-md border px-4 py-3 text-left text-xs font-medium leading-relaxed transition-colors ${cls}`}
                    >
                      {chosen !== null && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                      {chosen !== null && isPicked && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {chosen !== null && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-md border border-sky-400/18 bg-[#07101E] p-4">
                  <p className="max-w-2xl text-xs leading-relaxed text-slate-300">
                    <strong className={chosen === q.answerIdx ? 'text-emerald-400' : 'text-amber-300'}>
                      {chosen === q.answerIdx ? 'Correct: ' : 'Note: '}
                    </strong>
                    {q.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="h-9 rounded-md bg-cyan-500 px-4 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 hover:bg-cyan-400"
                  >
                    {idx + 1 >= QUESTIONS.length ? 'View Results' : 'Next Question'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="py-6 text-center">
              <div className="font-mono text-4xl font-bold tabular-nums text-cyan-400">
                {score} / {QUESTIONS.length}
              </div>
              <h3 className="mt-2 text-lg font-bold text-white">
                {score === QUESTIONS.length
                  ? 'Perfect bench score!'
                  : score >= 6
                  ? 'Strong hardware fundamentals.'
                  : 'Great warm-up — revisit the Logic Lab & Board Finder and retry.'}
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Best saved score on this device: {best}/{QUESTIONS.length}
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-cyan-500 px-5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retake Quiz
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
