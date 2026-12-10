import { ArrowLeft, CheckCircle2, Lock, Minus, Play, Plus, Users } from 'lucide-react';
import { LEVEL_LIST } from '../data/levels';
import { LevelId, LevelProgress } from '../types/game';

interface LevelSelectProps {
  progress: LevelProgress;
  onSelectLevel: (levelId: LevelId) => void;
  onToggleSquad: () => void;
  onChangeBotCount: (count: number) => void;
  onBack: () => void;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function LevelSelect({
  progress,
  onSelectLevel,
  onToggleSquad,
  onChangeBotCount,
  onBack,
}: LevelSelectProps) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-[#08080b]/92 overflow-y-auto p-6 md:p-10">
      <div className="max-w-6xl w-full mx-auto flex flex-col flex-1">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-800/80">
          <div>
            <p className="text-xs font-mono-tabular uppercase tracking-[0.2em] text-amber-300/80">
              Backrooms Expedition Log
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-zinc-50 mt-1">
              Select Level
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Compact Squad Controls */}
            <div className="flex items-center gap-2.5 px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg">
              <Users className="w-4 h-4 text-amber-300 shrink-0" />
              <button
                type="button"
                onClick={onToggleSquad}
                className={`text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  progress.squadEnabled ? 'text-emerald-300' : 'text-zinc-400'
                }`}
              >
                {progress.squadEnabled ? `Squad: ${progress.botCount} Bots` : 'Solo Mode'}
              </button>
              {progress.squadEnabled && (
                <div className="flex items-center gap-1 pl-2 border-l border-zinc-800">
                  <button
                    type="button"
                    onClick={() => onChangeBotCount(Math.max(4, progress.botCount - 1))}
                    disabled={progress.botCount <= 4}
                    aria-label="Decrease bot friends"
                    className="w-6 h-6 inline-flex items-center justify-center rounded bg-zinc-900 border border-zinc-700 text-zinc-200 hover:border-amber-300 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeBotCount(Math.min(10, progress.botCount + 1))}
                    disabled={progress.botCount >= 10}
                    aria-label="Increase bot friends"
                    className="w-6 h-6 inline-flex items-center justify-center rounded bg-zinc-900 border border-zinc-700 text-zinc-200 hover:border-amber-300 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>

        {/* Level Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-8">
          {LEVEL_LIST.map((level) => {
            const unlocked = progress.unlockedLevels.includes(level.id);
            const completed = progress.completedLevels.includes(level.id);
            const bestTime = progress.bestTimes[level.id];

            return (
              <div
                key={level.id}
                className={`flex flex-col rounded-xl border overflow-hidden transition-colors ${
                  unlocked
                    ? 'bg-zinc-950 border-zinc-800 hover:border-amber-300/50'
                    : 'bg-zinc-950/70 border-zinc-800/60 opacity-80'
                }`}
              >
                {/* Thumbnail 4:3 */}
                <div className="relative aspect-[4/3] w-full bg-zinc-900 overflow-hidden">
                  <img
                    src={level.thumbnail}
                    alt={`${level.name} preview`}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${
                      unlocked ? '' : 'grayscale brightness-40'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/25 to-transparent" />
                  {!unlocked && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55">
                      <Lock className="w-9 h-9 text-zinc-300 mb-2" />
                      <span className="text-xs font-mono-tabular uppercase tracking-widest text-zinc-300">
                        Locked
                      </span>
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="flex flex-col flex-1 p-5">
                  <div className="flex items-center gap-2 text-xs font-mono-tabular text-zinc-400">
                    <span className="text-amber-300 font-semibold">{level.numberLabel}</span>
                    <span aria-hidden="true">·</span>
                    {completed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Completed
                      </span>
                    ) : unlocked ? (
                      <span className="text-zinc-300">Unlocked</span>
                    ) : (
                      <span className="text-red-400">Locked</span>
                    )}
                    {bestTime !== undefined && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Best {formatTime(bestTime)}</span>
                      </>
                    )}
                  </div>

                  <h3 className="font-display text-xl font-bold text-zinc-50 mt-2">
                    {level.name}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">{level.subtitle}</p>

                  <p className="text-sm text-zinc-300 leading-relaxed mt-3 flex-1">
                    {level.missionDescription}
                  </p>

                  <div className="mt-5 pt-4 border-t border-zinc-800/80">
                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectLevel(level.id)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold uppercase tracking-wider text-zinc-950 bg-amber-300 hover:bg-amber-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Enter {level.numberLabel}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 bg-zinc-900 border border-zinc-800 rounded-lg cursor-not-allowed whitespace-nowrap"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Complete Level {level.id - 1} to Unlock</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
