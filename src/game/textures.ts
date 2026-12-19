import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, anisotropy);
  return tex;
}

function configureDataTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export function createTerracottaTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rng = mulberry32(4207);

  ctx.fillStyle = '#9c3618';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  // Subtle clay tonal mottling
  for (let i = 0; i < 200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 18 + rng() * 68;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const tone = rng() > 0.5 ? 'rgba(108, 32, 10, 0.24)' : 'rgba(196, 82, 42, 0.16)';
    g.addColorStop(0, tone);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grit specks
  for (let i = 0; i < 3600; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const s = 1 + rng() * 2.3;
    const dark = rng() > 0.45;
    ctx.fillStyle = dark ? 'rgba(54, 16, 6, 0.28)' : 'rgba(210, 108, 66, 0.18)';
    ctx.fillRect(x, y, s, s);
    bCtx.fillStyle = dark ? '#656565' : '#b8b8b8';
    bCtx.fillRect(x, y, s, s);
  }

  // Natural cracked terracotta fissures matching screenshot foreground
  const drawCrack = (startX: number, startY: number, steps: number, angle: number) => {
    let x = startX;
    let y = startY;
    let a = angle;
    ctx.beginPath();
    bCtx.beginPath();
    ctx.moveTo(x, y);
    bCtx.moveTo(x, y);
    for (let s = 0; s < steps; s++) {
      a += (rng() - 0.5) * 0.95;
      const len = 10 + rng() * 22;
      x += Math.cos(a) * len;
      y += Math.sin(a) * len;
      ctx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(48, 14, 5, 0.78)';
    ctx.lineWidth = 1.6 + rng() * 1.5;
    ctx.stroke();

    bCtx.strokeStyle = '#1d1d1d';
    bCtx.lineWidth = 2.8;
    bCtx.stroke();
  };

  for (let i = 0; i < 46; i++) {
    drawCrack(rng() * size, rng() * size, 5 + Math.floor(rng() * 7), rng() * Math.PI * 2);
  }

  return {
    map: configureColorTexture(colorCanvas, anisotropy, 5, 3),
    bumpMap: configureDataTexture(bumpCanvas, 5, 3),
  };
}

export function createTurfTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rng = mulberry32(9912);

  // Rich sunny grass green gradient matching screenshot
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#2e6820');
  grad.addColorStop(0.5, '#468a2b');
  grad.addColorStop(1, '#397822');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle horizontal stripes
  for (let y = 0; y < size; y += 64) {
    ctx.fillStyle = (y / 64) % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, size, 64);
  }

  // Fine blade texture
  for (let i = 0; i < 8500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const h = 3 + rng() * 5;
    const light = rng() > 0.48;
    ctx.fillStyle = light ? 'rgba(118, 186, 62, 0.26)' : 'rgba(20, 56, 14, 0.28)';
    ctx.fillRect(x, y, 1.5, h);
    bCtx.fillStyle = light ? '#acacac' : '#585858';
    bCtx.fillRect(x, y, 1.5, h);
  }

  // Crisp white painted penalty lines around box
  ctx.strokeStyle = 'rgba(248, 250, 245, 0.96)';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 12, size - 36, size - 24);

  // Inner goal line stripe
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(18, 148);
  ctx.lineTo(size - 18, 148);
  ctx.stroke();

  return {
    map: configureColorTexture(colorCanvas, anisotropy),
    bumpMap: configureDataTexture(bumpCanvas),
  };
}

export function createSkyBackdropTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#1e7dc0');
  grad.addColorStop(0.32, '#3baed9');
  grad.addColorStop(0.62, '#80d8e8');
  grad.addColorStop(0.76, '#a5e9ee');
  grad.addColorStop(0.80, '#2eaac2'); // distant tropical sea horizon
  grad.addColorStop(1.0, '#1e7891');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft sunlit coastal haze & wispy clouds
  const rng = mulberry32(3031);
  for (let i = 0; i < 24; i++) {
    const cx = rng() * w;
    const cy = 65 + rng() * 210;
    const rx = 50 + rng() * 140;
    const ry = 10 + rng() * 28;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Distant coastal wave shimmer
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  for (let i = 0; i < 18; i++) {
    ctx.fillRect(rng() * w, 412 + rng() * 32, 30 + rng() * 90, 2);
  }

  return configureColorTexture(canvas, anisotropy);
}

function drawBubbleWord(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  font: string,
  fillTop: string,
  fillBottom: string,
  strokeColor: string,
  shadowColor: string,
  rotation = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  // Offset drop shadow
  ctx.fillStyle = shadowColor;
  ctx.fillText(text, 7, 9);

  // Outer thick black/color outline
  ctx.lineWidth = 14;
  ctx.strokeStyle = strokeColor;
  ctx.strokeText(text, 0, 0);

  // Glossy gradient fill
  const g = ctx.createLinearGradient(0, -40, 0, 40);
  g.addColorStop(0, fillTop);
  g.addColorStop(1, fillBottom);
  ctx.fillStyle = g;
  ctx.fillText(text, 0, 0);

  // Top highlight stroke
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.strokeText(text, -2, -2);
  ctx.restore();
}

