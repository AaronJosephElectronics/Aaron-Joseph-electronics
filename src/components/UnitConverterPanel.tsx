import React, { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  QUICK_CONVERTER_PRESETS,
  UNIT_CATEGORIES,
  UnitCategoryId,
  convertToAllUnits,
  convertUnit,
  formatConvertedValue,
  getCategoryById,
} from '../utils/unitConverters';

const SI_BASE_PILLARS: { symbol: string; quantity: string; category: UnitCategoryId; unitId: string }[] = [
  { symbol: 'm', quantity: 'Length', category: 'length', unitId: 'm' },
  { symbol: 'kg', quantity: 'Mass', category: 'mass', unitId: 'kg' },
  { symbol: 's', quantity: 'Time', category: 'time', unitId: 's' },
  { symbol: 'A', quantity: 'Current', category: 'current', unitId: 'A' },
  { symbol: 'K', quantity: 'Temperature', category: 'temperature', unitId: 'K' },
  { symbol: 'mol', quantity: 'Amount', category: 'substance', unitId: 'mol' },
  { symbol: 'cd', quantity: 'Luminous', category: 'luminous', unitId: 'cd' },
];

export const UnitConverterPanel: React.FC = () => {
  const { language, t } = useLanguage();
  const c = t.converter;

  const [categoryId, setCategoryId] = useState<UnitCategoryId>('voltage');
  const [fromUnitId, setFromUnitId] = useState<string>('mV');
  const [toUnitId, setToUnitId] = useState<string>('V');
  const [inputValue, setInputValue] = useState<string>('3300');

  const category = useMemo(() => getCategoryById(categoryId), [categoryId]);

  const numericValue = useMemo(() => {
    const parsed = Number(inputValue);
    return Number.isFinite(parsed) ? parsed : NaN;
  }, [inputValue]);

  const conversion = useMemo(
    () => convertUnit(categoryId, numericValue, fromUnitId, toUnitId),
    [categoryId, numericValue, fromUnitId, toUnitId]
  );

  const allEquivalents = useMemo(
    () => convertToAllUnits(categoryId, numericValue, fromUnitId),
    [categoryId, numericValue, fromUnitId]
  );

  const fromUnitObj = category.units.find((u) => u.id === fromUnitId) ?? category.units[0];
  const toUnitObj = category.units.find((u) => u.id === toUnitId) ?? category.units[0];

  const handleSelectCategory = (nextCatId: UnitCategoryId) => {
    const nextCat = getCategoryById(nextCatId);
    setCategoryId(nextCatId);
    setFromUnitId(nextCat.defaultFrom);
    setToUnitId(nextCat.defaultTo);
    setInputValue(String(nextCat.defaultValue));
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = QUICK_CONVERTER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setCategoryId(preset.category);
    setFromUnitId(preset.from);
    setToUnitId(preset.to);
    setInputValue(String(preset.value));
  };

  const handleSwap = () => {
    setFromUnitId(toUnitId);
    setToUnitId(fromUnitId);
  };

  return (
    <div className="space-y-6" data-testid="unit-converter-panel">
      {/* Header + 7 SI Base Units quick jump bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h3
              className="text-lg font-bold text-slate-900"
            >
              {c.heading}
            </h3>
            <p className="text-sm text-slate-600 mt-1">{c.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5" aria-label="7 SI Base Units">
            {SI_BASE_PILLARS.map((pillar) => {
              const active = categoryId === pillar.category;
              return (
                <button
                  key={pillar.symbol}
                  type="button"
                  onClick={() => handleSelectCategory(pillar.category)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap shrink-0 border ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-[#F6F7F9] text-slate-700 border-slate-200 hover:bg-slate-200'
                  }`}
                  title={`${pillar.quantity} (${pillar.symbol})`}
                >
                  {pillar.symbol}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick conversion shortcuts */}
        <div className="pt-4">
          <p className="text-xs font-medium text-slate-500 mb-2.5">{c.quickPresets}</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_CONVERTER_PRESETS.map((preset) => {
              const isCurrent =
                categoryId === preset.category && fromUnitId === preset.from && toUnitId === preset.to;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-[#F6F7F9] text-slate-700 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category tabs + Main Conversion Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Category Selector Column */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500 px-2 mb-2.5">{c.categoryLabel}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
            {UNIT_CATEGORIES.map((cat) => {
              const selected = cat.id === categoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between gap-2 ${
                    selected
                      ? 'bg-slate-900 text-white'
                      : 'bg-[#F6F7F9] text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span className="truncate">{cat.name[language]}</span>
                  <span
                    className={`text-[11px] shrink-0 ${
                      selected ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  >
                    {cat.units[0]?.symbol}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Input, Result, Formula, and All-Equivalents Grid */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-b border-slate-200 pb-3">
              <span className="font-semibold text-slate-800">{category.siQuantity}</span>
              <span>SI: {category.siBaseSymbol}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-end">
              {/* Value + From unit */}
              <div className="md:col-span-5 space-y-2">
                <label className="block text-xs font-medium text-slate-600" htmlFor="converter-value-input">
                  {c.valueLabel}
                </label>
                <input
                  id="converter-value-input"
                  type="number"
                  step="any"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-lg font-semibold text-slate-900 focus:outline-none focus:border-slate-900"
                />
                <label className="block text-xs font-medium text-slate-600 pt-1" htmlFor="converter-from-select">
                  {c.fromLabel}
                </label>
                <select
                  id="converter-from-select"
                  value={fromUnitId}
                  onChange={(e) => setFromUnitId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F6F7F9] text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900"
                >
                  {category.units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label[language]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Swap Button */}
              <div className="md:col-span-1 flex justify-center pb-1">
                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label={c.swapBtn}
                  title={c.swapBtn}
                  className="p-2.5 rounded-lg border border-slate-300 bg-[#F6F7F9] text-slate-700 hover:bg-slate-900 hover:text-white transition-colors"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>

              {/* Converted Result + To unit */}
              <div className="md:col-span-5 space-y-2">
                <p className="text-xs font-medium text-slate-600">{c.resultLabel}</p>
                <div
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-800 bg-[#111318] text-lg font-bold text-amber-400 truncate"
                  data-testid="converter-result-output"
                >
                  {conversion.valid ? formatConvertedValue(conversion.result) : '—'} {toUnitObj.symbol}
                </div>
                <label className="block text-xs font-medium text-slate-600 pt-1" htmlFor="converter-to-select">
                  {c.toLabel}
                </label>
                <select
                  id="converter-to-select"
                  value={toUnitId}
                  onChange={(e) => setToUnitId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-[#F6F7F9] text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900"
                >
                  {category.units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label[language]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Summary equation readout */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 text-xs">
              <div className="text-slate-800">
                {conversion.valid
                  ? `${inputValue || '0'} ${fromUnitObj.symbol} = ${formatConvertedValue(conversion.result)} ${toUnitObj.symbol}`
                  : '—'}
              </div>
              <div className="text-slate-500">
                {c.formulaLabel}: <span className="text-slate-800">{conversion.formulaText}</span>
              </div>
            </div>
          </div>

          {/* All Equivalent Units table / grid */}
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h4 className="text-sm font-bold text-slate-900 mb-4">{c.allUnitsTitle}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {allEquivalents.map(({ unit, formatted }) => {
                const isTarget = unit.id === toUnitId;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => setToUnitId(unit.id)}
                    className={`text-left p-3.5 rounded-lg border transition-colors ${
                      isTarget
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-[#F6F7F9] border-slate-200 text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                      <span className={isTarget ? 'text-slate-300' : 'text-slate-500'}>
                        {unit.label[language]}
                      </span>
                      {unit.isSiBase && (
                        <span
                          className={`font-semibold ${
                            isTarget ? 'text-amber-400' : 'text-amber-700'
                          }`}
                        >
                          SI
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-base font-bold ${
                        isTarget ? 'text-amber-400' : 'text-slate-900'
                      }`}
                    >
                      {formatted} <span className="text-xs font-normal opacity-80">{unit.symbol}</span>
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
