export type QuizTopic = 'all' | 'ohms' | 'circuits' | 'logic' | 'units' | 'college';

export interface QuizQuestion {
  id: string;
  topic: Exclude<QuizTopic, 'all'>;
  level: 'School' | 'B.Tech / M.Tech';
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export const EXAM_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    topic: 'ohms',
    level: 'School',
    question: 'A 12 V battery is connected across a 4 Ω resistor. What current flows through it?',
    options: ['0.33 A', '3 A', '8 A', '48 A'],
    correctIndex: 1,
    explanation: 'Using Ohm’s Law: I = V / R = 12 V / 4 Ω = 3 A.',
  },
  {
    id: 'q2',
    topic: 'ohms',
    level: 'School',
    question: 'If voltage doubles across a fixed resistor, what happens to the power dissipated?',
    options: ['Halves', 'Stays the same', 'Doubles', 'Becomes 4 times larger'],
    correctIndex: 3,
    explanation: 'P = V² / R. Doubling V gives (2V)² / R = 4 × (V² / R).',
  },
  {
    id: 'q3',
    topic: 'circuits',
    level: 'School',
    question: 'Two 10 Ω resistors are connected in parallel. What is their equivalent resistance?',
    options: ['5 Ω', '10 Ω', '20 Ω', '100 Ω'],
    correctIndex: 0,
    explanation: 'For equal parallel resistors, R_eq = R / n = 10 Ω / 2 = 5 Ω.',
  },
  {
    id: 'q4',
    topic: 'circuits',
    level: 'School',
    question: 'Which statement is always true for resistors connected in series?',
    options: [
      'Voltage across each resistor is always equal',
      'Current through each resistor is the same',
      'Total resistance is less than the smallest resistor',
      'Power across each resistor is always zero',
    ],
    correctIndex: 1,
    explanation: 'In a series path there is only one loop for charge, so current I is identical through every component.',
  },
  {
    id: 'q5',
    topic: 'circuits',
    level: 'School',
    question: 'Why must a resistor be placed in series with an LED on a 5 V supply?',
    options: [
      'To turn DC into AC',
      'To limit current so the LED does not burn out',
      'To boost the battery voltage',
      'To store energy when power turns off',
    ],
    correctIndex: 1,
    explanation: 'An LED has very low resistance once forward-biased; a series resistor drops extra voltage and limits current safely (typically 10–20 mA).',
  },
  {
    id: 'q6',
    topic: 'logic',
    level: 'School',
    question: 'Which logic gate outputs 1 ONLY when both inputs are 1?',
    options: ['OR', 'XOR', 'AND', 'NOR'],
    correctIndex: 2,
    explanation: 'AND gives Y = A · B, which equals 1 only when A = 1 and B = 1.',
  },
  {
    id: 'q7',
    topic: 'logic',
    level: 'School',
    question: 'What is the output of an XOR gate when A = 1 and B = 1?',
    options: ['0', '1', 'High-Z', '2'],
    correctIndex: 0,
    explanation: 'XOR outputs 1 when inputs are different and 0 when inputs are equal (1 ⊕ 1 = 0).',
  },
  {
    id: 'q8',
    topic: 'units',
    level: 'School',
    question: 'What is the SI unit of electrical capacitance?',
    options: ['Henry (H)', 'Farad (F)', 'Weber (Wb)', 'Tesla (T)'],
    correctIndex: 1,
    explanation: 'Capacitance C = Q / V is measured in Farads (F). Inductance uses Henry (H).',
  },
  {
    id: 'q9',
    topic: 'units',
    level: 'School',
    question: 'A 4-band resistor reads Brown – Black – Red – Gold. What is its value?',
    options: ['100 Ω ±5%', '1 kΩ ±5%', '10 kΩ ±5%', '1 kΩ ±1%'],
    correctIndex: 1,
    explanation: 'Brown=1, Black=0, Red=×100 → 10 × 100 = 1000 Ω = 1 kΩ. Gold tolerance is ±5%.',
  },
  {
    id: 'q10',
    topic: 'units',
    level: 'School',
    question: 'How many milliamperes (mA) are in 0.25 A?',
    options: ['2.5 mA', '25 mA', '250 mA', '2500 mA'],
    correctIndex: 2,
    explanation: '1 A = 1000 mA, so 0.25 × 1000 = 250 mA.',
  },
  {
    id: 'q11',
    topic: 'college',
    level: 'B.Tech / M.Tech',
    question: 'According to De Morgan’s Theorem, (A + B)\' is equivalent to:',
    options: ["A' + B'", "A' · B'", "A · B'", 'A ⊕ B'],
    correctIndex: 1,
    explanation: 'Break the line, change the sign: (A + B)\' = A\' · B\' (NOR equals bubbled AND).',
  },
  {
    id: 'q12',
    topic: 'college',
    level: 'B.Tech / M.Tech',
    question: 'A signal contains frequencies up to 4 kHz. What is the minimum Nyquist sampling rate?',
    options: ['2 kHz', '4 kHz', '8 kHz', '16 kHz'],
    correctIndex: 2,
    explanation: 'Nyquist theorem requires f_s ≥ 2 · f_max = 2 × 4 kHz = 8 kHz to prevent aliasing.',
  },
  {
    id: 'q13',
    topic: 'college',
    level: 'B.Tech / M.Tech',
    question: 'In a non-inverting Op-Amp with R_f = 9 kΩ and R_1 = 1 kΩ, what is the closed-loop voltage gain?',
    options: ['9 V/V', '10 V/V', '-9 V/V', '1.11 V/V'],
    correctIndex: 1,
    explanation: 'Non-inverting gain A_v = 1 + (R_f / R_1) = 1 + (9 / 1) = 10 V/V (20 dB).',
  },
  {
    id: 'q14',
    topic: 'college',
    level: 'B.Tech / M.Tech',
    question: 'In a series RLC circuit at resonance, what is the total impedance Z?',
    options: ['0 Ω', 'R (purely resistive)', 'X_L + X_C', '∞'],
    correctIndex: 1,
    explanation: 'At resonance ω_0 = 1/√(LC), X_L = X_C so reactive terms cancel and Z = R (minimum impedance).',
  },
  {
    id: 'q15',
    topic: 'college',
    level: 'B.Tech / M.Tech',
    question: 'For a 2nd-order control system with damping ratio ζ = 1, the response is:',
    options: ['Underdamped', 'Overdamped', 'Critically damped', 'Unstable'],
    correctIndex: 2,
    explanation: 'ζ = 1 produces repeated real negative poles — fastest step response without overshoot (critically damped).',
  },
  {
    id: 'q16',
    topic: 'college',
    level: 'B.Tech / M.Tech',
    question: 'What is the maximum decimal integer representable in 8-bit signed 2’s complement?',
    options: ['127', '128', '255', '256'],
    correctIndex: 0,
    explanation: '8-bit signed 2’s complement spans −2⁷ to +(2⁷ − 1), which is −128 to +127.',
  },
  {
    id: 'q17',
    topic: 'college',
    level: 'B.Tech / M.Tech',
    question: 'Why does the ESP32 ADC use 12-bit resolution? How many discrete levels does it output?',
    options: ['1024 levels (0–1023)', '2048 levels', '4096 levels (0–4095)', '65536 levels'],
    correctIndex: 2,
    explanation: '2¹² = 4096 discrete output codes spanning 0 through 4095.',
  },
  {
    id: 'q18',
    topic: 'college',
    level: 'B.Tech / M.Tech',
    question: 'In a first-order RC low-pass filter, what is the phase shift exactly at the cutoff frequency f_c?',
    options: ['0°', '-45°', '-90°', '-180°'],
    correctIndex: 1,
    explanation: 'φ(f) = −arctan(f / f_c). At f = f_c, φ = −arctan(1) = −45° and gain drops to −3.01 dB.',
  },
];

