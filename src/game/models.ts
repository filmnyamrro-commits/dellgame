import * as THREE from 'three';
import { EquippedSlot, LockerItemType, SlideColor } from '../types/game';

export interface ArticulatedCharacter {
  group: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  flashlight?: THREE.SpotLight;
  flashlightTarget?: THREE.Object3D;
  setEquippedItem?: (slot: EquippedSlot) => void;
}

export function createPlayerModel(steveHeadTex: THREE.Texture): ArticulatedCharacter {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc8956e, roughness: 0.85, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.92, metalness: 0.0 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x1e8896, roughness: 0.78, metalness: 0.05 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2d356b, roughness: 0.85, metalness: 0.04 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.55, metalness: 0.25 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x71717a, roughness: 0.28, metalness: 0.85 });

  // Head group pivoted at neck (y = 1.48)
  const head = new THREE.Group();
  head.position.set(0, 1.48, 0);
  const headMaterials = [
    skinMat, // +X
    skinMat, // -X
    hairMat, // +Y
    skinMat, // -Y
    hairMat, // +Z (back of head)
    new THREE.MeshStandardMaterial({ map: steveHeadTex, roughness: 0.82, metalness: 0.02 }), // -Z (front face)
  ];
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), headMaterials);
  headMesh.position.y = 0.24;
  headMesh.castShadow = true;
  head.add(headMesh);
  group.add(head);

  // Torso (y = 0.74 to 1.48)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.74, 0.28), shirtMat);
  torso.position.y = 1.11;
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);

  // Backpack / utility pouch accent on back (+Z)
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.14), bootMat);
  pack.position.set(0, 1.12, 0.2);
  pack.castShadow = true;
  group.add(pack);

  // Left Arm pivoted at shoulder (y = 1.42)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.37, 1.42, 0);
  const leftSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), shirtMat);
  leftSleeve.position.y = -0.14;
  leftSleeve.castShadow = true;
  const leftForearm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.2), skinMat);
  leftForearm.position.y = -0.48;
  leftForearm.castShadow = true;
  leftArm.add(leftSleeve, leftForearm);
  group.add(leftArm);

  // Right Arm pivoted at shoulder + flashlight
  const rightArm = new THREE.Group();
  rightArm.position.set(0.37, 1.42, 0);
  const rightSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), shirtMat);
  rightSleeve.position.y = -0.14;
  rightSleeve.castShadow = true;
  const rightForearm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.2), skinMat);
  rightForearm.position.y = -0.48;
  rightForearm.castShadow = true;

  // Flashlight barrel in hand
  const torchBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.28, 8), metalMat);
  torchBody.rotation.x = Math.PI / 2;
  torchBody.position.set(0, -0.66, -0.14);
  const torchLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfff8d6,
      emissive: 0xffe49e,
      emissiveIntensity: 2.5,
      roughness: 0.2,
    }),
  );
  torchLens.rotation.x = Math.PI / 2;
  torchLens.position.set(0, -0.66, -0.28);

  const flashlight = new THREE.SpotLight(0xfff1c9, 32, 26, Math.PI / 4.8, 0.52, 1.4);
  flashlight.position.set(0, -0.66, -0.3);
  const flashlightTarget = new THREE.Object3D();
  flashlightTarget.position.set(0, -0.66, -6);

  const torchGroup = new THREE.Group();
  torchGroup.add(torchBody, torchLens);

  const handStick = createBaseballStickMesh();
  handStick.position.set(0, -0.66, -0.18);
  handStick.rotation.x = -0.35;
  handStick.visible = false;

  const handGun = createGunMesh();
  handGun.position.set(0, -0.64, -0.2);
  handGun.visible = false;

  const handEnergy = createEnergyBoosterMesh();
  handEnergy.position.set(0, -0.66, -0.14);
  handEnergy.visible = false;

  const handBandage = createHandBandageMesh();
  handBandage.position.set(0, -0.66, -0.14);
  handBandage.visible = false;

  rightArm.add(
    rightSleeve,
    rightForearm,
    torchGroup,
    handStick,
    handGun,
    handEnergy,
    handBandage,
    flashlight,
    flashlightTarget,
  );
  flashlight.target = flashlightTarget;
  group.add(rightArm);

  const setEquippedItem = (slot: EquippedSlot) => {
    torchGroup.visible = slot === 'flashlight';
    handStick.visible = slot === 'baseball-stick';
    handGun.visible = slot === 'gun';
    handEnergy.visible = slot === 'energy-booster';
    handBandage.visible = slot === 'bandage';
  };

  // Left Leg pivoted at hip (y = 0.74)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.74, 0);
  const lPant = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.56, 0.24), pantsMat);
  lPant.position.y = -0.28;
  lPant.castShadow = true;
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.28), bootMat);
  lBoot.position.set(0, -0.65, -0.02);
  lBoot.castShadow = true;
  leftLeg.add(lPant, lBoot);
  group.add(leftLeg);

  // Right Leg pivoted at hip (y = 0.74)
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.74, 0);
  const rPant = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.56, 0.24), pantsMat);
  rPant.position.y = -0.28;
  rPant.castShadow = true;
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.28), bootMat);
  rBoot.position.set(0, -0.65, -0.02);
  rBoot.castShadow = true;
  rightLeg.add(rPant, rBoot);
  group.add(rightLeg);

  return {
    group,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    flashlight,
    flashlightTarget,
    setEquippedItem,
  };
}

export interface BotFriendPalette {
  name: string;
  shirt: number;
  shirtHex: string;
  hair: number;
  skin: number;
  pants: number;
}

