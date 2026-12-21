import * as THREE from 'three';

function makeGlowSpriteTexture(inner = 'rgba(217, 255, 54, 1)', mid = 'rgba(217, 255, 54, 0.35)') {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.28, mid);
  grad.addColorStop(0.65, 'rgba(217, 255, 54, 0.08)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCircularPlatformTopTexture() {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);

  // Clip strictly to crisp circular glass top disc
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.485, 0, Math.PI * 2);
  ctx.clip();

  // Deep obsidian-teal radial glass gradient
  const bg = ctx.createRadialGradient(cx, cy * 0.85, 30, cx, cy, size * 0.5);
  bg.addColorStop(0, '#13323A');
  bg.addColorStop(0.58, '#081418');
  bg.addColorStop(1, '#040B0E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Soft diagonal glass sheen reflection
  ctx.save();
  ctx.translate(size * 0.14, -80);
  ctx.rotate(0.48);
  const refl = ctx.createLinearGradient(0, 0, 260, 0);
  refl.addColorStop(0, 'rgba(255, 255, 255, 0)');
  refl.addColorStop(0.5, 'rgba(255, 255, 255, 0.11)');
  refl.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = refl;
  ctx.fillRect(0, 0, 260, size * 1.6);
  ctx.restore();

  // Inner lime precision ring ticks (architectural optical instrument look)
  ctx.strokeStyle = 'rgba(217, 255, 54, 0.72)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.425, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.39, 0, Math.PI * 2);
  ctx.stroke();

  // Outer perimeter razor-bright glowing ring
  ctx.strokeStyle = '#D9FF36';
  ctx.lineWidth = 10;
  ctx.shadowColor = 'rgba(217, 255, 54, 0.85)';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.47, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Bold crisp white LUMEN wordmark centered across the circular glass top
  ctx.save();
  ctx.font = '700 186px "Space Grotesk", Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(217, 255, 54, 0.48)';
  ctx.shadowBlur = 32;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('LUMEN', cx, cy - 8);
  ctx.restore();

  // Subtle glowing lime bar beneath LUMEN
  const barW = 290;
  const barH = 11;
  const barGrad = ctx.createLinearGradient(cx - barW / 2, 0, cx + barW / 2, 0);
  barGrad.addColorStop(0, 'rgba(217, 255, 54, 0)');
  barGrad.addColorStop(0.5, '#D9FF36');
  barGrad.addColorStop(1, 'rgba(217, 255, 54, 0)');
  ctx.fillStyle = barGrad;
  ctx.fillRect(cx - barW / 2, cy + 106, barW, barH);

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeSegmentedGlowBandTexture() {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0D262C';
  ctx.fillRect(0, 0, w, h);

  // Repeating bright electric-lime light segments around the cylindrical rim
  const segments = 16;
  const segW = w / segments;
  for (let i = 0; i < segments; i += 1) {
    const x = i * segW;
    const pad = 10;
    const g = ctx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0, 'rgba(217, 255, 54, 0.35)');
    g.addColorStop(0.5, '#D9FF36');
    g.addColorStop(1, 'rgba(217, 255, 54, 0.35)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x + pad, 16, segW - pad * 2, h - 32, 12);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeGateFaceTexture(type) {
  const w = 1024;
  const h = 704;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Crystal dark-teal translucent glass gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, 'rgba(26, 68, 76, 0.88)');
  bg.addColorStop(0.45, 'rgba(10, 26, 32, 0.92)');
  bg.addColorStop(1, 'rgba(6, 15, 19, 0.94)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Glossy diagonal crystal glass reflection sweep
  ctx.save();
  ctx.translate(w * 0.06, -120);
  ctx.rotate(0.42);
  const spec = ctx.createLinearGradient(0, 0, 280, 0);
  spec.addColorStop(0, 'rgba(255, 255, 255, 0)');
  spec.addColorStop(0.5, 'rgba(255, 255, 255, 0.16)');
  spec.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = spec;
  ctx.fillRect(0, 0, 280, h * 2.1);
  ctx.restore();

  // Soft internal lime glow mist behind symbol
  const mist = ctx.createRadialGradient(w * 0.5, h * 0.44, 15, w * 0.5, h * 0.44, 340);
  mist.addColorStop(0, 'rgba(217, 255, 54, 0.24)');
  mist.addColorStop(0.55, 'rgba(42, 224, 232, 0.1)');
  mist.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, w, h);

  // Outer glowing cyan-to-lime bevel border
  const borderGrad = ctx.createLinearGradient(0, 0, w, h);
  borderGrad.addColorStop(0, '#8CF6FF');
  borderGrad.addColorStop(0.4, 'rgba(217, 255, 54, 0.9)');
  borderGrad.addColorStop(1, '#D9FF36');
  ctx.beginPath();
  ctx.roundRect(22, 22, w - 44, h - 44, 68);
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 10;
  ctx.stroke();

  // Crisp inner white glass rim
  ctx.beginPath();
  ctx.roundRect(46, 46, w - 92, h - 92, 48);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // ANSI/IEEE standard Logic Gate Symbol
  ctx.save();
  ctx.translate(w / 2, h * 0.43);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(255, 255, 255, 0.52)';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 22;

  if (type === 'AND') {
    ctx.beginPath();
    ctx.moveTo(-290, -76); ctx.lineTo(-145, -76);
    ctx.moveTo(-290, 76); ctx.lineTo(-145, 76);
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = '#D9FF36';
    ctx.shadowColor = 'rgba(217, 255, 54, 0.8)';
    ctx.beginPath();
    ctx.moveTo(158, 0); ctx.lineTo(296, 0);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-145, -142);
    ctx.lineTo(20, -142);
    ctx.arc(20, 0, 142, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(-145, 142);
    ctx.closePath();
    ctx.stroke();
  } else if (type === 'OR') {
    ctx.beginPath();
    ctx.moveTo(-295, -76); ctx.lineTo(-125, -76);
    ctx.moveTo(-295, 76); ctx.lineTo(-125, 76);
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = '#D9FF36';
    ctx.shadowColor = 'rgba(217, 255, 54, 0.8)';
    ctx.beginPath();
    ctx.moveTo(192, 0); ctx.lineTo(298, 0);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-162, -142);
    ctx.quadraticCurveTo(-60, 0, -162, 142);
    ctx.lineTo(-30, 142);
    ctx.quadraticCurveTo(118, 134, 192, 0);
    ctx.quadraticCurveTo(118, -134, -30, -142);
    ctx.closePath();
    ctx.stroke();
  } else if (type === 'XOR') {
    ctx.beginPath();
    ctx.moveTo(-308, -76); ctx.lineTo(-168, -76);
    ctx.moveTo(-308, 76); ctx.lineTo(-168, 76);
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = '#D9FF36';
    ctx.shadowColor = 'rgba(217, 255, 54, 0.8)';
    ctx.beginPath();
    ctx.moveTo(212, 0); ctx.lineTo(308, 0);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = '#D9FF36';
    ctx.shadowColor = 'rgba(217, 255, 54, 0.8)';
    ctx.beginPath();
    ctx.moveTo(-182, -142);
    ctx.quadraticCurveTo(-82, 0, -182, 142);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-128, -142);
    ctx.quadraticCurveTo(-28, 0, -128, 142);
    ctx.lineTo(0, 142);
    ctx.quadraticCurveTo(138, 132, 212, 0);
    ctx.quadraticCurveTo(138, -132, 0, -142);
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-290, 0); ctx.lineTo(-152, 0);
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = '#D9FF36';
    ctx.shadowColor = 'rgba(217, 255, 54, 0.8)';
    ctx.beginPath();
    ctx.moveTo(190, 0); ctx.lineTo(298, 0);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-152, -136);
    ctx.lineTo(118, 0);
    ctx.lineTo(-152, 136);
    ctx.closePath();
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = '#D9FF36';
    ctx.shadowColor = 'rgba(217, 255, 54, 0.8)';
    ctx.beginPath();
    ctx.arc(154, 0, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Crisp glowing gate name label
  ctx.save();
  ctx.font = '700 84px "Space Grotesk", Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = type === 'AND' || type === 'NOT' ? '#FFFFFF' : '#D9FF36';
  ctx.shadowColor = type === 'AND' || type === 'NOT' ? 'rgba(255,255,255,0.4)' : 'rgba(217,255,54,0.7)';
  ctx.shadowBlur = 22;
  ctx.fillText(type, w / 2, h * 0.8);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeFloorCircuitTexture(isDark) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  ctx.strokeStyle = isDark ? 'rgba(38, 128, 138, 0.28)' : 'rgba(16, 43, 50, 0.14)';
  ctx.lineWidth = 1.5;
  const step = 64;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
  }

  const traces = [
    [[cx, cy], [cx - 180, cy], [cx - 260, cy - 80], [cx - 460, cy - 80]],
    [[cx, cy], [cx - 140, cy + 40], [cx - 240, cy + 160], [cx - 440, cy + 160]],
    [[cx, cy], [cx + 180, cy], [cx + 270, cy - 90], [cx + 460, cy - 90]],
    [[cx, cy], [cx + 160, cy + 50], [cx + 260, cy + 190], [cx + 450, cy + 190]],
    [[cx, cy], [cx, cy - 180], [cx - 120, cy - 300], [cx - 120, cy - 460]],
    [[cx, cy], [cx + 40, cy - 170], [cx + 160, cy - 290], [cx + 160, cy - 460]],
    [[cx, cy], [cx, cy + 180], [cx + 110, cy + 310], [cx + 110, cy + 470]],
    [[cx, cy], [cx - 40, cy + 190], [cx - 180, cy + 330], [cx - 180, cy + 460]],
    [[cx - 220, cy - 220], [cx - 320, cy - 220], [cx - 380, cy - 280], [cx - 470, cy - 280]],
    [[cx + 230, cy - 210], [cx + 340, cy - 210], [cx + 400, cy - 270], [cx + 475, cy - 270]],
    [[cx - 220, cy + 220], [cx - 330, cy + 220], [cx - 390, cy + 300], [cx - 470, cy + 300]],
    [[cx + 240, cy + 210], [cx + 340, cy + 210], [cx + 410, cy + 290], [cx + 475, cy + 290]],
  ];

  traces.forEach((pts, idx) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle =
      idx % 3 === 0
        ? isDark ? 'rgba(217, 255, 54, 0.58)' : 'rgba(130, 170, 0, 0.44)'
        : isDark ? 'rgba(42, 195, 204, 0.36)' : 'rgba(16, 43, 50, 0.22)';
    ctx.lineWidth = idx % 3 === 0 ? 3.5 : 2;
    ctx.stroke();

    const last = pts[pts.length - 1];
    const mid = pts[Math.floor(pts.length / 2)];
    ctx.fillStyle = isDark ? '#D9FF36' : '#7AA300';
    ctx.beginPath(); ctx.arc(mid[0], mid[1], 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(last[0], last[1], 4, 0, Math.PI * 2); ctx.fill();
  });

  ctx.globalCompositeOperation = 'destination-in';
  const fade = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.5);
  fade.addColorStop(0, 'rgba(255, 255, 255, 1)');
  fade.addColorStop(0.68, 'rgba(255, 255, 255, 0.72)');
  fade.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export {
  makeGlowSpriteTexture,
  makeCircularPlatformTopTexture,
  makeSegmentedGlowBandTexture,
  makeGateFaceTexture,
  makeFloorCircuitTexture,
};
