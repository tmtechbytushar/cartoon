// Richly Detailed Multi-Layer 2D Animated Scene, Weather & Foreground Depth Engine (18 Scenes)

const STAGE_WIDTH = 960;
const STAGE_HEIGHT = 540;

export const DEFAULT_SCENE_SETTINGS = {
  weather: 'clear', // 'clear' | 'rain' | 'fog' | 'fireflies' | 'petals'
  moodTint: 'none', // 'none' | 'warm' | 'cool' | 'vintage' | 'vibrant'
  customSignText: '',
  cameraZoom: 1.0,
  cameraPanX: 0,
  showForeground: true,
  showWildlife: true,
  extraDetails: true,
  cloudSpeed: 1.0,
};

function drawSky(ctx, palette, timeOfDay, t) {
  const colors = palette?.[timeOfDay] || palette?.day || ['#6ec6ff', '#bfe9ff'];
  const grad = ctx.createLinearGradient(0, 0, 0, STAGE_HEIGHT * 0.72);
  grad.addColorStop(0, colors[0]);
  grad.addColorStop(1, colors[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  if (timeOfDay === 'night') {
    ctx.save();
    ctx.fillStyle = '#fef9c3';
    ctx.shadowColor = '#fef08a';
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.arc(810, 88, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const stars = [
      [85, 48], [160, 128], [230, 92], [310, 42], [395, 76], [510, 82],
      [590, 38], [660, 52], [730, 115], [890, 65], [920, 120],
    ];
    stars.forEach(([sx, sy], idx) => {
      const alpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 2.1 + idx * 1.3));
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (idx % 2) + 1.3, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    const sunY = timeOfDay === 'sunset' ? 175 : 88;
    const sunColor = timeOfDay === 'sunset' ? '#fb923c' : '#fde047';
    ctx.save();
    ctx.fillStyle = sunColor;
    ctx.shadowColor = sunColor;
    ctx.shadowBlur = 38;
    ctx.beginPath();
    ctx.arc(790, sunY, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawClouds(ctx, timeOfDay, t, speedMult = 1) {
  const alpha = timeOfDay === 'night' ? 0.14 : 0.84;
  ctx.fillStyle =
    timeOfDay === 'sunset' ? `rgba(255,228,214,${alpha})` : `rgba(255,255,255,${alpha})`;
  const clouds = [
    { base: 110, y: 74, s: 1.05, speed: 12 },
    { base: 450, y: 108, s: 0.82, speed: 8.5 },
    { base: 760, y: 66, s: 0.94, speed: 14 },
  ];
  clouds.forEach((c) => {
    const x = ((c.base + t * c.speed * speedMult) % (STAGE_WIDTH + 240)) - 120;
    ctx.save();
    ctx.translate(x, c.y);
    ctx.scale(c.s, c.s);
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.arc(25, -9, 31, 0, Math.PI * 2);
    ctx.arc(55, 0, 22, 0, Math.PI * 2);
    ctx.arc(28, 6, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawBirds(ctx, timeOfDay, t, enabled = true) {
  if (!enabled || timeOfDay === 'night') return;
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.58)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const bx = ((190 + i * 38 + t * 28) % (STAGE_WIDTH + 140)) - 70;
    const by = 86 + i * 13 + Math.sin(t * 4 + i) * 4;
    const flap = Math.sin(t * 9.5 + i * 1.4) * 5.5;
    ctx.beginPath();
    ctx.moveTo(bx - 8, by - flap);
    ctx.quadraticCurveTo(bx - 3, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 5, bx + 8, by - flap);
    ctx.stroke();
  }
}

function drawButterflies(ctx, t, enabled = true) {
  if (!enabled) return;
  const cols = ['#f43f5e', '#facc15', '#38bdf8'];
  for (let i = 0; i < 3; i++) {
    const bx = 220 + i * 240 + Math.sin(t * 1.7 + i * 2) * 55;
    const by = 345 + Math.cos(t * 2.6 + i) * 24;
    const wing = Math.abs(Math.sin(t * 14 + i)) * 6 + 2;
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.ellipse(bx - 3, by, wing, 4, -0.3, 0, Math.PI * 2);
    ctx.ellipse(bx + 3, by, wing, 4, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCeilingFan(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -y);
  ctx.lineTo(0, 0);
  ctx.stroke();

  // Spinning blades perspective ellipse
  const spin = Math.sin(t * 11) * 72;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-76, 2);
  ctx.lineTo(76, 2);
  ctx.moveTo(-spin * 0.5, -4);
  ctx.lineTo(spin * 0.5, 6);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(0, 1, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWoodenSignpost(ctx, x, y, text) {
  if (!text) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-5, -72, 10, 76);
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3.5;
  ctx.font = 'bold 13px "Hind Siliguri", Inter, sans-serif';
  const w = Math.max(115, Math.min(240, ctx.measureText(text).width + 26));
  ctx.beginPath();
  ctx.roundRect(-w / 2, -88, w, 30, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#451a03';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, -73, w - 14);
  ctx.restore();
}

function drawPalmTree(ctx, x, y, scale, t, flip = 1) {
  const sway = Math.sin(t * 1.8 + x * 0.02) * 6;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * flip, scale);

  // Curved ringed trunk
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(18, -85, 24 + sway * 0.4, -170);
  ctx.stroke();

  ctx.translate(24 + sway * 0.4, -170);
  // Coconuts cluster
  ctx.fillStyle = '#a16207';
  ctx.beginPath();
  ctx.arc(-5, 6, 5.5, 0, Math.PI * 2);
  ctx.arc(4, 7, 5.5, 0, Math.PI * 2);
  ctx.arc(0, 12, 5, 0, Math.PI * 2);
  ctx.fill();

  const angles = [-2.5, -1.8, -1.0, -0.3, 0.35, 1.05, 1.65];
  angles.forEach((ang, idx) => {
    ctx.save();
    ctx.rotate(ang + sway * 0.012);
    ctx.fillStyle = idx % 2 === 0 ? '#15803d' : '#16a34a';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(38, -19, 78, 9);
    ctx.quadraticCurveTo(36, 4, 0, 0);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

function drawBananaTree(ctx, x, y, scale, t) {
  const sway = Math.sin(t * 2.1 + x) * 4;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4d7c0f';
  ctx.fillRect(-6, -68, 12, 68);
  const leaves = [
    [-1.9, '#65a30d'],
    [-1.2, '#84cc16'],
    [-0.4, '#4d7c0f'],
    [0.3, '#65a30d'],
  ];
  ctx.translate(0, -68);
  leaves.forEach(([ang, col]) => {
    ctx.save();
    ctx.rotate(ang + sway * 0.015);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(34, 0, 36, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

function drawRoundTree(ctx, x, y, scale, t) {
  const sway = Math.sin(t * 1.5 + x) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#713f12';
  ctx.fillRect(-10, -82, 20, 82);
  // Branches
  ctx.strokeStyle = '#713f12';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(-18, -76);
  ctx.moveTo(0, -60);
  ctx.lineTo(18, -78);
  ctx.stroke();

  ctx.fillStyle = '#14532d';
  ctx.beginPath();
  ctx.arc(-24 + sway, -95, 34, 0, Math.PI * 2);
  ctx.arc(24 + sway, -92, 33, 0, Math.PI * 2);
  ctx.arc(sway, -122, 41, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.arc(-10 + sway, -108, 30, 0, Math.PI * 2);
  ctx.arc(14 + sway, -102, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(-4 + sway, -120, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 18 Detailed Background Scene Renderers
// ---------------------------------------------------------------------------

function renderVillage(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);
  drawBirds(ctx, timeOfDay, t, cfg.showWildlife);

  // Distant green horizon hills
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.moveTo(0, 330);
  ctx.quadraticCurveTo(240, 272, 490, 318);
  ctx.quadraticCurveTo(740, 355, 960, 292);
  ctx.lineTo(960, 540);
  ctx.lineTo(0, 540);
  ctx.fill();

  ctx.fillStyle = '#22c55e';
  ctx.fillRect(0, 335, STAGE_WIDTH, 205);

  if (cfg.extraDetails) {
    // Woven Bamboo Fence (Basher Bera) along compound
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(55, 340, 315, 26);
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.5;
    for (let fx = 60; fx <= 368; fx += 14) {
      ctx.beginPath();
      ctx.moveTo(fx, 336);
      ctx.lineTo(fx, 366);
      ctx.stroke();
    }
    drawBananaTree(ctx, 358, 365, 0.9, t);
  }

  // Village Mud & Tin Cottage
  ctx.save();
  ctx.translate(155, 368);
  ctx.fillStyle = '#d6a87c';
  ctx.fillRect(0, -96, 178, 96);
  // Mud wall texture band
  ctx.fillStyle = '#c29265';
  ctx.fillRect(0, -32, 178, 18);
  // Porch base (Pirha)
  ctx.fillStyle = '#92400e';
  ctx.fillRect(-12, -14, 202, 16);
  // Wooden Door with panels
  ctx.fillStyle = '#451a03';
  ctx.fillRect(34, -70, 36, 56);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.strokeRect(38, -66, 28, 48);
  // Window with wooden bars
  ctx.fillStyle = timeOfDay === 'night' ? '#fde047' : '#38bdf8';
  ctx.fillRect(106, -62, 42, 32);
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(106, -62, 42, 32);
  ctx.beginPath();
  ctx.moveTo(127, -62);
  ctx.lineTo(127, -30);
  ctx.stroke();

  // Corrugated Tin Roof with ridge & ribs
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(-24, -93);
  ctx.lineTo(89, -150);
  ctx.lineTo(202, -93);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1.5;
  for (let rx = -10; rx <= 190; rx += 20) {
    ctx.beginPath();
    ctx.moveTo(89, -148);
    ctx.lineTo(rx, -93);
    ctx.stroke();
  }

  // Clay Water Pitcher (Kolshi) on Porch
  if (cfg.extraDetails) {
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(84, -21, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(80, -31, 8, 4);
  }
  ctx.restore();

  // Haystack (Khorer Gaja)
  ctx.save();
  ctx.translate(432, 364);
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.moveTo(-42, 0);
  ctx.quadraticCurveTo(-38, -75, 0, -94);
  ctx.quadraticCurveTo(38, -75, 42, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 1.5;
  [-55, -35, -18].forEach((hy) => {
    ctx.beginPath();
    ctx.arc(0, hy + 28, 30, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  });
  ctx.fillStyle = '#a16207';
  ctx.fillRect(-3, -106, 6, 15);
  ctx.restore();

  // Village Pond Glimpse on Right
  if (cfg.extraDetails) {
    ctx.fillStyle = timeOfDay === 'night' ? '#1e3a8a' : '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(655, 366, 95, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  drawPalmTree(ctx, 84, 368, 1.05, t, 1);
  drawRoundTree(ctx, 795, 366, 1.15, t);
  drawPalmTree(ctx, 892, 375, 0.92, t, -1);

  // Dirt village road with subtle wheel track lines
  ctx.fillStyle = '#d9b382';
  ctx.beginPath();
  ctx.moveTo(0, 405);
  ctx.quadraticCurveTo(480, 385, 960, 412);
  ctx.lineTo(960, 500);
  ctx.quadraticCurveTo(480, 478, 0, 495);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(146, 64, 14, 0.18)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 438);
  ctx.quadraticCurveTo(480, 418, 960, 444);
  ctx.moveTo(0, 462);
  ctx.quadraticCurveTo(480, 442, 960, 468);
  ctx.stroke();

  if (cfg.customSignText) {
    drawWoodenSignpost(ctx, 535, 402, cfg.customSignText);
  }

  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 492, STAGE_WIDTH, 50);
  drawButterflies(ctx, t, cfg.showWildlife && timeOfDay !== 'night');
}

function renderRiver(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);
  drawBirds(ctx, timeOfDay, t, cfg.showWildlife);

  // Distant village bank silhouette
  ctx.fillStyle = timeOfDay === 'night' ? '#1e293b' : '#34d399';
  ctx.beginPath();
  ctx.moveTo(0, 225);
  ctx.quadraticCurveTo(220, 198, 480, 220);
  ctx.quadraticCurveTo(750, 200, 960, 224);
  ctx.lineTo(960, 245);
  ctx.lineTo(0, 245);
  ctx.fill();

  // River water
  const waterGrad = ctx.createLinearGradient(0, 230, 0, 395);
  if (timeOfDay === 'sunset') {
    waterGrad.addColorStop(0, '#fb7185');
    waterGrad.addColorStop(0.5, '#38bdf8');
    waterGrad.addColorStop(1, '#0284c7');
  } else if (timeOfDay === 'night') {
    waterGrad.addColorStop(0, '#1e3a8a');
    waterGrad.addColorStop(1, '#0f172a');
  } else {
    waterGrad.addColorStop(0, '#38bdf8');
    waterGrad.addColorStop(1, '#0369a1');
  }
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, 232, STAGE_WIDTH, 165);

  // Sun/Moon shimmering reflection column on water
  ctx.fillStyle =
    timeOfDay === 'sunset' ? 'rgba(253, 186, 116, 0.25)' : 'rgba(254, 249, 195, 0.22)';
  for (let ry = 240; ry < 375; ry += 10) {
    const rw = 16 + ((ry - 235) * 0.28) + Math.sin(t * 4 + ry) * 6;
    ctx.fillRect(795 - rw / 2, ry, rw, 4);
  }

  // Distant White Sailboat (Pal-tola Nouka)
  if (cfg.extraDetails) {
    const sx = 640 + Math.sin(t * 0.4) * 25;
    ctx.save();
    ctx.translate(sx, 256);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -26);
    ctx.lineTo(16, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(-12, 0, 28, 5);
    ctx.restore();
  }

  // Animated water ripples
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const wy = 255 + row * 26;
    const offset = (t * (18 + row * 4)) % 120;
    for (let col = -1; col < 9; col++) {
      const wx = col * 120 + offset;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 24, wy - 4, wx + 48, wy);
      ctx.stroke();
    }
  }

  // Main Wooden Country Boat (Nouka) with Chhai & Lantern
  const boatX = ((180 + t * 22) % (STAGE_WIDTH + 260)) - 130;
  const boatY = 308 + Math.sin(t * 2.6) * 4;
  ctx.save();
  ctx.translate(boatX, boatY);
  ctx.rotate(Math.sin(t * 2.2) * 0.03);
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.moveTo(-72, -2);
  ctx.quadraticCurveTo(0, 26, 76, -4);
  ctx.lineTo(54, 16);
  ctx.quadraticCurveTo(0, 31, -54, 15);
  ctx.closePath();
  ctx.fill();
  // Woven bamboo Chhai hood
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(0, 2, 29, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Hanging boat lantern
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(36, -2, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Foreground sandy shore & Wooden River Ghat steps
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.moveTo(0, 382);
  ctx.quadraticCurveTo(460, 365, 960, 390);
  ctx.lineTo(960, 425);
  ctx.lineTo(0, 425);
  ctx.fill();

  if (cfg.extraDetails) {
    // Wooden Jetty / Ghat Planks on left
    ctx.fillStyle = '#78350f';
    ctx.fillRect(150, 362, 16, 48);
    ctx.fillRect(210, 362, 16, 48);
    for (let py = 366; py <= 402; py += 9) {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(142, py, 92, 6);
    }
  }

  ctx.fillStyle = '#22c55e';
  ctx.fillRect(0, 405, STAGE_WIDTH, 135);

  // Swaying White Kashful reeds
  [65, 92, 118, 795, 830, 865, 902].forEach((kx, idx) => {
    const sway = Math.sin(t * 2.5 + idx) * 7;
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(kx, 414);
    ctx.quadraticCurveTo(kx + sway * 0.5, 372, kx + sway, 338);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(kx + sway, 336, 8.5, 19, sway * 0.03, 0, Math.PI * 2);
    ctx.fill();
  });

  if (cfg.customSignText) {
    drawWoodenSignpost(ctx, 310, 412, cfg.customSignText);
  }
}

function renderTown(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);

  // Skyline silhouettes
  ctx.fillStyle = timeOfDay === 'night' ? '#1e293b' : 'rgba(100, 116, 139, 0.35)';
  [40, 150, 290, 460, 620, 790].forEach((bx, i) => {
    const h = 135 + (i % 3) * 48;
    ctx.fillRect(bx, 350 - h, 95, h);
  });

  // Main street buildings with balconies & striped shop awnings
  const buildings = [
    { x: 50, w: 158, h: 215, color: '#f97316', label: 'BOI GHOR' },
    { x: 232, w: 178, h: 248, color: '#0284c7', label: cfg.customSignText || 'CITY MART' },
    { x: 438, w: 162, h: 195, color: '#10b981', label: 'CAFE METRO' },
    { x: 630, w: 192, h: 238, color: '#8b5cf6', label: 'TECH PLAZA' },
  ];

  buildings.forEach((b) => {
    const topY = 365 - b.h;
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, topY, b.w, b.h);
    // Roof cornice
    ctx.fillStyle = 'rgba(15,23,42,0.28)';
    ctx.fillRect(b.x - 4, topY, b.w + 8, 8);

    for (let wy = topY + 24; wy < 305; wy += 42) {
      for (let wx = b.x + 18; wx < b.x + b.w - 30; wx += 42) {
        ctx.fillStyle = timeOfDay === 'night' ? '#fef08a' : '#e0f2fe';
        ctx.fillRect(wx, wy, 24, 26);
        // Balcony bar
        ctx.fillStyle = 'rgba(15,23,42,0.35)';
        ctx.fillRect(wx - 2, wy + 22, 28, 4);
      }
    }

    // Shop signboard & striped awning
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(b.x + 8, 312, b.w - 16, 22);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px "Hind Siliguri", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, 327, b.w - 22);

    for (let ax = b.x + 8; ax < b.x + b.w - 16; ax += 16) {
      ctx.fillStyle = (ax / 16) % 2 === 0 ? '#ef4444' : '#ffffff';
      ctx.fillRect(ax, 334, 8, 8);
    }
  });

  // Overhead utility wires
  if (cfg.extraDetails) {
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 175);
    ctx.quadraticCurveTo(480, 205, 960, 170);
    ctx.moveTo(0, 184);
    ctx.quadraticCurveTo(480, 214, 960, 179);
    ctx.stroke();
  }

  drawRoundTree(ctx, 888, 370, 0.92, t);

  // Sidewalk with curb tiles
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 365, STAGE_WIDTH, 38);
  ctx.fillStyle = '#94a3b8';
  for (let cx = 0; cx < STAGE_WIDTH; cx += 48) {
    ctx.fillRect(cx, 397, 24, 6);
  }

  // Streetlights
  [190, 510, 830].forEach((lx) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(lx, 222, 6, 148);
    ctx.fillRect(lx, 222, 24, 5);
    if (timeOfDay !== 'day') {
      ctx.save();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.3)';
      ctx.beginPath();
      ctx.moveTo(lx + 18, 227);
      ctx.lineTo(lx - 38, 375);
      ctx.lineTo(lx + 76, 375);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  });

  // Asphalt Road + Zebra Crossing
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 403, STAGE_WIDTH, 137);

  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
  for (let rx = 30; rx < STAGE_WIDTH; rx += 95) {
    ctx.fillRect(rx, 468, 48, 6);
  }
  if (cfg.extraDetails) {
    for (let zy = 412; zy < 528; zy += 18) {
      ctx.fillRect(685, zy, 58, 9);
    }

    // Colorful Parked Bangladeshi Rickshaw on left curb
    ctx.save();
    ctx.translate(105, 392);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-18, 12, 13, 0, Math.PI * 2);
    ctx.arc(22, 12, 13, 0, Math.PI * 2);
    ctx.stroke();
    // Colorful hood
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(-14, -4, 20, Math.PI * 0.9, Math.PI * 1.95);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-26, 0, 28, 10);
    ctx.restore();
  }
}

function renderLivingRoom(ctx, scene, timeOfDay, t, cfg) {
  const wallColor =
    timeOfDay === 'night' ? '#312e81' : timeOfDay === 'sunset' ? '#ffedd5' : '#fef9c3';
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, STAGE_WIDTH, 395);

  drawCeilingFan(ctx, 480, 44, t);

  ctx.fillStyle = timeOfDay === 'night' ? '#451a03' : '#92400e';
  ctx.fillRect(0, 395, STAGE_WIDTH, 145);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(0, 385, STAGE_WIDTH, 12);

  // Bookshelf on left
  if (cfg.extraDetails) {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(48, 195, 92, 192);
    ctx.fillStyle = '#451a03';
    [210, 265, 320].forEach((sy) => {
      ctx.fillRect(55, sy, 78, 44);
    });
    const bookCols = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7'];
    [210, 265, 320].forEach((sy, r) => {
      for (let b = 0; b < 6; b++) {
        ctx.fillStyle = bookCols[(b + r) % bookCols.length];
        ctx.fillRect(60 + b * 11, sy + 10, 9, 34);
      }
    });
  }

  // Window showing outside sky
  ctx.save();
  ctx.translate(625, 85);
  const outSky =
    timeOfDay === 'night' ? '#0f172a' : timeOfDay === 'sunset' ? '#fb7185' : '#38bdf8';
  ctx.fillStyle = outSky;
  ctx.fillRect(0, 0, 175, 145);
  if (timeOfDay === 'night') {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(130, 42, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 8;
  ctx.strokeRect(0, 0, 175, 145);
  ctx.beginPath();
  ctx.moveTo(87, 0);
  ctx.lineTo(87, 145);
  ctx.moveTo(0, 72);
  ctx.lineTo(175, 72);
  ctx.stroke();
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(-18, -8, 28, 162);
  ctx.fillRect(165, -8, 28, 162);
  ctx.restore();

  // Ticking Wall Clock
  ctx.save();
  ctx.translate(215, 115);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(t) * 18, Math.sin(t) * 18);
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -13);
  ctx.stroke();
  ctx.restore();

  // Framed Wall Art / Custom Plaque
  ctx.fillStyle = '#fed7aa';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 6;
  ctx.fillRect(340, 95, 150, 88);
  ctx.strokeRect(340, 95, 150, 88);
  if (cfg.customSignText) {
    ctx.fillStyle = '#7c2d12';
    ctx.font = 'bold 15px "Hind Siliguri", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cfg.customSignText, 415, 144, 134);
  } else {
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.moveTo(346, 177);
    ctx.lineTo(405, 130);
    ctx.lineTo(484, 177);
    ctx.fill();
  }

  // Cozy Patterned Rug
  ctx.fillStyle = '#be123c';
  ctx.beginPath();
  ctx.ellipse(470, 468, 265, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Plush 3-Seater Sofa with Cushions
  ctx.save();
  ctx.translate(230, 305);
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.roundRect(0, 0, 290, 92, 18);
  ctx.fill();
  ctx.fillStyle = '#0369a1';
  ctx.beginPath();
  ctx.roundRect(-18, 32, 326, 68, 14);
  ctx.fill();
  // Throw pillows
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.roundRect(16, 22, 38, 34, 8);
  ctx.roundRect(236, 22, 38, 34, 8);
  ctx.fill();
  ctx.restore();

  // Indoor Potted Plant on right
  if (cfg.extraDetails) {
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(838, 355, 36, 40);
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.ellipse(856, 332, 26, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderBazar(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);

  // Festive Bunting Flags
  const flagColors = ['#ef4444', '#eab308', '#22c55e', '#3b82f6', '#ec4899'];
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, 115);
  ctx.quadraticCurveTo(480, 165, 920, 110);
  ctx.stroke();
  for (let i = 0; i < 14; i++) {
    const fx = 85 + i * 58;
    const fy = 122 + Math.sin((i / 13) * Math.PI) * 26;
    ctx.fillStyle = flagColors[i % flagColors.length];
    ctx.beginPath();
    ctx.moveTo(fx - 12, fy);
    ctx.lineTo(fx + 12, fy);
    ctx.lineTo(fx, fy + 24);
    ctx.closePath();
    ctx.fill();
  }

  // Neighboring market stall in background right
  if (cfg.extraDetails) {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(720, 265, 130, 122);
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.moveTo(705, 272);
    ctx.lineTo(785, 238);
    ctx.lineTo(865, 272);
    ctx.closePath();
    ctx.fill();
    // Jute sacks (Bosta)
    ctx.fillStyle = '#a16207';
    ctx.beginPath();
    ctx.roundRect(735, 345, 36, 42, 8);
    ctx.roundRect(778, 350, 36, 37, 8);
    ctx.fill();
  }

  drawPalmTree(ctx, 895, 395, 0.95, t, -1);

  ctx.fillStyle = '#d6b388';
  ctx.fillRect(0, 385, STAGE_WIDTH, 155);

  // Main Tea Stall
  ctx.save();
  ctx.translate(155, 200);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(15, 30, 14, 185);
  ctx.fillRect(265, 30, 14, 185);
  ctx.fillStyle = '#92400e';
  ctx.fillRect(10, 130, 275, 85);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(4, 124, 287, 12);

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(-15, 42);
  ctx.lineTo(148, -10);
  ctx.lineTo(312, 42);
  ctx.closePath();
  ctx.fill();

  // Signboard (Customizable!)
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(48, 42, 200, 28);
  ctx.fillStyle = '#7f1d1d';
  ctx.font = 'bold 14px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.customSignText || 'মায়ের দোয়া চায়ের দোকান', 148, 61, 190);

  // Hanging Ripe Banana Bunch (Kolar Chora) & Glowing Bulb
  if (cfg.extraDetails) {
    ctx.fillStyle = '#facc15';
    for (let b = 0; b < 4; b++) {
      ctx.beginPath();
      ctx.ellipse(28, 72 + b * 9, 10, 4, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fef08a';
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(148, 82, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Biscuit Jars
  [52, 92, 130].forEach((jx, idx) => {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
    ctx.fillRect(jx, 94, 25, 30);
    ctx.fillStyle = idx === 0 ? '#d97706' : idx === 1 ? '#f59e0b' : '#ec4899';
    ctx.fillRect(jx + 4, 104, 17, 18);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(jx - 1, 90, 27, 5);
  });

  // Glowing Clay Chula fire + Kettle + Rising Steam
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.arc(222, 122, 8, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(222, 108, 16, 0, Math.PI * 2);
  ctx.fill();
  for (let s = 0; s < 3; s++) {
    const prog = (t * 0.9 + s * 0.33) % 1;
    const sy = 88 - prog * 38;
    const sx = 222 + Math.sin(t * 4 + s) * 6;
    ctx.fillStyle = `rgba(255,255,255,${(1 - prog) * 0.68})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 4 + prog * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Wooden Adda Bench
  ctx.save();
  ctx.translate(495, 382);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(0, 0, 190, 12);
  ctx.fillRect(18, 12, 12, 35);
  ctx.fillRect(160, 12, 12, 35);
  ctx.restore();
}

function renderForest(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);

  ctx.fillStyle = timeOfDay === 'night' ? '#064e3b' : '#6ee7b7';
  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.lineTo(190, 162);
  ctx.lineTo(390, 265);
  ctx.lineTo(630, 142);
  ctx.lineTo(840, 250);
  ctx.lineTo(960, 190);
  ctx.lineTo(960, 420);
  ctx.lineTo(0, 420);
  ctx.fill();

  if (timeOfDay !== 'night') {
    ctx.save();
    ctx.fillStyle = 'rgba(254, 249, 195, 0.17)';
    [180, 440, 690].forEach((bx) => {
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 70, 0);
      ctx.lineTo(bx + 190, 440);
      ctx.lineTo(bx + 80, 440);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  ctx.fillStyle = timeOfDay === 'night' ? '#052e16' : '#15803d';
  ctx.fillRect(0, 365, STAGE_WIDTH, 175);

  // Winding Hill Path
  ctx.fillStyle = '#c29b6c';
  ctx.beginPath();
  ctx.moveTo(350, 365);
  ctx.quadraticCurveTo(480, 415, 220, 540);
  ctx.lineTo(680, 540);
  ctx.quadraticCurveTo(610, 415, 510, 365);
  ctx.closePath();
  ctx.fill();

  if (cfg.extraDetails) {
    // Mossy Boulders & Fallen Log
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(275, 405, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.roundRect(625, 398, 86, 18, 8);
    ctx.fill();
  }

  drawRoundTree(ctx, 85, 378, 1.35, t);
  drawRoundTree(ctx, 215, 370, 1.05, t);
  drawRoundTree(ctx, 745, 372, 1.15, t);
  drawRoundTree(ctx, 880, 388, 1.4, t);
  drawButterflies(ctx, t, cfg.showWildlife && timeOfDay !== 'night');

  if (cfg.customSignText) {
    drawWoodenSignpost(ctx, 325, 388, cfg.customSignText);
  }
}

function renderClassroom(ctx, scene, timeOfDay, t, cfg) {
  ctx.fillStyle = timeOfDay === 'night' ? '#334155' : '#fef3c7';
  ctx.fillRect(0, 0, STAGE_WIDTH, 390);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(0, 390, STAGE_WIDTH, 150);

  drawCeilingFan(ctx, 520, 42, t);

  // Green Chalkboard (Customizable Text!)
  ctx.fillStyle = '#14532d';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 10;
  ctx.fillRect(105, 80, 395, 185);
  ctx.strokeRect(105, 80, 395, 185);
  // Chalk duster & tray
  ctx.fillStyle = '#fde047';
  ctx.fillRect(145, 255, 28, 7);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(185, 258, 18, 4);

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = 'bold 26px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(cfg.customSignText || 'অ  আ  ক  খ', 142, 145, 330);
  ctx.font = '20px Inter, sans-serif';
  ctx.fillText('A  B  C   •   1 + 2 = 3', 142, 195);

  if (cfg.extraDetails) {
    // Wall Alphabet / Map Poster
    ctx.fillStyle = '#e0f2fe';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 3;
    ctx.fillRect(545, 92, 92, 118);
    ctx.strokeRect(545, 92, 92, 118);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(591, 150, 26, 0, Math.PI * 2);
    ctx.fill();

    // Teacher's Desk & Globe on left
    ctx.fillStyle = '#78350f';
    ctx.fillRect(115, 348, 110, 58);
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.arc(195, 330, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Classroom Window
  ctx.fillStyle = timeOfDay === 'night' ? '#0f172a' : '#7dd3fc';
  ctx.fillRect(675, 92, 170, 140);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 7;
  ctx.strokeRect(675, 92, 170, 140);

  // Student Wooden Benches
  [510, 685].forEach((dx) => {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(dx, 378, 125, 12);
    ctx.fillRect(dx + 12, 390, 10, 52);
    ctx.fillRect(dx + 102, 390, 10, 52);
  });
}

function renderPlayground(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);
  drawBirds(ctx, timeOfDay, t, cfg.showWildlife);

  for (let tx = 40; tx < 960; tx += 130) {
    drawRoundTree(ctx, tx, 348, 0.72, t);
  }

  if (cfg.extraDetails) {
    // Scoreboard & Spectator Bleachers
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.fillRect(695, 265, 165, 58);
    ctx.strokeRect(695, 265, 165, 58);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 13px "Hind Siliguri", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cfg.customSignText || 'SCORE  2 - 1', 777, 299, 150);
  }

  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#22c55e' : '#16a34a';
    ctx.fillRect(i * 120, 345, 120, 195);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.78)';
  ctx.lineWidth = 4;
  ctx.strokeRect(55, 375, 850, 135);
  ctx.beginPath();
  ctx.arc(480, 442, 46, 0, Math.PI * 2);
  ctx.stroke();

  // Football Goalpost with Mesh Net
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.2;
  for (let ny = 322; ny < 445; ny += 14) {
    ctx.beginPath();
    ctx.moveTo(40, ny);
    ctx.lineTo(130, ny);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(55, 455);
  ctx.lineTo(55, 315);
  ctx.lineTo(130, 315);
  ctx.lineTo(130, 435);
  ctx.stroke();

  // Fluttering Corner Flags
  [898].forEach((fx) => {
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fx, 380);
    ctx.lineTo(fx, 345);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(fx, 345);
    ctx.lineTo(fx + 18, 351 + Math.sin(t * 7) * 3);
    ctx.lineTo(fx, 358);
    ctx.fill();
  });
}

function renderPaddyField(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);
  drawBirds(ctx, timeOfDay, t, cfg.showWildlife);

  ctx.fillStyle = timeOfDay === 'night' ? '#064e3b' : '#15803d';
  ctx.beginPath();
  ctx.moveTo(0, 295);
  for (let x = 0; x <= STAGE_WIDTH; x += 60) {
    ctx.quadraticCurveTo(x + 30, 272 + (x % 3) * 8, x + 60, 295);
  }
  ctx.lineTo(STAGE_WIDTH, 340);
  ctx.lineTo(0, 340);
  ctx.fill();

  drawPalmTree(ctx, 120, 312, 0.75, t, 1);
  drawPalmTree(ctx, 835, 315, 0.8, t, -1);

  const fieldGrad = ctx.createLinearGradient(0, 300, 0, 435);
  fieldGrad.addColorStop(0, timeOfDay === 'night' ? '#14532d' : '#65a30d');
  fieldGrad.addColorStop(1, timeOfDay === 'night' ? '#166534' : '#84cc16');
  ctx.fillStyle = fieldGrad;
  ctx.fillRect(0, 300, STAGE_WIDTH, 140);

  // Shimmering Irrigation Canal Strip
  if (cfg.extraDetails) {
    ctx.fillStyle = timeOfDay === 'night' ? '#1e3a8a' : '#38bdf8';
    ctx.fillRect(0, 396, STAGE_WIDTH, 18);
  }

  for (let row = 0; row < 4; row++) {
    const ry = 324 + row * 22;
    for (let px = 18; px < STAGE_WIDTH; px += 22) {
      const sway = Math.sin(t * 2.4 + px * 0.04 + row) * 6;
      ctx.strokeStyle = row % 2 === 0 ? '#eab308' : '#a3e635';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px, ry + 14);
      ctx.quadraticCurveTo(px + sway * 0.5, ry, px + sway, ry - 12);
      ctx.stroke();
    }
  }

  // Scarecrow (Kaktarua) with Straw Hat
  ctx.save();
  ctx.translate(650, 368);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.lineTo(0, -68);
  ctx.moveTo(-36, -44);
  ctx.lineTo(36, -44);
  ctx.stroke();
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(-15, -46, 30, 34);
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.arc(0, -68, 13, 0, Math.PI * 2);
  ctx.fill();
  // Conical straw hat (Mathal)
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.moveTo(-22, -74);
  ctx.lineTo(0, -92);
  ctx.lineTo(22, -74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-6, -70, 3, 3);
  ctx.fillRect(3, -70, 3, 3);
  ctx.restore();

  ctx.fillStyle = '#caa472';
  ctx.fillRect(0, 420, STAGE_WIDTH, 68);
  ctx.fillStyle = '#4d7c0f';
  ctx.fillRect(0, 485, STAGE_WIDTH, 55);

  if (cfg.customSignText) {
    drawWoodenSignpost(ctx, 215, 425, cfg.customSignText);
  }
}

function renderRailwayStation(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);

  for (let tx = 70; tx < 920; tx += 190) {
    drawRoundTree(ctx, tx, 355, 0.78, t);
  }

  // Railway Tracks
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 348, STAGE_WIDTH, 36);
  ctx.fillStyle = '#451a03';
  for (let sx = 10; sx < STAGE_WIDTH; sx += 28) {
    ctx.fillRect(sx, 352, 10, 28);
  }
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 357);
  ctx.lineTo(STAGE_WIDTH, 357);
  ctx.moveTo(0, 375);
  ctx.lineTo(STAGE_WIDTH, 375);
  ctx.stroke();

  // Concrete Station Platform
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 382, STAGE_WIDTH, 158);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 386, STAGE_WIDTH, 7);

  // Iron Platform Canopy Shed
  ctx.fillStyle = '#334155';
  [140, 430, 720].forEach((px) => {
    ctx.fillRect(px, 185, 12, 205);
  });
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(60, 190);
  ctx.lineTo(435, 148);
  ctx.lineTo(815, 190);
  ctx.closePath();
  ctx.fill();

  // Hanging Station Clock & Cargo Crates
  if (cfg.extraDetails) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(215, 224, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#92400e';
    ctx.fillRect(635, 362, 42, 32);
    ctx.fillRect(680, 370, 32, 24);
  }

  // Yellow Station Signboard (Customizable!)
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.fillRect(310, 208, 255, 42);
  ctx.strokeRect(310, 208, 255, 42);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.customSignText || 'সোনারগাঁও রেল স্টেশন', 437, 235, 240);

  // Waiting Bench
  ctx.fillStyle = '#78350f';
  ctx.fillRect(195, 372, 130, 10);
  ctx.fillRect(210, 382, 10, 24);
  ctx.fillRect(305, 382, 10, 24);

  // Signal Post
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(880, 215, 8, 170);
  ctx.fillRect(872, 210, 24, 48);
  const greenOn = Math.floor(t * 0.5) % 2 === 0;
  ctx.fillStyle = greenOn ? '#ef4444' : '#450a0a';
  ctx.beginPath();
  ctx.arc(884, 223, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = greenOn ? '#14532d' : '#22c55e';
  ctx.beginPath();
  ctx.arc(884, 243, 6, 0, Math.PI * 2);
  ctx.fill();
}

function renderHospital(ctx, scene, timeOfDay, t, cfg) {
  ctx.fillStyle = timeOfDay === 'night' ? '#1e293b' : '#ecfeff';
  ctx.fillRect(0, 0, STAGE_WIDTH, 395);
  ctx.fillStyle = '#0e7490';
  ctx.fillRect(0, 265, STAGE_WIDTH, 8);

  ctx.fillStyle = timeOfDay === 'night' ? '#334155' : '#cbd5e1';
  ctx.fillRect(0, 395, STAGE_WIDTH, 145);

  // Hospital Header Plaque + Red Cross
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(140, 110, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(132, 90, 16, 40);
  ctx.fillRect(120, 102, 40, 16);

  if (cfg.customSignText || cfg.extraDetails) {
    ctx.fillStyle = '#0e7490';
    ctx.fillRect(215, 76, 195, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px "Hind Siliguri", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cfg.customSignText || 'CITY HOSPITAL • CABIN 4', 312, 96, 182);
  }

  // Medicine Cabinet on left
  if (cfg.extraDetails) {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.fillRect(65, 175, 84, 72);
    ctx.strokeRect(65, 175, 84, 72);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(76, 195, 14, 18);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(98, 195, 14, 18);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(120, 195, 14, 18);
  }

  ctx.fillStyle = timeOfDay === 'night' ? '#0f172a' : '#7dd3fc';
  ctx.fillRect(700, 88, 160, 130);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 6;
  ctx.strokeRect(700, 88, 160, 130);

  // Vital Heart Monitor with Animated ECG Pulse & BPM
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.fillRect(265, 160, 102, 68);
  ctx.strokeRect(265, 160, 102, 68);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 10px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('74 BPM', 358, 175);

  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x < 88; x += 4) {
    const phase = (x + t * 55) % 42;
    const spike = phase > 16 && phase < 22 ? -18 : phase >= 22 && phase < 26 ? 12 : 0;
    const py = 202 + spike;
    if (x === 0) ctx.moveTo(271 + x, py);
    else ctx.lineTo(271 + x, py);
  }
  ctx.stroke();

  // IV Stand
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(392, 200);
  ctx.lineTo(392, 405);
  ctx.moveTo(376, 205);
  ctx.lineTo(408, 205);
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(398, 210, 14, 24);

  // Hospital Bed
  ctx.save();
  ctx.translate(425, 325);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, -25, 12, 105);
  ctx.fillRect(220, 5, 12, 75);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(12, 12, 208, 38);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(75, 12, 145, 38);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(18, -2, 44, 16, 6);
  ctx.fill();
  ctx.restore();
}

function renderOffice(ctx, scene, timeOfDay, t, cfg) {
  ctx.fillStyle = timeOfDay === 'night' ? '#1e293b' : '#f1f5f9';
  ctx.fillRect(0, 0, STAGE_WIDTH, 395);

  const glassSky =
    timeOfDay === 'night' ? '#0f172a' : timeOfDay === 'sunset' ? '#fda4af' : '#bae6fd';
  ctx.fillStyle = glassSky;
  ctx.fillRect(70, 55, 520, 220);

  ctx.fillStyle = timeOfDay === 'night' ? '#334155' : '#94a3b8';
  [95, 175, 260, 360, 455].forEach((bx, idx) => {
    const bh = 85 + (idx % 3) * 38;
    ctx.fillRect(bx, 275 - bh, 62, bh);
  });
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 6;
  ctx.strokeRect(70, 55, 520, 220);
  ctx.beginPath();
  ctx.moveTo(243, 55);
  ctx.lineTo(243, 275);
  ctx.moveTo(416, 55);
  ctx.lineTo(416, 275);
  ctx.stroke();

  // Presentation Whiteboard with Custom Header & Charts
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 5;
  ctx.fillRect(650, 75, 235, 150);
  ctx.strokeRect(650, 75, 235, 150);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 13px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.customSignText || 'PROJECT ROADMAP', 767, 102, 210);

  const barColors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];
  barColors.forEach((col, i) => {
    const bh = 32 + i * 16;
    ctx.fillStyle = col;
    ctx.fillRect(688 + i * 42, 206 - bh, 24, bh);
  });

  ctx.fillStyle = timeOfDay === 'night' ? '#1e293b' : '#cbd5e1';
  ctx.fillRect(0, 395, STAGE_WIDTH, 145);

  // Modern Workstations + Office Chairs + Plant
  [175, 535].forEach((dx) => {
    if (cfg.extraDetails) {
      // Rolling ergonomic chair backrest behind desk
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(dx + 72, 300, 46, 52, 10);
      ctx.fill();
    }
    ctx.fillStyle = '#475569';
    ctx.fillRect(dx, 345, 195, 10);
    ctx.fillRect(dx + 14, 355, 10, 55);
    ctx.fillRect(dx + 170, 355, 10, 55);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(dx + 62, 290, 70, 44);
    ctx.fillRect(dx + 92, 334, 10, 11);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(dx + 66, 294, 62, 36);
    // Coffee mug on desk
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(dx + 150, 333, 10, 12);
  });

  if (cfg.extraDetails) {
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(838, 355, 34, 42);
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.ellipse(855, 326, 26, 36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderRestaurant(ctx, scene, timeOfDay, t, cfg) {
  ctx.fillStyle = timeOfDay === 'night' ? '#31102f' : '#ffedd5';
  ctx.fillRect(0, 0, STAGE_WIDTH, 395);

  // Checkered Cafe Floor
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(0, 395, STAGE_WIDTH, 145);
  if (cfg.extraDetails) {
    ctx.fillStyle = 'rgba(254, 243, 199, 0.12)';
    for (let fx = 0; fx < STAGE_WIDTH; fx += 64) {
      ctx.fillRect(fx, 395, 32, 145);
    }
  }

  // Chalk Menu Board (Customizable!)
  ctx.fillStyle = '#1c1917';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 6;
  ctx.fillRect(95, 85, 235, 132);
  ctx.strokeRect(95, 85, 235, 132);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 18px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.customSignText || 'CAFE BENGAL', 212, 120, 215);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '13px Inter, sans-serif';
  ctx.fillText('• Biryani  • Coffee  • Faluda', 212, 155);
  ctx.fillText('• Beef Tehari  • Pastry', 212, 182);

  // Glass Pastry Counter on right
  if (cfg.extraDetails) {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(735, 320, 155, 78);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.fillRect(742, 278, 140, 42);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(760, 302, 22, 14);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(800, 302, 22, 14);
  }

  // Pendant Hanging Lamps
  [220, 490, 760].forEach((lx) => {
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, 95);
    ctx.stroke();

    ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
    ctx.beginPath();
    ctx.moveTo(lx, 100);
    ctx.lineTo(lx - 65, 285);
    ctx.lineTo(lx + 65, 285);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(lx, 105, 22, Math.PI, 0);
    ctx.fill();
  });

  // Dining Tables with Vase
  [250, 560].forEach((tx) => {
    ctx.fillStyle = '#451a03';
    ctx.fillRect(tx + 54, 355, 12, 62);
    ctx.fillRect(tx + 30, 412, 60, 8);
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.roundRect(tx, 342, 120, 18, 6);
    ctx.fill();
    if (cfg.extraDetails) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(tx + 56, 326, 8, 16);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(tx + 60, 322, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function renderRooftop(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);

  const bCols = timeOfDay === 'night' ? '#1e293b' : '#64748b';
  [50, 180, 340, 520, 690, 830].forEach((bx, idx) => {
    const bh = 95 + (idx % 3) * 48;
    ctx.fillStyle = bCols;
    ctx.fillRect(bx, 330 - bh, 92, bh);
    if (timeOfDay === 'night') {
      ctx.fillStyle = '#fef08a';
      for (let wy = 345 - bh; wy < 315; wy += 26) {
        ctx.fillRect(bx + 18, wy, 14, 14);
        ctx.fillRect(bx + 54, wy, 14, 14);
      }
    }
  });

  // Overhead Water Tank & Antenna on Left Stair-Room
  if (cfg.extraDetails) {
    ctx.fillStyle = '#475569';
    ctx.fillRect(38, 195, 95, 120);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(56, 152, 56, 44, 8);
    ctx.fill();
  }

  // String Fairy Lights
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, 95);
  ctx.quadraticCurveTo(480, 155, 920, 95);
  ctx.stroke();
  for (let i = 0; i < 15; i++) {
    const fx = 70 + i * 58;
    const fy = 102 + Math.sin((i / 14) * Math.PI) * 28;
    const pulse = 0.65 + 0.35 * Math.sin(t * 4 + i);
    ctx.fillStyle = `rgba(254, 240, 138, ${pulse})`;
    ctx.beginPath();
    ctx.arc(fx, fy + 5, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rooftop Parapet Brick Wall
  ctx.fillStyle = '#b45309';
  ctx.fillRect(0, 315, STAGE_WIDTH, 75);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(0, 308, STAGE_WIDTH, 10);

  if (cfg.customSignText) {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(375, 330, 210, 32);
    ctx.fillStyle = '#7c2d12';
    ctx.font = 'bold 14px "Hind Siliguri", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cfg.customSignText, 480, 351, 195);
  }

  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 390, STAGE_WIDTH, 150);

  // Potted Plants
  [110, 205, 755, 855].forEach((px, i) => {
    const sway = Math.sin(t * 2 + i) * 3;
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.moveTo(px - 18, 365);
    ctx.lineTo(px + 18, 365);
    ctx.lineTo(px + 13, 396);
    ctx.lineTo(px - 13, 396);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(px + sway, 348, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#facc15';
    ctx.beginPath();
    ctx.arc(px - 6 + sway, 342, 5, 0, Math.PI * 2);
    ctx.arc(px + 8 + sway, 346, 5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function renderMosqueEidgah(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);
  drawBirds(ctx, timeOfDay, t, cfg.showWildlife);

  drawPalmTree(ctx, 92, 392, 1.0, t, 1);
  drawPalmTree(ctx, 875, 392, 1.0, t, -1);

  ctx.save();
  ctx.translate(250, 175);
  [-28, 452].forEach((mx) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(mx, -35, 28, 240);
    ctx.fillStyle = '#059669';
    ctx.beginPath();
    ctx.arc(mx + 14, -35, 16, Math.PI, 0);
    ctx.fill();
    // Minaret balcony band
    ctx.fillStyle = '#eab308';
    ctx.fillRect(mx - 3, 35, 34, 6);
  });

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(15, 55, 430, 150);

  const domes = [
    { cx: 105, r: 44, y: 55 },
    { cx: 230, r: 64, y: 55 },
    { cx: 355, r: 44, y: 55 },
  ];
  domes.forEach((d) => {
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(d.cx, d.y, d.r, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(d.cx, d.y - d.r);
    ctx.lineTo(d.cx, d.y - d.r - 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(d.cx, d.y - d.r - 20, 5, 0.3, Math.PI * 1.4);
    ctx.stroke();
  });

  [85, 195, 305].forEach((ax, idx) => {
    const aw = idx === 1 ? 70 : 54;
    ctx.fillStyle = timeOfDay === 'night' ? '#fef08a' : '#065f46';
    ctx.beginPath();
    ctx.roundRect(ax, 105, aw, 100, [35, 35, 0, 0]);
    ctx.fill();
  });

  if (cfg.customSignText) {
    ctx.fillStyle = '#065f46';
    ctx.fillRect(125, 65, 210, 26);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 14px "Hind Siliguri", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cfg.customSignText, 230, 83, 196);
  }
  ctx.restore();

  // Courtyard Marble Tiles & Green Maidan
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 380, STAGE_WIDTH, 34);
  if (cfg.extraDetails) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    for (let tx = 0; tx < STAGE_WIDTH; tx += 48) {
      ctx.beginPath();
      ctx.moveTo(tx, 380);
      ctx.lineTo(tx - 18, 414);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(0, 414, STAGE_WIDTH, 126);
}

function renderSeaBeach(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);
  drawBirds(ctx, timeOfDay, t, cfg.showWildlife);

  const seaGrad = ctx.createLinearGradient(0, 235, 0, 365);
  seaGrad.addColorStop(0, timeOfDay === 'night' ? '#0c4a6e' : '#0369a1');
  seaGrad.addColorStop(1, timeOfDay === 'night' ? '#0284c7' : '#38bdf8');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 238, STAGE_WIDTH, 130);

  // Distant Ship on Ocean Horizon
  if (cfg.extraDetails) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(580, 228, 46, 10);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(590, 221, 22, 7);
  }

  ctx.fillStyle = timeOfDay === 'night' ? '#a16207' : '#fde68a';
  ctx.fillRect(0, 355, STAGE_WIDTH, 185);

  for (let w = 0; w < 2; w++) {
    const surge = Math.sin(t * 1.8 + w * 1.6) * 10;
    const wy = 345 + w * 18 + surge;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.moveTo(0, wy);
    for (let x = 0; x <= STAGE_WIDTH; x += 80) {
      ctx.quadraticCurveTo(x + 40, wy + 10, x + 80, wy);
    }
    ctx.lineTo(STAGE_WIDTH, wy - 8);
    ctx.lineTo(0, wy - 8);
    ctx.fill();
  }

  drawPalmTree(ctx, 88, 395, 1.1, t, 1);

  // Beach Lounge Chair + Umbrella
  if (cfg.extraDetails) {
    ctx.save();
    ctx.translate(715, 405);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-22, 10);
    ctx.lineTo(28, 10);
    ctx.lineTo(42, -16);
    ctx.stroke();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-18, 7);
    ctx.lineTo(25, 7);
    ctx.lineTo(38, -14);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(775, 392);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(14, -95);
  ctx.stroke();

  ctx.translate(14, -95);
  ctx.rotate(0.12);
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(0, 0, 68, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, 0, 34, Math.PI, 0);
  ctx.fill();
  ctx.restore();

  if (cfg.customSignText) {
    drawWoodenSignpost(ctx, 210, 405, cfg.customSignText);
  }
}

function renderWeddingStage(ctx, scene, timeOfDay, t, cfg) {
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 400);
  bgGrad.addColorStop(0, '#881337');
  bgGrad.addColorStop(1, '#4c0519');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, STAGE_WIDTH, 400);

  for (let cx = 0; cx < STAGE_WIDTH; cx += 120) {
    ctx.fillStyle = cx % 240 === 0 ? 'rgba(244, 63, 94, 0.28)' : 'rgba(251, 191, 36, 0.16)';
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.quadraticCurveTo(cx + 60, 220, cx + 120, 0);
    ctx.lineTo(cx + 120, 395);
    ctx.lineTo(cx, 395);
    ctx.fill();
  }

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(195, 70, 570, 325, [180, 180, 0, 0]);
  ctx.stroke();

  // Crystal Chandelier & Custom Wedding Plaque
  if (cfg.extraDetails) {
    ctx.fillStyle = '#fef08a';
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(480, 45, 22, 0, Math.PI);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  for (let gx = 225; gx <= 735; gx += 42) {
    for (let gy = 85; gy < 210; gy += 16) {
      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#f97316' : '#facc15';
      ctx.beginPath();
      ctx.arc(gx, gy + Math.sin(t * 2 + gx) * 1.5, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Golden Wedding Banner (Customizable!)
  ctx.fillStyle = '#7f1d1d';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(365, 118, 230, 38, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 17px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.customSignText || 'শুভ বিবাহ ও উৎসব', 480, 143, 212);

  ctx.fillStyle = '#9f1239';
  ctx.fillRect(0, 395, STAGE_WIDTH, 145);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 395, STAGE_WIDTH, 6);

  // Royal Bridal Sofa with Bolster Takia Cushions
  ctx.save();
  ctx.translate(345, 305);
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(0, 0, 270, 92, 26);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#be123c';
  ctx.beginPath();
  ctx.roundRect(16, 42, 42, 22, 10);
  ctx.roundRect(212, 42, 42, 22, 10);
  ctx.fill();
  ctx.restore();
}

function renderHaorBridge(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);
  drawBirds(ctx, timeOfDay, t, cfg.showWildlife);

  ctx.fillStyle = '#16a34a';
  ctx.fillRect(0, 285, STAGE_WIDTH, 85);
  drawPalmTree(ctx, 90, 315, 0.85, t, 1);
  drawRoundTree(ctx, 860, 320, 0.9, t);

  const waterGrad = ctx.createLinearGradient(0, 355, 0, 540);
  waterGrad.addColorStop(0, timeOfDay === 'night' ? '#1e3a8a' : '#0ea5e9');
  waterGrad.addColorStop(1, timeOfDay === 'night' ? '#0f172a' : '#0369a1');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, 355, STAGE_WIDTH, 185);

  // Moored small dinghy boat by bank
  if (cfg.extraDetails) {
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.moveTo(145, 452);
    ctx.quadraticCurveTo(190, 468, 235, 450);
    ctx.lineTo(222, 460);
    ctx.quadraticCurveTo(190, 472, 158, 460);
    ctx.closePath();
    ctx.fill();
  }

  // Floating Pink & White Shapla (Water Lilies)
  [
    [250, 480],
    [355, 502],
    [520, 488],
    [640, 476],
    [755, 504],
  ].forEach(([lx, ly], i) => {
    const bob = Math.sin(t * 2 + i) * 3;
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.ellipse(lx, ly + bob, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? '#f472b6' : '#f8fafc';
    ctx.beginPath();
    ctx.arc(lx, ly - 4 + bob, 6, Math.PI, 0);
    ctx.fill();
  });

  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.moveTo(0, 380);
  ctx.lineTo(175, 415);
  ctx.lineTo(130, 540);
  ctx.lineTo(0, 540);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(STAGE_WIDTH, 380);
  ctx.lineTo(785, 415);
  ctx.lineTo(830, 540);
  ctx.lineTo(STAGE_WIDTH, 540);
  ctx.fill();

  // Arched Bamboo Bridge (Basher Shako) with rope lashing details
  ctx.save();
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 7;
  [210, 345, 480, 615, 750].forEach((px) => {
    const archY = 422 - Math.sin(((px - 150) / 660) * Math.PI) * 24;
    ctx.beginPath();
    ctx.moveTo(px, archY - 52);
    ctx.lineTo(px, 515);
    ctx.stroke();

    // Rope knot tie
    ctx.fillStyle = '#451a03';
    ctx.fillRect(px - 5, archY - 5, 10, 6);
  });

  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(135, 424);
  ctx.quadraticCurveTo(480, 376, 825, 424);
  ctx.stroke();

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(145, 372);
  ctx.quadraticCurveTo(480, 324, 815, 372);
  ctx.stroke();
  ctx.restore();

  if (cfg.customSignText) {
    drawWoodenSignpost(ctx, 88, 396, cfg.customSignText);
  }
}

// ---------------------------------------------------------------------------
// 19. Sylhet Cha Bagan (Terraced Tea Garden)
// ---------------------------------------------------------------------------
function renderTeaGarden(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);
  drawBirds(ctx, timeOfDay, t, cfg.showWildlife);

  // Distant blue-green misty Meghalaya/Sylhet hills
  ctx.fillStyle = timeOfDay === 'night' ? '#064e3b' : '#6ee7b7';
  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.quadraticCurveTo(220, 175, 480, 260);
  ctx.quadraticCurveTo(730, 165, STAGE_WIDTH, 270);
  ctx.lineTo(STAGE_WIDTH, 420);
  ctx.lineTo(0, 420);
  ctx.fill();

  // Rolling terraced emerald tea hills with curved contour rows
  const hillLayers = [
    { y: 310, h: 110, c1: '#15803d', c2: '#166534' },
    { y: 355, h: 105, c1: '#16a34a', c2: '#15803d' },
  ];
  hillLayers.forEach((hl, idx) => {
    ctx.fillStyle = timeOfDay === 'night' ? '#065f46' : hl.c1;
    ctx.beginPath();
    ctx.moveTo(0, hl.y);
    ctx.quadraticCurveTo(250, hl.y - 45 + idx * 14, 520, hl.y + 8);
    ctx.quadraticCurveTo(760, hl.y - 38, STAGE_WIDTH, hl.y + 10);
    ctx.lineTo(STAGE_WIDTH, 460);
    ctx.lineTo(0, 460);
    ctx.fill();

    // Tea bush terrace contour stripes
    ctx.strokeStyle = timeOfDay === 'night' ? '#047857' : hl.c2;
    ctx.lineWidth = 4;
    for (let r = 14; r < 68; r += 16) {
      ctx.beginPath();
      ctx.moveTo(0, hl.y + r);
      ctx.quadraticCurveTo(250, hl.y - 40 + r + idx * 12, 520, hl.y + 8 + r);
      ctx.quadraticCurveTo(760, hl.y - 34 + r, STAGE_WIDTH, hl.y + 10 + r);
      ctx.stroke();
    }
  });

  // Tall slender tea-garden shade trees (Koroi / Siris)
  if (cfg.extraDetails !== false) {
    [140, 470, 810].forEach((tx, idx) => {
      const sway = Math.sin(t * 1.6 + idx) * 4;
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(tx, 395);
      ctx.quadraticCurveTo(tx + 4, 310, tx + sway * 0.4, 240);
      ctx.stroke();

      ctx.fillStyle = timeOfDay === 'night' ? '#064e3b' : '#14532d';
      ctx.beginPath();
      ctx.ellipse(tx - 24 + sway, 246, 38, 13, -0.1, 0, Math.PI * 2);
      ctx.ellipse(tx + 24 + sway, 238, 42, 14, 0.1, 0, Math.PI * 2);
      ctx.ellipse(tx + sway, 226, 46, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Reddish-brown tea estate trail ground
  const gGrad = ctx.createLinearGradient(0, 412, 0, STAGE_HEIGHT);
  gGrad.addColorStop(0, timeOfDay === 'night' ? '#1e293b' : '#b45309');
  gGrad.addColorStop(0.35, timeOfDay === 'night' ? '#0f172a' : '#d97706');
  gGrad.addColorStop(1, timeOfDay === 'night' ? '#090d16' : '#92400e');
  ctx.fillStyle = gGrad;
  ctx.fillRect(0, 415, STAGE_WIDTH, 125);

  drawButterflies(ctx, t, cfg.showWildlife);
  drawWoodenSignpost(ctx, 118, 418, cfg.customSignText || 'সিলেট চা বাগান');
}

// ---------------------------------------------------------------------------
// 20. Launch Ghat (Sadarghat River Terminal & Double-Decker Launch)
// ---------------------------------------------------------------------------
function renderLaunchGhat(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);
  drawBirds(ctx, timeOfDay, t, cfg.showWildlife);

  // Far river skyline
  ctx.fillStyle = timeOfDay === 'night' ? '#0f172a' : '#64748b';
  ctx.fillRect(0, 238, STAGE_WIDTH, 18);

  // Wide Buriganga / Meghna River Water
  const wGrad = ctx.createLinearGradient(0, 250, 0, 425);
  wGrad.addColorStop(0, timeOfDay === 'night' ? '#0c4a6e' : '#0284c7');
  wGrad.addColorStop(1, timeOfDay === 'night' ? '#082f49' : '#0369a1');
  ctx.fillStyle = wGrad;
  ctx.fillRect(0, 250, STAGE_WIDTH, 175);

  // Animated water ripples
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const wx = ((i * 95 + t * 26) % (STAGE_WIDTH + 80)) - 40;
    const wy = 272 + (i % 5) * 26;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + 42, wy);
    ctx.stroke();
  }

  // Iconic Bangladeshi Double-Decker White/Green/Red Passenger Launch gently bobbing
  const bob = Math.sin(t * 2.1) * 3.5;
  ctx.save();
  ctx.translate(545, 358 + bob);

  // Hull
  ctx.fillStyle = '#0f766e';
  ctx.beginPath();
  ctx.moveTo(-250, 10);
  ctx.lineTo(235, 10);
  ctx.lineTo(205, 46);
  ctx.lineTo(-235, 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-238, 34, 450, 9);

  // Deck 1 & Deck 2 white cabins
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-220, -34, 415, 44);
  ctx.fillRect(-195, -74, 365, 40);
  // Wheelhouse bridge
  ctx.fillRect(95, -104, 72, 30);
  ctx.fillStyle = timeOfDay === 'night' ? '#fde047' : '#38bdf8';
  ctx.fillRect(108, -97, 50, 14);

  // Cabin windows (glowing warm at night!)
  for (let wx = -200; wx < 170; wx += 30) {
    ctx.fillStyle = timeOfDay === 'night' ? '#fef08a' : '#0ea5e9';
    ctx.fillRect(wx, -22, 18, 15);
    if (wx > -180 && wx < 155) {
      ctx.fillRect(wx, -62, 18, 14);
    }
  }

  // Launch Name Banner
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(-85, -88, 170, 18);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 11px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.customSignText || 'এম.ভি. সুন্দরবন এক্সপ্রেস', 0, -75);

  // Lifebuoys along railing
  [-150, -50, 50].forEach((bx) => {
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(bx, -34, 7, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();

  // Yellow & Steel Terminal Pontoon Jetty Platform (Foreground Stage Floor)
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(0, 412, STAGE_WIDTH, 14);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 426, STAGE_WIDTH, 114);

  // Pontoon safety bollards
  if (cfg.extraDetails !== false) {
    [90, 290, 690, 880].forEach((bx) => {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(bx - 10, 400, 20, 18);
      ctx.fillRect(bx - 14, 396, 28, 6);
    });
  }
}

// ---------------------------------------------------------------------------
// 21. Boishakhi / Eid Mela (Festive Fairground & Spinning Nagordola)
// ---------------------------------------------------------------------------
function renderEidMela(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);

  // Spinning Traditional Nagordola (Ferris Wheel)
  const cx = 715;
  const cy = 248;
  const radius = 104;
  ctx.save();
  // A-frame support stand
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx - 72, 415);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx + 72, 415);
  ctx.stroke();

  // Rotating wheel & spokes
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  const gondolas = 8;
  const cols = ['#ef4444', '#0ea5e9', '#22c55e', '#a855f7'];
  for (let i = 0; i < gondolas; i++) {
    const ang = t * 0.65 + (i * Math.PI * 2) / gondolas;
    const gx = cx + Math.cos(ang) * radius;
    const gy = cy + Math.sin(ang) * radius;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(gx, gy);
    ctx.stroke();

    // Upright hanging passenger basket
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.roundRect(gx - 13, gy + 2, 26, 18, 4);
    ctx.fill();
  }
  ctx.restore();

  // Festive Mela Toy & Sweet Stall on Left
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(70, 295, 220, 120);
  // Striped canopy awning
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e11d48' : '#facc15';
    ctx.fillRect(62 + i * 29.5, 265, 30, 32);
  }
  // Stall counter & colorful jars/masks
  ctx.fillStyle = '#b45309';
  ctx.fillRect(70, 355, 220, 60);
  [105, 150, 195, 245].forEach((jx, idx) => {
    ctx.fillStyle = cols[idx % cols.length];
    ctx.beginPath();
    ctx.arc(jx, 336, 13, 0, Math.PI * 2);
    ctx.fill();
  });

  // Overhead Festive Bunting Flags & Welcome Gate Banner
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 155);
  ctx.quadraticCurveTo(480, 205, STAGE_WIDTH, 148);
  ctx.stroke();
  for (let fx = 35; fx < STAGE_WIDTH; fx += 44) {
    const fy = 155 + Math.sin((fx / STAGE_WIDTH) * Math.PI) * 24;
    ctx.fillStyle = cols[(fx / 44) % cols.length | 0];
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + 18, fy + 2);
    ctx.lineTo(fx + 9, fy + 22);
    ctx.closePath();
    ctx.fill();
  }

  // Banner Board
  ctx.fillStyle = '#be123c';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(355, 260, 225, 40, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 15px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.customSignText || 'শুভ বৈশাখী ও আনন্দ মেলা', 467, 285);

  // Fairground Field
  ctx.fillStyle = timeOfDay === 'night' ? '#1e293b' : '#d97706';
  ctx.fillRect(0, 412, STAGE_WIDTH, 128);
  ctx.fillStyle = timeOfDay === 'night' ? '#064e3b' : '#65a30d';
  ctx.fillRect(0, 406, STAGE_WIDTH, 10);
}

// ---------------------------------------------------------------------------
// 22. Purano Dhaka / Rickshaw Goli (Heritage Street & Biryani Signboard)
// ---------------------------------------------------------------------------
function renderRickshawStreet(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);

  // Heritage Old Dhaka Buildings with Arched Windows & Balconies
  const buildings = [
    { x: 0, y: 120, w: 260, h: 295, col: '#fed7aa', trim: '#c2410c' },
    { x: 260, y: 95, w: 250, h: 320, col: '#fde68a', trim: '#b45309' },
    { x: 510, y: 135, w: 235, h: 280, col: '#fecdd3', trim: '#be123c' },
    { x: 745, y: 105, w: 215, h: 310, col: '#bae6fd', trim: '#0369a1' },
  ];
  buildings.forEach((b) => {
    ctx.fillStyle = timeOfDay === 'night' ? '#1e293b' : b.col;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = b.trim;
    ctx.fillRect(b.x, b.y, b.w, 10);

    // Arched heritage windows + iron balcony grille
    for (let wx = b.x + 36; wx < b.x + b.w - 40; wx += 74) {
      ctx.fillStyle = timeOfDay === 'night' ? '#fef08a' : '#334155';
      ctx.beginPath();
      ctx.arc(wx + 18, b.y + 62, 18, Math.PI, 0);
      ctx.lineTo(wx + 36, b.y + 105);
      ctx.lineTo(wx, b.y + 105);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.strokeRect(wx - 6, b.y + 94, 48, 16);
    }
  });

  // Ground-floor Famous Haji/Shahi Biryani & Bakarkhani Shopfront
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(272, 285, 224, 130);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.roundRect(276, 288, 216, 34, 5);
  ctx.fill();
  ctx.fillStyle = '#7c2d12';
  ctx.font = 'bold 14px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.customSignText || 'শাহী কাচ্চি বিরিয়ানি হাউস', 384, 310);

  // Brass Biryani Degh (Cauldron) on counter
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.ellipse(384, 378, 34, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d97706';
  ctx.fillRect(360, 353, 48, 8);

  // Parked Colorful Painted Bangladeshi Rickshaw
  if (cfg.extraDetails !== false) {
    ctx.save();
    ctx.translate(770, 398);
    // Hood with rickshaw art
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(16, -42, 34, Math.PI * 0.9, Math.PI * 1.95);
    ctx.lineTo(16, -18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(22, -48, 7, 0, Math.PI * 2);
    ctx.fill();
    // Wheels
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3.5;
    [-32, 28].forEach((wx) => {
      ctx.beginPath();
      ctx.arc(wx, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
    });
    // Frame
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-32, 0);
    ctx.lineTo(-4, -22);
    ctx.lineTo(28, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Street Pavement
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 415, STAGE_WIDTH, 125);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 412, STAGE_WIDTH, 7);
}

// ---------------------------------------------------------------------------
// 23. Shobar Ghor (Cozy Bedroom & Study Desk)
// ---------------------------------------------------------------------------
function renderBedroom(ctx, scene, timeOfDay, t, cfg) {
  // Soft bedroom wall
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 420);
  wallGrad.addColorStop(0, timeOfDay === 'night' ? '#1e1b4b' : '#ede9fe');
  wallGrad.addColorStop(1, timeOfDay === 'night' ? '#0f172a' : '#ddd6fe');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, STAGE_WIDTH, 420);

  // Warm Wooden Floor + Soft Rug
  ctx.fillStyle = timeOfDay === 'night' ? '#292524' : '#92400e';
  ctx.fillRect(0, 420, STAGE_WIDTH, 120);
  ctx.fillStyle = '#7c3aed';
  ctx.beginPath();
  ctx.ellipse(480, 482, 260, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  drawCeilingFan(ctx, 480, 56, t);

  // Bedroom Window with Sky View & Curtains
  ctx.fillStyle = timeOfDay === 'night' ? '#090d16' : '#7dd3fc';
  ctx.fillRect(390, 120, 165, 140);
  if (timeOfDay === 'night') {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(510, 160, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 6;
  ctx.strokeRect(390, 120, 165, 140);
  // Curtains
  ctx.fillStyle = '#ec4899';
  ctx.fillRect(374, 114, 30, 154);
  ctx.fillRect(541, 114, 30, 154);

  // Framed Motivational Wall Poster
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3;
  ctx.fillRect(145, 145, 155, 62);
  ctx.strokeRect(145, 145, 155, 62);
  ctx.fillStyle = '#4c1d95';
  ctx.font = 'bold 13px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.customSignText || 'স্বপ্ন দেখো, এগিয়ে চলো', 222, 181);

  // Cozy Wooden Bed on Left
  ctx.fillStyle = '#78350f';
  ctx.fillRect(72, 290, 18, 138);
  ctx.fillRect(72, 355, 295, 72);
  // Mattress, blanket & pillow
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(90, 336, 270, 28);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.roundRect(96, 318, 66, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#6366f1';
  ctx.fillRect(162, 334, 198, 34);

  // Study Desk, Bookshelf & Glowing Desk Lamp on Right
  ctx.fillStyle = '#78350f';
  ctx.fillRect(675, 326, 205, 14);
  ctx.fillRect(688, 340, 14, 86);
  ctx.fillRect(852, 340, 14, 86);
  // Laptop & Lamp
  ctx.fillStyle = '#334155';
  ctx.fillRect(725, 292, 62, 34);
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(830, 278);
  ctx.lineTo(848, 300);
  ctx.lineTo(812, 300);
  ctx.closePath();
  ctx.fill();
  if (timeOfDay === 'night') {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
    ctx.beginPath();
    ctx.moveTo(830, 300);
    ctx.lineTo(780, 380);
    ctx.lineTo(875, 380);
    ctx.closePath();
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// 24. Rannaghor (Warm Kitchen with Steaming Cooking Pot)
// ---------------------------------------------------------------------------
function renderKitchen(ctx, scene, timeOfDay, t, cfg) {
  // Cream Kitchen Wall + Checked Backsplash Tiles
  ctx.fillStyle = timeOfDay === 'night' ? '#1e293b' : '#fffbeb';
  ctx.fillRect(0, 0, STAGE_WIDTH, 420);

  for (let tx = 0; tx < STAGE_WIDTH; tx += 48) {
    for (let ty = 215; ty < 325; ty += 36) {
      ctx.fillStyle =
        ((tx / 48 + ty / 36) | 0) % 2 === 0
          ? timeOfDay === 'night'
            ? '#334155'
            : '#fed7aa'
          : timeOfDay === 'night'
          ? '#1e293b'
          : '#ffedd5';
      ctx.fillRect(tx, ty, 48, 36);
    }
  }

  // Tiled Kitchen Floor
  ctx.fillStyle = timeOfDay === 'night' ? '#0f172a' : '#e2e8f0';
  ctx.fillRect(0, 420, STAGE_WIDTH, 120);

  // Upper Cabinets & Spice Shelf
  ctx.fillStyle = '#b45309';
  ctx.fillRect(70, 88, 260, 92);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3;
  ctx.strokeRect(75, 92, 122, 84);
  ctx.strokeRect(203, 92, 122, 84);

  // Kitchen Recipe / Note Board
  ctx.fillStyle = '#14532d';
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 4;
  ctx.fillRect(390, 98, 190, 70);
  ctx.strokeRect(390, 98, 190, 70);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 13px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.customSignText || 'মায়ের হাতের রান্নাঘর', 485, 138);

  // Kitchen Window on Right
  ctx.fillStyle = timeOfDay === 'night' ? '#090d16' : '#7dd3fc';
  ctx.fillRect(670, 96, 175, 96);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 5;
  ctx.strokeRect(670, 96, 175, 96);

  // Long Granite & Wood Kitchen Counter
  ctx.fillStyle = '#9a3412';
  ctx.fillRect(65, 322, 830, 98);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(58, 312, 844, 14);

  // Gas Stove + Cooking Handi / Pot + Animated Rising Steam!
  ctx.fillStyle = '#475569';
  ctx.fillRect(215, 298, 120, 14);
  // Blue gas flame flicker
  ctx.fillStyle = '#38bdf8';
  for (let fx = 248; fx <= 296; fx += 12) {
    ctx.beginPath();
    ctx.arc(fx, 296, 4 + Math.sin(t * 18 + fx) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Silver/Clay Cooking Pot
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.roundRect(238, 256, 74, 38, 10);
  ctx.fill();

  // Rising aroma steam wisps
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 3;
  [255, 275, 295].forEach((sx, idx) => {
    const lift = ((t * 28 + idx * 18) % 52);
    ctx.beginPath();
    ctx.moveTo(sx, 250 - lift);
    ctx.quadraticCurveTo(sx + Math.sin(t * 4 + idx) * 9, 235 - lift, sx, 220 - lift);
    ctx.stroke();
  });

  // Colorful Spice Jars (Holud, Morich, Dhonia)
  const spices = ['#eab308', '#dc2626', '#65a30d', '#d97706'];
  spices.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(455 + i * 36, 282, 24, 30, 4);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillRect(457 + i * 36, 277, 20, 5);
  });
}

// ---------------------------------------------------------------------------
// 25. Adalot (Courtroom with Judge Bench & Witness Box)
// ---------------------------------------------------------------------------
function renderCourtroom(ctx, scene, timeOfDay, t, cfg) {
  // Formal Cream & Mahogany Wood-Paneled Courtroom
  ctx.fillStyle = timeOfDay === 'night' ? '#1e293b' : '#fef9c3';
  ctx.fillRect(0, 0, STAGE_WIDTH, 250);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(0, 250, STAGE_WIDTH, 175);

  // Polished Marble Floor
  ctx.fillStyle = timeOfDay === 'night' ? '#0f172a' : '#cbd5e1';
  ctx.fillRect(0, 425, STAGE_WIDTH, 115);

  // Golden Scales of Justice Emblem & Court Plaque on Center Wall
  ctx.fillStyle = '#451a03';
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(350, 72, 260, 62, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 20px serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚖️', 480, 97);
  ctx.font = 'bold 13px "Hind Siliguri", Inter, sans-serif';
  ctx.fillText(cfg.customSignText || 'বিজ্ঞ আদালত কক্ষ', 480, 122);

  // Elevated Judge Bench in Center
  ctx.fillStyle = '#92400e';
  ctx.fillRect(340, 255, 280, 165);
  ctx.fillStyle = '#451a03';
  ctx.fillRect(328, 244, 304, 16);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;
  ctx.strokeRect(365, 278, 230, 115);

  // Bangladesh Green/Red Flag beside Judge Bench
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(285, 140);
  ctx.lineTo(285, 420);
  ctx.stroke();
  ctx.fillStyle = '#065f46';
  ctx.fillRect(287, 146, 54, 34);
  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.arc(312, 163, 10, 0, Math.PI * 2);
  ctx.fill();

  // Wooden Witness Box (Kathgora) on Left & Right
  [120, 725].forEach((wx) => {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(wx, 325, 115, 98);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(wx - 6, 317, 127, 10);
  });
}

// ---------------------------------------------------------------------------
// 26. TV News / Podcast Studio (ON AIR Broadcast Set)
// ---------------------------------------------------------------------------
function renderTvStudio(ctx, scene, timeOfDay, t, cfg) {
  // Deep Broadcast Studio Wall
  const bg = ctx.createLinearGradient(0, 0, 0, 425);
  bg.addColorStop(0, '#090d16');
  bg.addColorStop(1, '#172554');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STAGE_WIDTH, 425);

  // Studio Glossy Stage Floor with Reflection
  const fl = ctx.createLinearGradient(0, 425, 0, STAGE_HEIGHT);
  fl.addColorStop(0, '#1e293b');
  fl.addColorStop(1, '#090d16');
  ctx.fillStyle = fl;
  ctx.fillRect(0, 425, STAGE_WIDTH, 115);

  // Ceiling Studio Rig Spotlights
  [180, 480, 780].forEach((lx) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(lx - 18, 0, 36, 26);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.beginPath();
    ctx.moveTo(lx - 14, 26);
    ctx.lineTo(lx + 14, 26);
    ctx.lineTo(lx + 115, 425);
    ctx.lineTo(lx - 115, 425);
    ctx.closePath();
    ctx.fill();
  });

  // Giant Panoramic LED Video Wall Screen
  ctx.fillStyle = '#0284c7';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(160, 105, 640, 210, 12);
  ctx.fill();
  ctx.stroke();

  // Animated World Grid / Breaking News Graphic inside LED Wall
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  for (let gx = 200; gx < 780; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 110);
    ctx.lineTo(gx, 310);
    ctx.stroke();
  }
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(180, 258, 600, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.customSignText || 'ব্রেকিং নিউজ • লাইভ টকশো স্টুডিও', 480, 282);

  // Pulsing Red "ON AIR" Sign
  const pulse = 0.65 + 0.35 * Math.abs(Math.sin(t * 3.5));
  ctx.fillStyle = `rgba(239, 68, 68, ${pulse.toFixed(2)})`;
  ctx.beginPath();
  ctx.roundRect(422, 54, 116, 32, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText('● ON AIR', 480, 75);

  // Curved Modern Broadcast Anchor Desk (Placed slightly behind groundY or low front)
  if (cfg.extraDetails !== false) {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(330, 368, 300, 58, 12);
    ctx.fill();
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// 27. Sundarbans Mangrove Forest & Tidal River
// ---------------------------------------------------------------------------
function renderSundarbans(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawBirds(ctx, timeOfDay, t, cfg.showWildlife);

  // Dense layered Sundari & Gewa Mangrove Canopy
  ctx.fillStyle = timeOfDay === 'night' ? '#022c22' : '#065f46';
  for (let cx = 0; cx <= STAGE_WIDTH; cx += 95) {
    ctx.beginPath();
    ctx.arc(cx, 225 + (cx % 2) * 15, 76, 0, Math.PI * 2);
    ctx.fill();
  }

  // Winding Emerald Tidal Creek
  const riv = ctx.createLinearGradient(0, 285, 0, 415);
  riv.addColorStop(0, timeOfDay === 'night' ? '#064e3b' : '#0d9488');
  riv.addColorStop(1, timeOfDay === 'night' ? '#022c22' : '#115e59');
  ctx.fillStyle = riv;
  ctx.fillRect(0, 285, STAGE_WIDTH, 130);

  // Mangrove Trees with Arching Aerial Prop Roots & Pneumatophores (শ্বাসমূল)
  [120, 835].forEach((tx, idx) => {
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(tx, 395);
    ctx.lineTo(tx + (idx === 0 ? 12 : -12), 165);
    ctx.stroke();

    // Arching prop roots into mud/water
    ctx.lineWidth = 5;
    [-38, -18, 18, 40].forEach((rx) => {
      ctx.beginPath();
      ctx.moveTo(tx, 325);
      ctx.quadraticCurveTo(tx + rx, 355, tx + rx * 1.35, 418);
      ctx.stroke();
    });

    ctx.fillStyle = timeOfDay === 'night' ? '#064e3b' : '#15803d';
    ctx.beginPath();
    ctx.arc(tx, 155, 68, 0, Math.PI * 2);
    ctx.arc(tx + 45, 175, 52, 0, Math.PI * 2);
    ctx.arc(tx - 42, 178, 50, 0, Math.PI * 2);
    ctx.fill();
  });

  // Muddy Forest Bank Floor + Breathing Roots (Shashmul spikes)
  ctx.fillStyle = timeOfDay === 'night' ? '#1c1917' : '#57534e';
  ctx.fillRect(0, 412, STAGE_WIDTH, 128);
  ctx.fillStyle = timeOfDay === 'night' ? '#064e3b' : '#3f6212';
  ctx.fillRect(0, 408, STAGE_WIDTH, 12);

  if (cfg.extraDetails !== false) {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    for (let sx = 45; sx < 240; sx += 16) {
      ctx.beginPath();
      ctx.moveTo(sx, 418);
      ctx.lineTo(sx, 402 - (sx % 3) * 4);
      ctx.stroke();
    }
  }

  if (cfg.customSignText) {
    drawWoodenSignpost(ctx, 245, 415, cfg.customSignText);
  }
}

// ---------------------------------------------------------------------------
// 28. International Airport Terminal (Panoramic Glass & Taking-Off Airplane)
// ---------------------------------------------------------------------------
function renderAirport(ctx, scene, timeOfDay, t, cfg) {
  drawSky(ctx, scene.skyPalette, timeOfDay, t);
  drawClouds(ctx, timeOfDay, t, cfg.cloudSpeed);

  // Runway outside panoramic window
  ctx.fillStyle = timeOfDay === 'night' ? '#0f172a' : '#64748b';
  ctx.fillRect(0, 315, STAGE_WIDTH, 85);

  // Animated Passenger Jet Taking Off Across Sky!
  const planeProgress = ((t * 58) % (STAGE_WIDTH + 340)) - 170;
  const planeY = 235 - (planeProgress / STAGE_WIDTH) * 95;
  ctx.save();
  ctx.translate(planeProgress, planeY);
  ctx.rotate(-0.14);
  // Fuselage
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(0, 0, 56, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail fin (Green & Red Bangladesh livery accent)
  ctx.fillStyle = '#059669';
  ctx.beginPath();
  ctx.moveTo(-42, -4);
  ctx.lineTo(-62, -28);
  ctx.lineTo(-30, -8);
  ctx.closePath();
  ctx.fill();
  // Wing
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(-6, 2);
  ctx.lineTo(-24, 22);
  ctx.lineTo(12, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Tall Terminal Ceiling Arch & Glass Mullions
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, STAGE_WIDTH, 68);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  for (let mx = 120; mx < STAGE_WIDTH; mx += 160) {
    ctx.beginPath();
    ctx.moveTo(mx, 68);
    ctx.lineTo(mx, 405);
    ctx.stroke();
  }

  // Digital Flight Departures Board
  ctx.fillStyle = '#090d16';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(330, 82, 300, 54, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 14px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(cfg.customSignText || '✈️ হযরত শাহজালাল আন্তর্জাতিক বিমানবন্দর', 480, 114);

  // Polished Reflective Terminal Floor & Waiting Seats
  ctx.fillStyle = timeOfDay === 'night' ? '#1e293b' : '#e2e8f0';
  ctx.fillRect(0, 405, STAGE_WIDTH, 135);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 402, STAGE_WIDTH, 6);

  if (cfg.extraDetails !== false) {
    [130, 740].forEach((sx) => {
      ctx.fillStyle = '#2563eb';
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.roundRect(sx + k * 34, 376, 28, 28, 5);
        ctx.fill();
      }
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx - 4, 402, 104, 6);
    });
  }
}

export function renderSceneBackground(ctx, scene, timeOfDay = 'day', t = 0, sceneSettings = {}) {
  const cfg = { ...DEFAULT_SCENE_SETTINGS, ...(sceneSettings || {}) };
  const id = scene?.id || 'village';

  switch (id) {
    case 'river':
      renderRiver(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'town':
      renderTown(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'living-room':
      renderLivingRoom(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'bazar':
      renderBazar(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'forest':
      renderForest(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'classroom':
      renderClassroom(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'playground':
      renderPlayground(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'paddy-field':
      renderPaddyField(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'railway-station':
      renderRailwayStation(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'hospital':
      renderHospital(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'office':
      renderOffice(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'restaurant':
      renderRestaurant(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'rooftop':
      renderRooftop(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'mosque-eidgah':
      renderMosqueEidgah(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'sea-beach':
      renderSeaBeach(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'wedding-stage':
      renderWeddingStage(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'haor-bridge':
      renderHaorBridge(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'tea-garden':
      renderTeaGarden(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'launch-ghat':
      renderLaunchGhat(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'eid-mela':
      renderEidMela(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'rickshaw-street':
      renderRickshawStreet(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'bedroom':
      renderBedroom(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'kitchen':
      renderKitchen(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'courtroom':
      renderCourtroom(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'tv-studio':
      renderTvStudio(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'sundarbans':
      renderSundarbans(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'airport':
      renderAirport(ctx, scene, timeOfDay, t, cfg);
      break;
    case 'village':
    default:
      renderVillage(ctx, scene, timeOfDay, t, cfg);
      break;
  }

  // Time-of-Day lighting overlay
  if (timeOfDay === 'night') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  } else if (timeOfDay === 'sunset') {
    ctx.fillStyle = 'rgba(251, 113, 133, 0.08)';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  }
}

/**
 * Renders Foreground Parallax Depth, Weather Particles (Rain / Fog / Fireflies / Petals) & Cinema Mood Grading
 * Drawn AFTER characters for true multi-layer 2.5D cinema look!
 */
export function renderSceneForegroundAndAtmosphere(
  ctx,
  scene,
  timeOfDay = 'day',
  t = 0,
  sceneSettings = {}
) {
  const cfg = { ...DEFAULT_SCENE_SETTINGS, ...(sceneSettings || {}) };
  const cat = scene?.category || 'Outdoor';
  const id = scene?.id || 'village';

  // 1. Foreground Depth Framing Elements
  if (cfg.showForeground) {
    if (id === 'wedding-stage') {
      // Glowing Brass Pradip / Lamps along stage front edge
      [95, 260, 700, 865].forEach((lx, idx) => {
        ctx.fillStyle = '#ca8a04';
        ctx.beginPath();
        ctx.ellipse(lx, 526, 16, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        const flick = Math.sin(t * 9 + idx) * 2;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.ellipse(lx + flick * 0.4, 515, 5, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (id === 'sea-beach') {
      // Foreground seashells & starfish on sand
      [
        [120, 515, '#fb7185'],
        [340, 524, '#fef08a'],
        [670, 518, '#f97316'],
        [840, 526, '#e2e8f0'],
      ].forEach(([sx, sy, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(sx, sy, 6.5, Math.PI, 0);
        ctx.fill();
      });
    } else if (cat === 'Outdoor' || cat === 'Nature') {
      // Swaying foreground grass tufts & wildflowers along bottom edge
      for (let gx = 24; gx < STAGE_WIDTH; gx += 72) {
        const sway = Math.sin(t * 2.3 + gx * 0.05) * 5;
        ctx.strokeStyle = timeOfDay === 'night' ? '#064e3b' : '#14532d';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(gx, 540);
        ctx.quadraticCurveTo(gx - 6, 522, gx - 10 + sway, 512);
        ctx.moveTo(gx + 6, 540);
        ctx.quadraticCurveTo(gx + 8, 520, gx + 12 + sway, 508);
        ctx.stroke();

        if (gx % 144 === 24) {
          ctx.fillStyle = gx % 288 === 24 ? '#facc15' : '#fb7185';
          ctx.beginPath();
          ctx.arc(gx + 12 + sway, 507, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // 2. Weather & Particle Atmosphere
  if (cfg.weather === 'rain') {
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 65; i++) {
      const rx = ((i * 73 + t * 220) % (STAGE_WIDTH + 80)) - 40;
      const ry = ((i * 97 + t * 620) % STAGE_HEIGHT);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 22);
      ctx.stroke();

      // Ground raindrop splash ripples
      if (i < 16) {
        const spX = (i * 63 + 30) % STAGE_WIDTH;
        const spY = 445 + (i % 4) * 20;
        const r = ((t * 3 + i * 0.4) % 1) * 12;
        ctx.strokeStyle = `rgba(224, 242, 254, ${0.45 * (1 - r / 12)})`;
        ctx.beginPath();
        ctx.ellipse(spX, spY, r, r * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (cfg.weather === 'fog') {
    for (let b = 0; b < 3; b++) {
      const fx = ((t * (14 + b * 5) + b * 310) % (STAGE_WIDTH + 400)) - 200;
      const fy = 300 + b * 75;
      const grad = ctx.createRadialGradient(fx, fy, 20, fx, fy, 260);
      grad.addColorStop(0, 'rgba(241, 245, 249, 0.26)');
      grad.addColorStop(1, 'rgba(241, 245, 249, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 180, STAGE_WIDTH, 360);
    }
  } else if (cfg.weather === 'fireflies') {
    ctx.save();
    for (let i = 0; i < 26; i++) {
      const fx = (i * 89 + Math.sin(t * 1.4 + i) * 45 + STAGE_WIDTH) % STAGE_WIDTH;
      const fy = 150 + ((i * 53) % 340) + Math.cos(t * 1.8 + i) * 24;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.5 + i * 1.7));
      ctx.fillStyle = `rgba(253, 224, 71, ${glow.toFixed(2)})`;
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (cfg.weather === 'petals') {
    const pCols = ['#fb7185', '#facc15', '#f472b6', '#fdba74'];
    for (let i = 0; i < 28; i++) {
      const px = ((i * 67 + t * 42 + Math.sin(t * 2 + i) * 28) % (STAGE_WIDTH + 40)) - 20;
      const py = (i * 83 + t * 75) % STAGE_HEIGHT;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 2 + i);
      ctx.fillStyle = pCols[i % pCols.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 3. Cinema Mood Color Grading Overlay
  if (cfg.moodTint === 'warm') {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.11)';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  } else if (cfg.moodTint === 'cool') {
    ctx.fillStyle = 'rgba(14, 165, 233, 0.12)';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  } else if (cfg.moodTint === 'vintage') {
    ctx.fillStyle = 'rgba(180, 130, 70, 0.18)';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  } else if (cfg.moodTint === 'vibrant') {
    ctx.fillStyle = 'rgba(236, 72, 153, 0.06)';
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  }
}

export function renderProp(ctx, propInstance, catalogMap, isSelected = false) {
  const meta = catalogMap[propInstance.propId];
  if (!meta) return;
  const { x, y, scale = 1 } = propInstance;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '34px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(meta.emoji, 0, 0);

  if (isSelected) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(-24, -24, 48, 46);
  }
  ctx.restore();
}

export { STAGE_WIDTH, STAGE_HEIGHT };