export const BOT_PALETTES: BotFriendPalette[] = [
  { name: 'Alex', shirt: 0x22c55e, shirtHex: '#22c55e', hair: 0xb45309, skin: 0xd9a784, pants: 0x334155 },
  { name: 'Kai', shirt: 0x3b82f6, shirtHex: '#3b82f6', hair: 0x1e1b18, skin: 0xc28a63, pants: 0x1e293b },
  { name: 'Noor', shirt: 0xf59e0b, shirtHex: '#f59e0b', hair: 0x271911, skin: 0x9a6442, pants: 0x312e81 },
  { name: 'Ari', shirt: 0xa855f7, shirtHex: '#a855f7', hair: 0x451a03, skin: 0xe0b494, pants: 0x1f2937 },
  { name: 'Sunny', shirt: 0xef4444, shirtHex: '#ef4444', hair: 0x713f12, skin: 0xd29c74, pants: 0x374151 },
  { name: 'Zuri', shirt: 0x14b8a6, shirtHex: '#14b8a6', hair: 0x111827, skin: 0x7c4a2d, pants: 0x1e293b },
  { name: 'Efe', shirt: 0xec4899, shirtHex: '#ec4899', hair: 0x292524, skin: 0xb97e58, pants: 0x334155 },
  { name: 'Makena', shirt: 0x84cc16, shirtHex: '#84cc16', hair: 0x171717, skin: 0x8d5534, pants: 0x27272a },
  { name: 'Riko', shirt: 0x06b6d4, shirtHex: '#06b6d4', hair: 0x3f2e21, skin: 0xd9a682, pants: 0x1e1b4b },
  { name: 'Vex', shirt: 0xf97316, shirtHex: '#f97316', hair: 0x52525b, skin: 0xc99672, pants: 0x18181b },
];

export interface BotFriendRig extends ArticulatedCharacter {
  palette: BotFriendPalette;
  nametag: THREE.Sprite;
  lanternMat: THREE.MeshStandardMaterial;
  injuryGroup: THREE.Group;
  bandageWrapGroup: THREE.Group;
  setInjured: (injured: boolean) => void;
  setBandageProgress: (progress: number, keepWrap: boolean) => void;
  setHasBaseballStick: (has: boolean) => void;
}

export function createBotFriendModel(
  steveHeadTex: THREE.Texture,
  index: number,
): BotFriendRig {
  const palette = BOT_PALETTES[index % BOT_PALETTES.length];
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: palette.skin, roughness: 0.85, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: palette.hair, roughness: 0.92, metalness: 0.0 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: palette.shirt, roughness: 0.76, metalness: 0.05 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: palette.pants, roughness: 0.85, metalness: 0.04 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1f2024, roughness: 0.55, metalness: 0.22 });

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.48, 0);
  const faceMat = new THREE.MeshStandardMaterial({
    map: steveHeadTex,
    color: palette.skin,
    roughness: 0.82,
    metalness: 0.02,
  });
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), [
    skinMat,
    skinMat,
    hairMat,
    skinMat,
    hairMat,
    faceMat,
  ]);
  headMesh.position.y = 0.23;
  headMesh.castShadow = true;
  head.add(headMesh);
  group.add(head);

  // Torso + utility vest
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.26), shirtMat);
  torso.position.y = 1.11;
  torso.castShadow = true;
  group.add(torso);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.13), bootMat);
  pack.position.set(0, 1.12, 0.19);
  group.add(pack);

  // Visible Injury Effect Group (crimson slash marks + red floor warning ring)
  const injuryGroup = new THREE.Group();
  injuryGroup.visible = false;
  const woundMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 1.6,
    roughness: 0.4,
  });
  const woundTorso = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.14, 0.29), woundMat);
  woundTorso.position.set(0, 1.16, 0);
  woundTorso.rotation.z = 0.35;
  const woundShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), woundMat);
  woundShoulder.position.set(-0.35, 1.28, 0);
  const injuryRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.58, 16),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    }),
  );
  injuryRing.rotation.x = -Math.PI / 2;
  injuryRing.position.y = 0.04;
  injuryGroup.add(woundTorso, woundShoulder, injuryRing);
  group.add(injuryGroup);

  // Bandage Skin Wrap Group (animates wrapping around friend's torso & shoulder)
  const bandageWrapGroup = new THREE.Group();
  bandageWrapGroup.visible = false;
  const wrapMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.25,
    roughness: 0.65,
  });
  const crossMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.6,
    roughness: 0.5,
  });
  const wrapBand1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.3), wrapMat);
  wrapBand1.position.set(0, 1.16, 0);
  const wrapBand2 = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.12, 0.29), wrapMat);
  wrapBand2.position.set(0, 1.0, 0);
  wrapBand2.rotation.z = 0.22;
  const wrapCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.02), crossMat);
  wrapCrossH.position.set(0, 1.16, -0.16);
  const wrapCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.02), crossMat);
  wrapCrossV.position.set(0, 1.16, -0.16);
  bandageWrapGroup.add(wrapBand1, wrapBand2, wrapCrossH, wrapCrossV);
  group.add(bandageWrapGroup);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.35, 1.42, 0);
  const lSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), shirtMat);
  lSleeve.position.y = -0.13;
  const lForearm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.18), skinMat);
  lForearm.position.y = -0.47;
  const botStick = createBaseballStickMesh();
  botStick.scale.setScalar(0.86);
  botStick.position.set(0, -0.64, -0.16);
  botStick.rotation.x = -0.4;
  botStick.visible = false;
  const armBandage = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.16, 0.21), wrapMat);
  armBandage.position.y = -0.34;
  bandageWrapGroup.add(armBandage);
  armBandage.position.set(-0.35, 1.08, 0);
  leftArm.add(lSleeve, lForearm, botStick);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.35, 1.42, 0);
  const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), shirtMat);
  rSleeve.position.y = -0.13;
  const rForearm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.18), skinMat);
  rForearm.position.y = -0.47;

  // Glowing blocky handheld lantern
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 2.0,
    roughness: 0.25,
  });
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), lanternMat);
  lantern.position.set(0, -0.68, -0.12);

  rightArm.add(rSleeve, rForearm, lantern);
  group.add(rightArm);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.13, 0.74, 0);
  const lPant = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.22), pantsMat);
  lPant.position.y = -0.28;
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.18, 0.26), bootMat);
  lBoot.position.set(0, -0.65, -0.02);
  leftLeg.add(lPant, lBoot);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.13, 0.74, 0);
  const rPant = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.22), pantsMat);
  rPant.position.y = -0.28;
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.18, 0.26), bootMat);
  rBoot.position.set(0, -0.65, -0.02);
  rightLeg.add(rPant, rBoot);
  group.add(rightLeg);

  // Floating Multiplayer Nametag Sprite
  const tagCanvas = document.createElement('canvas');
  tagCanvas.width = 288;
  tagCanvas.height = 64;
  const tCtx = tagCanvas.getContext('2d')!;
  const tagTex = new THREE.CanvasTexture(tagCanvas);
  tagTex.colorSpace = THREE.SRGBColorSpace;
  const tagMat = new THREE.SpriteMaterial({
    map: tagTex,
    transparent: true,
    depthWrite: false,
  });
  const nametag = new THREE.Sprite(tagMat);
  nametag.position.set(0, 2.35, 0);
  nametag.scale.set(1.65, 0.38, 1);
  group.add(nametag);

  const drawTag = (injured: boolean) => {
    tCtx.clearRect(0, 0, 288, 64);
    tCtx.fillStyle = injured ? 'rgba(69, 10, 10, 0.92)' : 'rgba(9, 9, 11, 0.78)';
    tCtx.fillRect(10, 10, 268, 44);
    tCtx.strokeStyle = injured ? '#ef4444' : palette.shirtHex;
    tCtx.lineWidth = 4;
    tCtx.strokeRect(10, 10, 268, 44);
    tCtx.fillStyle = injured ? '#fca5a5' : '#f8fafc';
    tCtx.font = 'bold 22px monospace';
    tCtx.textAlign = 'center';
    tCtx.textBaseline = 'middle';
    tCtx.fillText(injured ? `INJURED: ${palette.name}` : palette.name, 144, 33);
    tagTex.needsUpdate = true;
  };
  drawTag(false);

  return {
    group,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    palette,
    nametag,
    lanternMat,
    injuryGroup,
    bandageWrapGroup,
    setInjured: (injured: boolean) => {
      injuryGroup.visible = injured;
      lanternMat.emissiveIntensity = injured ? 0.55 : 2.0;
      drawTag(injured);
    },
    setBandageProgress: (progress: number, keepWrap: boolean) => {
      if (progress > 0 || keepWrap) {
        bandageWrapGroup.visible = true;
        const s = keepWrap ? 1 : Math.max(0.25, progress);
        bandageWrapGroup.scale.set(1, s, 1);
      } else {
        bandageWrapGroup.visible = false;
      }
    },
    setHasBaseballStick: (has: boolean) => {
      botStick.visible = has;
    },
  };
}

