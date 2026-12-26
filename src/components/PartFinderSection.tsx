import React, { useState } from 'react';
import { ResistorFinderPanel } from './ResistorFinderPanel';
import { ComponentFinderPanel, FinderCategory } from './ComponentFinderPanel';
import { I2cFinderPanel } from './I2cFinderPanel';
import { useToolTabSync } from '../context/ToolFinderContext';

type PartFinderTab =
  | 'resistor'
  | 'smd_resistor'
  | 'capacitor'
  | 'inductor'
  | 'transistors'
  | 'regulators'
  | 'diodes'
  | 'ics'
  | 'i2c';

const PART_FINDER_TABS: { id: PartFinderTab; label: string }[] = [
  { id: 'resistor', label: 'Resistor Colors' },
  { id: 'smd_resistor', label: 'SMD Resistor' },
  { id: 'capacitor', label: 'Capacitors' },
  { id: 'inductor', label: 'Inductors' },
  { id: 'transistors', label: 'Transistors' },
  { id: 'regulators', label: 'Regulators' },
  { id: 'diodes', label: 'Diodes' },
  { id: 'ics', label: 'Common ICs' },
  { id: 'i2c', label: 'I²C Addresses' },
];

export const PartFinderSection: React.FC = () => {
  const [activeFinder, setActiveFinder] = useState<PartFinderTab>('resistor');
  useToolTabSync('part-finders', setActiveFinder);

  return (
    <section id="part-finders" className="py-16 lg:py-20 border-b border-slate-200 bg-component-sheet">
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col gap-5 mb-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#075985] uppercase mb-2">
                Part Finders
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
                style={{ textWrap: 'balance' }}
              >
                Electronic Component &amp; Code Finders
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md">
              Separate lookup tools for resistor color bands, SMD resistors, capacitors, inductors, transistors, voltage regulators, diodes, common ICs, and I²C addresses.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F6F7F9] rounded-xl border border-slate-200"
            role="tablist"
            aria-label="Part finder categories"
          >
            {PART_FINDER_TABS.map((tab) => {
              const selected = activeFinder === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveFinder(tab.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-[#075985] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {activeFinder === 'resistor' && <ResistorFinderPanel />}
        {activeFinder === 'i2c' && <I2cFinderPanel />}
        {activeFinder !== 'resistor' && activeFinder !== 'i2c' && (
          <ComponentFinderPanel activeCategory={activeFinder as FinderCategory} />
        )}
      </div>
    </section>
  );
};
