import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calculator,
  ChevronRight,
  Code2,
  Columns2,
  Compass,
  Cpu,
  GraduationCap,
  LayoutList,
  Lightbulb,
  Radio,
  Search,
  Usb,
  Wrench,
} from 'lucide-react';
import { AppView } from './Navbar';
import { WeatherStationSpotlight } from './WeatherStationSpotlight';
import { SerialHubSection } from './SerialHubSection';
import { NewsSection } from './NewsSection';
import { ElectronicsLabSection } from './ElectronicsLabSection';
import { PartFinderSection } from './PartFinderSection';
import { BoardPinoutSection } from './BoardPinoutSection';
import { SafeWiringBuilderSection } from './SafeWiringBuilderSection';
import { BenchToolsSection } from './BenchToolsSection';
import { PowerBatteriesSection } from './PowerBatteriesSection';
import { PassivesTimingSection } from './PassivesTimingSection';
import { FirmwareMcuSection } from './FirmwareMcuSection';
import { RfPcbSection } from './RfPcbSection';
import { InteractiveBenchSection } from './InteractiveBenchSection';
import { BeginnerGuideSection } from './BeginnerGuideSection';
import { BeginnerMediaMotorsSection } from './BeginnerMediaMotorsSection';
import { BeginnerHelpersSection } from './BeginnerHelpersSection';
import { ProWorkbenchSection } from './ProWorkbenchSection';
import { ExampleCodesSection } from './ExampleCodesSection';
import { CompilersSection } from './CompilersSection';
import { UploadCodeSection } from './UploadCodeSection';
import { StandaloneAppsSection } from './StandaloneAppsSection';
import { ProjectsSection } from './ProjectsSection';
import { CodingDemoSection } from './CodingDemoSection';
import { StudentModeSection } from './student/StudentModeSection';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolFinder } from '../context/ToolFinderContext';
import { TOOL_REGISTRY } from '../utils/toolRegistry';
import {
  BEGINNER_GOAL_CARDS,
  getCategoriesForMode,
  WorkspaceCategoryId,
} from '../utils/workspaceCategories';

interface WorkspaceShellProps {
  onNavigate: (view: AppView, anchor?: string) => void;
}

