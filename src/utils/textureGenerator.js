import * as THREE from 'three';

function createPRNG(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function paintCraters(ctx, width, height, rand, count, darkTone, lightTone) {
  for (let i = 0; i < count; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 4 + rand() * 22;

    ctx.fillStyle = darkTone;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = lightTone;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x - r * 0.12, y - r * 0.12, r * 0.92, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
  }
}

function paintBandedGasGiant(ctx, width, height, rand, palette, hasRedSpot = false) {
  const bandGrad = ctx.createLinearGradient(0, 0, 0, height);
  palette.forEach(([stop, color]) => bandGrad.addColorStop(stop, color));
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 40; i++) {
    const y = rand() * height;
    const h = 3 + rand() * 14;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 240, 215, 0.16)' : 'rgba(90, 58, 34, 0.16)';
    ctx.fillRect(0, y, width, h);
  }

  if (hasRedSpot) {
    ctx.save();
    ctx.translate(width * 0.62, height * 0.62);
    ctx.scale(1.8, 1);
    ctx.fillStyle = 'rgba(186, 78, 45, 0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 204, 165, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

export function createProceduralTexture(id, fallbackColor = '#888888') {
  if (id === 'saturn_ring') {
    const { canvas, ctx } = makeCanvas(512, 32);
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0.0, 'rgba(210, 190, 150, 0.0)');
    grad.addColorStop(0.12, 'rgba(215, 195, 155, 0.65)');
    grad.addColorStop(0.42, 'rgba(235, 218, 182, 0.85)');
    // Cassini Division gap
    grad.addColorStop(0.56, 'rgba(120, 108, 86, 0.14)');
    grad.addColorStop(0.62, 'rgba(220, 202, 166, 0.72)');
    grad.addColorStop(0.88, 'rgba(195, 178, 145, 0.42)');
    grad.addColorStop(1.0, 'rgba(195, 178, 145, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 32);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const { canvas, ctx } = makeCanvas(512, 256);
  const rand = createPRNG(id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7));

  ctx.fillStyle = fallbackColor;
  ctx.fillRect(0, 0, 512, 256);

  if (id === 'mercury' || id === 'moon') {
    ctx.fillStyle = id === 'mercury' ? '#8c857c' : '#b2b6be';
    ctx.fillRect(0, 0, 512, 256);
    paintCraters(ctx, 512, 256, rand, 65, 'rgba(45, 45, 50, 0.28)', 'rgba(240, 240, 245, 0.22)');
  } else if (id === 'venus') {
    paintBandedGasGiant(ctx, 512, 256, rand, [
      [0, '#cfa063'],
      [0.3, '#e3be85'],
      [0.55, '#c99352'],
      [0.8, '#e6c690'],
      [1, '#c89558'],
    ]);
  } else if (id === 'earth') {
    const ocean = ctx.createLinearGradient(0, 0, 0, 256);
    ocean.addColorStop(0, '#dbe9f6');
    ocean.addColorStop(0.12, '#1d56a8');
    ocean.addColorStop(0.5, '#2567c2');
    ocean.addColorStop(0.88, '#1d56a8');
    ocean.addColorStop(1, '#dbe9f6');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, 512, 256);

    const landmasses = [
      [115, 92, 42, 26],
      [148, 152, 24, 34],
      [255, 86, 36, 22],
      [275, 134, 28, 36],
      [345, 96, 56, 30],
      [410, 168, 28, 20],
    ];
    landmasses.forEach(([cx, cy, rx, ry]) => {
      ctx.fillStyle = '#3f8a4b';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, rand() * 0.6, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.ellipse(rand() * 512, 30 + rand() * 196, 18 + rand() * 32, 4 + rand() * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'mars') {
    ctx.fillStyle = '#b94e2e';
    ctx.fillRect(0, 0, 512, 256);
    paintCraters(ctx, 512, 256, rand, 32, 'rgba(92, 34, 18, 0.34)', 'rgba(232, 138, 96, 0.22)');
    ctx.fillStyle = '#e7edf2';
    ctx.fillRect(0, 0, 512, 16);
    ctx.fillRect(0, 240, 512, 16);
  } else if (id === 'jupiter') {
    paintBandedGasGiant(
      ctx,
      512,
      256,
      rand,
      [
        [0, '#9e7b5b'],
        [0.18, '#d9c2a3'],
        [0.32, '#b97e54'],
        [0.48, '#e8d7bd'],
        [0.64, '#c48357'],
        [0.82, '#d9bfa0'],
        [1, '#987556'],
      ],
      true
    );
  } else if (id === 'saturn') {
    paintBandedGasGiant(ctx, 512, 256, rand, [
      [0, '#b5a37b'],
      [0.25, '#e2d2a7'],
      [0.5, '#cbb688'],
      [0.75, '#e8dab3'],
      [1, '#b39f76'],
    ]);
  } else if (id === 'uranus') {
    paintBandedGasGiant(ctx, 512, 256, rand, [
      [0, '#6bb8c6'],
      [0.3, '#8ad9e4'],
      [0.6, '#76c7d4'],
      [1, '#5ca8b7'],
    ]);
  } else if (id === 'neptune') {
    paintBandedGasGiant(ctx, 512, 256, rand, [
      [0, '#2c4eb8'],
      [0.28, '#4170e0'],
      [0.54, '#2948a8'],
      [0.78, '#4d7ef0'],
      [1, '#264299'],
    ]);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Loads an image texture from public/textures/ and swaps to a procedural CanvasTexture if missing.
 */
export function loadBodyTexture(filename, id, fallbackColor, manager, onReady) {
  const fallback = createProceduralTexture(id, fallbackColor);
  if (!filename) {
    onReady(fallback);
    return fallback;
  }

  const loader = new THREE.TextureLoader(manager);
  const url = `${import.meta.env.BASE_URL}textures/${filename}`;

  loader.load(
    url,
    (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      onReady(loaded);
    },
    undefined,
    () => {
      onReady(fallback);
    }
  );

  return fallback;
}
