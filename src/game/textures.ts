import * as THREE from 'three';

function createPixelCanvas(size = 128): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  pixelated = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (pixelated) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface TextureBundle {
  wallTex: THREE.CanvasTexture;
  floorTex: THREE.CanvasTexture;
  ceilingTex: THREE.CanvasTexture;
  lightPanelTex: THREE.CanvasTexture;
  steveHeadTex: THREE.CanvasTexture;
  entityFaceTex: THREE.CanvasTexture;
  runeTex: THREE.CanvasTexture;
  dispose: () => void;
}

export function createLevelTextures(
  style: 'yellow-backrooms' | 'dark-eyeballs' | 'crimson-void',
  maxAnisotropy: number,
): TextureBundle {
  const anisotropy = Math.min(maxAnisotropy || 4, 8);

  // 1. WALL TEXTURE
  const wall = createPixelCanvas(128);
  if (style === 'yellow-backrooms') {
    // Classic damp mono-yellow pixelated Backrooms wallpaper with subtle vertical stripes & arrows
    wall.ctx.fillStyle = '#c9b355';
    wall.ctx.fillRect(0, 0, 128, 128);

    for (let x = 0; x < 128; x += 8) {
      wall.ctx.fillStyle = x % 16 === 0 ? 'rgba(155, 134, 42, 0.35)' : 'rgba(225, 206, 114, 0.25)';
      wall.ctx.fillRect(x, 0, 4, 128);
    }
    // Diamond/arrow wallpaper motif
    wall.ctx.fillStyle = 'rgba(130, 110, 32, 0.35)';
    for (let y = 8; y < 120; y += 24) {
      for (let x = 4; x < 128; x += 16) {
        wall.ctx.fillRect(x, y, 4, 4);
        wall.ctx.fillRect(x - 2, y + 4, 8, 4);
        wall.ctx.fillRect(x, y + 8, 4, 4);
      }
    }
    // Pixel noise grime
    for (let i = 0; i < 400; i++) {
      const px = Math.floor(Math.random() * 32) * 4;
      const py = Math.floor(Math.random() * 32) * 4;
      wall.ctx.fillStyle = Math.random() > 0.5 ? 'rgba(80,68,20,0.14)' : 'rgba(245,232,165,0.1)';
      wall.ctx.fillRect(px, py, 4, 4);
    }
    // Dark damp baseboard
    wall.ctx.fillStyle = '#5c4e24';
    wall.ctx.fillRect(0, 116, 128, 12);
    wall.ctx.fillStyle = '#3b3114';
    wall.ctx.fillRect(0, 114, 128, 2);
  } else if (style === 'dark-eyeballs') {
    // Moldy dark slate concrete blocks
    wall.ctx.fillStyle = '#25313a';
    wall.ctx.fillRect(0, 0, 128, 128);

    for (let row = 0; row < 4; row++) {
      const y = row * 32;
      const offset = (row % 2) * 32;
      for (let col = -1; col < 3; col++) {
        const x = col * 64 + offset;
        wall.ctx.fillStyle = (row + col) % 2 === 0 ? '#2b3944' : '#202b33';
        wall.ctx.fillRect(x + 2, y + 2, 60, 28);
        wall.ctx.fillStyle = '#141b21';
        wall.ctx.fillRect(x, y, 64, 2);
        wall.ctx.fillRect(x, y, 2, 32);
      }
    }
    // Moss/damp stains
    for (let i = 0; i < 320; i++) {
      const px = Math.floor(Math.random() * 32) * 4;
      const py = Math.floor(Math.random() * 32) * 4;
      wall.ctx.fillStyle = Math.random() > 0.65 ? 'rgba(24, 92, 86, 0.25)' : 'rgba(10, 14, 18, 0.22)';
      wall.ctx.fillRect(px, py, 4, 4);
    }
  } else {
    // Crimson void obsidian stone
    wall.ctx.fillStyle = '#1b1116';
    wall.ctx.fillRect(0, 0, 128, 128);
    for (let row = 0; row < 4; row++) {
      const y = row * 32;
      const offset = (row % 2) * 32;
      for (let col = -1; col < 3; col++) {
        const x = col * 64 + offset;
        wall.ctx.fillStyle = '#25171d';
        wall.ctx.fillRect(x + 2, y + 2, 60, 28);
        wall.ctx.fillStyle = '#11090c';
        wall.ctx.fillRect(x, y, 64, 2);
      }
    }
    // Glowing crimson vein pixels
    for (let i = 0; i < 65; i++) {
      const px = Math.floor(Math.random() * 32) * 4;
      const py = Math.floor(Math.random() * 32) * 4;
      wall.ctx.fillStyle = 'rgba(185, 28, 45, 0.35)';
      wall.ctx.fillRect(px, py, 4, 4);
    }
  }
  const wallTex = finalizeTexture(wall.canvas, anisotropy, 1, 1);

  // 2. FLOOR TEXTURE
  const floor = createPixelCanvas(128);
  if (style === 'yellow-backrooms') {
    floor.ctx.fillStyle = '#8e7d43';
    floor.ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      const px = Math.floor(Math.random() * 64) * 2;
      const py = Math.floor(Math.random() * 64) * 2;
      floor.ctx.fillStyle =
        Math.random() > 0.5 ? 'rgba(110, 95, 42, 0.38)' : 'rgba(165, 148, 82, 0.3)';
      floor.ctx.fillRect(px, py, 2, 2);
    }
    // Subtle damp puddle blotch
    floor.ctx.fillStyle = 'rgba(65, 55, 24, 0.25)';
    floor.ctx.fillRect(24, 40, 28, 20);
    floor.ctx.fillRect(76, 84, 20, 24);
  } else if (style === 'dark-eyeballs') {
    floor.ctx.fillStyle = '#182026';
    floor.ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 32) {
      for (let x = 0; x < 128; x += 32) {
        floor.ctx.fillStyle = (x + y) % 64 === 0 ? '#1f2930' : '#161e24';
        floor.ctx.fillRect(x + 1, y + 1, 30, 30);
      }
    }
    for (let i = 0; i < 300; i++) {
      const px = Math.floor(Math.random() * 32) * 4;
      const py = Math.floor(Math.random() * 32) * 4;
      floor.ctx.fillStyle = 'rgba(8, 12, 16, 0.28)';
      floor.ctx.fillRect(px, py, 4, 4);
    }
  } else {
    floor.ctx.fillStyle = '#150d11';
    floor.ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        floor.ctx.fillStyle = (x + y) % 32 === 0 ? '#1e1217' : '#120a0d';
        floor.ctx.fillRect(x + 1, y + 1, 14, 14);
      }
    }
  }
  const floorTex = finalizeTexture(floor.canvas, anisotropy, 16, 16);

  // 3. CEILING TEXTURE
  const ceil = createPixelCanvas(128);
  ceil.ctx.fillStyle = style === 'yellow-backrooms' ? '#b9b492' : '#14191f';
  ceil.ctx.fillRect(0, 0, 128, 128);
  ceil.ctx.strokeStyle = style === 'yellow-backrooms' ? '#7a765c' : '#0b0e12';
  ceil.ctx.lineWidth = 4;
  for (let i = 0; i <= 128; i += 32) {
    ceil.ctx.beginPath();
    ceil.ctx.moveTo(i, 0);
    ceil.ctx.lineTo(i, 128);
    ceil.ctx.stroke();
    ceil.ctx.beginPath();
    ceil.ctx.moveTo(0, i);
    ceil.ctx.lineTo(128, i);
    ceil.ctx.stroke();
  }
  const ceilingTex = finalizeTexture(ceil.canvas, anisotropy, 16, 16);

  // 4. FLUORESCENT LIGHT PANEL TEXTURE
  const lightC = createPixelCanvas(64);
  lightC.ctx.fillStyle = style === 'yellow-backrooms' ? '#fffbe0' : style === 'dark-eyeballs' ? '#b5f3ff' : '#ff9ca6';
  lightC.ctx.fillRect(0, 0, 64, 64);
  lightC.ctx.strokeStyle = '#404040';
  lightC.ctx.lineWidth = 4;
  lightC.ctx.strokeRect(0, 0, 64, 64);
  lightC.ctx.fillStyle = 'rgba(0,0,0,0.12)';
  lightC.ctx.fillRect(0, 20, 64, 4);
  lightC.ctx.fillRect(0, 40, 64, 4);
  const lightPanelTex = finalizeTexture(lightC.canvas, anisotropy, 1, 1);

  // 5. STEVE-INSPIRED FACE TEXTURE (8x8 grid scaled to 64x64)
  const steve = createPixelCanvas(64);
  // Skin base
  steve.ctx.fillStyle = '#c8956e';
  steve.ctx.fillRect(0, 0, 64, 64);
  // Hair across top & sides
  steve.ctx.fillStyle = '#3b2616';
  steve.ctx.fillRect(0, 0, 64, 16);
  steve.ctx.fillRect(0, 16, 8, 8);
  steve.ctx.fillRect(56, 16, 8, 8);
  // Eyes (white sclera + indigo pupils)
  steve.ctx.fillStyle = '#f8fafc';
  steve.ctx.fillRect(8, 28, 16, 8);
  steve.ctx.fillRect(40, 28, 16, 8);
  steve.ctx.fillStyle = '#312e81';
  steve.ctx.fillRect(16, 28, 8, 8);
  steve.ctx.fillRect(40, 28, 8, 8);
  // Nose
  steve.ctx.fillStyle = '#a87450';
  steve.ctx.fillRect(24, 36, 16, 8);
  // Mouth / goatee
  steve.ctx.fillStyle = '#6f422b';
  steve.ctx.fillRect(20, 44, 24, 12);
  steve.ctx.fillStyle = '#c8956e';
  steve.ctx.fillRect(24, 44, 16, 4);
  const steveHeadTex = finalizeTexture(steve.canvas, anisotropy, 1, 1);

  // 6. ENTITY HORROR FACE TEXTURE
  const entity = createPixelCanvas(64);
  entity.ctx.fillStyle = '#0d0b0e';
  entity.ctx.fillRect(0, 0, 64, 64);
  // Cracked charred skin pixels
  for (let i = 0; i < 60; i++) {
    entity.ctx.fillStyle = i % 2 === 0 ? '#1b1419' : '#2c1117';
    entity.ctx.fillRect(Math.floor(Math.random() * 16) * 4, Math.floor(Math.random() * 16) * 4, 4, 4);
  }
  // Hollow red eye sockets with glowing white pinpoints
  entity.ctx.fillStyle = '#dc2626';
  entity.ctx.fillRect(8, 18, 16, 12);
  entity.ctx.fillRect(40, 18, 16, 12);
  entity.ctx.fillStyle = '#ffffff';
  entity.ctx.fillRect(14, 22, 6, 6);
  entity.ctx.fillRect(44, 22, 6, 6);
  // Wide jagged grin
  entity.ctx.fillStyle = '#7f1d1d';
  entity.ctx.fillRect(10, 40, 44, 16);
  entity.ctx.fillStyle = '#e5e5e5';
  for (let tx = 12; tx < 52; tx += 8) {
    entity.ctx.fillRect(tx, 40, 4, 6);
    entity.ctx.fillRect(tx + 4, 50, 4, 6);
  }
  const entityFaceTex = finalizeTexture(entity.canvas, anisotropy, 1, 1);

  // 7. MYSTERIOUS RUNE TEXTURE (Level 2 & 3)
  const rune = createPixelCanvas(64);
  rune.ctx.fillStyle = '#090c10';
  rune.ctx.fillRect(0, 0, 64, 64);
  rune.ctx.strokeStyle = style === 'dark-eyeballs' ? '#38bdf8' : '#ef4444';
  rune.ctx.lineWidth = 3;
  rune.ctx.strokeRect(6, 6, 52, 52);
  rune.ctx.beginPath();
  rune.ctx.arc(32, 32, 16, 0, Math.PI * 2);
  rune.ctx.stroke();
  rune.ctx.fillStyle = '#ef4444';
  rune.ctx.fillRect(28, 28, 8, 8);
  const runeTex = finalizeTexture(rune.canvas, anisotropy, 1, 1);

  return {
    wallTex,
    floorTex,
    ceilingTex,
    lightPanelTex,
    steveHeadTex,
    entityFaceTex,
    runeTex,
    dispose: () => {
      wallTex.dispose();
      floorTex.dispose();
      ceilingTex.dispose();
      lightPanelTex.dispose();
      steveHeadTex.dispose();
      entityFaceTex.dispose();
      runeTex.dispose();
    },
  };
}
