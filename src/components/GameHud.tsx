import React, { useEffect, useRef, useState } from 'react';
import { Backpack, Gamepad2, Pause, Radar, Users, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { EquippedSlot, HudState, MobileInputState } from '../types/game';

interface GameHudProps {
  hud: HudState;
  soundEnabled: boolean;
  showTouchControls: boolean;
  onToggleSound: () => void;
  onToggleTouchControls: () => void;
  onPause: () => void;
  onInteract: () => void;
  onHealFriend: () => void;
  onEquipSlot: (slot: EquippedSlot) => void;
  onUseBackpackItem: (slot?: EquippedSlot) => void;
  onToggleRadar: () => void;
  onJump: () => void;
  onMobileInput: (partial: Partial<MobileInputState>) => void;
  onTouchLook: (dx: number, dy: number) => void;
}

function BandageIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="3"
        y="7"
        width="18"
        height="10"
        rx="2"
        fill="#f4f4f5"
        stroke="#a1a1aa"
        strokeWidth="1.5"
      />
      <rect x="10.75" y="9" width="2.5" height="6" fill="#dc2626" />
      <rect x="9" y="10.75" width="6" height="2.5" fill="#dc2626" />
    </svg>
  );
}

function BatIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M5 19L10.5 13.5M10.5 13.5L17.5 4.5L19.5 6.5L10.5 13.5Z"
        stroke="#d97706"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M4.5 19.5L7 17" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function GunIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M3 8H19V12H11L9 18H5L6.5 12H3V8Z"
        fill="#94a3b8"
        stroke="#e2e8f0"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <rect x="16" y="6.5" width="2.5" height="2" fill="#38bdf8" />
    </svg>
  );
}

