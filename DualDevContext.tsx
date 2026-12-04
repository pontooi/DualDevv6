import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { TrackId, Lesson, Mission, Achievement, ActiveTab, UserAccessProfile, DualDevAccountBackup, CookiePreferences } from '../types';
import { allLessons, getLessonsByTrack } from '../data/lessons';
import { initialMissions } from '../data/missions';
import { initialAchievements } from '../data/achievements';
import { lerConsentimentoCookies, salvarConsentimentoCookies } from '../utils/telemetry';

export type ThemeMode = 'dark';

export interface TeamInfo {
  teamName: string;
  members: string[];
  trackCategory: string;
  turmaTurno: string;
}

const defaultTeamInfo: TeamInfo = {
  teamName: 'DualDev Core Team',
  members: [
    'Pessoa 1 (Abertura & Visão Geral)',
    'Pessoa 2 (Trilhas & 100 Desafios)',
    'Pessoa 3 (Arquitetura & Execução)',
    'Pessoa 4 (Lógica dos Interpretadores)',
    'Pessoa 5 (Demonstração & Conclusão)'
  ],
  trackCategory: 'Tema Livre | Educação & Tecnologia',
  turmaTurno: '261A - tarde'
};

interface DualDevContextType {
  theme: ThemeMode;
  toggleTheme: () => void;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  teamInfo: TeamInfo;
  setTeamInfo: React.Dispatch<React.SetStateAction<TeamInfo>>;
  currentTrackId: TrackId;
  setCurrentTrackId: (id: TrackId) => void;
  currentLessonId: string;
  setCurrentLessonId: (id: string) => void;
  currentLesson: Lesson;
  userXp: number;
  userLevel: number;
  streak: number;
  completedLessonIds: string[];
  codeDrafts: Record<string, string>;
  saveDraft: (lessonId: string, code: string) => void;
  resetDraft: (lessonId: string) => void;
  completeLesson: (lessonId: string) => void;
  missions: Mission[];
  achievements: Achievement[];
  recordCodeExecution: (trackId: TrackId) => void;
  nextLesson: () => void;
  prevLesson: () => void;
  resetAllProgress: () => void;
  trackProgress: { completed: number; total: number; percent: number };
  levelProgress: number;
  userAccess: UserAccessProfile | null;
  grantAccess: (profile: UserAccessProfile) => void;
  revokeAccess: () => void;
  restoreFromBackup: (backup: DualDevAccountBackup) => void;
  cookiePreferences: CookiePreferences | null;
  isPrivacyOpen: boolean;
  setIsPrivacyOpen: (open: boolean) => void;
  isCookieModalOpen: boolean;
  setIsCookieModalOpen: (open: boolean) => void;
  acceptAllCookies: () => void;
  rejectOptionalCookies: () => void;
  saveCustomCookies: (prefs: { preferences: boolean; analytics: boolean }) => void;
  fontScale: number;
  increaseFontScale: () => void;
  decreaseFontScale: () => void;
  resetFontScale: () => void;
}

const DualDevContext = createContext<DualDevContextType | undefined>(undefined);

const CLEAN_STORAGE_VERSION = 'dualdev_git_clean_release_v4';

function ensureCleanStorageOnRelease() {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem(CLEAN_STORAGE_VERSION) !== 'true') {
      localStorage.removeItem('dualdev_xp');
      localStorage.removeItem('dualdev_completed_lessons');
      localStorage.removeItem('dualdev_code_drafts');
      localStorage.removeItem('dualdev_missions');
      localStorage.removeItem('dualdev_achievements');
      localStorage.removeItem('dualdev_streak');
      localStorage.removeItem('dualdev_user_access');
      localStorage.removeItem('dualdev_clean_release_v1');
      localStorage.removeItem('dualdev_clean_release_v2');
      localStorage.removeItem('dualdev_git_clean_release_v3');
      localStorage.setItem(CLEAN_STORAGE_VERSION, 'true');
    }
  } catch {}
}

ensureCleanStorageOnRelease();

function getSafeItem<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getSafeNumber(key: string, fallback: number): number {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    const n = parseInt(saved, 10);
    return isNaN(n) ? fallback : n;
  } catch {
    return fallback;
  }
}

