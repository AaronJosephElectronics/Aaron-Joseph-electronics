import React from 'react';
import { Plus, Search, Star, X } from 'lucide-react';
import { useToolFinder } from '../context/ToolFinderContext';

export const PinnedFavoritesBar: React.FC = () => {
  const { favoriteItems, toggleFavorite, jumpToTool, openSearch } = useToolFinder();

  return (
    <section
      aria-label="My Bench Favorites"
      className="bg-[#F8FAFC] border-b border-slate-200 py-3.5 px-6"
    >
      <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 whitespace-nowrap mr-1">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" aria-hidden="true" />
            <span>My Bench Favorites:</span>
          </span>

          {favoriteItems.length === 0 ? (
            <span className="text-xs text-slate-500">
              No pinned tools yet — open Find Tool and click ★ to pin your daily tools.
            </span>
          ) : (
            favoriteItems.map((item) => (
              <div
                key={item.id}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-white hover:border-[#075985]/40 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => jumpToTool(item)}
                  className="px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:text-[#075985] whitespace-nowrap"
                >
                  {item.label}
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavorite(item.id)}
                  aria-label={`Unpin ${item.label}`}
                  title="Unpin"
                  className="pr-2 pl-0.5 py-1.5 text-slate-400 hover:text-rose-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={openSearch}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-[#075985] text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          {favoriteItems.length === 0 ? (
            <Plus className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
          ) : (
            <Search className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
          )}
          <span>Find / Pin Tools</span>
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 border border-slate-200 rounded text-slate-600">
            Ctrl+K
          </kbd>
        </button>
      </div>
    </section>
  );
};