function getCategoryIcon(id: WorkspaceCategoryId): React.ReactNode {
  switch (id) {
    case 'student-lab':
      return <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />;
    case 'hubs-wiring':
      return <Usb className="w-4 h-4 shrink-0" aria-hidden="true" />;
    case 'guides-helpers':
      return <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />;
    case 'calculators-parts':
      return <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />;
    case 'leds-motors':
      return <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />;
    case 'pro-power-passives':
      return <Cpu className="w-4 h-4 shrink-0" aria-hidden="true" />;
    case 'firmware-rf':
      return <Radio className="w-4 h-4 shrink-0" aria-hidden="true" />;
    case 'bench-scope':
      return <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />;
    case 'code-apps':
      return <Code2 className="w-4 h-4 shrink-0" aria-hidden="true" />;
    default:
      return <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />;
  }
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({ onNavigate }) => {
  const { mode, setMode, isBeginner, isStudent } = useExperienceMode();
  const {
    layoutStyle,
    setLayoutStyle,
    activeCategoryId,
    setActiveCategoryId,
    jumpToTool,
    jumpToSection,
    openSearch,
  } = useToolFinder();

  const [showBeginnerGoals, setShowBeginnerGoals] = useState(true);

  const categories = getCategoriesForMode(mode);
  const activeCategory =
    categories.find((c) => c.id === activeCategoryId) ?? categories[0];

  const handleGoalClick = (toolId: string) => {
    const found = TOOL_REGISTRY.find((t) => t.id === toolId);
    if (found) {
      jumpToTool(found);
    }
  };

  const renderActiveCategorySections = () => {
    switch (activeCategory.id) {
      case 'student-lab':
        return <StudentModeSection />;
      case 'guides-helpers':
        return (
          <>
            <BeginnerGuideSection />
            <BeginnerHelpersSection />
          </>
        );
      case 'hubs-wiring':
        return isBeginner ? (
          <>
            <SafeWiringBuilderSection />
            <BoardPinoutSection />
            <SerialHubSection />
            <UploadCodeSection />
          </>
        ) : (
          <>
            <SerialHubSection />
            <BoardPinoutSection />
            <SafeWiringBuilderSection />
            <UploadCodeSection />
          </>
        );
      case 'calculators-parts':
        return (
          <>
            <ElectronicsLabSection />
            <PartFinderSection />
            <BenchToolsSection />
          </>
        );
      case 'leds-motors':
        return <BeginnerMediaMotorsSection />;
      case 'pro-power-passives':
        return (
          <>
            <ProWorkbenchSection />
            <PowerBatteriesSection />
            <PassivesTimingSection />
          </>
        );
      case 'firmware-rf':
        return (
          <>
            <FirmwareMcuSection />
            <RfPcbSection />
          </>
        );
      case 'bench-scope':
        return <InteractiveBenchSection />;
      case 'code-apps':
        return (
          <>
            <ExampleCodesSection />
            <CompilersSection />
            <StandaloneAppsSection onNavigate={onNavigate} />
            <WeatherStationSpotlight
              onOpenWeatherStation={() => onNavigate('weather-station')}
            />
            <ProjectsSection onNavigate={onNavigate} />
            <NewsSection
              onOpenWeatherStation={() => onNavigate('weather-station')}
            />
            <CodingDemoSection onNavigate={onNavigate} />
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-[#F8FAFC] border-b border-slate-200">
      {/* Unified Workspace Control Toolbar: Layout Selector + Beginner/Pro Mode + Quick Find */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
            <span className="font-bold text-[#1F2328] whitespace-nowrap">
              {layoutStyle === 'workbench' ? 'Workspace' : 'Tabbed View'}
            </span>
            <span aria-hidden="true" className="text-slate-300">/</span>
            <span className="font-semibold text-[#075985] truncate">
              {activeCategory.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Beginner / Pro Switch */}
            <div
              className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200"
              role="group"
              aria-label="Experience mode"
            >
              <button
                type="button"
                onClick={() => setMode('beginner')}
                aria-pressed={isBeginner}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isBeginner
                    ? 'bg-white text-[#075985] shadow-xs'
                    : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Beginner</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('student')}
                aria-pressed={isStudent}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isStudent
                    ? 'bg-[#075985] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Student</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('pro')}
                aria-pressed={mode === 'pro'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'pro'
                    ? 'bg-[#1F2328] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pro</span>
              </button>
            </div>

            {/* Layout Style Selector: Workbench | Tabbed */}
            <div
              className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200"
              role="group"
              aria-label="Workspace layout selector"
            >
              <button
                type="button"
                onClick={() => setLayoutStyle('workbench')}
                aria-pressed={layoutStyle === 'workbench'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  layoutStyle === 'workbench'
                    ? 'bg-[#075985] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Workbench</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutStyle('tabbed')}
                aria-pressed={layoutStyle === 'tabbed'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  layoutStyle === 'tabbed'
                    ? 'bg-[#075985] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#1F2328]'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tabbed</span>
              </button>
            </div>

            <button
              type="button"
              onClick={openSearch}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white hover:border-[#075985] border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
              <span>Find Tool</span>
            </button>
          </div>
        </div>
      </div>

      {/* Beginner Goal Cards ("What do you want to do today?") */}
      {isBeginner && (
        <div className="bg-[#F0F9FF]/60 border-b border-slate-200 px-4 sm:px-6 py-4">
          <div className="max-w-[1440px] mx-auto space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#1F2328]">
                  What do you want to do today?
                </h2>
                <span className="hidden sm:inline text-xs text-slate-500">
                  · Pick a common starter task to jump straight there
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowBeginnerGoals((prev) => !prev)}
                className="text-xs font-semibold text-[#075985] hover:underline whitespace-nowrap"
              >
                {showBeginnerGoals ? 'Hide quick tasks' : 'Show quick tasks'}
              </button>
            </div>

            {showBeginnerGoals && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
                {BEGINNER_GOAL_CARDS.map((goal) => (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => handleGoalClick(goal.toolId)}
                    className="group text-left bg-white hover:bg-[#F0F9FF]/40 border border-slate-200 hover:border-[#075985]/45 rounded-xl p-3.5 flex flex-col justify-between gap-2 transition-colors"
                  >
                    <div className="space-y-1">
                      <span className="block text-xs font-bold text-[#1F2328] group-hover:text-[#075985]">
                        {goal.title}
                      </span>
                      <span className="block text-[11px] text-slate-600 leading-snug">
                        {goal.description}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#075985] pt-0.5">
                      <span>{goal.actionLabel}</span>
                      <ArrowRight
                        className="w-3 h-3 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* LAYOUT 1: TABBED LANDING VIEW */}
      {layoutStyle === 'tabbed' ? (
        <div>
          <div className="bg-white border-b border-slate-200 sticky top-16 z-20">
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto">
              {categories.map((cat) => {
                const active = cat.id === activeCategory.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategoryId(cat.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                      active
                        ? 'bg-[#075985] text-white border-[#075985]'
                        : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:border-[#075985]/40 hover:text-[#1F2328]'
                    }`}
                  >
                    {getCategoryIcon(cat.id)}
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>{renderActiveCategorySections()}</div>
        </div>
      ) : (
        /* LAYOUT 2: WORKBENCH SIDEBAR + FOCUSED VIEWPORT */
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6 items-start">
          {/* Mobile horizontal category picker */}
          <div className="w-full lg:hidden flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => {
              const active = cat.id === activeCategory.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategoryId(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#075985] text-white border-[#075985]'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {getCategoryIcon(cat.id)}
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Desktop 260px Workspace Sidebar */}
          <aside
            aria-label="Workbench categories"
            className="hidden lg:flex flex-col w-[264px] shrink-0 sticky top-20 rounded-2xl border border-slate-200 bg-white p-3 space-y-1.5"
          >
            <div className="px-2.5 py-1.5 border-b border-slate-100">
              <p className="text-xs font-bold text-[#1F2328]">
                {isBeginner ? 'Guided Categories' : isStudent ? 'Student Study Bench' : 'Engineering Workbench'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Pick a station below or press Ctrl+K
              </p>
            </div>

            {categories.map((cat) => {
              const active = cat.id === activeCategory.id;
              return (
                <div key={cat.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setActiveCategoryId(cat.id)}
                    className={`w-full flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors border ${
                      active
                        ? 'bg-[#F0F9FF] text-[#075985] border-[#075985]/30'
                        : 'bg-transparent text-slate-700 border-transparent hover:bg-slate-50 hover:text-[#1F2328]'
                    }`}
                  >
                    <span className={`mt-0.5 ${active ? 'text-[#075985]' : 'text-slate-500'}`}>
                      {getCategoryIcon(cat.id)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold leading-snug">
                        {cat.label}
                      </span>
                      <span className="block text-[11px] text-slate-500 leading-snug mt-0.5 line-clamp-2">
                        {cat.short}
                      </span>
                    </span>
                    <ChevronRight
                      className={`w-3.5 h-3.5 shrink-0 mt-1 transition-transform ${
                        active ? 'text-[#075985] rotate-90' : 'text-slate-300'
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {active && cat.subLinks.length > 1 && (
                    <div className="pl-7 pr-2 pb-1 space-y-0.5">
                      {cat.subLinks.map((sub) => (
                        <button
                          key={sub.sectionId}
                          type="button"
                          onClick={() => jumpToSection(sub.sectionId)}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-600 hover:text-[#075985] hover:bg-slate-50 transition-colors truncate"
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </aside>

          {/* Active Workbench Stage */}
          <div className="flex-1 min-w-0 w-full rounded-2xl border border-slate-200 bg-white overflow-hidden">
            {renderActiveCategorySections()}
          </div>
        </div>
      )}
    </div>
  );
};