export interface EntityRig extends ArticulatedCharacter {
  auraLight: THREE.PointLight;
  isSpiderEye?: boolean;
  updateSpider?: (
    dt: number,
    elapsed: number,
    moveSpeed: number,
    alerted: boolean,
    stunned: boolean,
    windup: number,
    strike: number,
    playerPos: THREE.Vector3,
    entityPos: THREE.Vector3,
    entityYaw: number,
  ) => void;
}

export function createEntityModel(
  entityFaceTex: THREE.Texture,
  accentColor = 0xff1e2d,
): EntityRig {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x110e12,
    roughness: 0.92,
    metalness: 0.08,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0x382a2e,
    roughness: 0.48,
    metalness: 0.35,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 3.0,
    roughness: 0.2,
  });

  // Tall gaunt legs (y = 0 to 1.25)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.2, 1.25, 0);
  const lThigh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.18), skinMat);
  lThigh.position.y = -0.32;
  const lShin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 0.14), boneMat);
  lShin.position.y = -0.95;
  leftLeg.add(lThigh, lShin);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.2, 1.25, 0);
  const rThigh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.18), skinMat);
  rThigh.position.y = -0.32;
  const rShin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 0.14), boneMat);
  rShin.position.y = -0.95;
  rightLeg.add(rThigh, rShin);
  group.add(rightLeg);

  // Gaunt Ribbed Torso (y = 1.25 to 2.25)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.95, 0.28), skinMat);
  torso.position.y = 1.72;
  torso.castShadow = true;
  group.add(torso);

  // Exposed rib accents
  for (let i = 0; i < 3; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.32), boneMat);
    rib.position.y = 1.52 + i * 0.2;
    group.add(rib);
  }

  // Head with crooked horns (y = 2.22)
  const head = new THREE.Group();
  head.position.set(0, 2.22, 0);
  const headMats = [
    skinMat,
    skinMat,
    skinMat,
    skinMat,
    skinMat,
    new THREE.MeshStandardMaterial({
      map: entityFaceTex,
      emissive: 0x3b080d,
      emissiveIntensity: 0.7,
      roughness: 0.7,
    }),
  ];
  const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.56), headMats);
  headBox.position.y = 0.29;
  headBox.castShadow = true;

  // Glowing eye cubes protruding slightly on -Z
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.04), glowMat);
  eyeL.position.set(-0.14, 0.34, -0.29);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.04), glowMat);
  eyeR.position.set(0.14, 0.34, -0.29);

  // Blocky horns
  const hornL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.1), boneMat);
  hornL.position.set(-0.22, 0.68, 0.04);
  hornL.rotation.z = 0.25;
  const hornR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.32, 0.1), boneMat);
  hornR.position.set(0.22, 0.68, 0.04);
  hornR.rotation.z = -0.25;

  head.add(headBox, eyeL, eyeR, hornL, hornR);
  group.add(head);

  // Elongated Stalker Arms
  const makeArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.4, 2.15, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.16), skinMat);
    upper.position.y = -0.36;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.14), skinMat);
    lower.position.set(0, -1.0, -0.08);
    lower.rotation.x = -0.22;
    const claw1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.04), boneMat);
    claw1.position.set(-0.04, -1.38, -0.2);
    const claw2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.04), boneMat);
    claw2.position.set(0.04, -1.38, -0.2);
    arm.add(upper, lower, claw1, claw2);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  group.add(leftArm, rightArm);

  // Eerie red aura light
  const auraLight = new THREE.PointLight(accentColor, 8, 12, 1.8);
  auraLight.position.set(0, 2.1, -0.4);
  group.add(auraLight);

  return { group, head, leftArm, rightArm, leftLeg, rightLeg, auraLight };
}

