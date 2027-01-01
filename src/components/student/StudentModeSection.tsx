import React, { useState } from 'react';
import {
  Activity,
  Binary,
  BookOpen,
  Calculator,
  Cpu,
  FileText,
  GraduationCap,
  HelpCircle,
  Layers,
  ListChecks,
  School,
  SlidersHorizontal,
} from 'lucide-react';
import { useExperienceMode } from '../../context/ExperienceModeContext';
import { useToolFinder, useToolTabSync } from '../../context/ToolFinderContext';
import { TOOL_REGISTRY } from '../../utils/toolRegistry';
import { StepSolverPanel, ExamQuizPanel } from './SchoolToolsPanels';
import {
  DigitalLogicPanel,
  NumberBitwisePanel,
  OpAmpRlcPanel,
  SignalsControlPanel,
} from './CollegeLogicAndSignals';
import {
  FormulaSheetPanel,
  LabReportBuilderPanel,
  McuCheatsheetPanel,
} from './CollegeMcuAndReports';

export type StudentTabId =
  | 'solver'
  | 'quiz'
  | 'school_lab'
  | 'kmap'
  | 'opamp_rlc'
  | 'number_bitwise'
  | 'dsp_control'
  | 'college_lab'
  | 'mcu_regs'
  | 'formulas';

interface StudentTabMeta {
  id: StudentTabId;
  label: string;
  track: 'school' | 'college' | 'both';
  icon: React.ReactNode;
  description: string;
}

const STUDENT_TABS: StudentTabMeta[] = [
  {
    id: 'solver',
    label: 'Step-by-Step Solver',
    track: 'school',
    icon: <Calculator className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    description: 'Given → Formula → Substitution → Answer for Ohm’s Law, series/parallel resistors & energy.',
  },
  {
    id: 'quiz',
    label: 'Exam Quick Quiz',
    track: 'school',
    icon: <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    description: 'Multiple-choice practice questions with instant explanations and retry missed mode.',
  },
  {
    id: 'school_lab',
    label: 'Lab Notebook',
    track: 'school',
    icon: <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    description: 'Fill in Aim, Apparatus, Procedure, Observations & Result and print a clean school sheet.',
  },
  {
    id: 'kmap',
    label: 'K-Map & Logic',
    track: 'college',
    icon: <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    description: '2/3/4-variable Gray-code K-Map with Don’t Cares, Quine-McCluskey minimizer & Truth Table.',
  },
  {
    id: 'opamp_rlc',
    label: 'Op-Amp & RLC Bode',
    track: 'college',
    icon: <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    description: 'Interactive RC filters, Series RLC resonance & Op-Amp gain with live Bode magnitude curve.',
  },
  {
    id: 'number_bitwise',
    label: 'Number & Bitwise',
    track: 'college',
    icon: <Binary className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    description: 'Dec/Bin/Oct/Hex, 2’s complement, IEEE-754 32-bit float breakdown & 8-bit register lab.',
  },
  {
    id: 'dsp_control',
    label: 'DSP & Control',
    track: 'college',
    icon: <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    description: 'Nyquist sampling/aliasing plot and 2nd-order control step response (%OS, tp, ts, poles).',
  },
  {
    id: 'college_lab',
    label: 'Lab Record & Viva',
    track: 'college',
    icon: <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    description: 'Printable B.Tech / M.Tech record template with live % Error calculator & Viva Voce Q&A.',
  },
  {
    id: 'mcu_regs',
    label: 'MCU Registers',
    track: 'college',
    icon: <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    description: 'ESP32, Uno, STM32 & 8051 timer/UART calculators plus C bit-mask generator.',
  },
  {
    id: 'formulas',
    label: 'Formula Sheet',
    track: 'both',
    icon: <ListChecks className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    description: 'Printable exam revision cheat card covering School Core and B.Tech / M.Tech formulas.',
  },
];