export const DualDevProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme] = useState<ThemeMode>('dark');
  const toggleTheme = useCallback(() => {}, []);

  const [activeTab, setActiveTab] = useState<ActiveTab>('inicio');
  const [userAccess, setUserAccess] = useState<UserAccessProfile | null>(() =>
    getSafeItem<UserAccessProfile | null>('dualdev_user_access', null)
  );
  const [cookiePreferences, setCookiePreferences] = useState<CookiePreferences | null>(() =>
    lerConsentimentoCookies()
  );
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isCookieModalOpen, setIsCookieModalOpen] = useState(false);
  const [fontScale, setFontScale] = useState<number>(() => {
    const saved = getSafeNumber('dualdev_font_scale', 100);
    return Math.min(130, Math.max(80, saved));
  });
  const [teamInfo, setTeamInfo] = useState<TeamInfo>(() =>
    getSafeItem<TeamInfo>('dualdev_team_info', defaultTeamInfo)
  );
  const [currentTrackId, setCurrentTrackId] = useState<TrackId>(() =>
    getSafeItem<TrackId>('dualdev_current_track', 'java')
  );
  const [currentLessonId, setCurrentLessonId] = useState<string>(() =>
    getSafeItem<string>('dualdev_current_lesson', 'java-intro')
  );

  // Inicialização limpa para publicação (0 XP, 0 lições concluídas, nível 1, 0 streak)
  const [userXp, setUserXp] = useState<number>(() => getSafeNumber('dualdev_xp', 0));
  const [streak, setStreak] = useState<number>(() => getSafeNumber('dualdev_streak', 0));
  const userLevel = Math.floor(userXp / 150) + 1;

  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>(() =>
    getSafeItem<string[]>('dualdev_completed_lessons', [])
  );

  const [codeDrafts, setCodeDrafts] = useState<Record<string, string>>(() =>
    getSafeItem<Record<string, string>>('dualdev_code_drafts', {})
  );

  const [missions, setMissions] = useState<Mission[]>(() =>
    getSafeItem<Mission[]>('dualdev_missions', initialMissions)
  );

  const [achievements, setAchievements] = useState<Achievement[]>(() =>
    getSafeItem<Achievement[]>('dualdev_achievements', initialAchievements)
  );

  // Inicialização do tema escuro no DOM e reset forçado para git release limpo
  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.classList.remove('light');
    try {
      localStorage.setItem('dualdev_theme', 'dark');
      const isClean = localStorage.getItem(CLEAN_STORAGE_VERSION);
      if (isClean !== 'true') {
        localStorage.removeItem('dualdev_xp');
        localStorage.removeItem('dualdev_completed_lessons');
        localStorage.removeItem('dualdev_code_drafts');
        localStorage.removeItem('dualdev_missions');
        localStorage.removeItem('dualdev_achievements');
        localStorage.removeItem('dualdev_streak');
        localStorage.setItem(CLEAN_STORAGE_VERSION, 'true');
        setUserXp(0);
        setStreak(0);
        setCompletedLessonIds([]);
        setCodeDrafts({});
        setMissions(initialMissions);
        setAchievements(initialAchievements);
      }
    } catch {}
  }, []);

  // Persistência com sincronização atômica no localStorage
  useEffect(() => {
    try {
      localStorage.setItem('dualdev_xp', userXp.toString());
      localStorage.setItem('dualdev_streak', streak.toString());
      localStorage.setItem('dualdev_completed_lessons', JSON.stringify(completedLessonIds));
      localStorage.setItem('dualdev_code_drafts', JSON.stringify(codeDrafts));
      localStorage.setItem('dualdev_missions', JSON.stringify(missions));
      localStorage.setItem('dualdev_achievements', JSON.stringify(achievements));
      localStorage.setItem('dualdev_team_info', JSON.stringify(teamInfo));
      localStorage.setItem('dualdev_current_track', JSON.stringify(currentTrackId));
      localStorage.setItem('dualdev_current_lesson', JSON.stringify(currentLessonId));
    } catch {}
  }, [userXp, streak, completedLessonIds, codeDrafts, missions, achievements, teamInfo, currentTrackId, currentLessonId]);

  // Lição ativa memoizada
  const currentLesson = useMemo(() => {
    return (
      allLessons.find((l) => l.id === currentLessonId) ||
      getLessonsByTrack(currentTrackId)[0] ||
      allLessons[0]
    );
  }, [currentLessonId, currentTrackId]);

  // Seletores derivados
  const trackProgress = useMemo(() => {
    const trackLessons = getLessonsByTrack(currentTrackId);
    const completed = trackLessons.filter((l) => completedLessonIds.includes(l.id)).length;
    const total = trackLessons.length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completed, total, percent };
  }, [currentTrackId, completedLessonIds]);

  const levelProgress = useMemo(() => {
    const floor = (userLevel - 1) * 150;
    return Math.min(100, Math.round(((userXp - floor) / 150) * 100));
  }, [userLevel, userXp]);

  const saveDraft = useCallback((lessonId: string, code: string) => {
    setCodeDrafts((prev) => ({ ...prev, [lessonId]: code }));
  }, []);

  const resetDraft = useCallback((lessonId: string) => {
    setCodeDrafts((prev) => {
      const copy = { ...prev };
      delete copy[lessonId];
      return copy;
    });
  }, []);

  const resetAllProgress = useCallback(() => {
    try {
      localStorage.removeItem('dualdev_xp');
      localStorage.removeItem('dualdev_streak');
      localStorage.removeItem('dualdev_completed_lessons');
      localStorage.removeItem('dualdev_code_drafts');
      localStorage.removeItem('dualdev_missions');
      localStorage.removeItem('dualdev_achievements');
      localStorage.setItem(CLEAN_STORAGE_VERSION, 'true');
    } catch {}
    setUserXp(0);
    setStreak(0);
    setCompletedLessonIds([]);
    setCodeDrafts({});
    setMissions(initialMissions);
    setAchievements(initialAchievements);
  }, []);

  const completeLesson = useCallback((lessonId: string) => {
    const target = allLessons.find((l) => l.id === lessonId);
    if (!target) return;

    setCompletedLessonIds((prev) => {
      if (prev.includes(lessonId)) return prev;

      setUserXp((xp) => xp + target.xp);

      setMissions((curMissions) =>
        curMissions.map((m) => {
          if (m.type === 'complete_lesson' || m.id === 'm-class-main') {
            const nextProgress = m.progress + 1;
            const completed = nextProgress >= m.target;
            if (completed && !m.completed) setUserXp((xp) => xp + m.xpReward);
            return { ...m, progress: nextProgress, completed };
          }
          return m;
        })
      );

      setAchievements((curAchievements) => {
        const nextCount = prev.length + 1;
        return curAchievements.map((a) => {
          if (a.id === 'ach-first-step' && !a.unlockedAt) {
            return { ...a, unlockedAt: new Date().toISOString() };
          }
          if (a.id === 'ach-java-main' && lessonId === 'java-class-main' && !a.unlockedAt) {
            return { ...a, unlockedAt: new Date().toISOString() };
          }
          return a;
        });
      });

      return [...prev, lessonId];
    });
  }, []);

  const recordCodeExecution = useCallback((_trackId: TrackId) => {
    setMissions((prev) =>
      prev.map((m) => {
        if (m.type === 'run_code' || m.id === 'm-run-java') {
          const nextProgress = m.progress + 1;
          const completed = nextProgress >= m.target;
          if (completed && !m.completed) setUserXp((xp) => xp + m.xpReward);
          return { ...m, progress: nextProgress, completed };
        }
        return m;
      })
    );
  }, []);

  const nextLesson = useCallback(() => {
    const trackLessons = getLessonsByTrack(currentTrackId);
    const idx = trackLessons.findIndex((l) => l.id === currentLessonId);
    if (idx >= 0 && idx < trackLessons.length - 1) {
      setCurrentLessonId(trackLessons[idx + 1].id);
    }
  }, [currentTrackId, currentLessonId]);

  const prevLesson = useCallback(() => {
    const trackLessons = getLessonsByTrack(currentTrackId);
    const idx = trackLessons.findIndex((l) => l.id === currentLessonId);
    if (idx > 0) {
      setCurrentLessonId(trackLessons[idx - 1].id);
    }
  }, [currentTrackId, currentLessonId]);

  const grantAccess = useCallback((profile: UserAccessProfile) => {
    try {
      localStorage.setItem('dualdev_user_access', JSON.stringify(profile));
    } catch {}
    setUserAccess(profile);

    // Personaliza a trilha inicial com base no interesse escolhido
    const interestLower = profile.interest.toLowerCase();
    let targetTrack: TrackId | null = null;
    if (interestLower.includes('python')) targetTrack = 'python';
    else if (interestLower.includes('java') && !interestLower.includes('javascript')) targetTrack = 'java';
    else if (interestLower.includes('javascript')) targetTrack = 'javascript';
    else if (interestLower.includes('html')) targetTrack = 'html';
    else if (interestLower.includes('css')) targetTrack = 'css';

    if (targetTrack) {
      setCurrentTrackId(targetTrack);
      const trackLessons = getLessonsByTrack(targetTrack);
      if (trackLessons.length > 0) {
        setCurrentLessonId(trackLessons[0].id);
      }
    }

    setActiveTab('inicio');
  }, []);

  const revokeAccess = useCallback(() => {
    try {
      localStorage.removeItem('dualdev_user_access');
    } catch {}
    setUserAccess(null);
  }, []);

  const restoreFromBackup = useCallback((backup: DualDevAccountBackup) => {
    if (!backup) return;

    if (backup.progresso) {
      const p = backup.progresso;
      if (typeof p.xp === 'number') setUserXp(p.xp);
      if (typeof p.streak === 'number') setStreak(p.streak);
      if (Array.isArray(p.completedLessonIds)) setCompletedLessonIds(p.completedLessonIds);
      if (p.codeDrafts && typeof p.codeDrafts === 'object') setCodeDrafts(p.codeDrafts);
      if (Array.isArray(p.missions) && p.missions.length > 0) setMissions(p.missions);
      if (Array.isArray(p.achievements) && p.achievements.length > 0) setAchievements(p.achievements);
      if (p.currentTrackId) setCurrentTrackId(p.currentTrackId);
      if (p.currentLessonId) setCurrentLessonId(p.currentLessonId);

      try {
        if (typeof p.xp === 'number') localStorage.setItem('dualdev_xp', String(p.xp));
        if (typeof p.streak === 'number') localStorage.setItem('dualdev_streak', String(p.streak));
        if (Array.isArray(p.completedLessonIds)) {
          localStorage.setItem('dualdev_completed_lessons', JSON.stringify(p.completedLessonIds));
        }
        if (p.codeDrafts && typeof p.codeDrafts === 'object') {
          localStorage.setItem('dualdev_code_drafts', JSON.stringify(p.codeDrafts));
        }
        if (Array.isArray(p.missions) && p.missions.length > 0) {
          localStorage.setItem('dualdev_missions', JSON.stringify(p.missions));
        }
        if (Array.isArray(p.achievements) && p.achievements.length > 0) {
          localStorage.setItem('dualdev_achievements', JSON.stringify(p.achievements));
        }
        if (p.currentTrackId) {
          localStorage.setItem('dualdev_current_track', JSON.stringify(p.currentTrackId));
        }
        if (p.currentLessonId) {
          localStorage.setItem('dualdev_current_lesson', JSON.stringify(p.currentLessonId));
        }
      } catch {}
    }

    if (backup.userAccess) {
      try {
        localStorage.setItem('dualdev_user_access', JSON.stringify(backup.userAccess));
      } catch {}
      setUserAccess(backup.userAccess);
      setActiveTab('inicio');
    }
  }, []);

  const acceptAllCookies = useCallback(() => {
    const next: CookiePreferences = {
      essential: true,
      preferences: true,
      analytics: true,
      updatedAt: new Date().toISOString(),
    };
    salvarConsentimentoCookies(next);
    setCookiePreferences(next);
    setIsCookieModalOpen(false);
  }, []);

  const rejectOptionalCookies = useCallback(() => {
    const next: CookiePreferences = {
      essential: true,
      preferences: false,
      analytics: false,
      updatedAt: new Date().toISOString(),
    };
    salvarConsentimentoCookies(next);
    setCookiePreferences(next);
    setIsCookieModalOpen(false);
  }, []);

  const saveCustomCookies = useCallback((prefs: { preferences: boolean; analytics: boolean }) => {
    const next: CookiePreferences = {
      essential: true,
      preferences: prefs.preferences,
      analytics: prefs.analytics,
      updatedAt: new Date().toISOString(),
    };
    salvarConsentimentoCookies(next);
    setCookiePreferences(next);
    setIsCookieModalOpen(false);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.fontSize = `${fontScale}%`;
    }
    try {
      localStorage.setItem('dualdev_font_scale', String(fontScale));
    } catch {}
  }, [fontScale]);

  const increaseFontScale = useCallback(() => {
    setFontScale((prev) => Math.min(130, prev + 10));
  }, []);

  const decreaseFontScale = useCallback(() => {
    setFontScale((prev) => Math.max(80, prev - 10));
  }, []);

  const resetFontScale = useCallback(() => {
    setFontScale(100);
  }, []);

  return (
    <DualDevContext.Provider
      value={{
        theme,
        toggleTheme,
        activeTab,
        setActiveTab,
        teamInfo,
        setTeamInfo,
        currentTrackId,
        setCurrentTrackId,
        currentLessonId,
        setCurrentLessonId,
        currentLesson,
        userXp,
        userLevel,
        streak,
        completedLessonIds,
        codeDrafts,
        saveDraft,
        resetDraft,
        completeLesson,
        missions,
        achievements,
        recordCodeExecution,
        nextLesson,
        prevLesson,
        resetAllProgress,
        trackProgress,
        levelProgress,
        userAccess,
        grantAccess,
        revokeAccess,
        restoreFromBackup,
        cookiePreferences,
        isPrivacyOpen,
        setIsPrivacyOpen,
        isCookieModalOpen,
        setIsCookieModalOpen,
        acceptAllCookies,
        rejectOptionalCookies,
        saveCustomCookies,
        fontScale,
        increaseFontScale,
        decreaseFontScale,
        resetFontScale,
      }}
    >
      {children}
    </DualDevContext.Provider>
  );
};

export const useDualDev = () => {
  const context = useContext(DualDevContext);
  if (!context) {
    throw new Error('useDualDev deve ser utilizado dentro de um DualDevProvider');
  }
  return context;
};