export function createSpiderEyeEntityModel(accentColor = 0xff1e2d): EntityRig {
  const group = new THREE.Group();

  const chitinMat = new THREE.MeshStandardMaterial({
    color: 0x141016,
    roughness: 0.72,
    metalness: 0.25,
  });
  const jointMat = new THREE.MeshStandardMaterial({
    color: 0x2c161d,
    roughness: 0.52,
    metalness: 0.35,
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0x450a0a,
    emissive: 0x220406,
    emissiveIntensity: 0.6,
    roughness: 0.4,
    metalness: 0.45,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xe7e1d8,
    emissive: 0x1a0808,
    emissiveIntensity: 0.22,
    roughness: 0.36,
    metalness: 0.04,
  });
  const veinMat = new THREE.MeshStandardMaterial({
    color: 0x88131d,
    emissive: 0x4c0519,
    emissiveIntensity: 0.7,
    roughness: 0.55,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 2.4,
    roughness: 0.2,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x050204,
    roughness: 0.08,
    metalness: 0.15,
  });
  const glintMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffd1d6,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });

  // Main giant eyeball core (Minecraft blocky style, centered around y = 1.62)
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0);

  const sclera = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.38, 1.42), scleraMat);
  sclera.castShadow = true;
  head.add(sclera);

  // Bloodshot vein strips across the blocky eyeball
  const veinConfigs: Array<[number, number, number, number, number, number]> = [
    [-0.45, 0.32, -0.715, 0.36, 0.06, 0.03],
    [0.44, -0.28, -0.715, 0.38, 0.06, 0.03],
    [-0.36, -0.42, -0.715, 0.28, 0.05, 0.03],
    [0.715, 0.18, -0.1, 0.03, 0.08, 0.92],
    [-0.715, -0.16, 0.05, 0.03, 0.08, 0.88],
    [0.12, 0.695, 0.1, 0.78, 0.03, 0.08],
    [-0.18, -0.695, -0.05, 0.68, 0.03, 0.08],
  ];
  for (const [vx, vy, vz, sx, sy, sz] of veinConfigs) {
    const vein = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), veinMat);
    vein.position.set(vx, vy, vz);
    head.add(vein);
  }

  // Posterior optic stalk + chitin carapace collar on back (+Z)
  const backCarapace = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.08, 0.36), chitinMat);
  backCarapace.position.set(0, -0.02, 0.72);
  head.add(backCarapace);

  // Eye-tracking iris + dark pupil group on front (-Z)
  const eyeTrackGroup = new THREE.Group();
  eyeTrackGroup.position.set(0, 0, -0.72);

  const iris = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.07), irisMat);
  const innerRing = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.09), veinMat);
  const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.11), pupilMat);
  const glint = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.12), glintMat);
  glint.position.set(-0.1, 0.12, -0.01);
  eyeTrackGroup.add(iris, innerRing, pupil, glint);
  head.add(eyeTrackGroup);

  // Creepy blinking blocky eyelids (upper & lower)
  const eyelidTopPivot = new THREE.Group();
  eyelidTopPivot.position.set(0, 0.69, -0.74);
  const eyelidTopMesh = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.72, 0.14), chitinMat);
  eyelidTopMesh.position.y = -0.34;
  eyelidTopPivot.add(eyelidTopMesh);

  const eyelidBottomPivot = new THREE.Group();
  eyelidBottomPivot.position.set(0, -0.69, -0.74);
  const eyelidBottomMesh = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.68, 0.14), chitinMat);
  eyelidBottomMesh.position.y = 0.32;
  eyelidBottomPivot.add(eyelidBottomMesh);

  head.add(eyelidTopPivot, eyelidBottomPivot);
  group.add(head);

  // Base abdomen/socket hub beneath eyeball where spider legs attach
  const abdomen = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.44, 1.08), chitinMat);
  abdomen.position.set(0, 1.12, 0.06);
  group.add(abdomen);

  // 8 Long Jointed Blocky Spider Legs (4 on left -X, 4 on right +X)
  interface SpiderLegRig {
    hipPivot: THREE.Group;
    kneePivot: THREE.Group;
    side: -1 | 1;
    index: number;
    baseYaw: number;
    basePitch: number;
  }
  const spiderLegs: SpiderLegRig[] = [];

  const legConfigs: Array<{ side: -1 | 1; zOff: number; yawAngle: number; idx: number }> = [
    // Front pair (index 0)
    { side: -1, zOff: -0.42, yawAngle: 0.72, idx: 0 },
    { side: 1, zOff: -0.42, yawAngle: -0.72, idx: 1 },
    // Mid-front pair (index 2, 3)
    { side: -1, zOff: -0.12, yawAngle: 0.28, idx: 2 },
    { side: 1, zOff: -0.12, yawAngle: -0.28, idx: 3 },
    // Mid-back pair (index 4, 5)
    { side: -1, zOff: 0.18, yawAngle: -0.22, idx: 4 },
    { side: 1, zOff: 0.18, yawAngle: 0.22, idx: 5 },
    // Rear pair (index 6, 7)
    { side: -1, zOff: 0.46, yawAngle: -0.68, idx: 6 },
    { side: 1, zOff: 0.46, yawAngle: 0.68, idx: 7 },
  ];

  for (const cfg of legConfigs) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(cfg.side * 0.56, 1.24, cfg.zOff);
    hipPivot.rotation.y = cfg.yawAngle;

    // Femur segment extending outward & upward
    const femurLength = 1.05;
    const femurGroup = new THREE.Group();
    femurGroup.rotation.z = cfg.side * -0.78;

    const femur = new THREE.Mesh(new THREE.BoxGeometry(0.16, femurLength, 0.16), chitinMat);
    femur.position.y = femurLength * 0.5;
    femur.castShadow = true;
    const jointKnob = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.22), jointMat);
    jointKnob.position.y = femurLength;
    femurGroup.add(femur, jointKnob);

    // Knee pivot -> long tibia angling down to ground
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, femurLength, 0);
    kneePivot.rotation.z = cfg.side * -1.42;

    const tibiaLength = 1.72;
    const tibia = new THREE.Mesh(new THREE.BoxGeometry(0.12, tibiaLength, 0.12), chitinMat);
    tibia.position.y = tibiaLength * 0.5;
    tibia.castShadow = true;
    const claw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.09), clawMat);
    claw.position.y = tibiaLength + 0.14;
    kneePivot.add(tibia, claw);

    femurGroup.add(kneePivot);
    hipPivot.add(femurGroup);
    group.add(hipPivot);

    spiderLegs.push({
      hipPivot,
      kneePivot,
      side: cfg.side,
      index: cfg.idx,
      baseYaw: cfg.yawAngle,
      basePitch: 0,
    });
  }

  const auraLight = new THREE.PointLight(accentColor, 8, 14, 1.7);
  auraLight.position.set(0, 1.8, -0.9);
  group.add(auraLight);

  let walkPhase = 0;
  let blinkCycle = 0;

  const updateSpider = (
    dt: number,
    elapsed: number,
    moveSpeed: number,
    alerted: boolean,
    stunned: boolean,
    windup: number,
    strike: number,
    playerPos: THREE.Vector3,
    entityPos: THREE.Vector3,
    entityYaw: number,
  ) => {
    walkPhase += dt * Math.max(2.2, moveSpeed * 3.1);
    blinkCycle += dt;

    // Creepy blinking every ~3.4s (rapid twitch when stunned)
    let blinkAmount = 0;
    if (stunned) {
      blinkAmount = Math.abs(Math.sin(elapsed * 14)) * 0.72;
    } else {
      const mod = blinkCycle % 3.6;
      if (mod > 3.38) {
        blinkAmount = Math.sin(((mod - 3.38) / 0.22) * Math.PI);
      }
    }
    const openScale = alerted && blinkAmount < 0.05 ? 0.06 : 0.14 + blinkAmount * 0.92;
    eyelidTopPivot.scale.y = openScale;
    eyelidBottomPivot.scale.y = openScale;

    // Eye-tracking: pupil & iris shift within sclera toward player position
    const dx = playerPos.x - entityPos.x;
    const dz = playerPos.z - entityPos.z;
    const cosY = Math.cos(entityYaw);
    const sinY = Math.sin(entityYaw);
    const localRight = dx * cosY - dz * sinY;
    const dy = playerPos.y + 1.3 - (entityPos.y + 1.62);
    const dist = Math.hypot(dx, dz) || 1;
    eyeTrackGroup.position.x = THREE.MathUtils.clamp((localRight / dist) * 0.28, -0.24, 0.24);
    eyeTrackGroup.position.y = THREE.MathUtils.clamp((dy / dist) * 0.22, -0.2, 0.2);

    // Iris turns bright glowing red on player detection or windup
    if (stunned) {
      irisMat.color.setHex(0x38bdf8);
      irisMat.emissive.setHex(0x0ea5e9);
      irisMat.emissiveIntensity = 2.6;
    } else if (windup > 0 || strike > 0) {
      irisMat.color.setHex(0xff3b30);
      irisMat.emissive.setHex(0xff0018);
      irisMat.emissiveIntensity = 5.5;
    } else if (alerted) {
      irisMat.color.setHex(0xff1e2d);
      irisMat.emissive.setHex(0xff1122);
      irisMat.emissiveIntensity = 4.2 + Math.sin(elapsed * 14) * 0.6;
    } else {
      irisMat.color.setHex(0xb91c1c);
      irisMat.emissive.setHex(0x991b1b);
      irisMat.emissiveIntensity = 1.9;
    }

    // Body bob & tilt
    const lungePitch =
      windup > 0 ? -0.28 * (1 - windup / 0.65) : strike > 0 ? 0.36 * (strike / 0.35) : 0;
    head.position.y = (stunned ? 1.44 : 1.62) + Math.sin(walkPhase * 2) * 0.055;
    head.rotation.x = lungePitch + Math.sin(elapsed * (alerted ? 12 : 4)) * 0.04;
    head.rotation.z = stunned ? Math.sin(elapsed * 28) * 0.16 : Math.cos(elapsed * 3.5) * 0.04;

    // 8 Spider legs natural alternating arachnid gait + attack animation
    for (const leg of spiderLegs) {
      const isFrontPair = leg.index < 2;
      const isSecondPair = leg.index >= 2 && leg.index < 4;
      const altSign = leg.index % 2 === 0 ? 1 : -1;
      const pairPhase = walkPhase + leg.index * 0.85;
      const stride = stunned ? Math.sin(elapsed * 22 + leg.index) * 0.12 : Math.sin(pairPhase) * 0.34;
      const lift = stunned ? 0.25 : Math.max(0, Math.cos(pairPhase)) * 0.34;

      if (windup > 0 && (isFrontPair || isSecondPair)) {
        // Rear front legs menacingly before strike
        const p = 1 - windup / 0.65;
        leg.hipPivot.rotation.y = leg.baseYaw + leg.side * -0.35 * p;
        leg.hipPivot.rotation.x = 0.72 * p + Math.sin(elapsed * 32 + leg.index) * 0.1;
        leg.kneePivot.rotation.z = leg.side * (-1.05 + 0.35 * p);
      } else if (strike > 0 && (isFrontPair || isSecondPair)) {
        // Whip front legs forward onto player
        const s = strike / 0.35;
        leg.hipPivot.rotation.y = leg.baseYaw + leg.side * 0.48 * s;
        leg.hipPivot.rotation.x = -0.82 * s;
        leg.kneePivot.rotation.z = leg.side * (-1.68 + 0.2 * s);
      } else {
        leg.hipPivot.rotation.y = leg.baseYaw + stride * altSign;
        leg.hipPivot.rotation.x = lift * 0.45;
        leg.kneePivot.rotation.z = leg.side * (-1.42 + lift * 0.48);
      }
    }
  };

  return {
    group,
    head,
    leftArm: spiderLegs[0].hipPivot,
    rightArm: spiderLegs[1].hipPivot,
    leftLeg: spiderLegs[6].hipPivot,
    rightLeg: spiderLegs[7].hipPivot,
    auraLight,
    isSpiderEye: true,
    updateSpider,
  };
}