export const StudentModeSection: React.FC = () => {
  const { studentLevel, setStudentLevel } = useExperienceMode();
  const { jumpToTool } = useToolFinder();
  const [activeTab, setActiveTab] = useState<StudentTabId>(() =>
    studentLevel === 'college' ? 'kmap' : 'solver'
  );

  // Sync automatically when jumped from Ctrl+K search
  useToolTabSync<StudentTabId>('student-lab', (next) => {
    const resolved = typeof next === 'function' ? next(activeTab) : next;
    const meta = STUDENT_TABS.find((t) => t.id === resolved);
    if (meta && meta.track !== 'both' && meta.track !== studentLevel) {
      setStudentLevel(meta.track);
    }
    setActiveTab(resolved);
  });

  const visibleTabs = STUDENT_TABS.filter((t) => t.track === 'both' || t.track === studentLevel);
  const currentTab = visibleTabs.find((t) => t.id === activeTab) ?? visibleTabs[0];

  const switchLevel = (next: 'school' | 'college') => {
    setStudentLevel(next);
    const keepCurrent = STUDENT_TABS.some(
      (t) => t.id === activeTab && (t.track === 'both' || t.track === next)
    );
    if (!keepCurrent) {
      setActiveTab(next === 'college' ? 'kmap' : 'solver');
    }
  };

  const openBomTool = () => {
    const bom = TOOL_REGISTRY.find((t) => t.id === 'bench:bom');
    if (bom) jumpToTool(bom);
  };

  return (
    <section id="student-lab" className="bg-[#F8FAFC] border-b border-slate-200 px-4 sm:px-6 py-8">
      <div className="max-w-[1200px] mx-auto space-y-6">
        {/* Clean Student Header + School / College Level Toggle */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#075985]">
              Student Mode · Offline-ready · Free forever
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2328] tracking-tight">
              {studentLevel === 'school'
                ? 'School Electronics Study Lab'
                : 'B.Tech & M.Tech Engineering Lab'}
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              {currentTab.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200"
              role="group"
              aria-label="Student level"
            >
              <button
                type="button"
                onClick={() => switchLevel('school')}
                aria-pressed={studentLevel === 'school'}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  studentLevel === 'school'
                    ? 'bg-[#075985] text-white'
                    : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                <School className="w-3.5 h-3.5" aria-hidden="true" />
                <span>School (6–12)</span>
              </button>
              <button
                type="button"
                onClick={() => switchLevel('college')}
                aria-pressed={studentLevel === 'college'}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  studentLevel === 'college'
                    ? 'bg-[#1F2328] text-white'
                    : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                <span>B.Tech / M.Tech</span>
              </button>
            </div>

            <button
              type="button"
              onClick={openBomTool}
              className="px-3 py-2 text-xs font-semibold text-[#075985] bg-white hover:bg-[#F0F9FF] border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Project BOM CSV →
            </button>
          </div>
        </div>

        {/* Single-line Tab Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {visibleTabs.map((tab) => {
            const active = currentTab.id === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#075985] text-white border-[#075985]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#075985]/40 hover:text-[#1F2328]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tool Stage */}
        <div>
          {currentTab.id === 'solver' && <StepSolverPanel />}
          {currentTab.id === 'quiz' && <ExamQuizPanel />}
          {currentTab.id === 'school_lab' && <LabReportBuilderPanel variant="school" />}
          {currentTab.id === 'kmap' && <DigitalLogicPanel />}
          {currentTab.id === 'opamp_rlc' && <OpAmpRlcPanel />}
          {currentTab.id === 'number_bitwise' && <NumberBitwisePanel />}
          {currentTab.id === 'dsp_control' && <SignalsControlPanel />}
          {currentTab.id === 'college_lab' && <LabReportBuilderPanel variant="college" />}
          {currentTab.id === 'mcu_regs' && <McuCheatsheetPanel />}
          {currentTab.id === 'formulas' && <FormulaSheetPanel />}
        </div>
      </div>
    </section>
  );
};
