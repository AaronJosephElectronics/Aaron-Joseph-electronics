import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_FAVORITE_TOOL_IDS, TOOL_REGISTRY, ToolRegistryItem } from '../utils/toolRegistry';
import {
  findCategoryIdForSection,
  getCategoriesForMode,
  getDefaultCategoryId,
  LayoutStyle,
  WorkspaceCategoryId,
} from '../utils/workspaceCategories';
import { useExperienceMode } from './ExperienceModeContext';

const FAVORITES_STORAGE_KEY = 'aje_favorite_tools_v1';
const LAYOUT_STYLE_STORAGE_KEY = 'aje_layout_style_v1';

interface JumpTarget {
  sectionId: string;
  tabId?: string;
  nonce: number;
}

interface ToolFinderContextValue {
  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  layoutStyle: LayoutStyle;
  setLayoutStyle: (next: LayoutStyle) => void;
  activeCategoryId: WorkspaceCategoryId;
  setActiveCategoryId: (id: WorkspaceCategoryId) => void;
  favoriteIds: string[];
  favoriteItems: ToolRegistryItem[];
  isFavorite: (toolId: string) => boolean;
  toggleFavorite: (toolId: string) => void;
  jumpToTool: (item: ToolRegistryItem, onEnsureHome?: () => void) => void;
  jumpToSection: (sectionId: string, onEnsureHome?: () => void) => void;
  pendingJump: JumpTarget | null;
}

const ToolFinderContext = createContext<ToolFinderContextValue>({
  isSearchOpen: false,
  openSearch: () => {},
  closeSearch: () => {},
  layoutStyle: 'workbench',
  setLayoutStyle: () => {},
  activeCategoryId: 'calculators-parts',
  setActiveCategoryId: () => {},
  favoriteIds: DEFAULT_FAVORITE_TOOL_IDS,
  favoriteItems: [],
  isFavorite: () => false,
  toggleFavorite: () => {},
  jumpToTool: () => {},
  jumpToSection: () => {},
  pendingJump: null,
});

function loadFavorites(): string[] {
  if (typeof window === 'undefined') return DEFAULT_FAVORITE_TOOL_IDS;
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return DEFAULT_FAVORITE_TOOL_IDS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return DEFAULT_FAVORITE_TOOL_IDS;
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return DEFAULT_FAVORITE_TOOL_IDS;
  }
}

function loadLayoutStyle(): LayoutStyle {
  if (typeof window === 'undefined') return 'workbench';
  try {
    const raw = window.localStorage.getItem(LAYOUT_STYLE_STORAGE_KEY);
    if (raw === 'workbench' || raw === 'tabbed') return raw;
    return 'workbench';
  } catch {
    return 'workbench';
  }
}

