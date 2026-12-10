import { Compass, HelpCircle, Minus, Play, Plus, Users, Volume2, VolumeX } from 'lucide-react';
import { LevelId } from '../types/game';

interface MainMenuProps {
  highestUnlocked: LevelId;
  soundEnabled: boolean;
  squadEnabled: boolean;
  botCount: number;
  onPlay: () => void;
  onOpenLevels: () => void;
  onOpenHowToPlay: () => void;
  onToggleSound: () => void;
  onToggleSquad: () => void;
  onChangeBotCount: (count: number) => void;
}

export function MainMenu({
  highestUnlocked,
  soundEnabled,
  squadEnabled,
  botCount,
  onPlay,
  onOpenLevels,
  onOpenHowToPlay,
  onToggleSound,
  onToggleSquad,
  onChangeBotCount,
}: MainMenuProps) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col justify-between p-6 md:p-12 pointer-events-none">
      {/* Subtle left-side scrim so typography stays crisp while keeping 3D squad visible */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/84 via-black/42 to-black/18 pointer-events-none" />

      {/* Top Row: Sound toggle */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="text-xs font-mono-tabular tracking-widest text-amber-200/75 uppercase">
          Survival Horror Adventure · 3D Co-op Squad
        </span>
        <button
          type="button"
          onClick={onToggleSound}
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold tracking-wide text-zinc-100 bg-zinc-950/90 border border-zinc-700/80 rounded-lg hover:border-amber-400/70 hover:text-amber-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-zinc-400" />}
          <span>Sound: {soundEnabled ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      {/* Left-Aligned Title & Menu Stack */}
      <div className="relative z-10 max-w-xl my-auto">
        <p className="text-xs font-mono-tabular tracking-[0.22em] text-red-400 uppercase mb-3">
          Layer 0 · No-Clipped Dimension
        </p>
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-zinc-50 leading-[1.03] [text-wrap:balance] drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
          MINECRAFT BACKROOMS
          <span className="block text-amber-300 mt-1 text-2xl sm:text-3xl md:text-4xl">
            ESCAPE THE ENTITY
          </span>
        </h1>
        <p className="mt-4 text-sm sm:text-base text-zinc-300 max-w-md leading-relaxed">
          Explore damp yellow hallways and pitch-dark chambers solo or with 4–10 bot friends who help locate relics, guide you to the exit, and survive the Entity.
        </p>

        {/* Squad / Multiplayer Bot Friends Selector (4–10) */}
        <div className="mt-6 p-3.5 bg-zinc-950/90 border border-zinc-800/90 rounded-lg max-w-md pointer-events-auto">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-amber-300 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-zinc-100">
                  Multiplayer Bot Friends
                </div>
                <div className="text-[11px] text-zinc-400">
                  {squadEnabled
                    ? `${botCount} AI friends will help complete the mission`
                    : 'Solo survival mode (no bot friends)'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleSquad}
              className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                squadEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 hover:bg-emerald-500/30'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-zinc-200'
              }`}
            >
              {squadEnabled ? 'Squad ON' : 'Solo'}
            </button>
          </div>

          {squadEnabled && (
            <div className="mt-3 pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-3">
              <span className="text-xs font-mono-tabular text-zinc-300">
                Friends Count (4–10)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeBotCount(Math.max(4, botCount - 1))}
                  disabled={botCount <= 4}
                  aria-label="Decrease bot friends"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md bg-zinc-900 border border-zinc-700 text-zinc-200 hover:border-amber-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center font-mono-tabular text-sm font-bold text-amber-300">
                  {botCount}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeBotCount(Math.min(10, botCount + 1))}
                  disabled={botCount >= 10}
                  aria-label="Increase bot friends"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md bg-zinc-900 border border-zinc-700 text-zinc-200 hover:border-amber-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-col sm:flex-row sm:flex-wrap gap-3 max-w-md pointer-events-auto">
          <button
            type="button"
            onClick={onPlay}
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-bold tracking-wider uppercase text-zinc-950 bg-amber-300 hover:bg-amber-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_0_28px_rgba(252,211,77,0.28)]"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>
              Play Level {highestUnlocked}
              {squadEnabled ? ` (${botCount} Bots)` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold tracking-wide text-zinc-100 bg-zinc-950/90 hover:bg-zinc-900 border border-zinc-700/80 hover:border-zinc-500 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Compass className="w-4 h-4 text-amber-300" />
            <span>Level Selection</span>
          </button>

          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold tracking-wide text-zinc-200 bg-zinc-950/90 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-600 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <HelpCircle className="w-4 h-4 text-zinc-400" />
            <span>How to Play</span>
          </button>
        </div>
      </div>

      {/* Bottom Controls Hint */}
      <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 font-mono-tabular">
        <span>WASD Move</span>
        <span aria-hidden="true">·</span>
        <span>Mouse Look</span>
        <span aria-hidden="true">·</span>
        <span>Shift Run</span>
        <span aria-hidden="true">·</span>
        <span>Space Jump</span>
        <span aria-hidden="true">·</span>
        <span>E Interact</span>
      </div>
    </div>
  );
}