export function createBloodStickModel(): THREE.Group {
  const group = new THREE.Group();

  // Ground pedestal disk
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.55, 0.08, 8),
    new THREE.MeshStandardMaterial({ color: 0x2b1114, roughness: 0.75, metalness: 0.25 }),
  );
  base.position.y = 0.04;
  group.add(base);

  // Glowing ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.03, 6, 16),
    new THREE.MeshStandardMaterial({
      color: 0xff2a38,
      emissive: 0xff1a2b,
      emissiveIntensity: 2.2,
      roughness: 0.3,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.09;
  group.add(ring);

  // Floating Blood Stick assembly
  const spinner = new THREE.Group();
  spinner.name = 'spinner';
  spinner.position.y = 1.05;

  const stickMat = new THREE.MeshStandardMaterial({
    color: 0xd91c2b,
    emissive: 0xb91020,
    emissiveIntensity: 1.8,
    roughness: 0.3,
    metalness: 0.15,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xff6b75,
    emissive: 0xff3b47,
    emissiveIntensity: 2.8,
    roughness: 0.2,
  });

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.14), stickMat);
  shaft.rotation.z = 0.32;
  const tipTop = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), tipMat);
  tipTop.position.set(-0.15, 0.45, 0);
  tipTop.rotation.z = 0.32;
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.12, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x3a0f14, roughness: 0.5, metalness: 0.6 }),
  );
  band.rotation.z = 0.32;

  spinner.add(shaft, tipTop, band);
  group.add(spinner);

  const glow = new THREE.PointLight(0xff2b3a, 7, 8, 1.8);
  glow.position.y = 1.1;
  group.add(glow);

  return group;
}