export const ToolFinderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { mode, setMode } = useExperienceMode();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [layoutStyle, setLayoutStyleState] = useState<LayoutStyle>(loadLayoutStyle);
  const [activeCategoryId, setActiveCategoryId] = useState<WorkspaceCategoryId>(() =>
    getDefaultCategoryId(mode)
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadFavorites);
  const [pendingJump, setPendingJump] = useState<JumpTarget | null>(null);

  const setLayoutStyle = useCallback((next: LayoutStyle) => {
    setLayoutStyleState(next);
    try {
      window.localStorage.setItem(LAYOUT_STYLE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Keep activeCategoryId valid whenever user switches between Beginner & Pro modes
  useEffect(() => {
    const valid = getCategoriesForMode(mode);
    if (!valid.some((cat) => cat.id === activeCategoryId)) {
      setActiveCategoryId(getDefaultCategoryId(mode));
    }
  }, [mode, activeCategoryId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // ignore storage errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const openSearch = useCallback(() => setIsSearchOpen(true), []);
  const closeSearch = useCallback(() => setIsSearchOpen(false), []);

  const isFavorite = useCallback((toolId: string) => favoriteIds.includes(toolId), [favoriteIds]);

  const toggleFavorite = useCallback((toolId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(toolId) ? prev.filter((id) => id !== toolId) : [...prev, toolId]
    );
  }, []);

  const favoriteItems = useMemo(
    () =>
      favoriteIds
        .map((id) => TOOL_REGISTRY.find((t) => t.id === id))
        .filter((t): t is ToolRegistryItem => Boolean(t)),
    [favoriteIds]
  );

  const jumpToTool = useCallback(
    (item: ToolRegistryItem, onEnsureHome?: () => void) => {
      setIsSearchOpen(false);
      onEnsureHome?.();

      const nextMode =
        item.mode === 'student'
          ? 'student'
          : item.mode === 'pro' && mode !== 'pro' && mode !== 'student'
            ? 'pro'
            : item.mode === 'beginner' && mode !== 'beginner'
              ? 'beginner'
              : mode;

      if (nextMode !== mode) {
        setMode(nextMode);
      }

      const targetCategory = findCategoryIdForSection(item.sectionId, nextMode);
      if (targetCategory) {
        setActiveCategoryId(targetCategory);
      }

      setPendingJump({
        sectionId: item.sectionId,
        tabId: item.tabId,
        nonce: Date.now(),
      });

      window.setTimeout(() => {
        const el = document.getElementById(item.sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 110);
    },
    [mode, setMode]
  );

  const jumpToSection = useCallback(
    (sectionId: string, onEnsureHome?: () => void) => {
      const normalized = sectionId.replace(/^#/, '');
      onEnsureHome?.();

      if (normalized === 'overview' || normalized === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      let nextMode = mode;
      if (normalized === 'student-lab') {
        nextMode = 'student';
      } else if (
        normalized === 'pro-tools' ||
        normalized === 'power-tools' ||
        normalized === 'passives-tools' ||
        normalized === 'firmware-tools' ||
        normalized === 'rf-pcb-tools'
      ) {
        if (mode !== 'student') {
          nextMode = 'pro';
        }
      } else if (
        normalized === 'beginner-guide' ||
        normalized === 'leds-motors-tools' ||
        normalized === 'beginner-helpers'
      ) {
        nextMode = 'beginner';
      }

      if (nextMode !== mode) {
        setMode(nextMode);
      }

      const targetCategory = findCategoryIdForSection(normalized, nextMode);
      if (targetCategory) {
        setActiveCategoryId(targetCategory);
      }

      window.setTimeout(() => {
        const el = document.getElementById(normalized);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 110);
    },
    [mode, setMode]
  );

  const value = useMemo(
    () => ({
      isSearchOpen,
      openSearch,
      closeSearch,
      layoutStyle,
      setLayoutStyle,
      activeCategoryId,
      setActiveCategoryId,
      favoriteIds,
      favoriteItems,
      isFavorite,
      toggleFavorite,
      jumpToTool,
      jumpToSection,
      pendingJump,
    }),
    [
      isSearchOpen,
      openSearch,
      closeSearch,
      layoutStyle,
      setLayoutStyle,
      activeCategoryId,
      favoriteIds,
      favoriteItems,
      isFavorite,
      toggleFavorite,
      jumpToTool,
      jumpToSection,
      pendingJump,
    ]
  );

  return <ToolFinderContext.Provider value={value}>{children}</ToolFinderContext.Provider>;
};

export function useToolFinder(): ToolFinderContextValue {
  return useContext(ToolFinderContext);
}

/**
 * Allows any tabbed tool section to automatically activate its matching tab when jumped to via search or favorites.
 */
export function useToolTabSync<T extends string>(
  sectionId: string,
  setTab: React.Dispatch<React.SetStateAction<T>>
): void {
  const { pendingJump } = useToolFinder();
  useEffect(() => {
    if (!pendingJump) return;
    if (pendingJump.sectionId === sectionId && pendingJump.tabId) {
      setTab(pendingJump.tabId as T);
    }
  }, [pendingJump, sectionId, setTab]);
}

