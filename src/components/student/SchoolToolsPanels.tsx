import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { EXAM_QUIZ_QUESTIONS, QuizTopic } from './studentContent';
import { formatEng } from './studentMath';

type SolverMode = 'ohms' | 'series' | 'parallel' | 'energy';
type OhmsUnknown = 'V' | 'I' | 'R';

export const StepSolverPanel: React.FC = () => {
  const [solverMode, setSolverMode] = useState<SolverMode>('ohms');
  const [unknown, setUnknown] = useState<OhmsUnknown>('I');
  const [vVal, setVVal] = useState('9');
  const [iVal, setIVal] = useState('0.02');
  const [rVal, setRVal] = useState('330');

  const [seriesInput, setSeriesInput] = useState('100, 220, 470');
  const [seriesV, setSeriesV] = useState('9');
  const [parallelInput, setParallelInput] = useState('1000, 1000');
  const [parallelV, setParallelV] = useState('12');

  const [wattsVal, setWattsVal] = useState('60');
  const [hoursPerDay, setHoursPerDay] = useState('5');
  const [daysVal, setDaysVal] = useState('30');
  const [ratePerKwh, setRatePerKwh] = useState('8');

  const parseResistors = (raw: string) =>
    raw
      .split(/[,\s;]+/)
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0);

  const solution = useMemo(() => {
    if (solverMode === 'ohms') {
      const V = parseFloat(vVal);
      const I = parseFloat(iVal);
      const R = parseFloat(rVal);
      if (unknown === 'V') {
        if (!Number.isFinite(I) || !Number.isFinite(R) || I < 0 || R < 0) return null;
        const ans = I * R;
        const P = ans * I;
        return {
          title: 'Find Voltage (V)',
          given: [`Current (I) = ${formatEng(I, 'A')}`, `Resistance (R) = ${formatEng(R, 'Ω')}`],
          formula: 'V = I × R',
          substitution: `V = ${I} A × ${R} Ω`,
          answer: `${formatEng(ans, 'V')}`,
          extra: `Power dissipated: P = V × I = ${formatEng(P, 'W')}`,
        };
      }
      if (unknown === 'I') {
        if (!Number.isFinite(V) || !Number.isFinite(R) || R <= 0 || V < 0) return null;
        const ans = V / R;
        const P = V * ans;
        return {
          title: 'Find Current (I)',
          given: [`Voltage (V) = ${formatEng(V, 'V')}`, `Resistance (R) = ${formatEng(R, 'Ω')}`],
          formula: 'I = V ÷ R',
          substitution: `I = ${V} V ÷ ${R} Ω`,
          answer: `${formatEng(ans, 'A')}`,
          extra: `Power dissipated: P = V × I = ${formatEng(P, 'W')}`,
        };
      }
      if (!Number.isFinite(V) || !Number.isFinite(I) || I <= 0 || V < 0) return null;
      const ans = V / I;
      const P = V * I;
      return {
        title: 'Find Resistance (R)',
        given: [`Voltage (V) = ${formatEng(V, 'V')}`, `Current (I) = ${formatEng(I, 'A')}`],
        formula: 'R = V ÷ I',
        substitution: `R = ${V} V ÷ ${I} A`,
        answer: `${formatEng(ans, 'Ω')}`,
        extra: `Minimum resistor power rating: P = V × I = ${formatEng(P, 'W')} (choose at least 2× for safety).`,
      };
    }

    if (solverMode === 'series') {
      const rs = parseResistors(seriesInput);
      const V = Math.max(0, parseFloat(seriesV) || 0);
      if (rs.length === 0) return null;
      const total = rs.reduce((a, b) => a + b, 0);
      const current = V / total;
      const drops = rs.map((r, i) => `V${i + 1} = ${formatEng(current * r, 'V')} across ${formatEng(r, 'Ω')}`);
      return {
        title: 'Series Resistors Equivalent Resistance',
        given: [
          `Resistors: ${rs.map((r) => formatEng(r, 'Ω')).join(', ')}`,
          `Supply Voltage (V) = ${formatEng(V, 'V')}`,
        ],
        formula: 'R_eq = R₁ + R₂ + ... + Rₙ,   I = V ÷ R_eq',
        substitution: `R_eq = ${rs.join(' + ')} = ${total.toFixed(2).replace(/\.?0+$/, '')} Ω  |  I = ${V} ÷ ${total.toFixed(2).replace(/\.?0+$/, '')}`,
        answer: `R_eq = ${formatEng(total, 'Ω')}   ·   I = ${formatEng(current, 'A')}`,
        extra: `Voltage drops (sum = ${formatEng(V, 'V')}): ${drops.join('  ·  ')}`,
      };
    }

    if (solverMode === 'parallel') {
      const rs = parseResistors(parallelInput);
      const V = Math.max(0, parseFloat(parallelV) || 0);
      if (rs.length === 0) return null;
      const invSum = rs.reduce((acc, r) => acc + 1 / r, 0);
      const total = 1 / invSum;
      const totalI = V / total;
      const branchI = rs.map((r, i) => `I${i + 1} = ${formatEng(V / r, 'A')} (${formatEng(r, 'Ω')})`);
      return {
        title: 'Parallel Resistors Equivalent Resistance',
        given: [
          `Resistors: ${rs.map((r) => formatEng(r, 'Ω')).join(', ')}`,
          `Supply Voltage (V) = ${formatEng(V, 'V')}`,
        ],
        formula: '1 / R_eq = 1/R₁ + 1/R₂ + ... + 1/Rₙ',
        substitution: `1 / R_eq = ${rs.map((r) => `1/${r}`).join(' + ')} = ${invSum.toFixed(6).replace(/\.?0+$/, '')} S`,
        answer: `R_eq = ${formatEng(total, 'Ω')}   ·   Total I = ${formatEng(totalI, 'A')}`,
        extra: `Branch currents (same ${formatEng(V, 'V')} on each): ${branchI.join('  ·  ')}`,
      };
    }

    const W = parseFloat(wattsVal);
    const hrs = parseFloat(hoursPerDay);
    const days = parseFloat(daysVal);
    const rate = parseFloat(ratePerKwh);
    if (!Number.isFinite(W) || !Number.isFinite(hrs) || !Number.isFinite(days) || W < 0 || hrs < 0 || days < 0) {
      return null;
    }
    const kW = W / 1000;
    const totalHours = hrs * days;
    const kWh = kW * totalHours;
    const cost = kWh * (Number.isFinite(rate) ? rate : 0);
    return {
      title: 'Power & Electrical Energy',
      given: [
        `Appliance Power (P) = ${W} W (${kW.toFixed(3).replace(/\.?0+$/, '')} kW)`,
        `Usage Time (t) = ${hrs} h/day × ${days} days = ${totalHours} hours`,
      ],
      formula: 'E (kWh) = (P in Watts ÷ 1000) × t (hours)',
      substitution: `E = ${kW.toFixed(3).replace(/\.?0+$/, '')} kW × ${totalHours} h`,
      answer: `${kWh.toFixed(3).replace(/\.?0+$/, '')} kWh (${(kWh * 3.6).toFixed(2)} MJ)`,
      extra: `Estimated electricity bill at ${rate}/unit: ${cost.toFixed(2)}`,
    };
  }, [solverMode, unknown, vVal, iVal, rVal, seriesInput, seriesV, parallelInput, parallelV, wattsVal, hoursPerDay, daysVal, ratePerKwh]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200 w-fit">
        {(
          [
            { id: 'ohms', label: "Ohm's Law" },
            { id: 'series', label: 'Series Resistors' },
            { id: 'parallel', label: 'Parallel Resistors' },
            { id: 'energy', label: 'Power & Energy' },
          ] as Array<{ id: SolverMode; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSolverMode(tab.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              solverMode === tab.id
                ? 'bg-white text-[#075985] shadow-xs'
                : 'text-slate-600 hover:text-[#1F2328]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls & Circuit Sketch */}
        <div className="lg:col-span-5 space-y-5">
          <div className="border border-slate-200 rounded-xl bg-white p-5 space-y-4">
            {solverMode === 'ohms' && (
              <>
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-700">Solve for unknown:</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'V', label: 'Voltage (V)' },
                        { id: 'I', label: 'Current (I)' },
                        { id: 'R', label: 'Resistance (R)' },
                      ] as Array<{ id: OhmsUnknown; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setUnknown(opt.id)}
                        className={`px-2 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                          unknown === opt.id
                            ? 'bg-[#075985] text-white border-[#075985]'
                            : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:border-[#075985]/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {unknown !== 'V' && (
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-600">Voltage V (Volts)</span>
                      <input
                        type="number"
                        step="any"
                        value={vVal}
                        onChange={(e) => setVVal(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                      />
                    </label>
                  )}
                  {unknown !== 'I' && (
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-600">Current I (Amps, e.g. 0.02 = 20 mA)</span>
                      <input
                        type="number"
                        step="any"
                        value={iVal}
                        onChange={(e) => setIVal(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                      />
                    </label>
                  )}
                  {unknown !== 'R' && (
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-600">Resistance R (Ohms Ω)</span>
                      <input
                        type="number"
                        step="any"
                        value={rVal}
                        onChange={(e) => setRVal(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                      />
                    </label>
                  )}
                </div>
              </>
            )}

            {solverMode === 'series' && (
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600">Resistors in Ω (comma-separated)</span>
                  <input
                    type="text"
                    value={seriesInput}
                    onChange={(e) => setSeriesInput(e.target.value)}
                    placeholder="100, 220, 470"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600">Battery Voltage V (Volts)</span>
                  <input
                    type="number"
                    step="any"
                    value={seriesV}
                    onChange={(e) => setSeriesV(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                  />
                </label>
              </div>
            )}

            {solverMode === 'parallel' && (
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600">Resistors in Ω (comma-separated)</span>
                  <input
                    type="text"
                    value={parallelInput}
                    onChange={(e) => setParallelInput(e.target.value)}
                    placeholder="1000, 1000"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600">Battery Voltage V (Volts)</span>
                  <input
                    type="number"
                    step="any"
                    value={parallelV}
                    onChange={(e) => setParallelV(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                  />
                </label>
              </div>
            )}

            {solverMode === 'energy' && (
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600">Power (Watts)</span>
                  <input
                    type="number"
                    step="any"
                    value={wattsVal}
                    onChange={(e) => setWattsVal(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600">Hours / Day</span>
                  <input
                    type="number"
                    step="any"
                    value={hoursPerDay}
                    onChange={(e) => setHoursPerDay(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600">Number of Days</span>
                  <input
                    type="number"
                    step="any"
                    value={daysVal}
                    onChange={(e) => setDaysVal(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600">Cost per kWh</span>
                  <input
                    type="number"
                    step="any"
                    value={ratePerKwh}
                    onChange={(e) => setRatePerKwh(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-lg focus:outline-none focus:border-[#075985] focus:bg-white"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Crisp Schematic SVG */}
          <div className="border border-slate-200 rounded-xl bg-[#F8FAFC] p-4 flex items-center justify-center">
            {solverMode === 'parallel' ? (
              <svg viewBox="0 0 320 130" className="w-full max-w-[320px] h-auto" aria-label="Parallel resistor circuit diagram">
                <g fill="none" stroke="#075985" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M40 30 H260 M40 100 H260 M40 30 V56 M40 74 V100" />
                  <path d="M28 56 H52 M33 74 H47" stroke="#1F2328" />
                  <path d="M135 30 V48 l-6 4 12 6 -12 6 12 6 -6 4 V100" />
                  <path d="M225 30 V48 l-6 4 12 6 -12 6 12 6 -6 4 V100" />
                </g>
                <text x="14" y="69" fontSize="12" fill="#1F2328" fontFamily="monospace">{parallelV}V</text>
                <text x="148" y="69" fontSize="11" fill="#075985" fontFamily="monospace">R₁</text>
                <text x="238" y="69" fontSize="11" fill="#075985" fontFamily="monospace">R₂</text>
                <text x="140" y="18" fontSize="10" fill="#475569" fontFamily="sans-serif">Same voltage across every branch</text>
              </svg>
            ) : solverMode === 'series' ? (
              <svg viewBox="0 0 320 130" className="w-full max-w-[320px] h-auto" aria-label="Series resistor circuit diagram">
                <g fill="none" stroke="#075985" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M40 30 H88 l4-7 6 14 6-14 6 14 6-14 4 7 H182 l4-7 6 14 6-14 6 14 6-14 4 7 H270 V100 H40 V74 M40 56 V30" />
                  <path d="M28 56 H52 M33 74 H47" stroke="#1F2328" />
                </g>
                <text x="12" y="69" fontSize="12" fill="#1F2328" fontFamily="monospace">{seriesV}V</text>
                <text x="101" y="19" fontSize="11" fill="#075985" fontFamily="monospace">R₁</text>
                <text x="195" y="19" fontSize="11" fill="#075985" fontFamily="monospace">R₂</text>
                <text x="104" y="118" fontSize="10" fill="#475569" fontFamily="sans-serif">Same current through every resistor</text>
              </svg>
            ) : (
              <svg viewBox="0 0 320 130" className="w-full max-w-[320px] h-auto" aria-label="Simple Ohm's law circuit diagram">
                <g fill="none" stroke="#075985" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M50 30 H125 l5-8 8 16 8-16 8 16 8-16 8 16 5-8 H265 V100 H50 V74 M50 56 V30" />
                  <path d="M36 56 H64 M42 74 H58" stroke="#1F2328" />
                  <path d="M160 15 H215 l-6-4 m6 4 l-6 4" stroke="#059669" strokeWidth="1.8" />
                </g>
                <text x="12" y="69" fontSize="12" fill="#1F2328" fontFamily="monospace">V</text>
                <text x="150" y="54" fontSize="11" fill="#075985" fontFamily="monospace">R</text>
                <text x="180" y="12" fontSize="11" fill="#059669" fontFamily="monospace">I</text>
                <text x="115" y="119" fontSize="10" fill="#475569" fontFamily="sans-serif">V = I × R   ·   P = V × I</text>
              </svg>
            )}
          </div>
        </div>

        {/* Textbook Step-by-Step Solution */}
        <div className="lg:col-span-7 border border-slate-200 rounded-xl bg-white p-6 space-y-5">
          {!solution ? (
            <p className="text-sm text-slate-600">
              Enter valid positive numbers on the left to see every step of the solution.
            </p>
          ) : (
            <>
              <div>
                <p className="text-xs font-medium text-slate-500">Step-by-step worked solution</p>
                <h3 className="text-lg font-bold text-[#1F2328] mt-0.5">{solution.title}</h3>
              </div>

              <div className="divide-y divide-slate-100">
                <div className="py-3">
                  <p className="text-xs font-semibold text-[#075985]">Step 1. Given values</p>
                  <ul className="mt-1.5 space-y-1 text-sm text-slate-700 font-mono tabular-nums">
                    {solution.given.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>

                <div className="py-3">
                  <p className="text-xs font-semibold text-[#075985]">Step 2. Formula</p>
                  <p className="mt-1 text-base font-mono font-semibold text-[#1F2328] tabular-nums">
                    {solution.formula}
                  </p>
                </div>

                <div className="py-3">
                  <p className="text-xs font-semibold text-[#075985]">Step 3. Substitute numbers</p>
                  <p className="mt-1 text-sm font-mono text-slate-700 tabular-nums break-words">
                    {solution.substitution}
                  </p>
                </div>

                <div className="pt-4">
                  <p className="text-xs font-semibold text-emerald-700">Step 4. Final Answer</p>
                  <p className="mt-1 text-2xl font-mono font-bold text-[#1F2328] tabular-nums">
                    {solution.answer}
                  </p>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">{solution.extra}</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const ExamQuizPanel: React.FC = () => {
  const [topic, setTopic] = useState<QuizTopic>('all');
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [retryMissedOnly, setRetryMissedOnly] = useState(false);

  const deck = useMemo(() => {
    const byTopic =
      topic === 'all'
        ? EXAM_QUIZ_QUESTIONS
        : EXAM_QUIZ_QUESTIONS.filter((q) => q.topic === topic);
    if (retryMissedOnly) {
      const missed = byTopic.filter((q) => missedIds.includes(q.id));
      return missed.length > 0 ? missed : byTopic;
    }
    return byTopic;
  }, [topic, retryMissedOnly, missedIds]);

  const current = deck[index];
  const isFinished = index >= deck.length;

  const resetQuiz = (nextTopic = topic, onlyMissed = false) => {
    setTopic(nextTopic);
    setRetryMissedOnly(onlyMissed);
    setIndex(0);
    setSelected(null);
    setScore(0);
    setAnsweredCount(0);
    if (!onlyMissed) setMissedIds([]);
  };

  const handleChoose = (optIdx: number) => {
    if (selected !== null || !current) return;
    setSelected(optIdx);
    setAnsweredCount((c) => c + 1);
    if (optIdx === current.correctIndex) {
      setScore((s) => s + 1);
    } else {
      setMissedIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
          {(
            [
              { id: 'all', label: 'All Topics' },
              { id: 'ohms', label: "Ohm's Law" },
              { id: 'circuits', label: 'Circuits' },
              { id: 'logic', label: 'Logic Gates' },
              { id: 'units', label: 'SI & Colors' },
              { id: 'college', label: 'B.Tech / M.Tech' },
            ] as Array<{ id: QuizTopic; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => resetQuiz(t.id, false)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                topic === t.id
                  ? 'bg-white text-[#075985] shadow-xs'
                  : 'text-slate-600 hover:text-[#1F2328]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-600 tabular-nums font-medium">
          <span>Score: {score}/{answeredCount}</span>
          {answeredCount > 0 && (
            <>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{Math.round((score / answeredCount) * 100)}% accuracy</span>
            </>
          )}
        </div>
      </div>

      {isFinished || !current ? (
        <div className="border border-slate-200 rounded-xl bg-white p-8 text-center space-y-4">
          <h3 className="text-xl font-bold text-[#1F2328]">Quiz Complete</h3>
          <p className="text-sm text-slate-600 tabular-nums">
            You answered <strong className="text-[#075985]">{score}</strong> out of{' '}
            <strong>{deck.length}</strong> questions correctly (
            {deck.length > 0 ? Math.round((score / deck.length) * 100) : 0}%).
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {missedIds.length > 0 && (
              <button
                type="button"
                onClick={() => resetQuiz(topic, true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg"
              >
                <span>Retry {missedIds.length} Missed Questions</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => resetQuiz(topic, false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restart Quiz</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-xl bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="tabular-nums font-medium">
              Question {index + 1} of {deck.length}
            </span>
            <span>{current.level}</span>
          </div>

          <h3 className="text-base sm:text-lg font-bold text-[#1F2328] leading-snug">
            {current.question}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {current.options.map((opt, optIdx) => {
              const isPicked = selected === optIdx;
              const isRight = optIdx === current.correctIndex;
              let style = 'bg-[#F8FAFC] hover:bg-slate-100 border-slate-200 text-slate-800';
              if (selected !== null) {
                if (isRight) style = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                else if (isPicked && !isRight) style = 'bg-rose-50 border-rose-500 text-rose-900';
                else style = 'bg-white border-slate-200 text-slate-500';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => handleChoose(optIdx)}
                  className={`flex items-center justify-between gap-2 px-4 py-3 text-left text-sm font-medium rounded-xl border transition-colors ${style}`}
                >
                  <span>
                    <span className="font-mono text-xs mr-2 opacity-70">
                      {String.fromCharCode(65 + optIdx)}.
                    </span>
                    {opt}
                  </span>
                  {selected !== null && isRight && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Correct</span>
                    </span>
                  )}
                  {selected !== null && isPicked && !isRight && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 shrink-0">
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Wrong</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div className="rounded-xl bg-[#F0F9FF] border border-[#075985]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#075985]">
                  {selected === current.correctIndex ? 'Correct — well done' : 'Explanation'}
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{current.explanation}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelected(null);
                  setIndex((i) => i + 1);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#075985] hover:bg-[#0C4A6E] rounded-lg whitespace-nowrap shrink-0"
              >
                {index + 1 >= deck.length ? 'View Result' : 'Next Question'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