export function createEyeballModel(): THREE.Group {
  const group = new THREE.Group();

  // Dark ritual pedestal
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.12, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x182026, roughness: 0.75, metalness: 0.2 }),
  );
  base.position.y = 0.06;
  group.add(base);

  const spinner = new THREE.Group();
  spinner.name = 'spinner';
  spinner.position.y = 1.15;

  // Blocky voxel sclera
  const sclera = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.56, 0.56),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.05 }),
  );
  // Crimson iris on -Z
  const iris = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.34, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.8,
      roughness: 0.25,
    }),
  );
  iris.position.z = -0.28;
  // Dark pupil
  const pupil = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.2, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.1 }),
  );
  pupil.position.z = -0.31;

  // Optic nerve tendrils (+Z)
  const nerveMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0x450a0a,
    emissiveIntensity: 0.8,
    roughness: 0.6,
  });
  const nerve1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.32), nerveMat);
  nerve1.position.set(-0.08, -0.06, 0.38);
  const nerve2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.28), nerveMat);
  nerve2.position.set(0.1, 0.08, 0.36);

  spinner.add(sclera, iris, pupil, nerve1, nerve2);
  group.add(spinner);

  const glow = new THREE.PointLight(0x38bdf8, 6, 8, 1.8);
  glow.position.y = 1.2;
  group.add(glow);

  return group;
}

export function createVoidKeyModel(): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.52, 0.1, 6),
    new THREE.MeshStandardMaterial({ color: 0x1a0e14, roughness: 0.65, metalness: 0.4 }),
  );
  base.position.y = 0.05;
  group.add(base);

  const spinner = new THREE.Group();
  spinner.name = 'spinner';
  spinner.position.y = 1.15;

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xff2b4e,
    emissive: 0xdc143c,
    emissiveIntensity: 2.2,
    roughness: 0.18,
    metalness: 0.45,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x2e1f27,
    roughness: 0.35,
    metalness: 0.8,
  });

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), crystalMat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 4, 8), frameMat);
  spinner.add(core, ring);
  group.add(spinner);

  const glow = new THREE.PointLight(0xff2b4e, 7, 9, 1.8);
  glow.position.y = 1.2;
  group.add(glow);

  return group;
}

export interface ExitDoorRig {
  group: THREE.Group;
  setUnlocked: (unlocked: boolean) => void;
}

export function createExitDoorModel(): ExitDoorRig {
  const group = new THREE.Group();

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x3f3f46,
    roughness: 0.45,
    metalness: 0.72,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x52525b,
    roughness: 0.55,
    metalness: 0.6,
  });

  // Left, right, top frame beams
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 0.36), frameMat);
  leftPost.position.set(-1.1, 1.6, 0);
  const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 0.36), frameMat);
  rightPost.position.set(1.1, 1.6, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.32, 0.4), frameMat);
  lintel.position.set(0, 3.15, 0);

  // Door leaf
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.95, 0.18), doorMat);
  doorLeaf.position.set(0, 1.48, 0);

  // Push bar handle
  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.12, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xe4e4e7, roughness: 0.25, metalness: 0.85 }),
  );
  handle.position.set(0, 1.35, 0);

  // Sign canvas
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 256;
  signCanvas.height = 96;
  const sCtx = signCanvas.getContext('2d')!;
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;

  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissiveMap: signTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });

  const signBox = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.48, 0.48), signMat);
  signBox.position.set(0, 3.58, 0);

  const beacon = new THREE.PointLight(0xef4444, 10, 12, 1.7);
  beacon.position.set(0, 3.3, 0);

  const drawSign = (unlocked: boolean) => {
    sCtx.fillStyle = unlocked ? '#052e16' : '#450a0a';
    sCtx.fillRect(0, 0, 256, 96);
    sCtx.strokeStyle = unlocked ? '#22c55e' : '#ef4444';
    sCtx.lineWidth = 8;
    sCtx.strokeRect(4, 4, 248, 88);
    sCtx.fillStyle = unlocked ? '#4ade80' : '#f87171';
    sCtx.font = 'bold 46px monospace';
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    sCtx.fillText(unlocked ? 'EXIT' : 'LOCKED', 128, 50);
    signTex.needsUpdate = true;
    beacon.color.setHex(unlocked ? 0x22c55e : 0xef4444);
    beacon.intensity = unlocked ? 16 : 8;
  };

  drawSign(false);

  group.add(leftPost, rightPost, lintel, doorLeaf, handle, signBox, beacon);

  return {
    group,
    setUnlocked: drawSign,
  };
}