export type VivaTopic = 'Circuits' | 'Op-Amps' | 'Digital' | 'MCU' | 'DSP' | 'Control';

export interface VivaQuestion {
  topic: VivaTopic;
  question: string;
  answer: string;
}

export const VIVA_PREP_QUESTIONS: VivaQuestion[] = [
  {
    topic: 'Circuits',
    question: 'Why is Kirchhoff’s Current Law (KCL) always valid at a node?',
    answer: 'It follows conservation of electric charge: charge cannot accumulate indefinitely at an ideal node, so ΣI_in = ΣI_out.',
  },
  {
    topic: 'Circuits',
    question: 'When does Maximum Power Transfer occur?',
    answer: 'When load resistance equals the Thevenin equivalent resistance (R_L = R_th). Efficiency at maximum power transfer is 50%.',
  },
  {
    topic: 'Op-Amps',
    question: 'What is the "virtual short" concept in an ideal Op-Amp?',
    answer: 'With negative feedback and huge open-loop gain (A_ol → ∞), the differential input voltage (V+ − V−) is driven to nearly 0 V, so V− tracks V+ without any physical wire.',
  },
  {
    topic: 'Op-Amps',
    question: 'Why do real Op-Amps clip before reaching the supply rails?',
    answer: 'Internal output-stage transistors need headroom (V_CE(sat) or V_DS(on)) unless the Op-Amp is specifically designed as Rail-to-Rail Output (RRO).',
  },
  {
    topic: 'Digital',
    question: 'Why are K-Map rows and columns ordered in Gray code (00, 01, 11, 10)?',
    answer: 'So adjacent cells differ by only ONE bit, enabling Boolean adjacency (A·B + A·B\' = A) to visually combine terms.',
  },
  {
    topic: 'Digital',
    question: 'What is the difference between a latch and a flip-flop?',
    answer: 'A latch is level-triggered (transparent while enable is active); a flip-flop is edge-triggered (updates only on a rising or falling clock edge).',
  },
  {
    topic: 'MCU',
    question: 'What is the purpose of a timer prescaler in ESP32 / Arduino / STM32?',
    answer: 'It divides the high-speed CPU clock down to a slower tick frequency so timers can measure longer delays without overflowing.',
  },
  {
    topic: 'MCU',
    question: 'Why should an Interrupt Service Routine (ISR) be kept short?',
    answer: 'Long ISRs block other interrupts, introduce jitter, and can trip watchdog timers. Set a volatile flag inside the ISR and handle heavy logic in main loop.',
  },
  {
    topic: 'DSP',
    question: 'What causes aliasing and how do we prevent it in hardware?',
    answer: 'Sampling below 2× the highest signal frequency folds high frequencies back into the baseband. Prevent it with an analog anti-aliasing low-pass filter before the ADC.',
  },
  {
    topic: 'Control',
    question: 'How does adding Derivative (D) action affect a PID loop?',
    answer: 'It predicts future error slope, adding damping that reduces overshoot and improves transient stability—though it amplifies high-frequency measurement noise.',
  },
];

