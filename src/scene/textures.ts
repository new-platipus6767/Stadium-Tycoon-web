import * as THREE from 'three';

/**
 * Procedural CanvasTexture generators for PBR materials.
 * 100% self-contained — zero external file dependencies or 404s.
 */

export function createPitchTexture(pattern: 'rayas' | 'cuadros' | 'clasico', maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 680;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base surrounding runoff turf
  ctx.fillStyle = '#2d5a2b';
  ctx.fillRect(0, 0, w, h);

  const marginX = 72;
  const marginY = 58;
  const fieldW = w - marginX * 2;
  const fieldH = h - marginY * 2;

  // Mowing pattern
  if (pattern === 'rayas') {
    const stripes = 18;
    const sw = fieldW / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3f7e32' : '#356c2a';
      ctx.fillRect(marginX + i * sw, marginY, sw + 0.5, fieldH);
    }
  } else if (pattern === 'cuadros') {
    const cols = 14;
    const rows = 9;
    const cw = fieldW / cols;
    const ch = fieldH / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#3f7f33' : '#336728';
        ctx.fillRect(marginX + c * cw, marginY + r * ch, cw + 0.5, ch + 0.5);
      }
    }
  } else {
    ctx.fillStyle = '#39732e';
    ctx.fillRect(marginX, marginY, fieldW, fieldH);
  }

  // Subtle organic turf grain
  ctx.save();
  ctx.globalAlpha = 0.08;
  for (let i = 0; i < 6500; i++) {
    const gx = (i * 1973) % w;
    const gy = (i * 3571) % h;
    ctx.fillStyle = i % 2 === 0 ? '#85be5c' : '#1b3818';
    ctx.fillRect(gx, gy, 3, 2);
  }
  ctx.restore();

  // Slightly darker runoff border inside touchlines contrast
  ctx.strokeStyle = 'rgba(18, 44, 18, 0.25)';
  ctx.lineWidth = 10;
  ctx.strokeRect(marginX - 6, marginY - 6, fieldW + 12, fieldH + 12);

  // Crisp regulation white pitch lines
  ctx.strokeStyle = 'rgba(244, 246, 244, 0.92)';
  ctx.fillStyle = 'rgba(244, 246, 244, 0.92)';
  ctx.lineWidth = 5;

  // Outer boundary
  ctx.strokeRect(marginX, marginY, fieldW, fieldH);

  // Halfway line
  const cx = w / 2;
  const cy = h / 2;
  ctx.beginPath();
  ctx.moveTo(cx, marginY);
  ctx.lineTo(cx, marginY + fieldH);
  ctx.stroke();

  // Center circle & spot
  const circleR = fieldH * 0.145;
  ctx.beginPath();
  ctx.arc(cx, cy, circleR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes
  const penW = fieldW * 0.157;
  const penH = fieldH * 0.59;
  const goalW = fieldW * 0.052;
  const goalH = fieldH * 0.27;
  const penSpotOffset = fieldW * 0.105;

  // Left box
  ctx.strokeRect(marginX, cy - penH / 2, penW, penH);
  ctx.strokeRect(marginX, cy - goalH / 2, goalW, goalH);
  ctx.beginPath();
  ctx.arc(marginX + penSpotOffset, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(marginX + penSpotOffset, cy, circleR * 0.85, -0.68, 0.68);
  ctx.stroke();

  // Right box
  ctx.strokeRect(marginX + fieldW - penW, cy - penH / 2, penW, penH);
  ctx.strokeRect(marginX + fieldW - goalW, cy - goalH / 2, goalW, goalH);
  ctx.beginPath();
  ctx.arc(marginX + fieldW - penSpotOffset, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(marginX + fieldW - penSpotOffset, cy, circleR * 0.85, Math.PI - 0.68, Math.PI + 0.68);
  ctx.stroke();

  // Corner arcs
  const cArc = 14;
  ctx.beginPath();
  ctx.arc(marginX, marginY, cArc, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(marginX + fieldW, marginY, cArc, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(marginX, marginY + fieldH, cArc, -Math.PI / 2, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(marginX + fieldW, marginY + fieldH, cArc, Math.PI, Math.PI * 1.5);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGrassGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#475c38';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 18000; i++) {
    const x = (i * 2971) % 512;
    const y = (i * 4447) % 512;
    const s = 1 + (i % 4);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(98, 122, 68, 0.25)' : i % 3 === 1 ? 'rgba(54, 70, 42, 0.28)' : 'rgba(130, 118, 78, 0.14)';
    ctx.fillRect(x, y, s, s);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createRoofPanelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d4dae1';
  ctx.fillRect(0, 0, 512, 256);

  // Standing seam architectural metal panels
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x, 0, 14, 256);
    ctx.fillStyle = 'rgba(70,82,96,0.28)';
    ctx.fillRect(x + 30, 0, 2, 256);
  }
  // Subtle horizontal expansion joints
  ctx.fillStyle = 'rgba(60,72,84,0.22)';
  ctx.fillRect(0, 84, 512, 3);
  ctx.fillRect(0, 170, 512, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFacadeGlassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  // Dark reflective curtain wall glass
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#2a3846');
  grad.addColorStop(0.5, '#1d2732');
  grad.addColorStop(1, '#312b26');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle warm interior concourse bands
  for (let row = 0; row < 4; row++) {
    const ry = 24 + row * 56;
    for (let col = 0; col < 16; col++) {
      const rx = col * 32 + 4;
      const lit = (row * 7 + col * 11) % 3 !== 0;
      ctx.fillStyle = lit ? 'rgba(244, 198, 118, 0.34)' : 'rgba(68, 92, 116, 0.25)';
      ctx.fillRect(rx, ry, 24, 34);
    }
  }

  // Structural vertical mullions
  ctx.fillStyle = '#53606e';
  for (let x = 0; x < 512; x += 32) {
    ctx.fillRect(x, 0, 4, 256);
  }
  ctx.fillStyle = '#3e4956';
  for (let y = 0; y < 256; y += 56) {
    ctx.fillRect(0, y, 512, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createParkingAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2c3138';
  ctx.fillRect(0, 0, 512, 512);

  // Asphalt grain
  for (let i = 0; i < 12000; i++) {
    const x = (i * 3191) % 512;
    const y = (i * 5113) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Painted parking rows
  ctx.strokeStyle = 'rgba(225, 232, 240, 0.55)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    const baseY = 48 + row * 124;
    ctx.beginPath();
    ctx.moveTo(20, baseY + 34);
    ctx.lineTo(492, baseY + 34);
    ctx.stroke();
    for (let x = 20; x <= 492; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, baseY + 68);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#252a30';
  ctx.fillRect(0, 0, 512, 128);

  // Outer lane borders
  ctx.fillStyle = 'rgba(232,236,240,0.75)';
  ctx.fillRect(0, 8, 512, 4);
  ctx.fillRect(0, 116, 512, 4);

  // Center dashed line
  ctx.fillStyle = 'rgba(232,236,240,0.7)';
  for (let x = 0; x < 512; x += 48) {
    ctx.fillRect(x, 62, 26, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(14, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCityWindowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#313942';
  ctx.fillRect(0, 0, 256, 256);

  for (let r = 0; r < 12; r++) {
    for (let c = 0; c < 8; c++) {
      const lit = (r * 13 + c * 7) % 4 === 0;
      ctx.fillStyle = lit ? 'rgba(255, 224, 155, 0.72)' : 'rgba(92, 110, 130, 0.35)';
      ctx.fillRect(8 + c * 30, 8 + r * 20, 20, 12);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createConcreteBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const x = (i * 1543) % 256;
    const y = (i * 2267) % 256;
    const v = 100 + (i % 56);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = '#606060';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

export function createScoreboardTexture(
  clubName: string,
  rival: string,
  home: number,
  away: number,
  subtitle: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090e14';
  ctx.fillRect(0, 0, 512, 192);

  // Amber top & bottom trim
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(0, 0, 512, 8);
  ctx.fillRect(0, 184, 512, 8);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(subtitle.toUpperCase(), 256, 38);

  ctx.fillStyle = '#eef2f6';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${clubName.slice(0, 12).toUpperCase()}  ${home} - ${away}  ${rival.slice(0, 12).toUpperCase()}`, 256, 108);

  ctx.fillStyle = '#68d391';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('STADIUM TYCOON ARENA', 256, 152);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.48)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export function createSnowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e5edf4';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const x = (i * 1997) % 256;
    const y = (i * 3109) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.6)' : 'rgba(180,196,214,0.25)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}