export function createGraffitiWallTexture(anisotropy: number, side: 'left' | 'right' | 'curb'): THREE.CanvasTexture {
  const w = side === 'curb' ? 1024 : 512;
  const h = side === 'curb' ? 192 : 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rng = mulberry32(side === 'left' ? 1101 : side === 'right' ? 2202 : 3303);

  // Sun-bleached weathered concrete plaster base (deeper so colors pop!)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#c8c2b7');
  bg.addColorStop(0.55, '#ada69b');
  bg.addColorStop(1, '#8c857b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Concrete stains, streaks, and grit
  for (let i = 0; i < 85; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 12 + rng() * 58;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(65,58,48,0.22)' : 'rgba(242,236,226,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vertical drip streaks under top edge
  for (let i = 0; i < 34; i++) {
    const x = rng() * w;
    ctx.fillStyle = 'rgba(54, 48, 42, 0.22)';
    ctx.fillRect(x, 0, 2 + rng() * 5, 25 + rng() * 140);
  }

  if (side === 'left') {
    // Concrete vent louver
    ctx.fillStyle = '#4f4e4b';
    ctx.fillRect(42, 42, 34, 42);
    ctx.fillStyle = '#252524';
    for (let y = 47; y < 80; y += 7) ctx.fillRect(46, y, 26, 4);

    // Paint splatters
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = ['#ff55aa', '#22c1d6', '#ffd22b', '#6dd832'][Math.floor(rng() * 4)] + 'aa';
      ctx.beginPath();
      ctx.arc(rng() * w, 80 + rng() * 260, 4 + rng() * 15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bold dark stencil graffiti tag matching screenshot
    ctx.save();
    ctx.fillStyle = '#2c2b29';
    ctx.font = '900 italic 118px "Barlow Condensed", sans-serif';
    ctx.fillText('17', 235, 130);
    ctx.fillStyle = '#43403c';
    ctx.font = '800 32px "Barlow Condensed", sans-serif';
    ctx.fillText('KICKS', 355, 88);
    ctx.restore();

    drawBubbleWord(
      ctx,
      'SUN',
      95,
      195,
      '900 italic 76px "Barlow Condensed", sans-serif',
      '#61ebff',
      '#157ea6',
      '#13242c',
      'rgba(10,20,30,0.5)',
      -0.08,
    );

    drawBubbleWord(
      ctx,
      'GOAL',
      45,
      305,
      '900 italic 70px "Barlow Condensed", sans-serif',
      '#ffd929',
      '#ea580c',
      '#2c1208',
      'rgba(48,14,6,0.45)',
      0.04,
    );
  } else if (side === 'right') {
    ctx.fillStyle = '#4e4d49';
    ctx.fillRect(420, 48, 38, 44);
    ctx.fillStyle = '#232322';
    for (let y = 54; y < 88; y += 7) ctx.fillRect(424, y, 30, 4);

    // Rich pink/cyan street spray halo
    const halo = ctx.createRadialGradient(240, 210, 15, 240, 210, 185);
    halo.addColorStop(0, 'rgba(235, 68, 175, 0.45)');
    halo.addColorStop(0.55, 'rgba(42, 206, 192, 0.34)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    drawBubbleWord(
      ctx,
      'VIBE',
      42,
      200,
      '900 italic 114px "Barlow Condensed", sans-serif',
      '#ff47b5',
      '#eab308',
      '#fdf4ff',
      '#151e2c',
      -0.09,
    );
    drawBubbleWord(
      ctx,
      'CITY',
      172,
      305,
      '900 italic 78px "Barlow Condensed", sans-serif',
      '#2dd4bf',
      '#16a34a',
      '#0d2822',
      'rgba(0,0,0,0.42)',
      0.06,
    );
    drawBubbleWord(
      ctx,
      '24H',
      295,
      96,
      '900 italic 54px "Barlow Condensed", sans-serif',
      '#fde047',
      '#d97706',
      '#311906',
      'rgba(0,0,0,0.34)',
      0.05,
    );
  } else {
    // Low horizontal concrete curb with crisp non-squashed graffiti ribbon
    ctx.fillStyle = '#ddd7cb';
    ctx.fillRect(0, 0, w, 18);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, 18, w, 7);

    // Rich colorful tags spaced cleanly
    drawBubbleWord(ctx, 'HEAT', 28, 102, '900 italic 86px "Barlow Condensed", sans-serif', '#ec4899', '#9333ea', '#fde047', '#1c0e2a', -0.02);
    drawBubbleWord(ctx, 'RIO', 290, 104, '900 italic 82px "Barlow Condensed", sans-serif', '#facc15', '#65a30d', '#142b0c', 'rgba(0,0,0,0.42)', 0.03);
    drawBubbleWord(ctx, 'PLAY', 515, 102, '900 italic 86px "Barlow Condensed", sans-serif', '#f97316', '#facc15', '#2e1204', 'rgba(0,0,0,0.4)', -0.02);
    drawBubbleWord(ctx, 'GAME', 775, 104, '900 italic 80px "Barlow Condensed", sans-serif', '#22c55e', '#059669', '#0b2a1c', 'rgba(0,0,0,0.44)', 0.02);

    // Red-brown clay dust splash near ground line
    const dust = ctx.createLinearGradient(0, h - 46, 0, h);
    dust.addColorStop(0, 'rgba(136, 44, 18, 0)');
    dust.addColorStop(1, 'rgba(128, 40, 14, 0.82)');
    ctx.fillStyle = dust;
    ctx.fillRect(0, h - 46, w, 46);
  }

  return configureColorTexture(canvas, anisotropy, side === 'curb' ? 2 : 1, 1);
}

export function createGoalNetTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(235, 240, 244, 0.8)';
  ctx.lineWidth = 4;
  const step = 32;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  for (let x = 0; x <= size; x += step) {
    for (let y = 0; y <= size; y += step) {
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2.8);
  tex.anisotropy = Math.min(8, anisotropy);
  return tex;
}

export function createSoccerBallTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eceef2';
  ctx.fillRect(0, 0, w, h);

  const drawPentagon = (cx: number, cy: number, r: number, rot = -Math.PI / 2, fill = '#151920') => {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * Math.PI * 2) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(28, 36, 46, 0.5)';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a) * (r * 2.05), cy + Math.sin(a) * (r * 2.05));
      ctx.stroke();
    }
  };

  // Classic balanced distribution (leaves clean white panel directly facing camera at u = 0.25)
  drawPentagon(w * 0.5, h * 0.5, 48);
  drawPentagon(w * 0.0, h * 0.5, 48);
  drawPentagon(w * 1.0, h * 0.5, 48);

  drawPentagon(w * 0.14, h * 0.28, 44, -0.35);
  drawPentagon(w * 0.36, h * 0.28, 44, 0.35);
  drawPentagon(w * 0.64, h * 0.28, 44, -0.35);
  drawPentagon(w * 0.86, h * 0.28, 44, 0.35);

  drawPentagon(w * 0.14, h * 0.72, 44, 0.35);
  drawPentagon(w * 0.36, h * 0.72, 44, -0.35);
  drawPentagon(w * 0.64, h * 0.72, 44, 0.35);
  drawPentagon(w * 0.86, h * 0.72, 44, -0.35);

  // Subtle top/bottom black poles
  ctx.fillStyle = '#151920';
  ctx.fillRect(0, 0, w, 24);
  ctx.fillRect(0, h - 24, w, 24);

  // Crisp INOUT brand badge centered straight on front-facing white panel (u = 0.25, u = 0.75)
  const drawLogo = (cx: number, cy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.font = '900 italic 44px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-52, -23, 34, 46);
    ctx.fillStyle = '#111827';
    ctx.fillText('IN', -35, 2);
    ctx.fillStyle = '#111827';
    ctx.fillText('OUT', 20, 2);
    ctx.restore();
  };
  drawLogo(w * 0.25, h * 0.5);
  drawLogo(w * 0.75, h * 0.5);

  return configureColorTexture(canvas, anisotropy);
}

