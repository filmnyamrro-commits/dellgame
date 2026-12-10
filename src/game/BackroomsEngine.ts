import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BackpackState,
  EquippedSlot,
  HudState,
  LevelConfig,
  LockerItemType,
  MobileInputState,
  RadarState,
  SlideColor,
  SlideDefinition,
  SquadFeedItem,
} from '../types/game';
import { HorrorAudioEngine } from './audio';
import {
  ArticulatedCharacter,
  BotFriendRig,
  createBandageModel,
  createBloodStickModel,
  createBotFriendModel,
  createDecorationModel,
  createEntityModel,
  createExitDoorModel,
  createEyeballModel,
  createLockerModel,
  createPlayerModel,
  createPortalModel,
  createSlideModel,
  createSpiderEyeEntityModel,
  createVoidKeyModel,
  EntityRig,
  ExitDoorRig,
  LockerRig,
} from './models';
import { createLevelTextures, TextureBundle } from './textures';

interface CollectibleItem {
  id: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
}

interface SlideEntity {
  def: SlideDefinition;
  mesh: THREE.Group;
  x: number;
  z: number;
}

interface FlickerLight {
  light: THREE.PointLight;
  baseIntensity: number;
  seed: number;
}

interface BandagePickup {
  id: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
}

interface LockerEntity {
  id: string;
  rig: LockerRig;
  x: number;
  z: number;
  loot: LockerItemType;
  lootTaken: boolean;
  isOpen: boolean;
  openProgress: number;
}

interface BulletTracer {
  mesh: THREE.Mesh;
  life: number;
}

interface BotActor {
  id: string;
  rig: BotFriendRig;
  pos: THREE.Vector3;
  yaw: number;
  walkCycle: number;
  alive: boolean;
  injured: boolean;
  bandaged: boolean;
  hasBaseballStick: boolean;
  stickCooldown: number;
  stickSwingTimer: number;
  collectedByBot: number;
  status: 'searching' | 'guiding' | 'fleeing' | 'at-exit' | 'injured' | 'down';
  path: Array<{ gx: number; gz: number }>;
  recalcTimer: number;
  targetCollectId: string | null;
  fleeTarget: { gx: number; gz: number } | null;
  announcedExit: boolean;
  speed: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudState) => void;
  onJumpscare: (reason: string) => void;
  onGameOver: (reason: string) => void;
  onVictory: (elapsedSeconds: number) => void;
  onPointerLockChange: (locked: boolean) => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();

