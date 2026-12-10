export type LevelId = 1 | 2 | 3;

export type ScreenState =
  | 'menu'
  | 'level-select'
  | 'playing'
  | 'jumpscare'
  | 'gameover'
  | 'victory';

export interface LevelProgress {
  unlockedLevels: LevelId[];
  completedLevels: LevelId[];
  bestTimes: Partial<Record<LevelId, number>>;
  soundEnabled: boolean;
  squadEnabled: boolean;
  botCount: number; // 4 to 10
}

export type SlideColor = 'red' | 'blue' | 'yellow' | 'green';

export interface SlideDefinition {
  id: string;
  color: SlideColor;
  label: string;
  gridX: number;
  gridZ: number;
  isCorrect: boolean;
}

export interface LevelConfig {
  id: LevelId;
  numberLabel: string;
  name: string;
  subtitle: string;
  thumbnail: string;
  missionDescription: string;
  collectibleName: string;
  collectiblePlural: string;
  collectibleCount: number;
  exitInstruction: string;
  completionTitle: string;
  unlockMessage: string;
  grid: string[];
  cellSize: number;
  wallHeight: number;
  theme: {
    fogColor: number;
    fogDensity: number;
    ambientColor: number;
    ambientIntensity: number;
    lightColor: number;
    lightIntensity: number;
    accentLightColor: number;
    wallTint: string;
    floorTint: string;
    ceilingTint: string;
    style: 'yellow-backrooms' | 'dark-eyeballs' | 'crimson-void';
  };
  entitySpeedBase: number;
  entitySpeedMax: number;
  entityDetectRange: number;
}

export interface SquadBotSummary {
  id: string;
  name: string;
  colorHex: string;
  alive: boolean;
  injured: boolean;
  bandaged: boolean;
  hasBaseballStick: boolean;
  stickCooldown: number;
  collectedByBot: number;
  status: 'searching' | 'guiding' | 'fleeing' | 'at-exit' | 'injured' | 'down';
}

export interface SquadFeedItem {
  id: number;
  text: string;
  tone: 'info' | 'collect' | 'danger' | 'exit' | 'heal';
}

export type LockerItemType =
  | 'baseball-stick'
  | 'gun'
  | 'bandage'
  | 'energy-booster'
  | 'empty';

export type EquippedSlot =
  | 'flashlight'
  | 'baseball-stick'
  | 'gun'
  | 'bandage'
  | 'energy-booster';

export interface BackpackState {
  baseballStick: boolean;
  hasGun: boolean;
  gunAmmo: number;
  bandages: number;
  energyBoosters: number;
  equipped: EquippedSlot;
  stickCooldown: number;
  speedBoostTimer: number;
}

export interface RadarState {
  open: boolean;
  cooldown: number; // seconds remaining out of 5s between scans
  monsterRelX: number; // -1..1 in player-relative radar space
  monsterRelZ: number; // -1..1 in player-relative radar space (-1 = ahead)
  approxDistance: number; // approximate meters
  directionLabel: string;
  approaching: boolean;
  nearbyWarning: boolean;
  wallBlocked: boolean;
}

export interface HudState {
  levelId: LevelId;
  collected: number;
  total: number;
  collectibleLabel: string;
  exitUnlocked: boolean;
  bannerMessage: string | null;
  interactPrompt: string | null;
  dangerLevel: number; // 0..1 proximity to entity
  stamina: number; // 0..1
  elapsedSeconds: number;
  isPointerLocked: boolean;
  bandages: number;
  backpack: BackpackState;
  radar: RadarState;
  entityStunned: boolean;
  spiderWarning: boolean;
  snareTimer: number;
  healPrompt: {
    friendName: string;
    hasBandage: boolean;
  } | null;
  healingTargetName: string | null;
  healingProgress: number; // 0..1
  squadBots: SquadBotSummary[];
  squadFeed: SquadFeedItem[];
}

export interface MobileInputState {
  moveX: number; // -1..1
  moveY: number; // -1..1 (positive = forward)
  sprint: boolean;
  jumpPressed: boolean;
  interactPressed: boolean;
}
