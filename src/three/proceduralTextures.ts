import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Could not acquire 2D canvas context');
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createDeskMatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#0B1322';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle matte grain
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const a = 0.02 + Math.random() * 0.03;
    ctx.fillStyle = `rgba(148, 163, 184, ${a})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Minor grid lines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Major grid lines
  ctx.strokeStyle = 'rgba(6, 182, 212, 0.18)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Crosshair ticks at intersections
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
  ctx.lineWidth = 1.2;
  for (let x = 128; x < 512; x += 128) {
    for (let y = 128; y < 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + 6, y);
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x, y + 6);
      ctx.stroke();
    }
  }

  const tex = finalizeTexture(c, maxAnisotropy, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 3.5);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPcbTexture(
  boardName: string,
  projectId: string,
  maskColor: string,
  traceColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320);

  // Solder mask base
  ctx.fillStyle = maskColor;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle FR-4 weave
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < 320; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }
  for (let x = 0; x < 512; x += 6) {
    ctx.fillRect(x, 0, 2, 320);
  }

  // Stylized copper traces under solder mask
  ctx.strokeStyle = traceColor;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const routes: Array<Array<[number, number]>> = [
    [[40, 62], [110, 62], [140, 92], [220, 92]],
    [[40, 82], [95, 82], [130, 118], [210, 118]],
    [[40, 258], [115, 258], [150, 224], [225, 224]],
    [[40, 236], [96, 236], [135, 198], [205, 198]],
    [[290, 96], [355, 96], [390, 62], [472, 62]],
    [[295, 120], [360, 120], [395, 85], [472, 85]],
    [[295, 200], [350, 200], [385, 235], [472, 235]],
    [[290, 225], [355, 225], [390, 260], [472, 260]],
    [[215, 42], [215, 82], [248, 115]],
    [[275, 278], [275, 238], [245, 205]],
  ];
  for (const pts of routes) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }

  // White silkscreen border
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 488, 296);

  // Corner mounting hole copper rings
  const holes = [
    [28, 28],
    [484, 28],
    [28, 292],
    [484, 292],
  ];
  for (const [hx, hy] of holes) {
    ctx.fillStyle = '#D9A441';
    ctx.beginPath();
    ctx.arc(hx, hy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#070C16';
    ctx.beginPath();
    ctx.arc(hx, hy, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gold header pad strips (top and bottom)
  for (let i = 0; i < 14; i++) {
    const px = 72 + i * 28;
    for (const py of [34, 286]) {
      ctx.fillStyle = '#EAB308';
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Silkscreen Typography
  ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.font = 'bold 26px ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(boardName.toUpperCase().slice(0, 20), 256, 74);

  ctx.font = 'bold 14px ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
  ctx.fillText(`SKILLFORGE · ${projectId} · REV 3.2`, 256, 256);

  // Pin ticks
  ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
  const topLabels = ['TX', 'RX', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', '10', '11', '12', '13'];
  const botLabels = ['VIN', 'GND', '5V', '3V3', 'RST', 'A0', 'A1', 'A2', 'A3', 'SDA', 'SCL', 'A6', 'A7', 'REF'];
  topLabels.forEach((lbl, i) => ctx.fillText(lbl, 72 + i * 28, 52));
  botLabels.forEach((lbl, i) => ctx.fillText(lbl, 72 + i * 28, 272));

  return finalizeTexture(c, maxAnisotropy, true);
}

export function createBreadboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#E8E5DC';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle plastic bevel border
  ctx.strokeStyle = '#CFCBC0';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 250);

  // Power rails
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(28, 16, 456, 4);
  ctx.fillRect(28, 214, 456, 4);
  ctx.fillStyle = '#2563EB';
  ctx.fillRect(28, 44, 456, 4);
  ctx.fillRect(28, 242, 456, 4);

  // Center IC trench
  ctx.fillStyle = '#D5D1C7';
  ctx.fillRect(10, 120, 492, 16);

  // Tie-point holes
  const drawHole = (x: number, y: number) => {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  };

  for (let col = 0; col < 30; col++) {
    const x = 34 + col * 15.2;
    if (col % 6 !== 5) {
      drawHole(x, 26);
      drawHole(x, 38);
      drawHole(x, 224);
      drawHole(x, 236);
    }
    for (let r = 0; r < 5; r++) {
      drawHole(x, 58 + r * 12);
      drawHole(x, 146 + r * 12);
    }
  }

  // Row markers
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 10px ui-monospace, monospace';
  ctx.textAlign = 'center';
  for (const n of [1, 5, 10, 15, 20, 25, 30]) {
    ctx.fillText(String(n), 34 + (n - 1) * 15.2, 114);
  }

  return finalizeTexture(c, maxAnisotropy, true);
}

export function createScreenTexture(
  title: string,
  line1: string,
  line2: string,
  mode: 'oled' | 'lcd' | 'tft' | 'matrix',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);

  if (mode === 'lcd') {
    ctx.fillStyle = '#1A4D2E';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#A7F3D0';
    ctx.fillRect(8, 8, 240, 112);
    ctx.fillStyle = '#064E3B';
    ctx.font = 'bold 20px ui-monospace, monospace';
    ctx.fillText(title.toUpperCase().slice(0, 15), 16, 46);
    ctx.font = 'bold 17px ui-monospace, monospace';
    ctx.fillText(line1.slice(0, 16), 16, 86);
    // Subtle character cell grid
    ctx.strokeStyle = 'rgba(6, 78, 59, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 16; x < 248; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, 116);
      ctx.stroke();
    }
    return finalizeTexture(c, maxAnisotropy, true);
  }

  if (mode === 'matrix') {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 256, 128);
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 16; col++) {
        const wave = Math.round(3.5 + Math.sin(col * 0.65) * 2.5);
        const lit = Math.abs(r - wave) <= 1 || (r === 7 && col % 2 === 0);
        ctx.fillStyle = lit ? '#F43F5E' : '#27121A';
        ctx.beginPath();
        ctx.arc(16 + col * 15, 16 + r * 14, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return finalizeTexture(c, maxAnisotropy, true);
  }

  if (mode === 'tft') {
    ctx.fillStyle = '#06101F';
    ctx.fillRect(0, 0, 256, 128);
    // Header bar
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(0, 0, 256, 22);
    ctx.fillStyle = '#020617';
    ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillText(title.toUpperCase().slice(0, 22), 8, 16);
    // Live waveform trace
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 10; x < 246; x += 4) {
      const y = 70 + Math.sin(x * 0.08) * 18 + Math.cos(x * 0.19) * 8;
      if (x === 10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillText(line1.slice(0, 24), 10, 114);
    return finalizeTexture(c, maxAnisotropy, true);
  }

  // SSD1306 dual-zone OLED (yellow header + cyan body)
  ctx.fillStyle = '#040914';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#FACC15';
  ctx.font = 'bold 16px ui-monospace, monospace';
  ctx.fillText(title.toUpperCase().slice(0, 18), 10, 24);
  ctx.fillStyle = '#22D3EE';
  ctx.fillRect(10, 34, 236, 2);
  ctx.font = 'bold 18px ui-monospace, monospace';
  ctx.fillText(line1.slice(0, 17), 10, 66);
  ctx.font = '14px ui-monospace, monospace';
  ctx.fillStyle = '#67E8F9';
  ctx.fillText(line2.slice(0, 22), 10, 92);
  // Mini bar graph
  for (let i = 0; i < 12; i++) {
    const h = 8 + Math.round(((i * 7) % 13) * 1.4);
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(12 + i * 19, 120 - h, 12, h);
  }
  return finalizeTexture(c, maxAnisotropy, true);
}

export function createSolarPanelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#0F2547';
  ctx.fillRect(0, 0, 256, 256);
  // Cells
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 4;
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#112E5B' : '#0E264D';
      ctx.fillRect(col * 64 + 4, r * 64 + 4, 56, 56);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
      ctx.lineWidth = 1;
      for (let f = 1; f < 6; f++) {
        ctx.beginPath();
        ctx.moveTo(col * 64 + 4, r * 64 + 4 + f * 9.3);
        ctx.lineTo(col * 64 + 60, r * 64 + 4 + f * 9.3);
        ctx.stroke();
      }
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.strokeRect(col * 64 + 4, r * 64 + 4, 56, 56);
    }
  }
  return finalizeTexture(c, maxAnisotropy, true);
}

export function createLabelTexture(
  kicker: string,
  title: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(320, 84);
  ctx.fillStyle = '#071120';
  ctx.fillRect(0, 0, 320, 84);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 316, 80);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 12, 84);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 17px ui-monospace, monospace';
  ctx.fillText(kicker.toUpperCase().slice(0, 20), 22, 30);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 21px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(title.slice(0, 22), 22, 62);
  return finalizeTexture(c, maxAnisotropy, true);
}

export function createProductScreenTexture(
  kind: 'oscilloscope' | 'game' | 'watch' | 'thermostat' | 'clock' | 'horizon' | 'thermal',
  title: string,
  subtitle: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 160);

  if (kind === 'oscilloscope') {
    ctx.fillStyle = '#04121C';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 256; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 160); ctx.stroke();
    }
    for (let y = 0; y <= 160; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x < 256; x += 3) {
      const y = 62 + Math.sin(x * 0.09) * 34;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x < 256; x += 3) {
      const y = 104 + (Math.sin(x * 0.09) > 0 ? -18 : 18);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText(`CH1 1.0V  CH2 3.3V  ${subtitle.slice(0, 10)}`, 8, 150);
    return finalizeTexture(c, maxAnisotropy, true);
  }

  if (kind === 'game') {
    ctx.fillStyle = '#0B1730';
    ctx.fillRect(0, 0, 256, 160);
    // Retro sky stripes
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 128, 256, 32);
    // Green pipes / snake blocks
    ctx.fillStyle = '#10B981';
    ctx.fillRect(110, 0, 26, 48);
    ctx.fillRect(110, 92, 26, 36);
    ctx.fillRect(190, 0, 26, 70);
    ctx.fillRect(190, 110, 26, 18);
    // Glowing player sprite
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(62, 74, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.fillText(title.toUpperCase().slice(0, 16), 10, 22);
    ctx.fillStyle = '#38BDF8';
    ctx.fillText('SCORE 1240', 10, 148);
    return finalizeTexture(c, maxAnisotropy, true);
  }

  if (kind === 'watch') {
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(66, 80, 42, -Math.PI * 0.7, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 30px ui-monospace, monospace';
    ctx.fillText('72', 46, 88);
    ctx.fillStyle = '#FB7185';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText('BPM', 52, 106);
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 28px ui-monospace, monospace';
    ctx.fillText('10:42', 128, 76);
    ctx.fillStyle = '#34D399';
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.fillText('98% SpO2', 130, 104);
    return finalizeTexture(c, maxAnisotropy, true);
  }

  if (kind === 'horizon') {
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(0, 0, 256, 80);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(0, 80, 256, 80);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 80); ctx.lineTo(256, 80); ctx.stroke();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(88, 80); ctx.lineTo(116, 80); ctx.lineTo(128, 92); ctx.lineTo(140, 80); ctx.lineTo(168, 80);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillText('ALT 124m  BAT 15.8V', 12, 22);
    return finalizeTexture(c, maxAnisotropy, true);
  }

  if (kind === 'thermal') {
    const grad = ctx.createRadialGradient(128, 80, 8, 128, 80, 120);
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.28, '#F97316');
    grad.addColorStop(0.6, '#BE185D');
    grad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(114, 66, 28, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.fillText('MAX 42.6°C', 10, 22);
    return finalizeTexture(c, maxAnisotropy, true);
  }

  // clock / thermostat
  ctx.fillStyle = '#07111F';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = kind === 'clock' ? '#22D3EE' : '#34D399';
  ctx.font = 'bold 54px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(kind === 'clock' ? '07:30' : '22.5°', 128, 92);
  ctx.font = 'bold 14px ui-monospace, monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(title.toUpperCase().slice(0, 22), 128, 134);
  return finalizeTexture(c, maxAnisotropy, true);
}

