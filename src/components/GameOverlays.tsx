import { Home, Play, RotateCcw, Skull, Trophy } from 'lucide-react';
import { LevelConfig } from '../types/game';

interface JumpscareOverlayProps {
  reason: string;
}

export function JumpscareOverlay({ reason }: JumpscareOverlayProps) {
  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-red-950/45 pointer-events-none overflow-hidden">
      <div className="absolute inset-0 scanline-overlay" />
      <div className="animate-jumpscare flex flex-col items-center justify-center">
        {/* Stylized Blocky Entity Face Flash */}
        <svg
          viewBox="0 0 120 120"
          className="w-64 h-64 sm:w-80 sm:h-80 drop-shadow-[0_0_40px_rgba(239,68,68,0.95)]"
          aria-hidden="true"
        >
          <rect x="10" y="10" width="100" height="100" fill="#09070a" stroke="#ef4444" strokeWidth="4" />
          {/* Left & Right Glowing Eyes */}
          <rect x="22" y="34" width="24" height="18" fill="#dc2626" />
          <rect x="30" y="39" width="9" height="9" fill="#ffffff" />
          <rect x="74" y="34" width="24" height="18" fill="#dc2626" />
          <rect x="81" y="39" width="9" height="9" fill="#ffffff" />
          {/* Jagged Screaming Mouth */}
          <rect x="24" y="68" width="72" height="28" fill="#7f1d1d" />
          <rect x="28" y="68" width="8" height="10" fill="#f4f4f5" />
          <rect x="44" y="68" width="8" height="12" fill="#f4f4f5" />
          <rect x="60" y="68" width="8" height="10" fill="#f4f4f5" />
          <rect x="76" y="68" width="8" height="12" fill="#f4f4f5" />
          <rect x="36" y="84" width="8" height="12" fill="#f4f4f5" />
          <rect x="52" y="84" width="8" height="12" fill="#f4f4f5" />
          <rect x="68" y="84" width="8" height="12" fill="#f4f4f5" />
        </svg>
        <p className="mt-4 font-display text-2xl sm:text-4xl font-bold uppercase tracking-widest text-red-400 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
          {reason}
        </p>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  reason: string;
  levelName: string;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function GameOverModal({
  reason,
  levelName,
  onRestart,
  onMainMenu,
}: GameOverModalProps) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-black/90">
      <div className="w-full max-w-md bg-zinc-950 border border-red-900/70 rounded-xl p-8 text-center">
        <div className="mx-auto w-14 h-14 rounded-full bg-red-950/80 border border-red-700/60 flex items-center justify-center mb-4">
          <Skull className="w-7 h-7 text-red-400" />
        </div>
        <p className="text-xs font-mono-tabular uppercase tracking-[0.22em] text-red-400">
          {levelName}
        </p>
        <h2 className="font-display text-4xl font-bold text-zinc-50 mt-2 tracking-wide">
          GAME OVER
        </h2>
        <p className="text-sm text-zinc-300 mt-3">{reason}</p>

        <div className="mt-7 flex flex-col gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold uppercase tracking-wider text-zinc-950 bg-red-400 hover:bg-red-300 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Level</span>
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-lg transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  level: LevelConfig;
  elapsedSeconds: number;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
  onMainMenu: () => void;
}

export function VictoryModal({
  level,
  elapsedSeconds,
  hasNextLevel,
  onNextLevel,
  onReplay,
  onMainMenu,
}: VictoryModalProps) {
  const mins = Math.floor(elapsedSeconds / 60);
  const secs = Math.floor(elapsedSeconds % 60);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-black/88">
      <div className="w-full max-w-md bg-zinc-950 border border-emerald-700/60 rounded-xl p-8 text-center">
        <div className="mx-auto w-14 h-14 rounded-full bg-emerald-950/80 border border-emerald-600/60 flex items-center justify-center mb-4">
          <Trophy className="w-7 h-7 text-emerald-400" />
        </div>
        <p className="text-xs font-mono-tabular uppercase tracking-[0.2em] text-emerald-400">
          {level.numberLabel} · {mins}:{String(secs).padStart(2, '0')}
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-zinc-50 mt-2">
          {level.completionTitle}
        </h2>
        <p className="text-sm text-zinc-300 mt-3">{level.unlockMessage}</p>

        <div className="mt-7 flex flex-col gap-3">
          {hasNextLevel && (
            <button
              type="button"
              onClick={onNextLevel}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold uppercase tracking-wider text-zinc-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Level {level.id + 1}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onReplay}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-zinc-100 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Replay Level</span>
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-zinc-300 bg-zinc-900/60 hover:bg-zinc-800 border border-zinc-800 rounded-lg transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps {
  levelName: string;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function PauseModal({
  levelName,
  onResume,
  onRestart,
  onMainMenu,
}: PauseModalProps) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-black/82">
      <div className="w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-xl p-7 text-center">
        <p className="text-xs font-mono-tabular uppercase tracking-[0.2em] text-amber-300">
          {levelName}
        </p>
        <h2 className="font-display text-3xl font-bold text-zinc-50 mt-1">
          Paused
        </h2>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold uppercase tracking-wider text-zinc-950 bg-amber-300 hover:bg-amber-200 rounded-lg transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Level</span>
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-zinc-300 bg-zinc-900/60 hover:bg-zinc-800 border border-zinc-800 rounded-lg transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