export class BackroomsEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private audio: HorrorAudioEngine;
  private callbacks: EngineCallbacks;

  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  private mode: 'menu' | 'level' | 'jumpscare' | 'frozen' = 'menu';
  private activeLevel: LevelConfig | null = null;
  private textures: TextureBundle | null = null;
  private worldGroup = new THREE.Group();

  // Menu diorama refs
  private menuPlayer: ArticulatedCharacter | null = null;
  private menuBots: BotFriendRig[] = [];
  private menuEntity: EntityRig | null = null;
  private menuFlickerLights: FlickerLight[] = [];

  // Gameplay actors & state
  private player: ArticulatedCharacter | null = null;
  private bots: BotActor[] = [];
  private entity: EntityRig | null = null;
  private collectibles: CollectibleItem[] = [];
  private bandages: BandagePickup[] = [];
  private lockers: LockerEntity[] = [];
  private tracers: BulletTracer[] = [];
  private exitRig: ExitDoorRig | null = null;
  private exitPos = new THREE.Vector2(0, 0);
  private slides: SlideEntity[] = [];
  private flickerLights: FlickerLight[] = [];

  // Player physics & controls
  private playerPos = new THREE.Vector3(0, 0, 0);
  private playerVelY = 0;
  private isGrounded = true;
  private playerYaw = 0;
  private cameraYaw = 0;
  private cameraPitch = 0.22;
  private stamina = 1;
  private walkCycle = 0;
  private footstepTimer = 0;

  // Entity AI
  private entityPos = new THREE.Vector3(0, 0, 0);
  private entityYaw = 0;
  private entityWalkCycle = 0;
  private entityAlerted = false;
  private entityStunTimer = 0;
  private spiderAttackWindup = 0;
  private spiderAttackCooldown = 0;
  private spiderStrikeAnim = 0;
  private spiderChitterTimer = 0;
  private playerSnareTimer = 0;
  private entityPath: Array<{ gx: number; gz: number }> = [];
  private pathRecalcTimer = 0;
  private patrolTarget: { gx: number; gz: number } | null = null;
  private walkableCells: Array<{ gx: number; gz: number }> = [];

  // Level progress, Backpack, Radar & Bandage Rescue
  private collectedCount = 0;
  private bandageCount = 0;
  private hasBaseballStick = false;
  private hasGun = false;
  private gunAmmo = 0;
  private energyBoosterCount = 0;
  private equippedSlot: EquippedSlot = 'flashlight';
  private stickCooldown = 0;
  private stickSwingTimer = 0;
  private readonly AUTO_STICK_COOLDOWN = 8.0;
  private speedBoostTimer = 0;
  private radarOpen = false;
  private radarCooldown = 0;
  private readonly RADAR_COOLDOWN = 5.0;
  private prevEntityDist = 999;
  private entityApproaching = false;
  private radarNoiseSeed = 0;
  private radarPingTimer = 0;
  private healingBot: BotActor | null = null;
  private healingTimer = 0;
  private healWrapSoundTimer = 0;
  private readonly HEAL_DURATION = 1.6;
  private exitUnlocked = false;
  private elapsedSeconds = 0;
  private bannerMessage: string | null = null;
  private bannerTimer = 0;
  private paused = false;
  private jumpscareTimer = 0;
  private jumpscareReason = '';
  private hudEmitTimer = 0;
  private squadFeed: SquadFeedItem[] = [];
  private feedSeq = 1;

  // Input state
  private keys: Record<string, boolean> = {};
  private mobileInput: MobileInputState = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    jumpPressed: false,
    interactPressed: false,
  };
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  constructor(
    container: HTMLElement,
    audio: HorrorAudioEngine,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.audio = audio;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.add(this.worldGroup);

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(68, aspect, 0.1, 120);

    this.bindEvents();
    this.loadMenuDiorama();
    this.startLoop();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('mousemove', this.handleMouseMove);

    const dom = this.renderer.domElement;
    dom.addEventListener('mousedown', this.handleMouseDown);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    window.addEventListener('mouseup', this.handleMouseUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.mode === 'level') {
      e.preventDefault();
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handlePointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    this.callbacks.onPointerLockChange(locked);
  };

  private handleMouseDown = (e: MouseEvent): void => {
    this.audio.unlock();
    if (this.mode !== 'level' || this.paused) return;
    if (e.button === 2) {
      e.preventDefault();
      this.useBackpackItem();
      return;
    }
    this.isDraggingLook = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    if (document.pointerLockElement !== this.renderer.domElement) {
      try {
        this.renderer.domElement.requestPointerLock?.();
      } catch {
        // Drag fallback works seamlessly if pointer lock is unavailable
      }
    }
  };

  private handleMouseUp = (): void => {
    this.isDraggingLook = false;
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (this.mode !== 'level' || this.paused) return;
    if (document.pointerLockElement === this.renderer.domElement) {
      this.cameraYaw -= e.movementX * 0.0028;
      this.cameraPitch = THREE.MathUtils.clamp(
        this.cameraPitch + e.movementY * 0.0024,
        -0.35,
        0.72,
      );
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.cameraYaw -= dx * 0.0045;
      this.cameraPitch = THREE.MathUtils.clamp(
        this.cameraPitch + dy * 0.0038,
        -0.35,
        0.72,
      );
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.keys[e.code] = true;
    if (this.mode === 'level' && !this.paused) {
      if (e.code === 'KeyE') {
        this.tryInteract();
      } else if (e.code === 'KeyH' || e.code === 'KeyF') {
        this.triggerHealFriend();
      } else if (e.code === 'KeyQ') {
        this.useBackpackItem();
      } else if (e.code === 'KeyR') {
        this.toggleRadar();
      } else if (e.code === 'Digit1') {
        this.equipSlot('flashlight');
      } else if (e.code === 'Digit2') {
        this.equipSlot('baseball-stick');
      } else if (e.code === 'Digit3') {
        this.equipSlot('gun');
      } else if (e.code === 'Digit4') {
        this.useBackpackItem('energy-booster');
      } else if (e.code === 'Space') {
        this.tryJump();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  public rotateCameraByTouch(dx: number, dy: number): void {
    if (this.mode !== 'level' || this.paused) return;
    this.cameraYaw -= dx * 0.006;
    this.cameraPitch = THREE.MathUtils.clamp(
      this.cameraPitch + dy * 0.005,
      -0.35,
      0.72,
    );
  }

  public setMobileInput(partial: Partial<MobileInputState>): void {
    if (partial.jumpPressed) {
      this.tryJump();
    }
    if (partial.interactPressed) {
      this.tryInteract();
    }
    this.mobileInput = {
      ...this.mobileInput,
      ...partial,
      jumpPressed: false,
      interactPressed: false,
    };
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
  }

  public triggerInteract(): void {
    if (this.mode === 'level' && !this.paused) {
      this.tryInteract();
    }
  }

  public triggerHealFriend(): void {
    if (this.mode !== 'level' || this.paused) return;
    if (this.healingBot) return;
    const injuredBot = this.getNearestInjuredBot();
    if (!injuredBot) return;
    if (this.bandageCount <= 0) {
      this.bannerMessage = 'NO BANDAGES IN INVENTORY! Find a Bandage roll first!';
      this.bannerTimer = 2.6;
      this.emitHud(true);
      return;
    }
    this.healingBot = injuredBot;
    this.healingTimer = 0;
    this.healWrapSoundTimer = 0;
    this.audio.playHealWrap();
    this.emitHud(true);
  }

  public triggerJump(): void {
    if (this.mode === 'level' && !this.paused) {
      this.tryJump();
    }
  }

  public equipSlot(slot: EquippedSlot): void {
    if (this.mode !== 'level' || this.paused) return;
    if (slot === 'baseball-stick' && !this.hasBaseballStick) {
      this.bannerMessage = 'No Baseball Stick in backpack! Search Lockers.';
      this.bannerTimer = 2.0;
      this.emitHud(true);
      return;
    }
    if (slot === 'gun' && !this.hasGun) {
      this.bannerMessage = 'No Gun in backpack! Search Lockers.';
      this.bannerTimer = 2.0;
      this.emitHud(true);
      return;
    }
    if (slot === 'energy-booster' && this.energyBoosterCount <= 0) {
      this.bannerMessage = 'No Energy Boosters left! Search Lockers.';
      this.bannerTimer = 2.0;
      this.emitHud(true);
      return;
    }
    if (slot === 'bandage' && this.bandageCount <= 0) {
      this.bannerMessage = 'No Bandages left! Search Lockers or corridors.';
      this.bannerTimer = 2.0;
      this.emitHud(true);
      return;
    }
    this.equippedSlot = slot;
    this.player?.setEquippedItem?.(slot);
    this.emitHud(true);
  }

  public toggleRadar(): void {
    if (this.mode !== 'level' || this.paused) return;
    if (this.radarOpen) {
      this.radarOpen = false;
      this.emitHud(true);
      return;
    }
    if (this.radarCooldown > 0) {
      this.bannerMessage = `Radar recharging... Ready in ${this.radarCooldown.toFixed(1)}s`;
      this.bannerTimer = 1.6;
      this.emitHud(true);
      return;
    }
    this.radarOpen = true;
    this.radarCooldown = this.RADAR_COOLDOWN;
    this.radarPingTimer = 1.2;
    const dist = Math.hypot(
      this.entityPos.x - this.playerPos.x,
      this.entityPos.z - this.playerPos.z,
    );
    this.audio.playRadarPing(dist < 9.5);
    this.emitHud(true);
  }

  private performBaseballHit(isAutomatic: boolean): boolean {
    if (!this.player || !this.entity || !this.hasBaseballStick) return false;
    if (this.stickCooldown > 0) return false;

    this.stickSwingTimer = 0.42;
    this.player.setEquippedItem?.('baseball-stick');
    this.audio.playStickSwing();

    const distToEntity = Math.hypot(
      this.entityPos.x - this.playerPos.x,
      this.entityPos.z - this.playerPos.z,
    );
    const hitRadius = isAutomatic ? 2.85 : 3.6;

    if (distToEntity <= hitRadius) {
      this.stickCooldown = this.AUTO_STICK_COOLDOWN;
      this.audio.playStickHit();
      this.entityStunTimer = Math.max(this.entityStunTimer, 3.0);
      this.spiderAttackWindup = 0;
      this.playerSnareTimer = 0;

      // Knock monster backward along walkable space away from player
      const dx = this.entityPos.x - this.playerPos.x;
      const dz = this.entityPos.z - this.playerPos.z;
      const mag = Math.hypot(dx, dz) || 1;
      const nx = dx / mag;
      const nz = dz / mag;
      for (let step = 0; step < 9; step++) {
        const tryX = this.entityPos.x + nx * 0.35;
        const tryZ = this.entityPos.z + nz * 0.35;
        if (this.isWalkableWorld(tryX, tryZ, 0.35)) {
          this.entityPos.x = tryX;
          this.entityPos.z = tryZ;
        } else {
          break;
        }
      }
      this.entity.group.position.copy(this.entityPos);
      this.bannerMessage = 'BASEBALL HIT! MONSTER STUNNED!';
      this.bannerTimer = 3.2;
      this.pushSquadFeed('BASEBALL HIT! MONSTER STUNNED! (8s cooldown)', 'info');
      this.emitHud(true);
      return true;
    }

    // Short miss cooldown for manual whiff so auto-defense isn't locked for 8s on miss
    this.stickCooldown = 2.0;
    this.bannerMessage = 'Swung Baseball Stick! Monster is out of reach.';
    this.bannerTimer = 1.6;
    this.emitHud(true);
    return false;
  }

  public useBackpackItem(explicitSlot?: EquippedSlot): void {
    if (this.mode !== 'level' || this.paused || !this.player || !this.entity) return;
    const slot = explicitSlot ?? this.equippedSlot;

    if (slot === 'flashlight') {
      // Nothing consumable on flashlight
      return;
    }

    if (slot === 'baseball-stick') {
      if (!this.hasBaseballStick) return;
      if (this.stickCooldown > 0) {
        this.bannerMessage = `Baseball Defense recharging: ${this.stickCooldown.toFixed(1)}s`;
        this.bannerTimer = 1.5;
        this.emitHud(true);
        return;
      }
      this.equippedSlot = 'baseball-stick';
      this.performBaseballHit(false);
      return;
    }

    if (slot === 'gun') {
      if (!this.hasGun) return;
      if (this.gunAmmo <= 0) {
        this.audio.playGunEmpty();
        this.bannerMessage = 'OUT OF AMMO! Search Lockers for more bullets.';
        this.bannerTimer = 2.4;
        this.emitHud(true);
        return;
      }
      this.equippedSlot = 'gun';
      this.player.setEquippedItem?.('gun');
      this.gunAmmo -= 1;
      this.audio.playGunShot();

      const aimX = -Math.sin(this.cameraYaw);
      const aimZ = -Math.cos(this.cameraYaw);
      const toEntX = this.entityPos.x - this.playerPos.x;
      const toEntZ = this.entityPos.z - this.playerPos.z;
      const entDist = Math.hypot(toEntX, toEntZ);
      const dot = entDist > 0.01 ? (toEntX * aimX + toEntZ * aimZ) / entDist : 1;

      const hitEntity =
        entDist < 18 &&
        dot > 0.55 &&
        this.hasLineOfSight(this.playerPos.x, this.playerPos.z, this.entityPos.x, this.entityPos.z);

      // Spawn bright muzzle tracer bolt
      const tracerLen = hitEntity ? entDist : 10;
      const tracerGeo = new THREE.BoxGeometry(0.08, 0.08, tracerLen);
      const tracerMat = new THREE.MeshBasicMaterial({
        color: hitEntity ? 0xfef08a : 0x38bdf8,
      });
      const tracer = new THREE.Mesh(tracerGeo, tracerMat);
      const dirX = hitEntity ? toEntX / Math.max(0.1, entDist) : aimX;
      const dirZ = hitEntity ? toEntZ / Math.max(0.1, entDist) : aimZ;
      tracer.position.set(
        this.playerPos.x + dirX * (tracerLen * 0.5),
        this.playerPos.y + 1.35,
        this.playerPos.z + dirZ * (tracerLen * 0.5),
      );
      tracer.rotation.y = Math.atan2(-dirX, -dirZ);
      this.worldGroup.add(tracer);
      this.tracers.push({ mesh: tracer, life: 0.14 });

      if (hitEntity) {
        this.entityStunTimer = Math.max(this.entityStunTimer, 3.6);
        this.spiderAttackWindup = 0;
        this.playerSnareTimer = 0;
        this.bannerMessage = `DIRECT SHOT! Entity stopped for 3.6s! (${this.gunAmmo} ammo left)`;
        this.bannerTimer = 3.0;
        this.pushSquadFeed(`You shot the Entity! Stopped for 3.6s (${this.gunAmmo} ammo left).`, 'info');
      } else {
        this.bannerMessage = `Shot fired! Missed Entity (${this.gunAmmo} ammo left).`;
        this.bannerTimer = 2.0;
      }
      this.emitHud(true);
      return;
    }

    if (slot === 'energy-booster') {
      if (this.energyBoosterCount <= 0) {
        this.bannerMessage = 'No Energy Boosters in backpack!';
        this.bannerTimer = 2.0;
        this.emitHud(true);
        return;
      }
      this.energyBoosterCount -= 1;
      this.stamina = 1.0;
      this.speedBoostTimer = 8.0;
      this.playerSnareTimer = 0;
      this.audio.playEnergyBoost();
      if (this.energyBoosterCount === 0 && this.equippedSlot === 'energy-booster') {
        this.equippedSlot = 'flashlight';
        this.player.setEquippedItem?.('flashlight');
      }
      this.bannerMessage = 'ENERGY BOOSTER! Sprint speed boosted for 8s!';
      this.bannerTimer = 2.8;
      this.pushSquadFeed('Used Energy Booster! Running speed boosted.', 'info');
      this.emitHud(true);
      return;
    }

    if (slot === 'bandage') {
      this.triggerHealFriend();
    }
  }

  private clearWorld(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.worldGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else if (mesh.material) {
          mesh.material.dispose();
        }
      } else if ((obj as THREE.Sprite).isSprite) {
        const sprite = obj as THREE.Sprite;
        sprite.material?.map?.dispose();
        sprite.material?.dispose();
      }
    });
    this.worldGroup.clear();
    if (this.textures) {
      this.textures.dispose();
      this.textures = null;
    }
    this.collectibles = [];
    this.bandages = [];
    this.lockers = [];
    this.tracers = [];
    this.bandageCount = 0;
    this.hasBaseballStick = false;
    this.hasGun = false;
    this.gunAmmo = 0;
    this.energyBoosterCount = 0;
    this.equippedSlot = 'flashlight';
    this.stickCooldown = 0;
    this.stickSwingTimer = 0;
    this.speedBoostTimer = 0;
    this.radarOpen = false;
    this.radarCooldown = 0;
    this.prevEntityDist = 999;
    this.entityApproaching = false;
    this.spiderAttackWindup = 0;
    this.spiderAttackCooldown = 0;
    this.spiderStrikeAnim = 0;
    this.spiderChitterTimer = 0;
    this.playerSnareTimer = 0;
    this.healingBot = null;
    this.healingTimer = 0;
    this.slides = [];
    this.flickerLights = [];
    this.menuFlickerLights = [];
    this.walkableCells = [];
    this.entityPath = [];
    this.bots = [];
    this.menuBots = [];
    this.squadFeed = [];
    this.player = null;
    this.entity = null;
    this.exitRig = null;
    this.menuPlayer = null;
    this.menuEntity = null;
  }

  public loadMenuDiorama(botCount = 4): void {
    this.clearWorld();
    this.mode = 'menu';
    this.activeLevel = null;
    this.paused = false;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createLevelTextures('yellow-backrooms', maxAniso);

    this.scene.background = new THREE.Color(0x0c0a04);
    this.scene.fog = new THREE.FogExp2(0x131005, 0.085);

    const hemi = new THREE.HemisphereLight(0xdfd38d, 0x1a1406, 0.48);
    this.worldGroup.add(hemi);

    const wallMat = new THREE.MeshStandardMaterial({
      map: this.textures.wallTex,
      roughness: 0.9,
      metalness: 0.02,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.textures.floorTex,
      roughness: 0.95,
      metalness: 0.0,
    });
    const ceilMat = new THREE.MeshStandardMaterial({
      map: this.textures.ceilingTex,
      roughness: 0.85,
      metalness: 0.05,
    });

    // Build atmospheric hallway corridor extending into fog
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 40), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -10);
    floor.receiveShadow = true;

    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(16, 40), ceilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, 4.2, -10);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1, 4.2, 40), wallMat);
    leftWall.position.set(-4.2, 2.1, -10);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1, 4.2, 40), wallMat);
    rightWall.position.set(4.2, 2.1, -10);
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.2, 1.4), wallMat);
    pillarL.position.set(-2.1, 2.1, -6.5);
    const pillarR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.2, 1.4), wallMat);
    pillarR.position.set(2.3, 2.1, -11.5);

    this.worldGroup.add(floor, ceil, leftWall, rightWall, pillarL, pillarR);

    // Overhead fluorescent ceiling panels + flickering point lights
    const panelMat = new THREE.MeshStandardMaterial({
      map: this.textures.lightPanelTex,
      emissiveMap: this.textures.lightPanelTex,
      emissive: 0xfff3b0,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    });
    [1.5, -5.5, -13.5, -21.5].forEach((zPos, i) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.4), panelMat);
      panel.position.set(0, 4.16, zPos);
      this.worldGroup.add(panel);

      const pt = new THREE.PointLight(0xfff1a8, i === 0 ? 18 : 11, 14, 1.6);
      pt.position.set(0, 3.7, zPos);
      if (i === 0 && !this.isSoftwareGl) {
        pt.castShadow = true;
      }
      this.worldGroup.add(pt);
      this.menuFlickerLights.push({ light: pt, baseIntensity: i === 0 ? 18 : 11, seed: i * 1.9 });
    });

    // Blocky Steve-inspired character standing in the middle facing camera
    this.menuPlayer = createPlayerModel(this.textures.steveHeadTex);
    this.menuPlayer.group.position.set(0.35, 0, 0.2);
    this.menuPlayer.group.rotation.y = Math.PI - 0.18;
    this.worldGroup.add(this.menuPlayer.group);

    // Squad Bot Friends flanking behind Steve when squad mode is active
    const displayBots = Math.min(4, Math.max(0, botCount));
    const offsets = [
      { x: 1.45, z: -0.9, rot: Math.PI - 0.32 },
      { x: -0.95, z: -1.3, rot: Math.PI + 0.25 },
      { x: 2.1, z: -2.4, rot: Math.PI - 0.15 },
      { x: -0.25, z: -2.9, rot: Math.PI + 0.12 },
    ];
    for (let i = 0; i < displayBots; i++) {
      const botRig = createBotFriendModel(this.textures.steveHeadTex, i);
      const off = offsets[i];
      botRig.group.position.set(off.x, 0, off.z);
      botRig.group.rotation.y = off.rot;
      this.worldGroup.add(botRig.group);
      this.menuBots.push(botRig);
    }

    // Shadowy Entity lurking far down the flickering corridor
    this.menuEntity = createEntityModel(this.textures.entityFaceTex, 0xff1e2d);
    this.menuEntity.group.position.set(-0.9, 0, -14.5);
    this.menuEntity.group.rotation.y = Math.PI;
    this.worldGroup.add(this.menuEntity.group);

    this.camera.position.set(0, 1.75, 4.2);
    this.camera.lookAt(0.1, 1.25, -2.5);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public loadLevel(level: LevelConfig, botCount = 0): void {
    this.clearWorld();
    this.mode = 'level';
    this.activeLevel = level;
    this.paused = false;
    this.collectedCount = 0;
    this.bandageCount = 0;
    this.hasBaseballStick = false;
    this.hasGun = false;
    this.gunAmmo = 0;
    this.energyBoosterCount = 0;
    this.equippedSlot = 'flashlight';
    this.stickCooldown = 0;
    this.stickSwingTimer = 0;
    this.speedBoostTimer = 0;
    this.healingBot = null;
    this.healingTimer = 0;
    this.exitUnlocked = false;
    this.elapsedSeconds = 0;
    this.bannerMessage = null;
    this.bannerTimer = 0;
    this.stamina = 1;
    this.playerVelY = 0;
    this.isGrounded = true;
    this.entityAlerted = false;
    this.entityStunTimer = 0;
    this.spiderAttackWindup = 0;
    this.spiderAttackCooldown = 0;
    this.spiderStrikeAnim = 0;
    this.spiderChitterTimer = 0;
    this.playerSnareTimer = 0;
    this.keys = {};
    this.squadFeed = [];

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createLevelTextures(level.theme.style, maxAniso);

    this.scene.background = new THREE.Color(level.theme.fogColor);
    this.scene.fog = new THREE.FogExp2(level.theme.fogColor, level.theme.fogDensity);

    const hemi = new THREE.HemisphereLight(
      level.theme.ambientColor,
      0x0a0a0c,
      level.theme.ambientIntensity,
    );
    this.worldGroup.add(hemi);

    const grid = level.grid;
    const rows = grid.length;
    const cols = grid[0].length;
    const cs = level.cellSize;
    const wh = level.wallHeight;

    const wallGeos: THREE.BufferGeometry[] = [];
    const lightPanelPositions: Array<{ x: number; z: number; idx: number }> = [];

    const cellToWorld = (gx: number, gz: number) => ({
      x: (gx - cols / 2 + 0.5) * cs,
      z: (gz - rows / 2 + 0.5) * cs,
    });

    const slideLookup: Record<string, { color: SlideColor; label: string; isCorrect: boolean }> = {
      R: { color: 'red', label: 'RED SLIDE', isCorrect: true },
      B: { color: 'blue', label: 'BLUE SLIDE', isCorrect: false },
      Y: { color: 'yellow', label: 'YELLOW SLIDE', isCorrect: false },
      G: { color: 'green', label: 'GREEN SLIDE', isCorrect: false },
    };

    let collectIdx = 0;

    for (let gz = 0; gz < rows; gz++) {
      for (let gx = 0; gx < cols; gx++) {
        const ch = grid[gz][gx];
        const { x, z } = cellToWorld(gx, gz);

        if (ch === '#') {
          const box = new THREE.BoxGeometry(cs, wh, cs);
          box.translate(x, wh / 2, z);
          wallGeos.push(box);
        } else {
          this.walkableCells.push({ gx, gz });

          // Ceiling light spacing every ~3 cells
          if ((gx + gz) % 4 === 0 && gx % 2 === 1) {
            lightPanelPositions.push({ x, z, idx: gx * 31 + gz });
          }

          if (ch === 'P') {
            this.playerPos.set(x, 0, z);
            this.cameraYaw = Math.PI;
            this.playerYaw = Math.PI;
          } else if (ch === 'E') {
            this.entityPos.set(x, 0, z);
          } else if (ch === 'C') {
            collectIdx += 1;
            const mesh =
              level.id === 1
                ? createBloodStickModel()
                : level.id === 2
                  ? createEyeballModel()
                  : createVoidKeyModel();
            mesh.position.set(x, 0, z);
            this.worldGroup.add(mesh);
            this.collectibles.push({
              id: `collect-${collectIdx}`,
              mesh,
              x,
              z,
              collected: false,
            });
          } else if (ch === 'X') {
            const rig = level.id === 3 ? createPortalModel() : createExitDoorModel();
            rig.group.position.set(x, 0, z);
            this.worldGroup.add(rig.group);
            this.exitRig = rig;
            this.exitPos.set(x, z);
          } else if (ch in slideLookup) {
            const info = slideLookup[ch];
            const slideMesh = createSlideModel(info.color, info.label);
            slideMesh.position.set(x, 0, z);
            this.worldGroup.add(slideMesh);
            this.slides.push({
              def: {
                id: `slide-${info.color}`,
                color: info.color,
                label: info.label,
                gridX: gx,
                gridZ: gz,
                isCorrect: info.isCorrect,
              },
              mesh: slideMesh,
              x,
              z,
            });
          } else if (ch === 'D' && level.theme.style !== 'yellow-backrooms') {
            const decor = createDecorationModel(
              this.textures.runeTex,
              level.theme.style,
            );
            decor.position.set(x, 0, z);
            this.worldGroup.add(decor);
          }
        }
      }
    }

    // Merge all walls into one draw call
    if (wallGeos.length > 0) {
      const mergedWalls = mergeGeometries(wallGeos, false);
      wallGeos.forEach((g) => g.dispose());
      const wallMat = new THREE.MeshStandardMaterial({
        map: this.textures.wallTex,
        roughness: 0.9,
        metalness: 0.03,
      });
      const wallMesh = new THREE.Mesh(mergedWalls, wallMat);
      wallMesh.receiveShadow = true;
      wallMesh.castShadow = true;
      this.worldGroup.add(wallMesh);
    }

    // Floor & Ceiling spans
    const worldW = cols * cs;
    const worldH = rows * cs;
    this.textures.floorTex.repeat.set(cols, rows);
    this.textures.ceilingTex.repeat.set(cols, rows);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(worldW, worldH),
      new THREE.MeshStandardMaterial({
        map: this.textures.floorTex,
        roughness: 0.95,
        metalness: 0.0,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.worldGroup.add(floor);

    const ceil = new THREE.Mesh(
      new THREE.PlaneGeometry(worldW, worldH),
      new THREE.MeshStandardMaterial({
        map: this.textures.ceilingTex,
        roughness: 0.88,
        metalness: 0.04,
      }),
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = wh;
    this.worldGroup.add(ceil);

    // Ceiling fluorescent / industrial fixtures
    const panelGeo = new THREE.BoxGeometry(1.3, 0.08, 1.3);
    const panelMat = new THREE.MeshStandardMaterial({
      map: this.textures.lightPanelTex,
      emissiveMap: this.textures.lightPanelTex,
      emissive: new THREE.Color(level.theme.lightColor),
      emissiveIntensity: level.id === 1 ? 1.5 : 1.1,
      roughness: 0.3,
    });

    const panelInstanced = new THREE.InstancedMesh(
      panelGeo,
      panelMat,
      Math.max(1, lightPanelPositions.length),
    );
    const dummy = new THREE.Object3D();
    lightPanelPositions.forEach((pos, idx) => {
      dummy.position.set(pos.x, wh - 0.04, pos.z);
      dummy.updateMatrix();
      panelInstanced.setMatrixAt(idx, dummy.matrix);

      // Budget point lights every other panel to keep shader fast
      if (idx % 2 === 0) {
        const useAccent = level.id !== 1 && idx % 6 === 0;
        const pt = new THREE.PointLight(
          useAccent ? level.theme.accentLightColor : level.theme.lightColor,
          level.theme.lightIntensity,
          14,
          1.7,
        );
        pt.position.set(pos.x, wh - 0.35, pos.z);
        this.worldGroup.add(pt);
        this.flickerLights.push({
          light: pt,
          baseIntensity: level.theme.lightIntensity,
          seed: pos.idx,
        });
      }
    });
    panelInstanced.instanceMatrix.needsUpdate = true;
    panelInstanced.computeBoundingSphere();
    this.worldGroup.add(panelInstanced);

    // Spawn Player, Bot Squad Friends, & Entity
    this.player = createPlayerModel(this.textures.steveHeadTex);
    this.player.group.position.copy(this.playerPos);
    this.player.group.rotation.y = this.playerYaw;
    this.worldGroup.add(this.player.group);

    // Spawn 4-10 Bot Friends in nearby walkable cells around Player
    const clampedBots = botCount > 0 ? Math.max(4, Math.min(10, botCount)) : 0;
    if (clampedBots > 0) {
      const pCell = this.worldToGrid(this.playerPos.x, this.playerPos.z);
      const nearCells = this.walkableCells
        .filter((c) => {
          const d = Math.hypot(c.gx - pCell.gx, c.gz - pCell.gz);
          return d >= 0.5 && d <= 4.5;
        })
        .sort(
          (a, b) =>
            Math.hypot(a.gx - pCell.gx, a.gz - pCell.gz) -
            Math.hypot(b.gx - pCell.gx, b.gz - pCell.gz),
        );

      for (let i = 0; i < clampedBots; i++) {
        const spawnCell = nearCells[i % Math.max(1, nearCells.length)] ?? pCell;
        const w = this.gridToWorld(spawnCell.gx, spawnCell.gz);
        const angle = (i / clampedBots) * Math.PI * 2;
        const jitterX = Math.cos(angle) * 0.65;
        const jitterZ = Math.sin(angle) * 0.65;
        const spawnX = this.isWalkableWorld(w.x + jitterX, w.z + jitterZ, 0.35)
          ? w.x + jitterX
          : w.x;
        const spawnZ = this.isWalkableWorld(w.x + jitterX, w.z + jitterZ, 0.35)
          ? w.z + jitterZ
          : w.z;

        const rig = createBotFriendModel(this.textures.steveHeadTex, i);
        rig.group.position.set(spawnX, 0, spawnZ);
        const botGetsStick = i % 3 === 0;
        rig.setHasBaseballStick(botGetsStick);
        this.worldGroup.add(rig.group);

        const initialTarget =
          this.collectibles.length > 0
            ? this.collectibles[i % this.collectibles.length].id
            : null;

        this.bots.push({
          id: `bot-${i}`,
          rig,
          pos: new THREE.Vector3(spawnX, 0, spawnZ),
          yaw: Math.PI,
          walkCycle: i * 0.7,
          alive: true,
          injured: false,
          bandaged: false,
          hasBaseballStick: botGetsStick,
          stickCooldown: 0,
          stickSwingTimer: 0,
          collectedByBot: 0,
          status: 'searching',
          path: [],
          recalcTimer: 0.2 + i * 0.14,
          targetCollectId: initialTarget,
          fleeTarget: null,
          announcedExit: false,
          speed: 2.95 + (i % 4) * 0.22,
        });
      }
      this.pushSquadFeed(
        `Squad of ${clampedBots} friends joined! Find Bandages to heal injured friends.`,
        'info',
      );
    }

    // Spawn 5 collectible Bandage rolls across corridors & near spawn
    const candidateCells = this.walkableCells.filter((c) => {
      const ch = grid[c.gz][c.gx];
      return ch === '.';
    });
    const bandageTargetCount = 5;
    const pCell = this.worldToGrid(this.playerPos.x, this.playerPos.z);
    // Pick 1 bandage close to spawn so player can spot it quickly, and 4 spread across the map
    const nearSpawnCell = candidateCells
      .filter((c) => {
        const d = Math.hypot(c.gx - pCell.gx, c.gz - pCell.gz);
        return d >= 1.5 && d <= 4.5;
      })
      .sort(
        (a, b) =>
          Math.hypot(a.gx - pCell.gx, a.gz - pCell.gz) -
          Math.hypot(b.gx - pCell.gx, b.gz - pCell.gz),
      )[0];

    const chosenBandageCells: Array<{ gx: number; gz: number }> = [];
    if (nearSpawnCell) {
      chosenBandageCells.push(nearSpawnCell);
    }
    const stride = Math.max(1, Math.floor(candidateCells.length / 6));
    for (
      let idx = Math.floor(stride / 2);
      idx < candidateCells.length && chosenBandageCells.length < bandageTargetCount;
      idx += stride
    ) {
      const cell = candidateCells[idx];
      const tooClose = chosenBandageCells.some(
        (existing) => Math.hypot(existing.gx - cell.gx, existing.gz - cell.gz) < 3.5,
      );
      if (!tooClose) {
        chosenBandageCells.push(cell);
      }
    }

    chosenBandageCells.forEach((cell, idx) => {
      const w = this.gridToWorld(cell.gx, cell.gz);
      const mesh = createBandageModel();
      mesh.position.set(w.x, 0, w.z);
      this.worldGroup.add(mesh);
      this.bandages.push({
        id: `bandage-${idx + 1}`,
        mesh,
        x: w.x,
        z: w.z,
        collected: false,
      });
    });

    // Spawn 8 interactive Lockers placed flush against corridor walls with randomized loot
    const wallDirs = [
      { dx: 0, dz: 1, rotY: 0, offX: 0, offZ: cs * 0.5 - 0.42 },
      { dx: 0, dz: -1, rotY: Math.PI, offX: 0, offZ: -(cs * 0.5 - 0.42) },
      { dx: 1, dz: 0, rotY: Math.PI / 2, offX: cs * 0.5 - 0.42, offZ: 0 },
      { dx: -1, dz: 0, rotY: -Math.PI / 2, offX: -(cs * 0.5 - 0.42), offZ: 0 },
    ];
    const lockerCandidates = candidateCells.filter((c) => {
      const distP = Math.hypot(c.gx - pCell.gx, c.gz - pCell.gz);
      if (distP < 1.2) return false;
      return wallDirs.some((d) => this.isWallCell(c.gx + d.dx, c.gz + d.dz));
    });

    const chosenLockerPlacements: Array<{
      gx: number;
      gz: number;
      rotY: number;
      x: number;
      z: number;
    }> = [];

    const addLockerCandidate = (c: { gx: number; gz: number }) => {
      const dir = wallDirs.find((d) => this.isWallCell(c.gx + d.dx, c.gz + d.dz));
      if (!dir) return;
      const w = this.gridToWorld(c.gx, c.gz);
      chosenLockerPlacements.push({
        gx: c.gx,
        gz: c.gz,
        rotY: dir.rotY,
        x: w.x + dir.offX,
        z: w.z + dir.offZ,
      });
    };

    // First locker near spawn so player can immediately find & open one
    const firstLockerCell = lockerCandidates
      .filter((c) => {
        const d = Math.hypot(c.gx - pCell.gx, c.gz - pCell.gz);
        return d >= 1.2 && d <= 3.8;
      })
      .sort(
        (a, b) =>
          Math.hypot(a.gx - pCell.gx, a.gz - pCell.gz) -
          Math.hypot(b.gx - pCell.gx, b.gz - pCell.gz),
      )[0];
    if (firstLockerCell) {
      addLockerCandidate(firstLockerCell);
    }

    const lockerStride = Math.max(1, Math.floor(lockerCandidates.length / 10));
    for (
      let idx = 0;
      idx < lockerCandidates.length && chosenLockerPlacements.length < 8;
      idx += lockerStride
    ) {
      const cell = lockerCandidates[idx];
      const tooClose = chosenLockerPlacements.some(
        (existing) => Math.hypot(existing.gx - cell.gx, existing.gz - cell.gz) < 3.0,
      );
      if (!tooClose) {
        addLockerCandidate(cell);
      }
    }

    // Randomized loot pool including empty lockers + survival gear
    const lootPool: LockerItemType[] = [
      'baseball-stick',
      'gun',
      'energy-booster',
      'bandage',
      'empty',
      'energy-booster',
      'gun',
      'empty',
    ];
    for (let i = lootPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lootPool[i], lootPool[j]] = [lootPool[j], lootPool[i]];
    }
    // Occasionally swap an extra slot randomly for variety
    if (Math.random() < 0.45) {
      lootPool[0] = 'baseball-stick';
    }

    chosenLockerPlacements.forEach((loc, idx) => {
      const loot = lootPool[idx % lootPool.length];
      const rig = createLockerModel(loot);
      rig.group.position.set(loc.x, 0, loc.z);
      rig.group.rotation.y = loc.rotY;
      this.worldGroup.add(rig.group);
      this.lockers.push({
        id: `locker-${idx + 1}`,
        rig,
        x: loc.x,
        z: loc.z,
        loot,
        lootTaken: loot === 'empty',
        isOpen: false,
        openProgress: 0,
      });
    });

    this.entity =
      level.id === 2
        ? createSpiderEyeEntityModel(level.theme.accentLightColor)
        : createEntityModel(this.textures.entityFaceTex, level.theme.accentLightColor);
    this.entity.group.position.copy(this.entityPos);
    this.worldGroup.add(this.entity.group);

    // Start level ambient audio
    this.audio.startAmbient(level.theme.style);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.emitHud(true);
  }

  private pushSquadFeed(text: string, tone: SquadFeedItem['tone']): void {
    this.squadFeed = [
      { id: this.feedSeq++, text, tone },
      ...this.squadFeed,
    ].slice(0, 4);
  }

  private collectItem(item: CollectibleItem, collectorName: string | null): void {
    if (item.collected || !this.activeLevel) return;
    item.collected = true;
    item.mesh.visible = false;
    this.collectedCount += 1;
    this.audio.playCollect();

    if (collectorName) {
      this.pushSquadFeed(
        `${collectorName} collected ${this.activeLevel.collectibleName}! (${this.collectedCount}/${this.activeLevel.collectibleCount})`,
        'collect',
      );
    }

    if (this.collectedCount >= this.activeLevel.collectibleCount) {
      this.exitUnlocked = true;
      this.exitRig?.setUnlocked(true);
      this.bannerMessage = this.activeLevel.exitInstruction;
      this.bannerTimer = 5.5;
      this.audio.playUnlock();
      if (this.bots.length > 0) {
        this.pushSquadFeed(
          this.activeLevel.id === 2
            ? 'Squad: All Eyeballs found! Follow us to the RED SLIDE!'
            : 'Squad: All items found! Head to the Exit!',
          'exit',
        );
      }
    } else {
      this.bannerMessage = collectorName
        ? `${collectorName} found a ${this.activeLevel.collectibleName}! (${this.collectedCount}/${this.activeLevel.collectibleCount})`
        : `${this.activeLevel.collectibleName} collected (${this.collectedCount}/${this.activeLevel.collectibleCount})`;
      this.bannerTimer = 2.8;
    }
    this.emitHud(true);
  }

  private worldToGrid(x: number, z: number): { gx: number; gz: number } {
    if (!this.activeLevel) return { gx: 0, gz: 0 };
    const cols = this.activeLevel.grid[0].length;
    const rows = this.activeLevel.grid.length;
    const cs = this.activeLevel.cellSize;
    return {
      gx: Math.floor(x / cs + cols / 2),
      gz: Math.floor(z / cs + rows / 2),
    };
  }

  private gridToWorld(gx: number, gz: number): { x: number; z: number } {
    if (!this.activeLevel) return { x: 0, z: 0 };
    const cols = this.activeLevel.grid[0].length;
    const rows = this.activeLevel.grid.length;
    const cs = this.activeLevel.cellSize;
    return {
      x: (gx - cols / 2 + 0.5) * cs,
      z: (gz - rows / 2 + 0.5) * cs,
    };
  }

  private isWallCell(gx: number, gz: number): boolean {
    if (!this.activeLevel) return true;
    const grid = this.activeLevel.grid;
    if (gz < 0 || gz >= grid.length || gx < 0 || gx >= grid[0].length) return true;
    return grid[gz][gx] === '#';
  }

  private isWalkableWorld(x: number, z: number, radius: number): boolean {
    const offsets = [
      [radius, radius],
      [-radius, radius],
      [radius, -radius],
      [-radius, -radius],
    ];
    for (const [ox, oz] of offsets) {
      const { gx, gz } = this.worldToGrid(x + ox, z + oz);
      if (this.isWallCell(gx, gz)) return false;
    }
    return true;
  }

  private hasLineOfSight(x1: number, z1: number, x2: number, z2: number): boolean {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const dist = Math.hypot(dx, dz);
    const steps = Math.ceil(dist / 0.7);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const { gx, gz } = this.worldToGrid(x1 + dx * t, z1 + dz * t);
      if (this.isWallCell(gx, gz)) return false;
    }
    return true;
  }

  private computeBfsPath(
    startGx: number,
    startGz: number,
    goalGx: number,
    goalGz: number,
  ): Array<{ gx: number; gz: number }> {
    if (startGx === goalGx && startGz === goalGz) return [];
    const grid = this.activeLevel?.grid;
    if (!grid) return [];
    const rows = grid.length;
    const cols = grid[0].length;
    const visited = new Uint8Array(rows * cols);
    const parent = new Int32Array(rows * cols).fill(-1);
    const queue: number[] = [];

    const startIdx = startGz * cols + startGx;
    const goalIdx = goalGz * cols + goalGx;
    visited[startIdx] = 1;
    queue.push(startIdx);

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    let found = false;
    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++];
      if (curr === goalIdx) {
        found = true;
        break;
      }
      const cx = curr % cols;
      const cz = Math.floor(curr / cols);
      for (const [dx, dz] of dirs) {
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx < 0 || nx >= cols || nz < 0 || nz >= rows) continue;
        if (grid[nz][nx] === '#') continue;
        const nIdx = nz * cols + nx;
        if (!visited[nIdx]) {
          visited[nIdx] = 1;
          parent[nIdx] = curr;
          queue.push(nIdx);
        }
      }
    }

    if (!found) return [];
    const path: Array<{ gx: number; gz: number }> = [];
    let trace = goalIdx;
    while (trace !== -1 && trace !== startIdx) {
      path.push({ gx: trace % cols, gz: Math.floor(trace / cols) });
      trace = parent[trace];
    }
    path.reverse();
    return path;
  }

  private tryJump(): void {
    if (this.isGrounded) {
      this.playerVelY = 6.2;
      this.isGrounded = false;
      this.audio.playJump();
    }
  }

  private getNearestInjuredBot(): BotActor | null {
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    let best: BotActor | null = null;
    let bestDist = 2.85;
    for (const bot of this.bots) {
      if (!bot.alive || !bot.injured) continue;
      const d = Math.hypot(bot.pos.x - px, bot.pos.z - pz);
      if (d < bestDist) {
        bestDist = d;
        best = bot;
      }
    }
    return best;
  }

  private collectBandage(bandage: BandagePickup): void {
    if (bandage.collected) return;
    bandage.collected = true;
    bandage.mesh.visible = false;
    this.bandageCount += 1;
    this.audio.playBandagePickup();
    this.bannerMessage = `Bandage collected! (${this.bandageCount} in inventory)`;
    this.bannerTimer = 2.6;
    this.pushSquadFeed(`Picked up a Bandage (${this.bandageCount} available).`, 'info');
    this.emitHud(true);
  }

  private getLootLabel(loot: LockerItemType): string {
    switch (loot) {
      case 'baseball-stick':
        return 'Baseball Stick';
      case 'gun':
        return 'Gun (+3 Ammo)';
      case 'bandage':
        return 'Bandage';
      case 'energy-booster':
        return 'Energy Booster';
      default:
        return 'Empty';
    }
  }

  private collectLockerLoot(locker: LockerEntity): void {
    if (locker.lootTaken || locker.loot === 'empty') return;
    locker.lootTaken = true;
    locker.rig.setLootTaken();

    if (locker.loot === 'baseball-stick') {
      this.hasBaseballStick = true;
      this.equippedSlot = 'baseball-stick';
      this.player?.setEquippedItem?.('baseball-stick');
      this.audio.playCollect();
      this.bannerMessage = 'Picked up Baseball Stick! Press [Q] or Right-Click to stun the Entity!';
      this.pushSquadFeed('Found a Baseball Stick in a locker!', 'info');
    } else if (locker.loot === 'gun') {
      this.hasGun = true;
      this.gunAmmo += 3;
      this.equippedSlot = 'gun';
      this.player?.setEquippedItem?.('gun');
      this.audio.playCollect();
      this.bannerMessage = `Picked up Gun (+3 Ammo)! Total Ammo: ${this.gunAmmo}`;
      this.pushSquadFeed(`Found a Gun (+3 Ammo) in a locker!`, 'info');
    } else if (locker.loot === 'bandage') {
      this.bandageCount += 1;
      this.audio.playBandagePickup();
      this.bannerMessage = `Picked up Bandage! (${this.bandageCount} in backpack)`;
      this.pushSquadFeed(`Found a Bandage in a locker (${this.bandageCount} total).`, 'info');
    } else if (locker.loot === 'energy-booster') {
      this.energyBoosterCount += 1;
      this.audio.playBandagePickup();
      this.bannerMessage = `Picked up Energy Booster! Press [4] for a speed burst!`;
      this.pushSquadFeed(`Found an Energy Booster in a locker!`, 'info');
    }
    this.bannerTimer = 3.0;
    this.emitHud(true);
  }

  private getNearestInteractable(): {
    prompt: string;
    action: () => void;
  } | null {
    if (!this.activeLevel) return null;
    const px = this.playerPos.x;
    const pz = this.playerPos.z;

    // 1. Nearby mission collectibles
    for (const item of this.collectibles) {
      if (item.collected) continue;
      if (Math.hypot(item.x - px, item.z - pz) < 2.65) {
        return {
          prompt: `[E] Collect ${this.activeLevel.collectibleName}`,
          action: () => {
            this.collectItem(item, null);
          },
        };
      }
    }

    // 2. Nearby Bandage rolls
    for (const bandage of this.bandages) {
      if (bandage.collected) continue;
      if (Math.hypot(bandage.x - px, bandage.z - pz) < 2.55) {
        return {
          prompt: '[E] Collect Bandage',
          action: () => {
            this.collectBandage(bandage);
          },
        };
      }
    }

    // 3. Nearby Interactive Lockers (Open -> Take Loot -> Close)
    for (const locker of this.lockers) {
      if (Math.hypot(locker.x - px, locker.z - pz) < 2.55) {
        if (!locker.isOpen) {
          return {
            prompt: '[E] Open Locker',
            action: () => {
              locker.isOpen = true;
              this.audio.playLockerOpen();
              if (locker.loot === 'empty' || locker.lootTaken) {
                this.bannerMessage = 'Locker is empty...';
                this.bannerTimer = 2.0;
              } else {
                this.bannerMessage = `Locker opened! Found ${this.getLootLabel(locker.loot)}!`;
                this.bannerTimer = 2.6;
              }
              this.emitHud(true);
            },
          };
        }
        if (!locker.lootTaken && locker.loot !== 'empty') {
          return {
            prompt: `[E] Take ${this.getLootLabel(locker.loot)}`,
            action: () => {
              this.collectLockerLoot(locker);
            },
          };
        }
        return {
          prompt: '[E] Close Locker',
          action: () => {
            locker.isOpen = false;
            this.audio.playLockerClose();
            this.emitHud(true);
          },
        };
      }
    }

    // 4. Level 2 colored slides
    if (this.activeLevel.id === 2) {
      for (const s of this.slides) {
        if (Math.hypot(s.x - px, s.z - pz) < 2.95) {
          return {
            prompt: `[E] Enter ${s.def.label}`,
            action: () => {
              if (!this.exitUnlocked) {
                this.bannerMessage = `COLLECT ALL 3 EYEBALLS FIRST! (${this.collectedCount}/3)`;
                this.bannerTimer = 3.0;
                this.emitHud(true);
                return;
              }
              if (s.def.isCorrect) {
                this.mode = 'frozen';
                this.audio.stopAmbient();
                this.audio.playVictory();
                if (document.pointerLockElement === this.renderer.domElement) {
                  document.exitPointerLock?.();
                }
                this.callbacks.onVictory(this.elapsedSeconds);
              } else {
                this.triggerJumpscare(`WRONG SLIDE (${s.def.label})!`);
              }
            },
          };
        }
      }
    }

    // 5. Level 1 & Level 3 Exit Door / Portal
    if (this.exitRig && Math.hypot(this.exitPos.x - px, this.exitPos.y - pz) < 2.9) {
      return {
        prompt: this.exitUnlocked
          ? `[E] Escape through ${this.activeLevel.id === 3 ? 'Void Portal' : 'Exit Door'}`
          : `[LOCKED] Need ${this.activeLevel.collectibleCount - this.collectedCount} more ${this.activeLevel.collectibleName}`,
        action: () => {
          if (!this.exitUnlocked) {
            this.bannerMessage = `EXIT LOCKED — COLLECT ALL ${this.activeLevel!.collectibleCount} ${this.activeLevel!.collectiblePlural}!`;
            this.bannerTimer = 2.8;
            this.emitHud(true);
            return;
          }
          this.mode = 'frozen';
          this.audio.stopAmbient();
          this.audio.playVictory();
          if (document.pointerLockElement === this.renderer.domElement) {
            document.exitPointerLock?.();
          }
          this.callbacks.onVictory(this.elapsedSeconds);
        },
      };
    }

    return null;
  }

  private tryInteract(): void {
    const nearest = this.getNearestInteractable();
    if (nearest) {
      nearest.action();
      return;
    }
    // Fallback: pressing E near an injured friend also initiates bandage rescue
    if (this.getNearestInjuredBot()) {
      this.triggerHealFriend();
    }
  }

  private triggerJumpscare(reason: string): void {
    if (this.mode === 'jumpscare' || this.mode === 'frozen') return;
    this.mode = 'jumpscare';
    this.jumpscareTimer = 1.15;
    this.jumpscareReason = reason;
    this.audio.stopAmbient();
    this.audio.playJumpscare();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.callbacks.onJumpscare(reason);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.08);
      const elapsed = this.clock.elapsedTime;

      if (this.mode === 'menu') {
        this.updateMenuDiorama(dt, elapsed);
      } else if (this.mode === 'level' && !this.paused) {
        this.updateGameplay(dt, elapsed);
      } else if (this.mode === 'jumpscare') {
        this.updateJumpscare(dt, elapsed);
      }

      this.renderer.render(this.scene, this.camera);
      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateMenuDiorama(_dt: number, elapsed: number): void {
    // Flickering Backrooms lights
    for (const fl of this.menuFlickerLights) {
      const pulse =
        Math.sin(elapsed * 7.5 + fl.seed) * Math.sin(elapsed * 19.3 + fl.seed);
      fl.light.intensity = pulse > 0.72 ? fl.baseIntensity * 0.28 : fl.baseIntensity;
    }

    // Steve-like survivor looking cautiously down the corridor
    if (this.menuPlayer) {
      this.menuPlayer.head.rotation.y = Math.sin(elapsed * 0.9) * 0.28;
      this.menuPlayer.rightArm.rotation.x = 0.35 + Math.sin(elapsed * 1.5) * 0.05;
      this.menuPlayer.leftArm.rotation.x = Math.sin(elapsed * 1.1) * 0.05;
    }

    // Squad bot friends looking around nervously
    this.menuBots.forEach((bot, idx) => {
      bot.head.rotation.y = Math.sin(elapsed * 0.8 + idx * 1.3) * 0.35;
      bot.rightArm.rotation.x = 0.45 + Math.sin(elapsed * 1.2 + idx) * 0.06;
    });

    // Shadowy entity twitching in the distant mist
    if (this.menuEntity) {
      this.menuEntity.head.rotation.z = Math.sin(elapsed * 11) * 0.08;
      this.menuEntity.group.position.x = -0.9 + Math.sin(elapsed * 0.65) * 0.35;
    }

    // Subtle handheld camera sway
    this.camera.position.x = Math.sin(elapsed * 0.45) * 0.14;
    this.camera.position.y = 1.72 + Math.cos(elapsed * 0.7) * 0.05;
    this.camera.lookAt(0.1, 1.28, -2.5);
  }

  private updateJumpscare(dt: number, elapsed: number): void {
    this.jumpscareTimer -= dt;
    if (this.entity) {
      // Snap entity right in front of the camera glaring at player
      const dirX = -Math.sin(this.cameraYaw);
      const dirZ = -Math.cos(this.cameraYaw);
      if (this.entity.isSpiderEye) {
        this.entity.group.position.set(
          this.camera.position.x + dirX * 1.55,
          this.camera.position.y - 1.68,
          this.camera.position.z + dirZ * 1.55,
        );
        this.entity.group.rotation.y = this.cameraYaw + Math.PI;
        this.entity.updateSpider?.(
          dt,
          elapsed,
          6,
          true,
          false,
          0,
          0.3,
          this.camera.position,
          this.entity.group.position,
          this.entity.group.rotation.y,
        );
      } else {
        this.entity.group.position.set(
          this.camera.position.x + dirX * 1.15,
          this.camera.position.y - 2.38,
          this.camera.position.z + dirZ * 1.15,
        );
        this.entity.group.rotation.y = this.cameraYaw + Math.PI;
        this.entity.head.rotation.z = Math.sin(elapsed * 45) * 0.22;
        this.entity.leftArm.rotation.x = 1.2;
        this.entity.rightArm.rotation.x = 1.2;
      }
    }
    this.camera.position.x += (Math.random() - 0.5) * 0.16;
    this.camera.position.y += (Math.random() - 0.5) * 0.16;

    if (this.jumpscareTimer <= 0) {
      this.mode = 'frozen';
      this.callbacks.onGameOver(this.jumpscareReason);
    }
  }

  private updateGameplay(dt: number, elapsed: number): void {
    if (!this.activeLevel || !this.player || !this.entity) return;

    this.elapsedSeconds += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerMessage = null;
      }
    }

    // 1. Player Movement Input
    let inForward = 0;
    let inRight = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) inForward += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) inForward -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) inRight += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) inRight -= 1;

    inForward += this.mobileInput.moveY;
    inRight += this.mobileInput.moveX;

    const inputLen = Math.hypot(inForward, inRight);
    const moving = inputLen > 0.08;
    if (inputLen > 1) {
      inForward /= inputLen;
      inRight /= inputLen;
    }

    if (this.stickCooldown > 0) {
      this.stickCooldown = Math.max(0, this.stickCooldown - dt);
    }
    if (this.stickSwingTimer > 0) {
      this.stickSwingTimer = Math.max(0, this.stickSwingTimer - dt);
      if (this.stickSwingTimer <= 0) {
        this.player.setEquippedItem?.(this.equippedSlot);
      }
    }
    if (this.speedBoostTimer > 0) {
      this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    }
    if (this.radarCooldown > 0) {
      this.radarCooldown = Math.max(0, this.radarCooldown - dt);
    }
    this.radarNoiseSeed += dt * 0.75;

    // Track real-time Entity approach for Radar blinking indicator
    const currentEntityDist = Math.hypot(
      this.entityPos.x - this.playerPos.x,
      this.entityPos.z - this.playerPos.z,
    );
    if (currentEntityDist < this.prevEntityDist - 0.015) {
      this.entityApproaching = true;
    } else if (currentEntityDist > this.prevEntityDist + 0.015) {
      this.entityApproaching = false;
    }
    this.prevEntityDist = currentEntityDist;

    if (this.radarOpen && currentEntityDist < 9.5) {
      this.radarPingTimer -= dt;
      if (this.radarPingTimer <= 0) {
        this.radarPingTimer = 1.35;
        this.audio.playRadarPing(true);
      }
    }

    const wantsSprint =
      Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.mobileInput.sprint) &&
      moving;
    const isSprinting = wantsSprint && this.stamina > 0.05;

    if (isSprinting) {
      const drainRate = this.speedBoostTimer > 0 ? 0.11 : 0.22;
      this.stamina = Math.max(0, this.stamina - dt * drainRate);
    } else {
      this.stamina = Math.min(1, this.stamina + dt * 0.16);
    }

    if (this.playerSnareTimer > 0) {
      this.playerSnareTimer = Math.max(0, this.playerSnareTimer - dt * (moving ? 1.55 : 1.0));
    }
    const snareMultiplier = this.playerSnareTimer > 0 ? 0.45 : 1.0;
    const speedMultiplier = (this.speedBoostTimer > 0 ? 1.36 : 1.0) * snareMultiplier;
    const moveSpeed = (isSprinting ? 6.8 : 4.25) * speedMultiplier;

    if (moving) {
      const fwdX = -Math.sin(this.cameraYaw);
      const fwdZ = -Math.cos(this.cameraYaw);
      const rightX = Math.cos(this.cameraYaw);
      const rightZ = -Math.sin(this.cameraYaw);

      const moveX = fwdX * inForward + rightX * inRight;
      const moveZ = fwdZ * inForward + rightZ * inRight;
      const mag = Math.hypot(moveX, moveZ) || 1;
      const vx = (moveX / mag) * moveSpeed * dt;
      const vz = (moveZ / mag) * moveSpeed * dt;

      // Sliding circle-vs-grid collision
      const radius = 0.42;
      if (this.isWalkableWorld(this.playerPos.x + vx, this.playerPos.z, radius)) {
        this.playerPos.x += vx;
      }
      if (this.isWalkableWorld(this.playerPos.x, this.playerPos.z + vz, radius)) {
        this.playerPos.z += vz;
      }

      // Smoothly orient character toward movement vector
      const targetYaw = Math.atan2(-moveX, -moveZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-12 * dt));

      // Limb walk cycle + footsteps
      this.walkCycle += dt * (isSprinting ? 14 : 9) * speedMultiplier;
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0 && this.isGrounded) {
        this.footstepTimer = (isSprinting ? 0.28 : 0.44) / speedMultiplier;
        this.audio.playFootstep(isSprinting);
      }
    } else {
      this.walkCycle = 0;
    }

    // Vertical Jump & Gravity
    if (!this.isGrounded || this.playerVelY !== 0) {
      this.playerVelY -= 18 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= 0) {
        this.playerPos.y = 0;
        this.playerVelY = 0;
        this.isGrounded = true;
      }
    }

    // Apply player transform & animation (plus melee bat swing)
    this.player.group.position.copy(this.playerPos);
    this.player.group.rotation.y = this.playerYaw;
    const swing = moving ? Math.sin(this.walkCycle) * (isSprinting ? 0.78 : 0.52) : 0;
    this.player.leftLeg.rotation.x = swing;
    this.player.rightLeg.rotation.x = -swing;
    this.player.leftArm.rotation.x = -swing * 0.8;
    if (this.stickSwingTimer > 0) {
      const p = 1 - this.stickSwingTimer / 0.42;
      this.player.rightArm.rotation.x = 1.75 - Math.sin(p * Math.PI) * 2.35;
      this.player.rightArm.rotation.z = -0.35 * Math.sin(p * Math.PI);
    } else {
      this.player.rightArm.rotation.z = 0;
      this.player.rightArm.rotation.x =
        (this.equippedSlot === 'gun' ? 1.1 : 0.55) + swing * 0.25;
    }

    // 2. Third-Person Wall-Safe Camera
    const camDist = 3.25;
    const camHeight = 1.95;
    _vec3A.set(this.playerPos.x, this.playerPos.y + 1.5, this.playerPos.z);
    const rawCamX =
      this.playerPos.x + Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist;
    const rawCamY = this.playerPos.y + camHeight + Math.sin(this.cameraPitch) * 2.1;
    const rawCamZ =
      this.playerPos.z + Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * camDist;

    // Step along ray to prevent wall clipping
    let safeT = 1.0;
    const steps = 10;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const sx = THREE.MathUtils.lerp(_vec3A.x, rawCamX, t);
      const sz = THREE.MathUtils.lerp(_vec3A.z, rawCamZ, t);
      if (!this.isWalkableWorld(sx, sz, 0.22)) {
        safeT = Math.max(0.18, (i - 1) / steps);
        break;
      }
    }
    _vec3B.set(
      THREE.MathUtils.lerp(_vec3A.x, rawCamX, safeT),
      THREE.MathUtils.clamp(rawCamY, 0.55, this.activeLevel.wallHeight - 0.35),
      THREE.MathUtils.lerp(_vec3A.z, rawCamZ, safeT),
    );
    this.camera.position.lerp(_vec3B, 1 - Math.exp(-18 * dt));
    this.camera.lookAt(
      this.playerPos.x,
      this.playerPos.y + 1.48,
      this.playerPos.z,
    );

    // 3. Animate Collectibles & Bandage Pickups
    for (const item of this.collectibles) {
      if (item.collected) continue;
      const spinner = item.mesh.getObjectByName('spinner');
      if (spinner) {
        spinner.position.y = 1.05 + Math.sin(elapsed * 2.6 + item.x) * 0.14;
        if (this.activeLevel.id === 2) {
          spinner.lookAt(this.playerPos.x, 1.15, this.playerPos.z);
          spinner.rotateY(Math.PI);
        } else {
          spinner.rotation.y += dt * 1.8;
        }
      }
    }

    for (const bandage of this.bandages) {
      if (bandage.collected) continue;
      const spinner = bandage.mesh.getObjectByName('spinner');
      if (spinner) {
        spinner.position.y = 0.85 + Math.sin(elapsed * 2.4 + bandage.x) * 0.12;
        spinner.rotation.y += dt * 1.6;
      }
    }

    // 3a. Animate Lockers (door swing & interior item spin) & Bullet Tracers
    for (const locker of this.lockers) {
      const target = locker.isOpen ? 1 : 0;
      if (Math.abs(locker.openProgress - target) > 0.005) {
        const dir = target > locker.openProgress ? 1 : -1;
        locker.openProgress = THREE.MathUtils.clamp(
          locker.openProgress + dir * dt * 4.8,
          0,
          1,
        );
        locker.rig.setOpenProgress(locker.openProgress);
      }
      if (locker.isOpen && !locker.lootTaken) {
        locker.rig.lootHolder.rotation.y += dt * 1.5;
      }
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      this.tracers[i].life -= dt;
      if (this.tracers[i].life <= 0) {
        const t = this.tracers[i];
        this.worldGroup.remove(t.mesh);
        t.mesh.geometry.dispose();
        (t.mesh.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      }
    }

    // 3b. Active Bandage Wrapping Healing Animation
    if (this.healingBot) {
      const target = this.healingBot;
      const distToFriend = Math.hypot(
        target.pos.x - this.playerPos.x,
        target.pos.z - this.playerPos.z,
      );
      if (!target.alive || !target.injured || distToFriend > 3.5) {
        target.rig.setBandageProgress(0, target.bandaged);
        this.healingBot = null;
        this.healingTimer = 0;
      } else {
        this.healingTimer += dt;
        this.healWrapSoundTimer += dt;
        if (this.healWrapSoundTimer >= 0.48 && this.healingTimer < this.HEAL_DURATION - 0.15) {
          this.healWrapSoundTimer = 0;
          this.audio.playHealWrap();
        }
        const progress = THREE.MathUtils.clamp(this.healingTimer / this.HEAL_DURATION, 0, 1);
        target.rig.setBandageProgress(progress, false);

        // Orient player toward injured friend and animate wrapping arm motion
        const faceYaw = Math.atan2(
          -(target.pos.x - this.playerPos.x),
          -(target.pos.z - this.playerPos.z),
        );
        this.playerYaw = faceYaw;
        this.player.group.rotation.y = faceYaw;
        this.player.leftArm.rotation.x = 0.95 + Math.sin(elapsed * 16) * 0.42;
        this.player.rightArm.rotation.x = 0.95 - Math.sin(elapsed * 16) * 0.42;

        if (progress >= 1) {
          this.bandageCount = Math.max(0, this.bandageCount - 1);
          target.injured = false;
          target.bandaged = true;
          target.status = 'searching';
          target.rig.group.rotation.z = 0;
          target.rig.setInjured(false);
          target.rig.setBandageProgress(1, true);
          this.healingBot = null;
          this.healingTimer = 0;
          this.audio.playHealComplete();
          this.bannerMessage = 'You helped your friend! Your friend has been healed!';
          this.bannerTimer = 3.5;
          this.pushSquadFeed('You helped your friend!', 'heal');
          this.pushSquadFeed(`${target.rig.palette.name} has been healed!`, 'heal');
          this.emitHud(true);
        }
      }
    }

    // 4. Flickering Horror Lights (Level 2 flickers more ominously)
    const flickerThresh = this.activeLevel.id === 2 ? 0.56 : 0.78;
    for (const fl of this.flickerLights) {
      const n = Math.sin(elapsed * 9.1 + fl.seed) * Math.cos(elapsed * 21.7 + fl.seed);
      fl.light.intensity = n > flickerThresh ? fl.baseIntensity * 0.16 : fl.baseIntensity;
    }

    // 5. Squad Bot Friends AI (Collect items, guide to true exit, evade entity)
    this.updateBotFriends(dt, elapsed);

    if (this.spiderAttackCooldown > 0) {
      this.spiderAttackCooldown = Math.max(0, this.spiderAttackCooldown - dt);
    }
    if (this.spiderStrikeAnim > 0) {
      this.spiderStrikeAnim = Math.max(0, this.spiderStrikeAnim - dt);
    }

    // 6. Entity AI (Patrol -> Detect -> Close-Range Aggressive Chase, slower than sprinting player)
    if (this.entityStunTimer > 0) {
      this.entityStunTimer -= dt;
      this.spiderAttackWindup = 0;
      if (this.entity.isSpiderEye && this.entity.updateSpider) {
        this.entity.updateSpider(
          dt,
          elapsed,
          0,
          false,
          true,
          0,
          0,
          this.playerPos,
          this.entityPos,
          this.entityYaw,
        );
      } else {
        this.entity.head.rotation.z = Math.sin(elapsed * 26) * 0.28;
        this.entity.leftArm.rotation.x = -0.35;
        this.entity.rightArm.rotation.x = -0.35;
      }
      this.entity.auraLight.color.setHex(0x38bdf8);
      this.entity.auraLight.intensity = 10;
      const distToPlayer = Math.hypot(
        this.playerPos.x - this.entityPos.x,
        this.playerPos.z - this.entityPos.z,
      );
      const dangerLevel = THREE.MathUtils.clamp(1 - (distToPlayer - 2) / 14, 0, 1);
      this.audio.update(dt, dangerLevel, this.activeLevel.id !== 1);
      this.hudEmitTimer -= dt;
      if (this.hudEmitTimer <= 0) {
        this.hudEmitTimer = 0.08;
        this.emitHud(false, dangerLevel);
      }
      return;
    } else {
      this.entity.auraLight.color.setHex(this.activeLevel.theme.accentLightColor);
    }

    const distToPlayer = Math.hypot(
      this.playerPos.x - this.entityPos.x,
      this.playerPos.z - this.entityPos.z,
    );
    const canSeePlayer =
      distToPlayer < this.activeLevel.entityDetectRange &&
      this.hasLineOfSight(
        this.entityPos.x,
        this.entityPos.z,
        this.playerPos.x,
        this.playerPos.z,
      );
    const hearsPlayer = distToPlayer < (isSprinting ? 10.5 : 6.5);

    // Check if an uninjured alive bot friend is closer & visible to draw aggro naturally
    let targetPos = this.playerPos;
    let targetDist = distToPlayer;
    let targetBot: BotActor | null = null;
    let chasing = canSeePlayer || hearsPlayer;

    for (const bot of this.bots) {
      if (!bot.alive || bot.injured) continue;
      const bDist = Math.hypot(
        bot.pos.x - this.entityPos.x,
        bot.pos.z - this.entityPos.z,
      );
      const seesBot =
        bDist < this.activeLevel.entityDetectRange * 0.85 &&
        this.hasLineOfSight(this.entityPos.x, this.entityPos.z, bot.pos.x, bot.pos.z);
      if ((seesBot || bDist < 6.0) && bDist < targetDist * 0.88) {
        targetDist = bDist;
        targetPos = bot.pos;
        targetBot = bot;
        chasing = true;
      }
    }

    if (chasing && !this.entityAlerted) {
      this.entityAlerted = true;
      this.audio.playEntityAlert();
    } else if (!chasing && distToPlayer > 16) {
      this.entityAlerted = false;
    }

    const eGrid = this.worldToGrid(this.entityPos.x, this.entityPos.z);
    const tGrid = this.worldToGrid(targetPos.x, targetPos.z);

    this.pathRecalcTimer -= dt;
    if (this.pathRecalcTimer <= 0 || this.entityPath.length === 0) {
      this.pathRecalcTimer = chasing ? 0.22 : 0.7;
      if (chasing) {
        this.entityPath = this.computeBfsPath(eGrid.gx, eGrid.gz, tGrid.gx, tGrid.gz);
      } else {
        if (
          !this.patrolTarget ||
          (eGrid.gx === this.patrolTarget.gx && eGrid.gz === this.patrolTarget.gz) ||
          this.entityPath.length === 0
        ) {
          this.patrolTarget =
            this.walkableCells[Math.floor(Math.random() * this.walkableCells.length)] ?? tGrid;
        }
        this.entityPath = this.computeBfsPath(
          eGrid.gx,
          eGrid.gz,
          this.patrolTarget.gx,
          this.patrolTarget.gz,
        );
      }
    }

    // Monster becomes noticeably more aggressive near players while staying slower than sprint (6.8)
    const closeness = THREE.MathUtils.clamp(1 - targetDist / 12, 0, 1);
    const aggressive = chasing && targetDist < 8.5;
    const entitySpeed = chasing
      ? THREE.MathUtils.lerp(
          this.activeLevel.entitySpeedBase + 0.65,
          this.activeLevel.entitySpeedMax,
          closeness,
        )
      : this.activeLevel.entitySpeedBase;
    this.entity.auraLight.intensity = aggressive ? 14 : chasing ? 10 : 7;

    // Level 2 Giant Spider Eye: creepy approach chittering + telegraphed spider-leg snare attack
    let effectiveEntitySpeed = entitySpeed;
    if (this.activeLevel.id === 2 && this.entity.isSpiderEye) {
      if (chasing && distToPlayer < 15) {
        this.spiderChitterTimer -= dt;
        if (this.spiderChitterTimer <= 0) {
          this.spiderChitterTimer = 2.1 + Math.random() * 0.9;
          this.audio.playSpiderChitter();
        }
      }
      if (
        distToPlayer < 5.0 &&
        canSeePlayer &&
        this.spiderAttackCooldown <= 0 &&
        this.spiderAttackWindup <= 0
      ) {
        this.spiderAttackWindup = 0.65;
        this.audio.playSpiderWarning();
        this.bannerMessage = 'WARNING! GIANT SPIDER EYE LUNGING!';
        this.bannerTimer = 1.6;
        this.emitHud(true);
      }
      if (this.spiderAttackWindup > 0) {
        effectiveEntitySpeed = entitySpeed * 0.25;
        this.entity.auraLight.intensity = 18;
        this.spiderAttackWindup -= dt;
        if (this.spiderAttackWindup <= 0) {
          this.spiderAttackWindup = 0;
          this.spiderAttackCooldown = 9.0;
          this.spiderStrikeAnim = 0.35;
          this.audio.playSpiderStrike();
          if (
            distToPlayer < 4.7 &&
            this.hasLineOfSight(
              this.entityPos.x,
              this.entityPos.z,
              this.playerPos.x,
              this.playerPos.z,
            )
          ) {
            this.playerSnareTimer = 2.6;
            this.bannerMessage = 'TRAPPED BY SPIDER LEGS! Keep moving or use Energy Booster!';
            this.bannerTimer = 2.8;
            this.pushSquadFeed('Giant Spider Eye snared you with its legs!', 'danger');
            this.emitHud(true);
          }
        }
      }
    }

    let targetWorldX = targetPos.x;
    let targetWorldZ = targetPos.z;
    const directSight = this.hasLineOfSight(
      this.entityPos.x,
      this.entityPos.z,
      targetPos.x,
      targetPos.z,
    );
    if (directSight && targetDist < 7.5) {
      targetWorldX = targetPos.x;
      targetWorldZ = targetPos.z;
    } else if (this.entityPath.length > 0) {
      const nextCell = this.entityPath[0];
      const w = this.gridToWorld(nextCell.gx, nextCell.gz);
      targetWorldX = w.x;
      targetWorldZ = w.z;
      if (Math.hypot(w.x - this.entityPos.x, w.z - this.entityPos.z) < 0.45) {
        this.entityPath.shift();
      }
    }

    const edx = targetWorldX - this.entityPos.x;
    const edz = targetWorldZ - this.entityPos.z;
    const eMag = Math.hypot(edx, edz);
    if (eMag > 0.05) {
      this.entityPos.x += (edx / eMag) * effectiveEntitySpeed * dt;
      this.entityPos.z += (edz / eMag) * effectiveEntitySpeed * dt;

      const targetEYaw = Math.atan2(-edx, -edz);
      let diff = targetEYaw - this.entityYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.entityYaw += diff * (1 - Math.exp(-10 * dt));
    }

    this.entityWalkCycle += dt * effectiveEntitySpeed * 2.1;
    this.entity.group.position.copy(this.entityPos);
    this.entity.group.rotation.y = this.entityYaw;
    if (this.entity.isSpiderEye && this.entity.updateSpider) {
      this.entity.updateSpider(
        dt,
        elapsed,
        effectiveEntitySpeed,
        chasing,
        false,
        this.spiderAttackWindup,
        this.spiderStrikeAnim,
        this.playerPos,
        this.entityPos,
        this.entityYaw,
      );
    } else {
      const eSwing = Math.sin(this.entityWalkCycle) * (aggressive ? 0.78 : 0.6);
      this.entity.leftLeg.rotation.x = eSwing;
      this.entity.rightLeg.rotation.x = -eSwing;
      this.entity.leftArm.rotation.x = (aggressive ? 1.18 : chasing ? 0.85 : 0.25) - eSwing * 0.45;
      this.entity.rightArm.rotation.x = (aggressive ? 1.18 : chasing ? 0.85 : 0.25) + eSwing * 0.45;
      this.entity.head.rotation.z = Math.sin(elapsed * (aggressive ? 22 : chasing ? 14 : 6)) * 0.14;
    }

    // Automatic Baseball Defense check BEFORE catch/jumpscare: saves player if Baseball Stick ready!
    if (
      distToPlayer < 2.85 &&
      this.hasBaseballStick &&
      this.stickCooldown <= 0 &&
      this.entityStunTimer <= 0
    ) {
      if (this.performBaseballHit(true)) {
        const dangerLevel = THREE.MathUtils.clamp(1 - (distToPlayer - 2) / 14, 0, 1);
        this.audio.update(dt, dangerLevel, this.activeLevel.id !== 1);
        return;
      }
    }

    // Multiplayer Bot Friend Automatic Baseball Defense check
    for (const bot of this.bots) {
      if (!bot.alive || bot.injured || !bot.hasBaseballStick || bot.stickCooldown > 0) continue;
      const bDist = Math.hypot(bot.pos.x - this.entityPos.x, bot.pos.z - this.entityPos.z);
      if (bDist < 2.35 && this.entityStunTimer <= 0) {
        bot.stickCooldown = this.AUTO_STICK_COOLDOWN;
        bot.stickSwingTimer = 0.42;
        this.entityStunTimer = 2.6;
        this.spiderAttackWindup = 0;
        this.audio.playStickHit();
        const dx = this.entityPos.x - bot.pos.x;
        const dz = this.entityPos.z - bot.pos.z;
        const mag = Math.hypot(dx, dz) || 1;
        const nx = dx / mag;
        const nz = dz / mag;
        for (let step = 0; step < 7; step++) {
          const tryX = this.entityPos.x + nx * 0.35;
          const tryZ = this.entityPos.z + nz * 0.35;
          if (this.isWalkableWorld(tryX, tryZ, 0.35)) {
            this.entityPos.x = tryX;
            this.entityPos.z = tryZ;
          } else {
            break;
          }
        }
        this.entity.group.position.copy(this.entityPos);
        this.pushSquadFeed(`${bot.rig.palette.name}: BASEBALL HIT! MONSTER STUNNED!`, 'info');
        this.emitHud(true);
        return;
      }
    }

    // Catch check: Player -> Jumpscare; Bot -> Injured State (Rescue with Bandage!)
    if (distToPlayer < 1.28) {
      this.triggerJumpscare(
        this.activeLevel.id === 2
          ? 'CAUGHT BY THE GIANT SPIDER EYE!'
          : 'CAUGHT BY THE ENTITY!',
      );
      return;
    }

    if (targetBot && targetDist < 1.15) {
      targetBot.injured = true;
      targetBot.status = 'injured';
      targetBot.rig.setInjured(true);
      this.entityStunTimer = 1.6;
      this.audio.playEntityAlert();
      this.bannerMessage = `${targetBot.rig.palette.name} IS INJURED! Use a Bandage to help!`;
      this.bannerTimer = 3.4;
      this.pushSquadFeed(
        `${targetBot.rig.palette.name} was attacked & INJURED! Help with a Bandage!`,
        'danger',
      );
      this.emitHud(true);
    }

    const dangerLevel = THREE.MathUtils.clamp(1 - (distToPlayer - 2) / 14, 0, 1);
    this.audio.update(dt, dangerLevel, this.activeLevel.id !== 1);

    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.08;
      this.emitHud(false, dangerLevel);
    }
  }

  private updateBotFriends(dt: number, elapsed: number): void {
    if (!this.activeLevel || this.bots.length === 0) return;

    const uncollected = this.collectibles.filter((c) => !c.collected);
    const trueExit =
      this.activeLevel.id === 2
        ? this.slides.find((s) => s.def.isCorrect)
        : null;
    const exitTargetX = trueExit ? trueExit.x : this.exitPos.x;
    const exitTargetZ = trueExit ? trueExit.z : this.exitPos.y;

    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      if (!bot.alive) continue;

      if (bot.stickCooldown > 0) {
        bot.stickCooldown = Math.max(0, bot.stickCooldown - dt);
      }
      if (bot.stickSwingTimer > 0) {
        bot.stickSwingTimer = Math.max(0, bot.stickSwingTimer - dt);
      }

      // Pause bot cleanly while player is wrapping their bandage
      if (this.healingBot?.id === bot.id) {
        const toPlayerYaw = Math.atan2(
          -(this.playerPos.x - bot.pos.x),
          -(this.playerPos.z - bot.pos.z),
        );
        bot.yaw = toPlayerYaw;
        bot.rig.group.position.copy(bot.pos);
        bot.rig.group.rotation.y = bot.yaw;
        bot.rig.group.rotation.z = 0;
        bot.rig.leftLeg.rotation.x = 0;
        bot.rig.rightLeg.rotation.x = 0;
        bot.rig.leftArm.rotation.x = 0.25;
        bot.rig.rightArm.rotation.x = 0.25;
        continue;
      }

      const distEntity = Math.hypot(
        bot.pos.x - this.entityPos.x,
        bot.pos.z - this.entityPos.z,
      );
      const bGrid = this.worldToGrid(bot.pos.x, bot.pos.z);

      // Determine bot goal
      let goalX = exitTargetX;
      let goalZ = exitTargetZ;
      let moveSpeed = bot.speed;

      if (bot.injured) {
        bot.status = 'injured';
        moveSpeed = bot.speed * 0.38;
        const distPlayer = Math.hypot(
          this.playerPos.x - bot.pos.x,
          this.playerPos.z - bot.pos.z,
        );
        if (distPlayer <= 2.3) {
          // Wait nearby so player can easily heal them
          const toPlayerYaw = Math.atan2(
            -(this.playerPos.x - bot.pos.x),
            -(this.playerPos.z - bot.pos.z),
          );
          bot.yaw = toPlayerYaw;
          bot.rig.group.position.copy(bot.pos);
          bot.rig.group.rotation.y = bot.yaw;
          bot.rig.group.rotation.z = 0.11;
          bot.rig.leftLeg.rotation.x = 0;
          bot.rig.rightLeg.rotation.x = 0;
          bot.rig.leftArm.rotation.x = 0.65 + Math.sin(elapsed * 4 + i) * 0.12;
          bot.rig.rightArm.rotation.x = 0.35;
          continue;
        }
        goalX = this.playerPos.x;
        goalZ = this.playerPos.z;
      } else if (distEntity < 8.5) {
        bot.status = 'fleeing';
        moveSpeed = bot.speed * 1.45;
        if (
          !bot.fleeTarget ||
          (bGrid.gx === bot.fleeTarget.gx && bGrid.gz === bot.fleeTarget.gz)
        ) {
          // Pick a walkable cell away from entity
          let bestCell = bGrid;
          let bestScore = -1;
          for (let s = 0; s < 10; s++) {
            const candidate =
              this.walkableCells[Math.floor(Math.random() * this.walkableCells.length)];
            if (!candidate) continue;
            const cw = this.gridToWorld(candidate.gx, candidate.gz);
            const score = Math.hypot(cw.x - this.entityPos.x, cw.z - this.entityPos.z);
            if (score > bestScore) {
              bestScore = score;
              bestCell = candidate;
            }
          }
          bot.fleeTarget = bestCell;
        }
        const fw = this.gridToWorld(bot.fleeTarget.gx, bot.fleeTarget.gz);
        goalX = fw.x;
        goalZ = fw.z;
      } else {
        bot.fleeTarget = null;
        if (!this.exitUnlocked && uncollected.length > 0) {
          bot.status = 'searching';
          let assigned = uncollected.find((c) => c.id === bot.targetCollectId);
          if (!assigned) {
            assigned = uncollected[i % uncollected.length];
            bot.targetCollectId = assigned.id;
          }
          goalX = assigned.x;
          goalZ = assigned.z;
        } else {
          const distExit = Math.hypot(exitTargetX - bot.pos.x, exitTargetZ - bot.pos.z);
          if (distExit < 2.5) {
            bot.status = 'at-exit';
            if (!bot.announcedExit) {
              bot.announcedExit = true;
              this.pushSquadFeed(
                this.activeLevel.id === 2
                  ? `${bot.rig.palette.name}: At the RED SLIDE! Come quick!`
                  : `${bot.rig.palette.name}: Found the Exit! Over here!`,
                'exit',
              );
            }
          } else {
            bot.status = 'guiding';
            goalX = exitTargetX;
            goalZ = exitTargetZ;
          }
        }
      }

      // Collect any uncollected item the healthy bot walks right over
      if (!this.exitUnlocked && !bot.injured) {
        for (const item of uncollected) {
          if (!item.collected && Math.hypot(item.x - bot.pos.x, item.z - bot.pos.z) < 1.35) {
            bot.collectedByBot += 1;
            this.collectItem(item, bot.rig.palette.name);
            break;
          }
        }
      }

      if (bot.status === 'at-exit') {
        // Wait near exit & watch toward player
        const toPlayerYaw = Math.atan2(
          -(this.playerPos.x - bot.pos.x),
          -(this.playerPos.z - bot.pos.z),
        );
        bot.yaw = toPlayerYaw;
        bot.rig.group.position.copy(bot.pos);
        bot.rig.group.rotation.y = bot.yaw;
        bot.rig.group.rotation.z = 0;
        bot.rig.leftLeg.rotation.x = 0;
        bot.rig.rightLeg.rotation.x = 0;
        bot.rig.leftArm.rotation.x = Math.sin(elapsed * 4 + i) * 0.25 - 0.3;
        bot.rig.rightArm.rotation.x = 0.55;
        continue;
      }

      // Pathfind toward goal
      bot.recalcTimer -= dt;
      const gGrid = this.worldToGrid(goalX, goalZ);
      if (bot.recalcTimer <= 0 || bot.path.length === 0) {
        bot.recalcTimer = 0.45 + (i % 3) * 0.12;
        bot.path = this.computeBfsPath(bGrid.gx, bGrid.gz, gGrid.gx, gGrid.gz);
      }

      let stepX = goalX;
      let stepZ = goalZ;
      if (bot.path.length > 0) {
        const nextCell = bot.path[0];
        const nw = this.gridToWorld(nextCell.gx, nextCell.gz);
        stepX = nw.x;
        stepZ = nw.z;
        if (Math.hypot(nw.x - bot.pos.x, nw.z - bot.pos.z) < 0.45) {
          bot.path.shift();
        }
      }

      // Mild separation steering so bots don't stack on top of each other
      let sepX = 0;
      let sepZ = 0;
      for (let j = 0; j < this.bots.length; j++) {
        if (i === j || !this.bots[j].alive) continue;
        const dx = bot.pos.x - this.bots[j].pos.x;
        const dz = bot.pos.z - this.bots[j].pos.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.01 && d < 1.1) {
          sepX += (dx / d) * (1.1 - d) * 1.6;
          sepZ += (dz / d) * (1.1 - d) * 1.6;
        }
      }

      const bdx = stepX - bot.pos.x + sepX;
      const bdz = stepZ - bot.pos.z + sepZ;
      const bMag = Math.hypot(bdx, bdz);
      if (bMag > 0.06) {
        const vx = (bdx / bMag) * moveSpeed * dt;
        const vz = (bdz / bMag) * moveSpeed * dt;
        if (this.isWalkableWorld(bot.pos.x + vx, bot.pos.z, 0.36)) {
          bot.pos.x += vx;
        }
        if (this.isWalkableWorld(bot.pos.x, bot.pos.z + vz, 0.36)) {
          bot.pos.z += vz;
        }

        const targetYaw = Math.atan2(-bdx, -bdz);
        let diff = targetYaw - bot.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        bot.yaw += diff * (1 - Math.exp(-10 * dt));
      }

      bot.walkCycle += dt * moveSpeed * 2.4;
      const swing = Math.sin(bot.walkCycle) * (bot.injured ? 0.34 : 0.55);
      bot.rig.group.position.copy(bot.pos);
      bot.rig.group.rotation.y = bot.yaw;
      bot.rig.group.rotation.z = bot.injured
        ? Math.sin(bot.walkCycle) * 0.14 + 0.1
        : 0;
      bot.rig.leftLeg.rotation.x = swing;
      bot.rig.rightLeg.rotation.x = -swing;
      if (bot.stickSwingTimer > 0) {
        const sp = 1 - bot.stickSwingTimer / 0.42;
        bot.rig.leftArm.rotation.x = 1.65 - Math.sin(sp * Math.PI) * 2.25;
      } else {
        bot.rig.leftArm.rotation.x = bot.injured ? 0.72 : -swing * 0.75;
      }
      bot.rig.rightArm.rotation.x = 0.5 + swing * 0.25;
    }
  }

  private getBackpackState(): BackpackState {
    return {
      baseballStick: this.hasBaseballStick,
      hasGun: this.hasGun,
      gunAmmo: this.gunAmmo,
      bandages: this.bandageCount,
      energyBoosters: this.energyBoosterCount,
      equipped: this.equippedSlot,
      stickCooldown: this.stickCooldown,
      speedBoostTimer: this.speedBoostTimer,
    };
  }

  private getRadarState(): RadarState {
    const dx = this.entityPos.x - this.playerPos.x;
    const dz = this.entityPos.z - this.playerPos.z;
    const actualDist = Math.hypot(dx, dz);
    const hasLos = this.hasLineOfSight(
      this.playerPos.x,
      this.playerPos.z,
      this.entityPos.x,
      this.entityPos.z,
    );
    const wallBlocked = !hasLos;

    // Limit radar accuracy through walls by introducing smooth interference jitter
    const jitterScale = wallBlocked ? 3.8 : 0.45;
    const jx =
      dx +
      (Math.sin(this.radarNoiseSeed * 1.9) * 0.7 + Math.cos(this.radarNoiseSeed * 0.8) * 0.3) *
        jitterScale;
    const jz =
      dz +
      (Math.cos(this.radarNoiseSeed * 1.5) * 0.7 + Math.sin(this.radarNoiseSeed * 1.1) * 0.3) *
        jitterScale;

    // Transform world delta into camera-facing radar coordinates (Ahead = -Z)
    const localRight = jx * Math.cos(this.cameraYaw) + jz * -Math.sin(this.cameraYaw);
    const localFwd = jx * -Math.sin(this.cameraYaw) + jz * -Math.cos(this.cameraYaw);
    const maxRange = 26;
    const monsterRelX = THREE.MathUtils.clamp(localRight / maxRange, -0.9, 0.9);
    const monsterRelZ = THREE.MathUtils.clamp(-localFwd / maxRange, -0.9, 0.9);

    const deg = (Math.atan2(localRight, localFwd) * 180) / Math.PI;
    let directionLabel = 'AHEAD';
    if (deg >= -22.5 && deg < 22.5) directionLabel = 'AHEAD';
    else if (deg >= 22.5 && deg < 67.5) directionLabel = 'AHEAD-RIGHT';
    else if (deg >= 67.5 && deg < 112.5) directionLabel = 'RIGHT';
    else if (deg >= 112.5 && deg < 157.5) directionLabel = 'BACK-RIGHT';
    else if (deg >= -67.5 && deg < -22.5) directionLabel = 'AHEAD-LEFT';
    else if (deg >= -112.5 && deg < -67.5) directionLabel = 'LEFT';
    else if (deg >= -157.5 && deg < -112.5) directionLabel = 'BACK-LEFT';
    else directionLabel = 'BEHIND';

    const rawApprox = Math.hypot(jx, jz);
    const approxDistance = wallBlocked
      ? Math.max(3, Math.round(rawApprox / 3) * 3)
      : Math.max(1, Math.round(rawApprox));

    return {
      open: this.radarOpen,
      cooldown: this.radarCooldown,
      monsterRelX,
      monsterRelZ,
      approxDistance,
      directionLabel,
      approaching: this.entityApproaching,
      nearbyWarning: actualDist < 9.5,
      wallBlocked,
    };
  }

  private emitHud(force: boolean, dangerLevel = 0): void {
    if (!this.activeLevel) return;
    if (!force && this.mode !== 'level') return;
    const nearest = this.getNearestInteractable();
    const injuredBot = this.healingBot ? null : this.getNearestInjuredBot();
    this.callbacks.onHudUpdate({
      levelId: this.activeLevel.id,
      collected: this.collectedCount,
      total: this.activeLevel.collectibleCount,
      collectibleLabel: this.activeLevel.collectiblePlural,
      bandages: this.bandageCount,
      backpack: this.getBackpackState(),
      radar: this.getRadarState(),
      entityStunned: this.entityStunTimer > 0,
      spiderWarning: this.spiderAttackWindup > 0,
      snareTimer: this.playerSnareTimer,
      exitUnlocked: this.exitUnlocked,
      bannerMessage: this.bannerMessage,
      interactPrompt: nearest ? nearest.prompt : null,
      healPrompt: injuredBot
        ? {
            friendName: injuredBot.rig.palette.name,
            hasBandage: this.bandageCount > 0,
          }
        : null,
      healingTargetName: this.healingBot ? this.healingBot.rig.palette.name : null,
      healingProgress: this.healingBot
        ? THREE.MathUtils.clamp(this.healingTimer / this.HEAL_DURATION, 0, 1)
        : 0,
      dangerLevel,
      stamina: this.stamina,
      elapsedSeconds: this.elapsedSeconds,
      isPointerLocked: document.pointerLockElement === this.renderer.domElement,
      squadBots: this.bots.map((b) => ({
        id: b.id,
        name: b.rig.palette.name,
        colorHex: b.rig.palette.shirtHex,
        alive: b.alive,
        injured: b.injured,
        bandaged: b.bandaged,
        hasBaseballStick: b.hasBaseballStick,
        stickCooldown: b.stickCooldown,
        collectedByBot: b.collectedByBot,
        status: b.status,
      })),
      squadFeed: this.squadFeed,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);

    const dom = this.renderer.domElement;
    dom.removeEventListener('mousedown', this.handleMouseDown);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);

    this.clearWorld();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