export interface FormulaItem {
  category: string;
  level: 'school' | 'college';
  name: string;
  formula: string;
  notes: string;
}

export const FORMULA_SHEET_ITEMS: FormulaItem[] = [
  // School Core
  { category: 'Ohm & Power', level: 'school', name: 'Ohm’s Law', formula: 'V = I × R', notes: 'V in Volts, I in Amps, R in Ohms' },
  { category: 'Ohm & Power', level: 'school', name: 'Electrical Power', formula: 'P = V × I = I²R = V² / R', notes: 'Measured in Watts (W)' },
  { category: 'Ohm & Power', level: 'school', name: 'Electrical Energy', formula: 'E = P × t', notes: '1 kWh = 1000 W for 1 hour = 3.6 MJ' },
  { category: 'Ohm & Power', level: 'school', name: 'LED Series Resistor', formula: 'R = (V_s − V_f) / I_led', notes: 'Round up to nearest standard E12/E24 value' },
  { category: 'Series & Parallel', level: 'school', name: 'Resistors in Series', formula: 'R_eq = R₁ + R₂ + ... + Rₙ', notes: 'Same current through every resistor' },
  { category: 'Series & Parallel', level: 'school', name: 'Resistors in Parallel', formula: '1/R_eq = 1/R₁ + 1/R₂ + ...', notes: '2 resistors: (R₁ × R₂) / (R₁ + R₂)' },
  { category: 'Series & Parallel', level: 'school', name: 'Voltage Divider', formula: 'V_out = V_in × R₂ / (R₁ + R₂)', notes: 'Unloaded output across bottom resistor R₂' },
  { category: 'Series & Parallel', level: 'school', name: 'Capacitors in Parallel', formula: 'C_eq = C₁ + C₂ + ...', notes: 'Opposite rule to resistors' },
  { category: 'Series & Parallel', level: 'school', name: 'Capacitors in Series', formula: '1/C_eq = 1/C₁ + 1/C₂ + ...', notes: 'Reduces total capacitance' },

  // College B.Tech / M.Tech
  { category: 'RC, RLC & Filters', level: 'college', name: 'RC Cutoff Frequency (-3 dB)', formula: 'f_c = 1 / (2πRC)', notes: 'Phase = −45° (LPF) or +45° (HPF) at f_c' },
  { category: 'RC, RLC & Filters', level: 'college', name: 'RC Time Constant', formula: 'τ = R × C', notes: '63.2% charged at 1τ; 99.3% at 5τ' },
  { category: 'RC, RLC & Filters', level: 'college', name: 'Reactance (X_C & X_L)', formula: 'X_C = 1/(2πfC),  X_L = 2πfL', notes: 'Inductor & capacitor opposition in Ohms' },
  { category: 'RC, RLC & Filters', level: 'college', name: 'RLC Resonant Frequency', formula: 'f_0 = 1 / (2π√(LC))', notes: 'X_L = X_C; impedance Z = R (series)' },
  { category: 'RC, RLC & Filters', level: 'college', name: 'Quality Factor & Bandwidth', formula: 'Q = (1/R)√(L/C),  BW = f_0 / Q', notes: 'Series RLC selectivity' },
  { category: 'Op-Amps', level: 'college', name: 'Inverting Op-Amp Gain', formula: 'A_v = −R_f / R₁', notes: '180° phase inversion; virtual ground at V−' },
  { category: 'Op-Amps', level: 'college', name: 'Non-Inverting Op-Amp Gain', formula: 'A_v = 1 + (R_f / R₁)', notes: 'High input impedance, 0° phase shift' },
  { category: 'Op-Amps', level: 'college', name: 'Gain in Decibels', formula: 'A_dB = 20 × log₁₀(|A_v|)', notes: '10 V/V = 20 dB; 0.707 V/V = −3 dB' },
  { category: 'Digital Logic', level: 'college', name: 'De Morgan’s Laws', formula: "(A·B)' = A' + B',  (A+B)' = A'·B'", notes: 'Essential for NAND/NOR synthesis' },
  { category: 'Digital Logic', level: 'college', name: 'XOR & XNOR', formula: "A⊕B = A'B + AB'", notes: 'Odd parity detector' },
  { category: 'Signals & DSP', level: 'college', name: 'Nyquist Sampling Theorem', formula: 'f_s ≥ 2 × f_max', notes: 'Alias frequency f_a = |f_sig − k·f_s|' },
  { category: 'Signals & DSP', level: 'college', name: 'ADC Resolution Step (LSB)', formula: 'ΔV = V_ref / (2ⁿ − 1)', notes: '12-bit 3.3 V → 0.806 mV/step' },
  { category: 'Signals & DSP', level: 'college', name: 'SQNR (Ideal n-bit ADC)', formula: 'SNR_dB ≈ 6.02·n + 1.76', notes: '12-bit ideal ≈ 74 dB' },
  { category: 'Control Systems', level: 'college', name: '2nd-Order Transfer Function', formula: 'G(s) = ω_n² / (s² + 2ζω_n s + ω_n²)', notes: 'ζ < 1 underdamped, ζ = 1 critical' },
  { category: 'Control Systems', level: 'college', name: '% Maximum Overshoot', formula: '%OS = 100 · exp(−ζπ / √(1−ζ²))', notes: 'For 0 ≤ ζ < 1' },
  { category: 'Control Systems', level: 'college', name: 'Peak & Settling Time (2%)', formula: 't_p = π / ω_d,  t_s ≈ 4 / (ζω_n)', notes: 'ω_d = ω_n√(1 − ζ²)' },
  { category: 'MCU & Timers', level: 'college', name: 'Timer Overflow Frequency', formula: 'f_out = f_clk / (PSC × (ARR + 1))', notes: 'STM32 / AVR / ESP32 timer math' },
  { category: 'MCU & Timers', level: 'college', name: 'PWM Duty Cycle', formula: 'Duty % = (CCR / (ARR + 1)) × 100', notes: 'Compare register vs auto-reload period' },
];