function formatClock(secs: number): string {
  const whole = Math.floor(secs);
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function GameHud({
  hud,
  soundEnabled,
  showTouchControls,
  onToggleSound,
  onToggleTouchControls,
  onPause,
  onInteract,
  onHealFriend,
  onEquipSlot,
  onUseBackpackItem,
  onToggleRadar,
  onJump,
  onMobileInput,
  onTouchLook,
}: GameHudProps) {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [backpackOpen, setBackpackOpen] = useState(false);
  const joyPointerId = useRef<number | null>(null);
  const joyCenter = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const lookPointerId = useRef<number | null>(null);
  const lastLookPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyB') {
        setBackpackOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    joyCenter.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    joyPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    updateJoy(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMobileInput({ moveX: 0, moveY: 0 });
  };

  const updateJoy = (clientX: number, clientY: number) => {
    const maxRadius = 42;
    const dx = clientX - joyCenter.current.x;
    const dy = clientY - joyCenter.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const ox = Math.cos(angle) * clamped;
    const oy = Math.sin(angle) * clamped;
    setKnobOffset({ x: ox, y: oy });
    onMobileInput({
      moveX: ox / maxRadius,
      moveY: -oy / maxRadius,
    });
  };

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    lookPointerId.current = e.pointerId;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lastLookPos.current.x;
    const dy = e.clientY - lastLookPos.current.y;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
    onTouchLook(dx, dy);
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  };

  const dangerOpacity = Math.min(0.68, hud.dangerLevel * 0.72);
  const aliveCount = hud.squadBots.filter((b) => b.alive).length;

  return (
    <div className="absolute inset-0 z-10 pointer-events-none select-none overflow-hidden">
      {/* Danger Proximity Blood Vignette */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-150"
        style={{
          opacity: dangerOpacity,
          background:
            'radial-gradient(circle at center, transparent 42%, rgba(165, 10, 20, 0.78) 100%)',
        }}
      />

      {/* Touch camera drag zone on right half when touch controls are visible */}
      {showTouchControls && (
        <div
          className="absolute top-16 right-0 bottom-36 left-1/2 pointer-events-auto"
          onPointerDown={handleLookDown}
          onPointerMove={handleLookMove}
          onPointerUp={handleLookUp}
          onPointerCancel={handleLookUp}
        />
      )}

      {/* Top Bar: Mission Counter + Squad (Left) & Utility + Feed (Right) */}
      <div className="relative z-10 flex items-start justify-between p-4 sm:p-5 gap-4">
        {/* Left Column: Mission Counter + Compact Squad Roster */}
        <div className="flex flex-col gap-2 max-w-[260px]">
          <div className="bg-zinc-950/90 border border-zinc-800/90 rounded-lg px-4 py-3 min-w-[215px]">
            <div className="flex items-center justify-between gap-4 text-[11px] font-mono-tabular text-zinc-400">
              <span>LEVEL {String(hud.levelId).padStart(2, '0')}</span>
              <span>{formatClock(hud.elapsedSeconds)}</span>
            </div>
            <div className="mt-1 font-mono-tabular text-base sm:text-lg font-bold tracking-wide text-amber-300">
              {hud.collectibleLabel}: {hud.collected}/{hud.total}
            </div>
            {hud.exitUnlocked && (
              <div className="mt-1 text-xs font-semibold text-emerald-400">
                {hud.levelId === 2 ? 'FIND THE RED SLIDE' : 'EXIT UNLOCKED'}
              </div>
            )}
            {/* Stamina Bar */}
            <div className="mt-2.5 flex items-center gap-2">
              <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-zinc-400">
                Stamina
              </span>
              <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    hud.stamina < 0.25 ? 'bg-red-500' : 'bg-amber-300'
                  }`}
                  style={{ width: `${Math.round(hud.stamina * 100)}%` }}
                />
              </div>
            </div>

            {/* Active Energy Speed Boost Timer */}
            {hud.backpack.speedBoostTimer > 0 && (
              <div className="mt-2 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular uppercase tracking-wider text-cyan-300">
                  <Zap className="w-3 h-3" />
                  Boost
                </span>
                <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-cyan-400 transition-all duration-75"
                    style={{ width: `${Math.round((hud.backpack.speedBoostTimer / 8) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono-tabular text-cyan-300">
                  {hud.backpack.speedBoostTimer.toFixed(1)}s
                </span>
              </div>
            )}

            {/* Entity Stunned Alert */}
            {hud.entityStunned && (
              <div className="mt-2 px-2 py-1 rounded bg-sky-950/80 border border-sky-400/60 text-[10px] font-mono-tabular font-bold text-sky-200 text-center">
                MONSTER STUNNED — RUN!
              </div>
            )}

            {/* Giant Spider Eye Snare / Trap Status */}
            {hud.snareTimer > 0 && (
              <div className="mt-2 px-2 py-1.5 rounded bg-red-950/90 border border-red-500 text-[10px] font-mono-tabular font-bold text-red-200">
                <div className="flex items-center justify-between">
                  <span>SNARED BY SPIDER LEGS</span>
                  <span>{hud.snareTimer.toFixed(1)}s</span>
                </div>
                <div className="mt-1 h-1 bg-zinc-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-red-400"
                    style={{ width: `${Math.min(100, Math.round((hud.snareTimer / 2.6) * 100))}%` }}
                  />
                </div>
              </div>
            )}

            {/* Inventory: Bandages & Automatic Baseball Defense */}
            <div className="mt-2.5 pt-2 border-t border-zinc-800/80 space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-mono-tabular text-zinc-300">
                  <BandageIcon className="w-5 h-5 shrink-0" />
                  <span>Bandages</span>
                </span>
                <span
                  className={`font-mono-tabular text-xs font-bold px-2 py-0.5 rounded border ${
                    hud.bandages > 0
                      ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                  }`}
                >
                  x {hud.bandages}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-mono-tabular text-zinc-300">
                  <BatIcon className="w-4 h-4 shrink-0" />
                  <span>Auto Bat</span>
                </span>
                <span
                  className={`font-mono-tabular text-[11px] font-bold px-2 py-0.5 rounded border ${
                    !hud.backpack.baseballStick
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-500'
                      : hud.backpack.stickCooldown > 0
                        ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
                        : 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                  }`}
                >
                  {!hud.backpack.baseballStick
                    ? 'NONE'
                    : hud.backpack.stickCooldown > 0
                      ? `${hud.backpack.stickCooldown.toFixed(1)}s`
                      : 'READY'}
                </span>
              </div>
            </div>
          </div>

          {/* Squad Status List (when bot friends are active) */}
          {hud.squadBots.length > 0 && (
            <div className="bg-zinc-950/88 border border-zinc-800/80 rounded-lg px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-zinc-300 pb-1.5 border-b border-zinc-800/80">
                <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-100">
                  <Users className="w-3.5 h-3.5 text-amber-300" />
                  Squad Friends
                </span>
                <span className="text-emerald-400">
                  {aliveCount}/{hud.squadBots.length} Alive
                </span>
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1">
                {hud.squadBots.map((bot) => (
                  <div
                    key={bot.id}
                    className={`flex items-center justify-between text-[11px] font-mono-tabular ${
                      !bot.alive
                        ? 'text-zinc-500 line-through'
                        : bot.injured
                          ? 'text-red-300'
                          : 'text-zinc-200'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{
                          backgroundColor: !bot.alive
                            ? '#52525b'
                            : bot.injured
                              ? '#ef4444'
                              : bot.colorHex,
                        }}
                      />
                      <span className="truncate">{bot.name}</span>
                    </span>
                    <span
                      className={`text-[10px] ml-1 ${
                        bot.injured
                          ? 'text-red-400 font-bold'
                          : bot.bandaged
                            ? 'text-emerald-400'
                            : 'text-zinc-400'
                      }`}
                    >
                      {!bot.alive
                        ? 'DOWN'
                        : bot.injured
                          ? 'INJURED'
                          : bot.status === 'fleeing'
                            ? 'RUN'
                            : bot.status === 'at-exit'
                              ? 'EXIT'
                              : bot.bandaged
                                ? 'HEALED'
                                : bot.collectedByBot > 0
                                  ? `+${bot.collectedByBot}`
                                  : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Utility Buttons + Mini Radar Map + Live Squad Feed */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={onToggleRadar}
              title="Toggle Monster Radar (R)"
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                hud.radar.open
                  ? 'bg-emerald-400 text-zinc-950 border-emerald-200'
                  : hud.radar.cooldown > 0
                    ? 'bg-zinc-950/90 text-amber-300 border-amber-500/50 hover:border-amber-400'
                    : 'bg-zinc-950/90 text-emerald-300 border-zinc-800 hover:border-emerald-500/60'
              }`}
            >
              <Radar className="w-4 h-4" />
              <span>Radar</span>
              <span className="font-mono-tabular text-[11px] opacity-85">
                {hud.radar.open
                  ? 'ON'
                  : hud.radar.cooldown > 0
                    ? `${hud.radar.cooldown.toFixed(1)}s`
                    : '[R]'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setBackpackOpen((v) => !v)}
              title="Open Player Backpack (B)"
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                backpackOpen
                  ? 'bg-amber-300 text-zinc-950 border-amber-200'
                  : 'bg-zinc-950/90 text-zinc-100 border-zinc-800 hover:border-zinc-600'
              }`}
            >
              <Backpack className="w-4 h-4" />
              <span className="hidden sm:inline">Backpack</span>
              <span className="font-mono-tabular text-[11px] opacity-80">
                {(hud.backpack.baseballStick ? 1 : 0) +
                  (hud.backpack.hasGun ? 1 : 0) +
                  hud.backpack.bandages +
                  hud.backpack.energyBoosters}
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleTouchControls}
              title="Toggle Mobile Controls"
              className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
                showTouchControls
                  ? 'bg-amber-300 text-zinc-950 border-amber-200'
                  : 'bg-zinc-950/90 text-zinc-300 border-zinc-800 hover:border-zinc-600'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? 'Mute Sound' : 'Unmute Sound'}
              className="p-2.5 bg-zinc-950/90 text-zinc-200 border border-zinc-800 hover:border-zinc-600 rounded-lg transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-300" /> : <VolumeX className="w-4 h-4 text-zinc-400" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-zinc-950/90 text-zinc-100 border border-zinc-800 hover:border-zinc-600 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          </div>

          {/* Mini Monster Radar Panel */}
          {hud.radar.open && (
            <div className="pointer-events-auto w-56 bg-zinc-950/95 border border-emerald-500/50 rounded-xl p-3 shadow-2xl">
              <div className="flex items-center justify-between text-[11px] font-mono-tabular mb-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300 uppercase tracking-wider">
                  <Radar className="w-3.5 h-3.5" />
                  Monster Radar
                </span>
                <button
                  type="button"
                  onClick={onToggleRadar}
                  className="text-zinc-400 hover:text-zinc-100 cursor-pointer"
                  aria-label="Close Radar"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex justify-center">
                <svg
                  viewBox="0 0 156 156"
                  className="w-36 h-36 rounded-full bg-zinc-900 border border-emerald-500/40"
                  role="img"
                  aria-label="Monster Radar Display"
                >
                  {/* Concentric range rings */}
                  <circle cx="78" cy="78" r="64" fill="none" stroke="#10b981" strokeOpacity="0.22" strokeWidth="1" />
                  <circle cx="78" cy="78" r="42" fill="none" stroke="#10b981" strokeOpacity="0.22" strokeWidth="1" />
                  <circle cx="78" cy="78" r="20" fill="none" stroke="#10b981" strokeOpacity="0.28" strokeWidth="1" />
                  {/* Crosshair axes */}
                  <line x1="78" y1="8" x2="78" y2="148" stroke="#10b981" strokeOpacity="0.18" strokeWidth="1" />
                  <line x1="8" y1="78" x2="148" y2="78" stroke="#10b981" strokeOpacity="0.18" strokeWidth="1" />
                  {/* Directional markers */}
                  <text x="78" y="16" textAnchor="middle" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
                    FWD
                  </text>
                  <text x="78" y="148" textAnchor="middle" fill="#6ee7b7" fontSize="7" fontFamily="monospace">
                    BACK
                  </text>
                  <text x="12" y="81" textAnchor="start" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
                    L
                  </text>
                  <text x="144" y="81" textAnchor="end" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
                    R
                  </text>

                  {/* Player marker at center (green directional triangle) */}
                  <polygon points="78,70 72,84 84,84" fill="#22c55e" stroke="#ecfdf5" strokeWidth="1" />

                  {/* Monster marker (red dot, blinks when approaching) */}
                  <g
                    transform={`translate(${78 + hud.radar.monsterRelX * 60}, ${
                      78 + hud.radar.monsterRelZ * 60
                    })`}
                  >
                    {hud.radar.approaching && (
                      <circle r="10" fill="#ef4444" fillOpacity="0.35" className="animate-ping" />
                    )}
                    <circle
                      r="5.5"
                      fill="#ef4444"
                      stroke="#fecaca"
                      strokeWidth="1.2"
                      className={hud.radar.approaching ? 'animate-pulse' : ''}
                    />
                  </g>
                </svg>
              </div>

              <div className="mt-2 space-y-1 text-[11px] font-mono-tabular">
                <div className="flex items-center justify-between text-zinc-200">
                  <span className="text-zinc-400">Signal:</span>
                  <span className="font-bold text-red-300">
                    {hud.radar.directionLabel} · ~{hud.radar.approxDistance}m
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-400 text-[10px]">
                  <span>{hud.radar.wallBlocked ? 'Wall interference' : 'Clear line'}</span>
                  <span>
                    {hud.radar.cooldown > 0
                      ? `Scan CD: ${hud.radar.cooldown.toFixed(1)}s`
                      : 'Scan Ready'}
                  </span>
                </div>
                {hud.radar.nearbyWarning && (
                  <div className="mt-1 px-2 py-1 rounded bg-red-950/90 border border-red-500 text-[10px] font-bold text-red-200 text-center">
                    WARNING! MONSTER NEARBY!
                  </div>
                )}
              </div>
            </div>
          )}

          {hud.squadFeed.length > 0 && (
            <div className="hidden sm:flex flex-col items-end gap-1 max-w-xs">
              {hud.squadFeed.map((item) => (
                <div
                  key={item.id}
                  className={`px-3 py-1.5 rounded-md bg-zinc-950/88 border text-xs font-medium ${
                    item.tone === 'collect'
                      ? 'border-amber-400/50 text-amber-200'
                      : item.tone === 'exit'
                        ? 'border-emerald-500/60 text-emerald-300'
                        : item.tone === 'heal'
                          ? 'border-emerald-400/70 text-emerald-200'
                          : item.tone === 'danger'
                            ? 'border-red-500/60 text-red-300'
                            : 'border-zinc-800 text-zinc-300'
                  }`}
                >
                  {item.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Spider Eye Pre-Attack Telegraph or Nearby Radar Alert */}
      {(hud.spiderWarning || (hud.radar.open && hud.radar.nearbyWarning)) && !hud.bannerMessage && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 px-5 py-2 bg-red-950/95 border border-red-500 rounded-lg shadow-lg text-center">
          <p className="font-display text-sm sm:text-base font-bold tracking-wider text-red-200 uppercase">
            {hud.spiderWarning ? 'WARNING! SPIDER LEG ATTACK INCOMING!' : 'WARNING! MONSTER NEARBY!'}
          </p>
        </div>
      )}

      {/* Dynamic Notification Banner */}
      {hud.bannerMessage && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 bg-zinc-950/95 border border-amber-300/60 rounded-lg shadow-lg max-w-[90vw] text-center">
          <p className="font-display text-sm sm:text-base font-bold tracking-wider text-amber-300 uppercase">
            {hud.bannerMessage}
          </p>
        </div>
      )}

      {/* Center Subtle Crosshair */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
        <div className="w-1.5 h-1.5 rounded-full bg-white/55" />
      </div>

      {/* Active Healing Progress Bar */}
      {hud.healingTargetName && (
        <div className="absolute bottom-28 sm:bottom-24 left-1/2 -translate-x-1/2 z-20 w-72 sm:w-80 bg-zinc-950/95 border border-emerald-400/70 rounded-lg px-4 py-3 shadow-lg">
          <div className="flex items-center justify-between text-xs font-mono-tabular text-emerald-200 mb-1.5">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <BandageIcon className="w-4 h-4" />
              <span>Wrapping bandage on {hud.healingTargetName}...</span>
            </span>
            <span className="font-bold">{Math.round(hud.healingProgress * 100)}%</span>
          </div>
          <div className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-75"
              style={{ width: `${Math.round(hud.healingProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* HELP / USE BANDAGE Button & Interact Prompt */}
      {(hud.healPrompt || hud.interactPrompt) && !hud.healingTargetName && (
        <div className="absolute bottom-24 sm:bottom-16 left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex flex-col items-center gap-2">
          {hud.healPrompt && (
            <button
              type="button"
              onClick={onHealFriend}
              disabled={!hud.healPrompt.hasBandage}
              className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-lg border font-mono-tabular text-xs sm:text-sm font-bold tracking-wide transition-colors whitespace-nowrap ${
                hud.healPrompt.hasBandage
                  ? 'bg-emerald-950/95 border-emerald-400 text-emerald-100 hover:bg-emerald-400 hover:text-zinc-950 cursor-pointer'
                  : 'bg-zinc-950/95 border-red-500/70 text-red-300 opacity-90 cursor-not-allowed'
              }`}
            >
              <BandageIcon className="w-5 h-5 shrink-0" />
              <span>
                {hud.healPrompt.hasBandage
                  ? `HELP / USE BANDAGE · Heal ${hud.healPrompt.friendName} [H]`
                  : `NO BANDAGES · Need 1 Bandage to heal ${hud.healPrompt.friendName}`}
              </span>
            </button>
          )}
          {hud.interactPrompt && (
            <button
              type="button"
              onClick={onInteract}
              className="px-5 py-2.5 bg-zinc-950/95 border border-amber-300/80 text-amber-200 font-mono-tabular text-xs sm:text-sm font-bold tracking-wide rounded-lg hover:bg-amber-300 hover:text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              {hud.interactPrompt}
            </button>
          )}
        </div>
      )}

      {/* Desktop Controls Hint */}
      {!showTouchControls && !hud.interactPrompt && !hud.healPrompt && !hud.healingTargetName && (
        <div className="hidden sm:flex absolute bottom-4 left-1/2 -translate-x-1/2 items-center gap-2.5 px-4 py-1.5 bg-zinc-950/85 border border-zinc-800/80 rounded-lg text-[11px] font-mono-tabular text-zinc-400 whitespace-nowrap">
          <span>{hud.isPointerLocked ? 'ESC Unlock' : 'Click to Look'}</span>
          <span aria-hidden="true">·</span>
          <span>WASD Move</span>
          <span aria-hidden="true">·</span>
          <span>Shift Run</span>
          <span aria-hidden="true">·</span>
          <span>E Open/Loot</span>
          <span aria-hidden="true">·</span>
          <span>R Radar</span>
          <span aria-hidden="true">·</span>
          <span>Q Use Item</span>
          <span aria-hidden="true">·</span>
          <span>B Backpack</span>
        </div>
      )}

      {/* Quick Backpack Hotbar (Desktop Bottom-Left) */}
      {!showTouchControls && (
        <div className="hidden sm:flex absolute bottom-4 left-4 z-20 pointer-events-auto items-center gap-1.5 bg-zinc-950/90 border border-zinc-800 rounded-lg p-1.5">
          <button
            type="button"
            onClick={() => onEquipSlot('flashlight')}
            className={`px-2.5 py-1.5 rounded border text-[11px] font-mono-tabular transition-colors cursor-pointer ${
              hud.backpack.equipped === 'flashlight'
                ? 'bg-amber-300/20 border-amber-300 text-amber-200'
                : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            [1] Torch
          </button>
          <button
            type="button"
            onClick={() =>
              hud.backpack.equipped === 'baseball-stick'
                ? onUseBackpackItem('baseball-stick')
                : onEquipSlot('baseball-stick')
            }
            disabled={!hud.backpack.baseballStick}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-[11px] font-mono-tabular transition-colors ${
              !hud.backpack.baseballStick
                ? 'bg-zinc-900/40 border-zinc-800/60 text-zinc-600 cursor-not-allowed'
                : hud.backpack.equipped === 'baseball-stick'
                  ? 'bg-amber-300/20 border-amber-300 text-amber-200 cursor-pointer'
                  : 'bg-zinc-900/80 border-zinc-800 text-zinc-200 hover:border-zinc-600 cursor-pointer'
            }`}
          >
            <BatIcon className="w-3.5 h-3.5" />
            <span>
              [2] Bat
              {hud.backpack.stickCooldown > 0
                ? ` (${hud.backpack.stickCooldown.toFixed(0)}s)`
                : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() =>
              hud.backpack.equipped === 'gun'
                ? onUseBackpackItem('gun')
                : onEquipSlot('gun')
            }
            disabled={!hud.backpack.hasGun}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-[11px] font-mono-tabular transition-colors ${
              !hud.backpack.hasGun
                ? 'bg-zinc-900/40 border-zinc-800/60 text-zinc-600 cursor-not-allowed'
                : hud.backpack.equipped === 'gun'
                  ? 'bg-sky-400/20 border-sky-400 text-sky-200 cursor-pointer'
                  : 'bg-zinc-900/80 border-zinc-800 text-zinc-200 hover:border-zinc-600 cursor-pointer'
            }`}
          >
            <GunIcon className="w-3.5 h-3.5" />
            <span>[3] Gun ({hud.backpack.gunAmmo})</span>
          </button>
          <button
            type="button"
            onClick={() => onUseBackpackItem('energy-booster')}
            disabled={hud.backpack.energyBoosters <= 0}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-[11px] font-mono-tabular transition-colors ${
              hud.backpack.energyBoosters <= 0
                ? 'bg-zinc-900/40 border-zinc-800/60 text-zinc-600 cursor-not-allowed'
                : 'bg-cyan-950/70 border-cyan-500/60 text-cyan-200 hover:bg-cyan-400 hover:text-zinc-950 cursor-pointer'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>[4] Boost x{hud.backpack.energyBoosters}</span>
          </button>
        </div>
      )}

      {/* Expandable Player Backpack Panel */}
      {backpackOpen && (
        <div className="absolute top-16 right-4 z-30 pointer-events-auto w-80 bg-zinc-950/95 border border-zinc-700 rounded-xl p-4 shadow-2xl">
          <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800">
            <span className="inline-flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-amber-300">
              <Backpack className="w-4 h-4" />
              Player Backpack
            </span>
            <button
              type="button"
              onClick={() => setBackpackOpen(false)}
              className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
              aria-label="Close Backpack"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-3 space-y-2.5 text-xs">
            {/* Baseball Stick */}
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <BatIcon className="w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <div className="font-semibold text-zinc-100">Baseball Stick</div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    Stuns & pushes monster back
                  </div>
                </div>
              </div>
              {hud.backpack.baseballStick ? (
                <button
                  type="button"
                  onClick={() => {
                    onEquipSlot('baseball-stick');
                    setBackpackOpen(false);
                  }}
                  className="px-2.5 py-1 rounded bg-amber-300 text-zinc-950 font-bold text-[11px] cursor-pointer shrink-0"
                >
                  {hud.backpack.equipped === 'baseball-stick' ? 'Equipped' : 'Equip'}
                </button>
              ) : (
                <span className="text-[11px] font-mono-tabular text-zinc-500">Locked</span>
              )}
            </div>

            {/* Gun */}
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <GunIcon className="w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <div className="font-semibold text-zinc-100">
                    Gun{' '}
                    {hud.backpack.hasGun && (
                      <span className="font-mono-tabular text-sky-300">
                        ({hud.backpack.gunAmmo} ammo)
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    Stops monster from afar
                  </div>
                </div>
              </div>
              {hud.backpack.hasGun ? (
                <button
                  type="button"
                  onClick={() => {
                    onEquipSlot('gun');
                    setBackpackOpen(false);
                  }}
                  className="px-2.5 py-1 rounded bg-sky-400 text-zinc-950 font-bold text-[11px] cursor-pointer shrink-0"
                >
                  {hud.backpack.equipped === 'gun' ? 'Equipped' : 'Equip'}
                </button>
              ) : (
                <span className="text-[11px] font-mono-tabular text-zinc-500">Locked</span>
              )}
            </div>

            {/* Bandages */}
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <BandageIcon className="w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <div className="font-semibold text-zinc-100">
                    Bandages{' '}
                    <span className="font-mono-tabular text-emerald-300">
                      x{hud.backpack.bandages}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    Heal injured friends [H]
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={hud.backpack.bandages <= 0 || !hud.healPrompt}
                onClick={() => {
                  onHealFriend();
                  setBackpackOpen(false);
                }}
                className={`px-2.5 py-1 rounded font-bold text-[11px] shrink-0 ${
                  hud.backpack.bandages > 0 && hud.healPrompt
                    ? 'bg-emerald-400 text-zinc-950 cursor-pointer'
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
              >
                Heal
              </button>
            </div>

            {/* Energy Booster */}
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800">
              <div className="flex items-center gap-2.5 min-w-0">
                <Zap className="w-5 h-5 text-cyan-400 shrink-0" />
                <div className="min-w-0">
                  <div className="font-semibold text-zinc-100">
                    Energy Booster{' '}
                    <span className="font-mono-tabular text-cyan-300">
                      x{hud.backpack.energyBoosters}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    +36% Sprint speed for 8s
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={hud.backpack.energyBoosters <= 0}
                onClick={() => {
                  onUseBackpackItem('energy-booster');
                  setBackpackOpen(false);
                }}
                className={`px-2.5 py-1 rounded font-bold text-[11px] shrink-0 ${
                  hud.backpack.energyBoosters > 0
                    ? 'bg-cyan-400 text-zinc-950 cursor-pointer'
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
              >
                Use
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Virtual Joystick & Action Buttons */}
      {showTouchControls && (
        <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between pointer-events-none">
          {/* Left Virtual Joystick */}
          <div
            onPointerDown={handleJoyDown}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyUp}
            onPointerCancel={handleJoyUp}
            className="pointer-events-auto relative w-28 h-28 rounded-full bg-zinc-950/75 border-2 border-zinc-600/70 flex items-center justify-center touch-none"
          >
            <div
              className="w-12 h-12 rounded-full bg-amber-300/90 border border-amber-100 shadow-md"
              style={{
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
            />
          </div>

          {/* Right Action Buttons */}
          <div className="pointer-events-auto flex items-end gap-2.5">
            {hud.healPrompt && (
              <button
                type="button"
                onPointerDown={onHealFriend}
                disabled={!hud.healPrompt.hasBandage}
                className={`w-15 h-15 rounded-full border-2 font-display text-xs font-bold uppercase tracking-wider flex flex-col items-center justify-center ${
                  hud.healPrompt.hasBandage
                    ? 'bg-emerald-500 text-zinc-950 border-emerald-200'
                    : 'bg-zinc-950/90 text-red-300 border-red-500/70 opacity-75'
                }`}
              >
                <BandageIcon className="w-5 h-5" />
                <span>Heal</span>
              </button>
            )}
            {(hud.backpack.baseballStick || hud.backpack.hasGun) && (
              <button
                type="button"
                onPointerDown={() => onUseBackpackItem()}
                className="w-15 h-15 rounded-full bg-sky-950/90 border-2 border-sky-400 text-sky-200 font-display text-[11px] font-bold uppercase tracking-wider flex flex-col items-center justify-center"
              >
                <span>{hud.backpack.equipped === 'gun' ? 'Shoot' : 'Hit'}</span>
              </button>
            )}
            {hud.backpack.energyBoosters > 0 && (
              <button
                type="button"
                onPointerDown={() => onUseBackpackItem('energy-booster')}
                className="w-14 h-14 rounded-full bg-cyan-950/90 border-2 border-cyan-400 text-cyan-200 font-display text-[10px] font-bold uppercase tracking-wider flex flex-col items-center justify-center"
              >
                <Zap className="w-4 h-4" />
                <span>Boost</span>
              </button>
            )}
            <button
              type="button"
              onPointerDown={() => onMobileInput({ sprint: true })}
              onPointerUp={() => onMobileInput({ sprint: false })}
              onPointerLeave={() => onMobileInput({ sprint: false })}
              onPointerCancel={() => onMobileInput({ sprint: false })}
              className="w-14 h-14 rounded-full bg-zinc-950/88 border-2 border-zinc-600 active:border-amber-300 active:bg-amber-300 active:text-zinc-950 text-zinc-100 font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center"
            >
              Run
            </button>
            <button
              type="button"
              onPointerDown={onJump}
              className="w-14 h-14 rounded-full bg-zinc-950/88 border-2 border-zinc-600 active:border-amber-300 active:bg-amber-300 active:text-zinc-950 text-zinc-100 font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center"
            >
              Jump
            </button>
            <button
              type="button"
              onPointerDown={onInteract}
              className={`w-16 h-16 rounded-full border-2 font-display text-sm font-bold uppercase tracking-wider flex items-center justify-center ${
                hud.interactPrompt
                  ? 'bg-amber-300 text-zinc-950 border-amber-100'
                  : 'bg-zinc-950/88 text-amber-300 border-amber-400/70'
              }`}
            >
              Use
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
