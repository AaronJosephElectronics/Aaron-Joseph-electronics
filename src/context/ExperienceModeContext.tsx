import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type ExperienceMode = 'beginner' | 'student' | 'pro';
export type StudentLevel = 'school' | 'college';

const MODE_STORAGE_KEY = 'aje_experience_mode_v1';
const STUDENT_LEVEL_STORAGE_KEY = 'aje_student_level_v1';
const OPENING_SCREEN_STORAGE_KEY = 'aje_show_opening_screen_v1';
const OPENING_SEEN_SESSION_KEY = 'aje_opening_seen_session_v1';

interface ExperienceModeContextValue {
  mode: ExperienceMode;
  isBeginner: boolean;
  isStudent: boolean;
  isPro: boolean;
  studentLevel: StudentLevel;
  setStudentLevel: (level: StudentLevel) => void;
  hasChosenMode: boolean;
  showOpeningScreen: boolean;
  isPickerOpen: boolean;
  setMode: (next: ExperienceMode) => void;
  setShowOpeningScreen: (enabled: boolean) => void;
  openModePicker: () => void;
  closeModePicker: () => void;
}

const ExperienceModeContext = createContext<ExperienceModeContextValue>({
  mode: 'pro',
  isBeginner: false,
  isStudent: false,
  isPro: true,
  studentLevel: 'school',
  setStudentLevel: () => {},
  hasChosenMode: false,
  showOpeningScreen: true,
  isPickerOpen: false,
  setMode: () => {},
  setShowOpeningScreen: () => {},
  openModePicker: () => {},
  closeModePicker: () => {},
});

function readSavedMode(): ExperienceMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MODE_STORAGE_KEY);
    if (raw === 'beginner' || raw === 'student' || raw === 'pro') return raw;
    return null;
  } catch {
    return null;
  }
}

function readSavedStudentLevel(): StudentLevel {
  if (typeof window === 'undefined') return 'school';
  try {
    const raw = window.localStorage.getItem(STUDENT_LEVEL_STORAGE_KEY);
    if (raw === 'college' || raw === 'school') return raw;
    return 'school';
  } catch {
    return 'school';
  }
}

function readShowOpeningScreen(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(OPENING_SCREEN_STORAGE_KEY);
    if (raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

function hasSeenOpeningThisSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(OPENING_SEEN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

function markOpeningSeenThisSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(OPENING_SEEN_SESSION_KEY, 'true');
  } catch {
    // Ignore storage restrictions
  }
}

export const ExperienceModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [savedMode] = useState<ExperienceMode | null>(() => readSavedMode());
  // Default to 'pro' underneath so SSR/search bots see all tools.
  const [mode, setModeState] = useState<ExperienceMode>(savedMode ?? 'pro');
  const [studentLevel, setStudentLevelState] = useState<StudentLevel>(() => readSavedStudentLevel());
  const [hasChosenMode, setHasChosenMode] = useState<boolean>(savedMode !== null);
  const [showOpeningScreen, setShowOpeningScreenState] = useState<boolean>(() => readShowOpeningScreen());
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return readShowOpeningScreen() && !hasSeenOpeningThisSession();
  });

  useEffect(() => {
    if (!showOpeningScreen) {
      setIsPickerOpen(false);
    }
  }, [showOpeningScreen]);

  const setMode = useCallback((next: ExperienceMode) => {
    setModeState(next);
    setHasChosenMode(true);
    setIsPickerOpen(false);
    markOpeningSeenThisSession();
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MODE_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const setStudentLevel = useCallback((level: StudentLevel) => {
    setStudentLevelState(level);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STUDENT_LEVEL_STORAGE_KEY, level);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const setShowOpeningScreen = useCallback((enabled: boolean) => {
    setShowOpeningScreenState(enabled);
    if (!enabled) {
      setIsPickerOpen(false);
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(OPENING_SCREEN_STORAGE_KEY, enabled ? 'true' : 'false');
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const openModePicker = useCallback(() => setIsPickerOpen(true), []);

  const closeModePicker = useCallback(() => {
    setIsPickerOpen(false);
    markOpeningSeenThisSession();
  }, []);

  const value = useMemo(
    () => ({
      mode,
      isBeginner: mode === 'beginner',
      isStudent: mode === 'student',
      isPro: mode === 'pro',
      studentLevel,
      setStudentLevel,
      hasChosenMode,
      showOpeningScreen,
      isPickerOpen,
      setMode,
      setShowOpeningScreen,
      openModePicker,
      closeModePicker,
    }),
    [
      mode,
      studentLevel,
      setStudentLevel,
      hasChosenMode,
      showOpeningScreen,
      isPickerOpen,
      setMode,
      setShowOpeningScreen,
      openModePicker,
      closeModePicker,
    ]
  );

  return (
    <ExperienceModeContext.Provider value={value}>
      {children}
    </ExperienceModeContext.Provider>
  );
};

export function useExperienceMode(): ExperienceModeContextValue {
  return useContext(ExperienceModeContext);
}
