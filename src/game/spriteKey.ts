import * as THREE from 'three';

export interface KeyedSprite {
  texture: THREE.CanvasTexture;
  aspect: number; // cropped width / height
}

/**
 * Loads an image on a pure flat white background and removes ONLY exterior
 * border-connected white pixels via BFS flood-fill so interior whites
 * (eyes, teeth, socks, jersey logos) stay 100% opaque.
 * Also tightly crops to the character bounds for crisp grounded placement.
 */
export async function loadKeyedSprite(url: string, maxAnisotropy = 4): Promise<KeyedSprite> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Failed to load sprite: ${url}`));
    el.src = url;
  });

  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Threshold tuned to remove JPEG near-white backdrop without eating character highlights
  const isBgWhite = (idx: number): boolean => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    if (r < 224 || g < 224 || b < 224) return false;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return maxC - minC <= 26;
  };

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const pushIfBg = (x: number, y: number) => {
    const p = y * w + x;
    if (visited[p]) return;
    if (isBgWhite(p * 4)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  // Seed flood-fill from all 4 outer image borders
  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  // BFS exterior background removal
  while (head < tail) {
    const p = queue[head++];
    data[p * 4 + 3] = 0;
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) pushIfBg(x - 1, y);
    if (x < w - 1) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y < h - 1) pushIfBg(x, y + 1);
  }

  // Soft 1px anti-aliasing pass on edge pixels touching transparent background
  // to eliminate any faint white JPEG halo fringe against dark turf/net.
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      const idx = p * 4;
      if (data[idx + 3] === 0) continue;
      const touchesBg =
        data[((y - 1) * w + x) * 4 + 3] === 0 ||
        data[((y + 1) * w + x) * 4 + 3] === 0 ||
        data[(y * w + (x - 1)) * 4 + 3] === 0 ||
        data[(y * w + (x + 1)) * 4 + 3] === 0;
      if (touchesBg) {
        const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        if (lum > 185) {
          // Darken & soften bright fringe pixels smoothly
          const factor = Math.max(0, Math.min(1, (242 - lum) / 57));
          data[idx + 3] = Math.round(data[idx + 3] * factor * 0.72);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Compute tight non-transparent bounding box for flush bottom-center grounding
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const pad = 4;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);

  const cw = Math.max(1, maxX - minX + 1);
  const ch = Math.max(1, maxY - minY + 1);

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cCtx = cropped.getContext('2d')!;
  cCtx.drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);

  const texture = new THREE.CanvasTexture(cropped);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;

  return {
    texture,
    aspect: cw / ch,
  };
}