export function createJerseyTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#171e28';
  ctx.fillRect(0, 0, w, h);

  // Diagonal geometric chevron side accents matching screenshot
  ctx.strokeStyle = 'rgba(215, 228, 245, 0.16)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 8; i++) {
    const y = 110 + i * 34;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(136, y + 46);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w, y);
    ctx.lineTo(w - 136, y + 46);
    ctx.stroke();
  }

  ctx.fillStyle = '#0c1016';
  ctx.fillRect(140, 0, 232, 42);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(140, 38, 232, 6);

  // Bold chest INOUT emblem clearly readable at camera distance
  ctx.save();
  ctx.translate(w / 2, 195);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-108, -34, 66, 68);
  ctx.font = '900 italic 68px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#111827';
  ctx.fillText('IN', -75, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('OUT', 42, 2);
  ctx.restore();

  return configureColorTexture(canvas, anisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(18, 22, 14, 0.56)');
  g.addColorStop(0.55, 'rgba(18, 22, 14, 0.22)');
  g.addColorStop(1, 'rgba(18, 22, 14, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function createTargetRingTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Soft translucent interior disc
  ctx.fillStyle = 'rgba(132, 204, 22, 0.16)';
  ctx.beginPath();
  ctx.arc(c, c, 94, 0, Math.PI * 2);
  ctx.fill();

  // Outer dashed ring
  ctx.strokeStyle = 'rgba(190, 242, 100, 0.92)';
  ctx.lineWidth = 8;
  ctx.setLineDash([24, 14]);
  ctx.beginPath();
  ctx.arc(c, c, 98, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Inner sharp bullseye ring
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c, c, 44, 0, Math.PI * 2);
  ctx.stroke();

  // Center crosshair dot
  ctx.fillStyle = '#a3e635';
  ctx.beginPath();
  ctx.arc(c, c, 12, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
