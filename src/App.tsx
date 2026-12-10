import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  GameOverModal,
  JumpscareOverlay,
  PauseModal,
  VictoryModal,
} from './components/GameOverlays';
import { HowToPlayModal } from './components/HowToPlayModal';
import { LevelSelect } from './components/LevelSelect';
import { MainMenu } from './components/MainMenu';
import { LEVELS } from './data/levels';
import { HorrorAudioEngine } from './game/audio';
import { BackroomsEngine } from './game/BackroomsEngine';
import {
  clampBotCount,
  completeLevelInStorage,
  loadProgress,
  saveProgress,
} from './game/storage';
import {
  HudState,
  LevelId,
  LevelProgress,
  MobileInputState,
  ScreenState,
} from './types/game';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BackroomsEngine | null>(null);
  const audioRef = useRef<HorrorAudioEngine | null>(null);

  const [progress, setProgress] = useState<LevelProgress>(() => loadProgress());
  const [screen, setScreen] = useState<ScreenState>('menu');
  const [activeLevelId, setActiveLevelId] = useState<LevelId>(1);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [paused, setPaused] = useState(false);
  const [deathReason, setDeathReason] = useState('Caught by the Entity!');
  const [victoryElapsed, setVictoryElapsed] = useState(0);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  });

  const [hud, setHud] = useState<HudState>({
    levelId: 1,
    collected: 0,
    total: 4,
    collectibleLabel: 'BLOOD STICKS',
    bandages: 0,
    backpack: {
      baseballStick: false,
      hasGun: false,
      gunAmmo: 0,
      bandages: 0,
      energyBoosters: 0,
      equipped: 'flashlight',
      stickCooldown: 0,
      speedBoostTimer: 0,
    },
    radar: {
      open: false,
      cooldown: 0,
      monsterRelX: 0,
      monsterRelZ: -0.6,
      approxDistance: 20,
      directionLabel: 'AHEAD',
      approaching: false,
      nearbyWarning: false,
      wallBlocked: true,
    },
    entityStunned: false,
    spiderWarning: false,
    snareTimer: 0,
    exitUnlocked: false,
    bannerMessage: null,
    interactPrompt: null,
    healPrompt: null,
    healingTargetName: null,
    healingProgress: 0,
    dangerLevel: 0,
    stamina: 1,
    elapsedSeconds: 0,
    isPointerLocked: false,
    squadBots: [],
    squadFeed: [],
  });

  const activeLevelIdRef = useRef<LevelId>(activeLevelId);
  activeLevelIdRef.current = activeLevelId;

  const screenRef = useRef<ScreenState>(screen);
  screenRef.current = screen;

  const progressRef = useRef<LevelProgress>(progress);
  progressRef.current = progress;

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initialProgress = loadProgress();
    const audio = new HorrorAudioEngine(initialProgress.soundEnabled);
    audioRef.current = audio;

    const engine = new BackroomsEngine(mount, audio, {
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
      },
      onJumpscare: (reason) => {
        setDeathReason(reason);
        setScreen('jumpscare');
      },
      onGameOver: (reason) => {
        setDeathReason(reason);
        setScreen('gameover');
      },
      onVictory: (elapsedSeconds) => {
        setVictoryElapsed(elapsedSeconds);
        setProgress((prev) =>
          completeLevelInStorage(prev, activeLevelIdRef.current, elapsedSeconds),
        );
        setScreen('victory');
      },
      onPointerLockChange: (locked) => {
        setHud((prev) => ({ ...prev, isPointerLocked: locked }));
      },
    });
    engine.loadMenuDiorama(initialProgress.squadEnabled ? initialProgress.botCount : 0);
    engineRef.current = engine;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyP' && screenRef.current === 'playing') {
        setPaused((prev) => {
          const next = !prev;
          engine.setPaused(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      engine.dispose();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
  }, []);

  const handleToggleSound = useCallback(() => {
    audioRef.current?.unlock();
    setProgress((prev) => {
      const nextEnabled = !prev.soundEnabled;
      audioRef.current?.setEnabled(nextEnabled);
      const updated = { ...prev, soundEnabled: nextEnabled };
      saveProgress(updated);
      return updated;
    });
  }, []);

  const handleToggleSquad = useCallback(() => {
    setProgress((prev) => {
      const nextSquad = !prev.squadEnabled;
      const updated = { ...prev, squadEnabled: nextSquad };
      saveProgress(updated);
      if (screenRef.current === 'menu') {
        engineRef.current?.loadMenuDiorama(nextSquad ? updated.botCount : 0);
      }
      return updated;
    });
  }, []);

  const handleChangeBotCount = useCallback((count: number) => {
    const nextCount = clampBotCount(count);
    setProgress((prev) => {
      const updated = { ...prev, botCount: nextCount };
      saveProgress(updated);
      if (screenRef.current === 'menu' && updated.squadEnabled) {
        engineRef.current?.loadMenuDiorama(nextCount);
      }
      return updated;
    });
  }, []);

  const startLevel = useCallback((levelId: LevelId) => {
    audioRef.current?.unlock();
    const cfg = LEVELS[levelId];
    const p = progressRef.current;
    const activeBots = p.squadEnabled ? clampBotCount(p.botCount) : 0;
    setActiveLevelId(levelId);
    setPaused(false);
    setScreen('playing');
    engineRef.current?.loadLevel(cfg, activeBots);
  }, []);

  const returnToMenu = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.stopAmbient();
    const p = progressRef.current;
    setPaused(false);
    setScreen('menu');
    engineRef.current?.loadMenuDiorama(p.squadEnabled ? p.botCount : 0);
  }, []);

  const handlePause = useCallback(() => {
    setPaused(true);
    engineRef.current?.setPaused(true);
  }, []);

  const handleResume = useCallback(() => {
    setPaused(false);
    engineRef.current?.setPaused(false);
  }, []);

  const handleMobileInput = useCallback((partial: Partial<MobileInputState>) => {
    engineRef.current?.setMobileInput(partial);
  }, []);

  const handleTouchLook = useCallback((dx: number, dy: number) => {
    engineRef.current?.rotateCameraByTouch(dx, dy);
  }, []);

  const highestUnlocked: LevelId = progress.unlockedLevels.includes(3)
    ? 3
    : progress.unlockedLevels.includes(2)
      ? 2
      : 1;

  const activeConfig = LEVELS[activeLevelId];

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#08080a]">
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
      />

      {/* Main Menu */}
      {screen === 'menu' && (
        <MainMenu
          highestUnlocked={highestUnlocked}
          soundEnabled={progress.soundEnabled}
          squadEnabled={progress.squadEnabled}
          botCount={progress.botCount}
          onPlay={() => startLevel(highestUnlocked)}
          onOpenLevels={() => {
            audioRef.current?.unlock();
            setScreen('level-select');
          }}
          onOpenHowToPlay={() => {
            audioRef.current?.unlock();
            setShowHowToPlay(true);
          }}
          onToggleSound={handleToggleSound}
          onToggleSquad={handleToggleSquad}
          onChangeBotCount={handleChangeBotCount}
        />
      )}

      {/* Level Selection */}
      {screen === 'level-select' && (
        <LevelSelect
          progress={progress}
          onSelectLevel={(id) => startLevel(id)}
          onToggleSquad={handleToggleSquad}
          onChangeBotCount={handleChangeBotCount}
          onBack={() => setScreen('menu')}
        />
      )}

      {/* How To Play Modal */}
      {showHowToPlay && <HowToPlayModal onClose={() => setShowHowToPlay(false)} />}

      {/* Gameplay HUD */}
      {screen === 'playing' && (
        <GameHud
          hud={hud}
          soundEnabled={progress.soundEnabled}
          showTouchControls={showTouchControls}
          onToggleSound={handleToggleSound}
          onToggleTouchControls={() => setShowTouchControls((v) => !v)}
          onPause={handlePause}
          onInteract={() => engineRef.current?.triggerInteract()}
          onHealFriend={() => engineRef.current?.triggerHealFriend()}
          onEquipSlot={(slot) => engineRef.current?.equipSlot(slot)}
          onUseBackpackItem={(slot) => engineRef.current?.useBackpackItem(slot)}
          onToggleRadar={() => engineRef.current?.toggleRadar()}
          onJump={() => engineRef.current?.triggerJump()}
          onMobileInput={handleMobileInput}
          onTouchLook={handleTouchLook}
        />
      )}

      {/* Pause Modal */}
      {screen === 'playing' && paused && (
        <PauseModal
          levelName={`${activeConfig.numberLabel} · ${activeConfig.name}`}
          onResume={handleResume}
          onRestart={() => startLevel(activeLevelId)}
          onMainMenu={returnToMenu}
        />
      )}

      {/* Jumpscare Sequence */}
      {screen === 'jumpscare' && <JumpscareOverlay reason={deathReason} />}

      {/* Game Over */}
      {screen === 'gameover' && (
        <GameOverModal
          reason={deathReason}
          levelName={`${activeConfig.numberLabel} · ${activeConfig.name}`}
          onRestart={() => startLevel(activeLevelId)}
          onMainMenu={returnToMenu}
        />
      )}

      {/* Victory */}
      {screen === 'victory' && (
        <VictoryModal
          level={activeConfig}
          elapsedSeconds={victoryElapsed}
          hasNextLevel={activeLevelId < 3}
          onNextLevel={() => {
            const nextId = (activeLevelId + 1) as LevelId;
            if (nextId <= 3) startLevel(nextId);
          }}
          onReplay={() => startLevel(activeLevelId)}
          onMainMenu={returnToMenu}
        />
      )}
    </div>
  );
}