export function createSlideModel(color: SlideColor, label: string): THREE.Group {
  const group = new THREE.Group();

  const colorHexMap: Record<SlideColor, number> = {
    red: 0xef233c,
    blue: 0x2563eb,
    yellow: 0xeab308,
    green: 0x16a34a,
  };
  const hex = colorHexMap[color];

  const slideMat = new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.28,
    metalness: 0.12,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.42,
    metalness: 0.75,
  });

  // Rear support posts (at +Z)
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.16), metalMat);
  postL.position.set(-0.55, 1.25, 0.9);
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.16), metalMat);
  postR.position.set(0.55, 1.25, 0.9);

  // Ladder rungs on back
  for (let i = 0; i < 4; i++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.08), metalMat);
    rung.position.set(0, 0.45 + i * 0.48, 0.9);
    group.add(rung);
  }

  // Top platform
  const platform = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.8), slideMat);
  platform.position.set(0, 2.1, 0.6);

  // Angled slide chute sloping down toward -Z
  const chute = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 2.45), slideMat);
  chute.position.set(0, 1.16, -0.45);
  chute.rotation.x = -0.68;

  // Raised side rails
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 2.45), slideMat);
  railL.position.set(-0.54, 1.28, -0.45);
  railL.rotation.x = -0.68;

  const railR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 2.45), slideMat);
  railR.position.set(0.54, 1.28, -0.45);
  railR.rotation.x = -0.68;

  // Front landing support legs
  const legF = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 0.16), metalMat);
  legF.position.set(0, 0.16, -1.35);

  // Overhead colored sign
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 256;
  signCanvas.height = 64;
  const ctx = signCanvas.getContext('2d')!;
  ctx.fillStyle = '#090d12';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = `#${hex.toString(16).padStart(6, '0')}`;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase(), 128, 34);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.38, 0.12),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: 0xffffff,
      emissiveIntensity: 1.2,
      roughness: 0.3,
    }),
  );
  sign.position.set(0, 2.75, 0.65);

  const glow = new THREE.PointLight(hex, 8, 9, 1.7);
  glow.position.set(0, 2.4, -0.2);

  group.add(postL, postR, platform, chute, railL, railR, legF, sign, glow);
  return group;
}

export function createPortalModel(): ExitDoorRig {
  const group = new THREE.Group();
  const obsMat = new THREE.MeshStandardMaterial({
    color: 0x16121b,
    roughness: 0.45,
    metalness: 0.55,
  });

  const left = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.4, 0.55), obsMat);
  left.position.set(-1.1, 1.7, 0);
  const right = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.4, 0.55), obsMat);
  right.position.set(1.1, 1.7, 0);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.42, 0.55), obsMat);
  top.position.set(0, 3.4, 0);

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x450a0a,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.5,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const core = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.0), coreMat);
  core.position.set(0, 1.65, 0);

  const light = new THREE.PointLight(0xef4444, 8, 12, 1.7);
  light.position.set(0, 1.8, 0);

  group.add(left, right, top, core, light);

  return {
    group,
    setUnlocked: (unlocked: boolean) => {
      if (unlocked) {
        coreMat.color.setHex(0xff3b5c);
        coreMat.emissive.setHex(0xff1e42);
        coreMat.emissiveIntensity = 3.0;
        coreMat.opacity = 0.92;
        light.color.setHex(0xff3b5c);
        light.intensity = 18;
      } else {
        coreMat.color.setHex(0x3f0a12);
        coreMat.emissive.setHex(0x660f1c);
        coreMat.emissiveIntensity = 0.5;
        coreMat.opacity = 0.55;
      }
    },
  };
}

export function createDecorationModel(
  runeTex: THREE.Texture,
  style: 'dark-eyeballs' | 'crimson-void',
): THREE.Group {
  const group = new THREE.Group();

  // Floor glowing rune slab
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.06, 1.4),
    new THREE.MeshStandardMaterial({
      map: runeTex,
      emissiveMap: runeTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.85,
      roughness: 0.6,
    }),
  );
  slab.position.y = 0.03;
  group.add(slab);

  // Hanging chains from ceiling above
  const chainMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.8,
  });
  [-0.4, 0.4].forEach((ox) => {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 6), chainMat);
    chain.position.set(ox, 3.5, ox * 0.5);
    group.add(chain);
  });

  const light = new THREE.PointLight(
    style === 'dark-eyeballs' ? 0x38bdf8 : 0xef4444,
    5,
    7,
    1.8,
  );
  light.position.y = 1.6;
  group.add(light);

  return group;
}

export function createBandageModel(): THREE.Group {
  const group = new THREE.Group();

  // Floor ring indicator
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.42, 16),
    new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  // Floating Bandage Roll assembly
  const spinner = new THREE.Group();
  spinner.name = 'spinner';
  spinner.position.y = 0.95;

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.35,
    roughness: 0.55,
  });
  const redCrossMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });

  // Main white bandage roll + loose cloth flap + medical cross
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.44, 12), whiteMat);
  roll.rotation.z = Math.PI / 2;
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.24), whiteMat);
  flap.position.set(0, -0.18, 0.16);
  flap.rotation.x = 0.35;

  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), redCrossMat);
  crossH.position.set(0, 0.23, 0);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.24), redCrossMat);
  crossV.position.set(0, 0.23, 0);

  spinner.add(roll, flap, crossH, crossV);
  group.add(spinner);

  const glow = new THREE.PointLight(0xf1f5f9, 5, 7, 1.8);
  glow.position.y = 1.0;
  group.add(glow);

  return group;
}

