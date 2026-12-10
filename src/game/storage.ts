import { LevelId, LevelProgress } from '../types/game';

const STORAGE_KEY = 'minecraft_backrooms_progress_v1';

const DEFAULT_PROGRESS: LevelProgress = {
  unlockedLevels: [1],
  completedLevels: [],
  bestTimes: {},
  soundEnabled: true,
  squadEnabled: true,
  botCount: 4,
};

export function clampBotCount(val: number): number {
  return Math.max(4, Math.min(10, Math.round(val)));
}

export function loadProgress(): LevelProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<LevelProgress>;
    const unlocked = Array.isArray(parsed.unlockedLevels)
      ? Array.from(
          new Set<LevelId>([
            1 as LevelId,
            ...parsed.unlockedLevels.filter(
              (id): id is LevelId => id === 1 || id === 2 || id === 3,
            ),
          ]),
        )
      : ([1] as LevelId[]);
    const completed = Array.isArray(parsed.completedLevels)
      ? parsed.completedLevels.filter(
          (id): id is LevelId => id === 1 || id === 2 || id === 3,
        )
      : [];
    return {
      unlockedLevels: unlocked,
      completedLevels: completed,
      bestTimes: parsed.bestTimes ?? {},
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      squadEnabled: typeof parsed.squadEnabled === 'boolean' ? parsed.squadEnabled : true,
      botCount: typeof parsed.botCount === 'number' ? clampBotCount(parsed.botCount) : 4,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: LevelProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function completeLevelInStorage(
  current: LevelProgress,
  levelId: LevelId,
  elapsedSeconds: number,
): LevelProgress {
  const completedSet = new Set<LevelId>(current.completedLevels);
  completedSet.add(levelId);

  const unlockedSet = new Set<LevelId>(current.unlockedLevels);
  if (levelId === 1) unlockedSet.add(2);
  if (levelId === 2) unlockedSet.add(3);

  const prevBest = current.bestTimes[levelId];
  const nextBest =
    prevBest === undefined ? elapsedSeconds : Math.min(prevBest, elapsedSeconds);

  const updated: LevelProgress = {
    ...current,
    unlockedLevels: Array.from(unlockedSet).sort((a, b) => a - b),
    completedLevels: Array.from(completedSet).sort((a, b) => a - b),
    bestTimes: {
      ...current.bestTimes,
      [levelId]: Math.round(nextBest),
    },
  };
  saveProgress(updated);
  return updated;
}
