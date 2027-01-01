import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, Star, X } from 'lucide-react';
import { useExperienceMode } from '../context/ExperienceModeContext';
import { useToolFinder } from '../context/ToolFinderContext';
import { TOOL_REGISTRY, ToolRegistryItem } from '../utils/toolRegistry';

interface ToolSearchModalProps {
  onEnsureHome?: () => void;
}

export const ToolSearchModal: React.FC<ToolSearchModalProps> = ({ onEnsureHome }) => {
  const { mode } = useExperienceMode();
  const { isSearchOpen, closeSearch, isFavorite, toggleFavorite, jumpToTool } = useToolFinder();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'all' | 'current'>('all');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      setQuery('');
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeSearch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen, closeSearch]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const baseList =
      scope === 'current'
        ? TOOL_REGISTRY.filter((t) =>
            mode === 'student'
              ? t.mode === 'both' || t.mode === 'student' || t.mode === 'pro'
              : t.mode === 'both' || t.mode === mode
          )
        : TOOL_REGISTRY;

    if (!q) {
      // Show favorites first, then top diverse tools
      const sorted = [...baseList].sort((a, b) => Number(isFavorite(b.id)) - Number(isFavorite(a.id)));
      return sorted.slice(0, 24);
    }

    return baseList
      .filter((t) => {
        if (t.label.toLowerCase().includes(q)) return true;
        if (t.sectionName.toLowerCase().includes(q)) return true;
        return t.keywords.some((k) => k.toLowerCase().includes(q));
      })
      .slice(0, 30);
  }, [query, scope, mode, isFavorite]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, scope]);

  if (!isSearchOpen) return null;

  const handleSelect = (item: ToolRegistryItem) => {
    jumpToTool(item, onEnsureHome);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-start justify-center p-4 sm:pt-20 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Jump to any electronics tool"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSearch();
      }}
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200">
          <Search className="w-4 h-4 text-[#075985] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && results[activeIdx]) {
                e.preventDefault();
                handleSelect(results[activeIdx]);
              }
            }}
            placeholder="Jump to any tool (e.g. ohm, esp32, lipo, pwm, breadboard, trace, crc)..."
            className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={closeSearch}
            aria-label="Close search"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-slate-50 border-b border-slate-200 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                scope === 'all' ? 'bg-[#075985] text-white' : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              All 100+ Tools
            </button>
            <button
              type="button"
              onClick={() => setScope('current')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                scope === 'current' ? 'bg-[#075985] text-white' : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {mode === 'beginner'
                ? 'Beginner Mode Only'
                : mode === 'student'
                  ? 'Student Mode Only'
                  : 'Pro Mode Only'}
            </button>
          </div>
          <span className="text-[11px] text-slate-500">
            Click ★ to pin to My Bench Favorites · Enter to jump
          </span>
        </div>

        <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
          {results.length === 0 ? (
            <div className="py-10 px-6 text-center text-sm text-slate-500">
              No matching tool found for "{query}". Try terms like <span className="font-mono text-slate-700">esp32</span>, <span className="font-mono text-slate-700">resistor</span>, <span className="font-mono text-slate-700">battery</span>, or <span className="font-mono text-slate-700">pwm</span>.
            </div>
          ) : (
            results.map((item, idx) => {
              const starred = isFavorite(item.id);
              const highlighted = idx === activeIdx;
              const switchesMode =
                (item.mode === 'student' && mode !== 'student') ||
                (item.mode === 'pro' && mode !== 'pro' && mode !== 'student') ||
                (item.mode === 'beginner' && mode !== 'beginner');
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-3 px-4 py-2.5 transition-colors ${
                    highlighted ? 'bg-[#F0F9FF]' : 'hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelect(item)}
                    className="flex-1 text-left min-w-0 py-0.5"
                  >
                    <p className="text-sm font-semibold text-slate-900 truncate">{item.label}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      <span>{item.sectionName}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>
                        {item.mode === 'both'
                          ? 'All Modes'
                          : item.mode === 'student'
                            ? 'Student Mode'
                            : item.mode === 'pro'
                              ? 'Pro Mode'
                              : 'Beginner Mode'}
                      </span>
                      {switchesMode && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="text-[#075985] font-semibold">Switches mode on jump</span>
                        </>
                      )}
                    </p>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(item.id)}
                      aria-label={starred ? `Unpin ${item.label}` : `Pin ${item.label} to bench favorites`}
                      title={starred ? 'Remove from My Bench Favorites' : 'Pin to My Bench Favorites'}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        starred
                          ? 'bg-amber-50 border-amber-300 text-amber-600'
                          : 'bg-white border-slate-200 text-slate-400 hover:text-amber-600 hover:border-amber-300'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${starred ? 'fill-amber-500' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelect(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-[#075985] text-slate-700 hover:text-white px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