export function createBaseballStickMesh(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb47b44, roughness: 0.65, metalness: 0.05 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.08), gripMat);
  grip.position.y = 0.1;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.11), woodMat);
  shaft.position.y = 0.4;
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.36, 0.15), woodMat);
  barrel.position.y = 0.76;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.16), stripeMat);
  stripe.position.y = 0.84;

  group.add(grip, shaft, barrel, stripe);
  return group;
}

export function createGunMesh(): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.78 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75 });
  const sightMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.5,
  });

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.11), gripMat);
  handle.position.set(0, -0.05, 0.04);
  handle.rotation.x = 0.22;
  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.36), steelMat);
  slide.position.set(0, 0.06, -0.08);
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.04), sightMat);
  sight.position.set(0, 0.12, -0.22);

  group.add(handle, slide, sight);
  return group;
}

export function createEnergyBoosterMesh(): THREE.Group {
  const group = new THREE.Group();
  const canMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.65 });
  const neonMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 2.0,
    roughness: 0.25,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 10), canMat);
  body.position.y = 0.15;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.12, 10), neonMat);
  band.position.y = 0.16;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 10), neonMat);
  cap.position.y = 0.32;

  group.add(body, band, cap);
  return group;
}

function createHandBandageMesh(): THREE.Group {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.2,
  });
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 10), whiteMat);
  roll.rotation.z = Math.PI / 2;
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.12), redMat);
  cross.position.y = 0.11;
  group.add(roll, cross);
  return group;
}

export interface LockerRig {
  group: THREE.Group;
  doorPivot: THREE.Group;
  lootHolder: THREE.Group;
  interiorLight: THREE.PointLight;
  setOpenProgress: (t: number) => void;
  setLootTaken: () => void;
}

export function createLockerModel(loot: LockerItemType): LockerRig {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x3b4452,
    roughness: 0.48,
    metalness: 0.68,
  });
  const darkInnerMat = new THREE.MeshStandardMaterial({
    color: 0x11161d,
    roughness: 0.85,
    metalness: 0.2,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    roughness: 0.42,
    metalness: 0.72,
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.4,
    roughness: 0.28,
    metalness: 0.85,
  });

  // Back, left, right, top, bottom, and interior shelf forming a hollow locker (front faces -Z)
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.25, 0.08), bodyMat);
  back.position.set(0, 1.125, 0.34);
  back.castShadow = true;

  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.25, 0.72), bodyMat);
  sideL.position.set(-0.44, 1.125, 0.02);
  sideL.castShadow = true;

  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.25, 0.72), bodyMat);
  sideR.position.set(0.44, 1.125, 0.02);
  sideR.castShadow = true;

  const top = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.76), bodyMat);
  top.position.set(0, 2.21, 0.0);

  const bottom = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.76), bodyMat);
  bottom.position.set(0, 0.05, 0.0);

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.64), darkInnerMat);
  shelf.position.set(0, 1.05, 0.02);

  const innerBack = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.08, 0.02), darkInnerMat);
  innerBack.position.set(0, 1.125, 0.29);

  // Hinged front door pivoted on left edge (-0.44, 0, -0.34)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.44, 0, -0.34);

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.1, 0.06), doorMat);
  doorPanel.position.set(0.44, 1.125, 0);
  doorPanel.castShadow = true;

  // Louver vents + latch handle on right side of door
  for (let i = 0; i < 3; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.08), darkInnerMat);
    vent.position.set(0.44, 1.88 - i * 0.11, -0.01);
    doorPivot.add(vent);
  }
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.08), handleMat);
  latch.position.set(0.76, 1.12, -0.03);

  doorPivot.add(doorPanel, latch);

  // Loot display inside locker on shelf
  const lootHolder = new THREE.Group();
  lootHolder.position.set(0, 1.1, 0.0);

  if (loot === 'baseball-stick') {
    const stick = createBaseballStickMesh();
    stick.scale.setScalar(0.78);
    stick.rotation.z = -0.35;
    stick.position.set(0.08, 0.02, 0);
    lootHolder.add(stick);
  } else if (loot === 'gun') {
    const gun = createGunMesh();
    gun.scale.setScalar(1.35);
    gun.rotation.y = Math.PI / 3;
    gun.position.set(0, 0.14, 0);
    lootHolder.add(gun);
  } else if (loot === 'energy-booster') {
    const can = createEnergyBoosterMesh();
    can.scale.setScalar(1.25);
    lootHolder.add(can);
  } else if (loot === 'bandage') {
    const wrap = createHandBandageMesh();
    wrap.scale.setScalar(1.35);
    wrap.position.set(0, 0.14, 0);
    lootHolder.add(wrap);
  }

  const interiorLight = new THREE.PointLight(
    loot === 'empty' ? 0x64748b : loot === 'energy-booster' ? 0x38bdf8 : 0xfbbf24,
    0,
    4.5,
    1.8,
  );
  interiorLight.position.set(0, 1.45, -0.15);

  group.add(back, sideL, sideR, top, bottom, shelf, innerBack, doorPivot, lootHolder, interiorLight);

  return {
    group,
    doorPivot,
    lootHolder,
    interiorLight,
    setOpenProgress: (t: number) => {
      doorPivot.rotation.y = -1.85 * THREE.MathUtils.clamp(t, 0, 1);
      interiorLight.intensity = t > 0.15 ? 4.5 * t : 0;
    },
    setLootTaken: () => {
      lootHolder.visible = false;
      interiorLight.color.setHex(0x64748b);
    },
  };
}
