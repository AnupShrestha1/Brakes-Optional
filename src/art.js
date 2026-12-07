// Procedural cartoon sprites. World view is an angled top-down: a point at ground (x,y)
// with height h is drawn at (x, y - h * TILT).
export const TILT = 0.85;
export const INK = '#3A2A1C';
const TAU = Math.PI * 2;

export function shadow(ctx, x, y, rx, ry, a = 0.22) {
  ctx.fillStyle = `rgba(40,30,20,${a})`;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
}
function blob(ctx, fill, lw = 2.5) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); }
function circ(ctx, x, y, r, fill, lw = 2.5) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); blob(ctx, fill, lw); }
function line(ctx, pts, w, col) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = w + 3; ctx.strokeStyle = INK; ctx.stroke();
  ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
}

// ---------------- scenery ----------------
export function drawDecor(ctx, d, t) {
  const { x, y } = d, s = d.size;
  switch (d.kind) {
    case 'pine': {
      shadow(ctx, x, y, 16 * s, 6 * s);
      ctx.fillStyle = '#6B4A2B'; ctx.fillRect(x - 3 * s, y - 12 * s, 6 * s, 12 * s);
      const g = ['#2E7D4F', '#37925B', '#43A766'];
      for (let i = 0; i < 3; i++) {
        const by = y - 8 * s - i * 15 * s, w = (22 - i * 5) * s;
        ctx.beginPath(); ctx.moveTo(x - w, by); ctx.lineTo(x, by - 26 * s); ctx.lineTo(x + w, by); ctx.closePath();
        blob(ctx, g[i]);
      }
      break;
    }
    case 'tree': {
      shadow(ctx, x, y, 20 * s, 7 * s);
      ctx.fillStyle = '#6B4A2B'; ctx.fillRect(x - 3.5 * s, y - 20 * s, 7 * s, 20 * s);
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x - 3.5 * s, y - 20 * s, 7 * s, 20 * s);
      const c = d.seed < 0.3 ? ['#E58AA8', '#F2A7BF'] : ['#4FA45A', '#69BC6A'];
      circ(ctx, x - 10 * s, y - 30 * s, 13 * s, c[0]);
      circ(ctx, x + 10 * s, y - 31 * s, 13 * s, c[0]);
      circ(ctx, x, y - 42 * s, 15 * s, c[1]);
      break;
    }
    case 'bush':
      shadow(ctx, x, y, 16 * s, 5 * s);
      circ(ctx, x - 8 * s, y - 6 * s, 9 * s, '#4C9A4E');
      circ(ctx, x + 8 * s, y - 6 * s, 9 * s, '#4C9A4E');
      circ(ctx, x, y - 12 * s, 10 * s, '#5DB35C');
      if (d.seed > 0.6) { circ(ctx, x - 4 * s, y - 14 * s, 2.2 * s, '#FFC93C', 1.5); circ(ctx, x + 6 * s, y - 9 * s, 2.2 * s, '#E2412E', 1.5); }
      break;
    case 'rock':
      shadow(ctx, x, y, 15 * s, 5 * s);
      ctx.beginPath(); ctx.moveTo(x - 14 * s, y); ctx.lineTo(x - 10 * s, y - 13 * s); ctx.lineTo(x + 2 * s, y - 18 * s); ctx.lineTo(x + 13 * s, y - 9 * s); ctx.lineTo(x + 14 * s, y); ctx.closePath();
      blob(ctx, '#A9A39A');
      ctx.beginPath(); ctx.moveTo(x - 6 * s, y - 13 * s); ctx.lineTo(x + 2 * s, y - 16 * s); ctx.lineTo(x + 6 * s, y - 10 * s); ctx.fillStyle = '#C8C2B8'; ctx.fill();
      break;
    case 'flags': {
      const w = 70 * s;
      shadow(ctx, x - w / 2, y, 5, 2); shadow(ctx, x + w / 2, y, 5, 2);
      line(ctx, [[x - w / 2, y], [x - w / 2, y - 48 * s]], 2.5, '#8B6A45');
      line(ctx, [[x + w / 2, y], [x + w / 2, y - 44 * s]], 2.5, '#8B6A45');
      const cols = ['#2F6FD6', '#FFFFFF', '#E2412E', '#3BA55C', '#FFC93C'];
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) { const u = i / 10; const px = x - w / 2 + w * u, py = y - 48 * s + 4 * s * u + Math.sin(u * Math.PI) * 10 * s; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const u = (i + 0.7) / 8.2, px = x - w / 2 + w * u, py = y - 48 * s + 4 * s * u + Math.sin(u * Math.PI) * 10 * s;
        const sway = Math.sin(t * 3 + i + d.seed * 9) * 2.5;
        ctx.beginPath(); ctx.moveTo(px - 4, py); ctx.lineTo(px + 4, py); ctx.lineTo(px + 4 + sway, py + 10 * s); ctx.lineTo(px - 4 + sway, py + 10 * s); ctx.closePath();
        ctx.fillStyle = cols[i % 5]; ctx.fill(); ctx.lineWidth = 1.2; ctx.stroke();
      }
      break;
    }
    case 'hut': {
      shadow(ctx, x, y + 2, 34 * s, 9 * s);
      const w = 30 * s, h = 26 * s;
      ctx.beginPath(); ctx.rect(x - w, y - h, w * 2, h); blob(ctx, d.seed < 0.5 ? '#E8DCC6' : '#D7C4A3');
      ctx.beginPath(); ctx.moveTo(x - w - 6 * s, y - h); ctx.lineTo(x - w + 8 * s, y - h - 18 * s); ctx.lineTo(x + w - 8 * s, y - h - 18 * s); ctx.lineTo(x + w + 6 * s, y - h); ctx.closePath();
      blob(ctx, d.seed < 0.5 ? '#7FA0B8' : '#B5532F');
      ctx.beginPath(); ctx.rect(x - 6 * s, y - 16 * s, 12 * s, 16 * s); blob(ctx, '#7A4E2A', 2);
      ctx.beginPath(); ctx.rect(x + 12 * s, y - 19 * s, 10 * s, 8 * s); blob(ctx, '#9ED7F0', 2);
      break;
    }
    case 'stupa': {
      shadow(ctx, x, y, 22 * s, 7 * s);
      ctx.beginPath(); ctx.rect(x - 20 * s, y - 10 * s, 40 * s, 10 * s); blob(ctx, '#F4EFE6');
      ctx.beginPath(); ctx.arc(x, y - 10 * s, 16 * s, Math.PI, 0); ctx.closePath(); blob(ctx, '#FFFFFF');
      ctx.beginPath(); ctx.rect(x - 6 * s, y - 32 * s, 12 * s, 7 * s); blob(ctx, '#F4EFE6', 2);
      ctx.beginPath(); ctx.moveTo(x - 5 * s, y - 32 * s); ctx.lineTo(x, y - 52 * s); ctx.lineTo(x + 5 * s, y - 32 * s); ctx.closePath(); blob(ctx, '#FFC93C', 2);
      break;
    }
  }
}

export function drawShop(ctx, x, y, t, active) {
  shadow(ctx, x, y + 2, 44, 11);
  ctx.beginPath(); ctx.rect(x - 38, y - 34, 76, 34); blob(ctx, '#FFF4DE');
  ctx.beginPath(); ctx.rect(x - 30, y - 24, 22, 24); blob(ctx, '#7A4E2A', 2);
  ctx.beginPath(); ctx.rect(x + 2, y - 26, 28, 14); blob(ctx, '#9ED7F0', 2);
  // striped awning
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(x - 42 + i * 14, y - 34); ctx.lineTo(x - 28 + i * 14, y - 34); ctx.lineTo(x - 30 + i * 14, y - 46); ctx.lineTo(x - 40 + i * 14, y - 46); ctx.closePath();
    ctx.fillStyle = i % 2 ? '#FFF4DE' : '#E2412E'; ctx.fill();
  }
  ctx.beginPath(); ctx.rect(x - 42, y - 46, 84, 12); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 34, y - 46); ctx.lineTo(x - 30, y - 62); ctx.lineTo(x + 30, y - 62); ctx.lineTo(x + 34, y - 46); ctx.closePath(); blob(ctx, '#FFC93C');
  // crates out front
  ctx.beginPath(); ctx.rect(x + 18, y - 9, 14, 11); blob(ctx, '#C98B4B', 2);
  ctx.beginPath(); ctx.rect(x + 34, y - 6, 10, 8); blob(ctx, '#C98B4B', 2);
}

export function drawHouse(ctx, h, t, cust, mood, doorOpen) {
  const { x, y } = h;
  shadow(ctx, x, y + 2, 46, 12);
  ctx.beginPath(); ctx.rect(x - 38, y - 40, 76, 40); blob(ctx, h.wall);
  ctx.beginPath(); ctx.moveTo(x - 46, y - 40); ctx.lineTo(x, y - 74); ctx.lineTo(x + 46, y - 40); ctx.closePath(); blob(ctx, h.roof);
  ctx.beginPath(); ctx.rect(x + 12, y - 30, 16, 14); blob(ctx, '#9ED7F0', 2);
  ctx.beginPath(); ctx.moveTo(x + 20, y - 30); ctx.lineTo(x + 20, y - 16); ctx.stroke();
  // door (opens to reveal the customer)
  ctx.beginPath(); ctx.rect(x - 22, y - 28, 20, 28); blob(ctx, '#3B2A1E', 2);
  if (doorOpen > 0 && cust) {
    ctx.save(); ctx.beginPath(); ctx.rect(x - 22, y - 28, 20, 28); ctx.clip();
    drawCustomer(ctx, x - 12, y - 14, 14, cust, mood, t, true);
    ctx.restore();
  }
  const dw = 20 * (1 - doorOpen);
  if (dw > 0.5) { ctx.beginPath(); ctx.rect(x - 22, y - 28, dw, 28); blob(ctx, '#B5532F', 2); circ(ctx, x - 22 + dw - 4, y - 14, 1.5, '#FFC93C', 1); }
  // mailbox flag post
  line(ctx, [[x + 44, y + 2], [x + 44, y - 18]], 2.5, '#8B6A45');
  ctx.beginPath(); ctx.rect(x + 38, y - 26, 13, 9); blob(ctx, '#2F6FD6', 2);
}

// yellow diamond road signs
export function drawSign(ctx, sg, kmh) {
  const { x, y } = sg;
  shadow(ctx, x, y, 6, 2.5);
  line(ctx, [[x, y], [x, y - 30]], 2.5, '#9A9A9A');
  ctx.save(); ctx.translate(x, y - 44);
  ctx.rotate(Math.PI / 4);
  ctx.beginPath(); ctx.rect(-12, -12, 24, 24); blob(ctx, '#FFC93C', 2.5);
  ctx.restore();
  ctx.fillStyle = INK; ctx.strokeStyle = INK;
  if (sg.kind === 'corner') {
    ctx.lineWidth = 2.5; ctx.beginPath();
    const d = sg.dir;
    ctx.moveTo(x - 4 * d, y - 36); ctx.lineTo(x - 4 * d, y - 46); ctx.quadraticCurveTo(x - 4 * d, y - 51, x + 4 * d, y - 51); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 4 * d, y - 55); ctx.lineTo(x + 8 * d, y - 51); ctx.lineTo(x + 4 * d, y - 47); ctx.fill();
    // speed plate
    ctx.beginPath(); ctx.rect(x - 13, y - 30, 26, 13); blob(ctx, '#FFFFFF', 2);
    ctx.fillStyle = INK; ctx.font = '900 10px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(kmh), x, y - 23);
  } else if (sg.kind === 'goat') {
    ctx.beginPath(); ctx.ellipse(x, y - 44, 6, 4, 0, 0, TAU); ctx.fill();
    ctx.fillRect(x - 5, y - 41, 1.6, 5); ctx.fillRect(x + 3.5, y - 41, 1.6, 5);
    ctx.beginPath(); ctx.arc(x + 7, y - 48, 2.6, 0, TAU); ctx.fill();
  } else if (sg.kind === 'rocks') {
    for (const [dx, dy, r] of [[-4, -40, 3.5], [4, -40, 3.5], [0, -46, 3.5]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, TAU); ctx.fill(); }
  }
}

// ---------------- road hazards ----------------
export function drawPothole(ctx, h) {
  ctx.fillStyle = 'rgba(60,45,35,.55)';
  ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, h.r * 0.72, 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(30,22,16,.6)';
  ctx.beginPath(); ctx.ellipse(h.x + 1, h.y + 1, h.r * 0.7, h.r * 0.48, 0.3, 0, TAU); ctx.fill();
}
export function drawBumpStrip(ctx, a, b) {
  ctx.lineCap = 'butt';
  ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.lineWidth = 8; ctx.strokeStyle = '#FFC93C'; ctx.stroke();
  ctx.setLineDash([9, 9]); ctx.strokeStyle = INK; ctx.stroke(); ctx.setLineDash([]);
}
export function drawMud(ctx, h) {
  const R = h.r;
  ctx.fillStyle = 'rgba(102,68,38,.85)';
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * TAU, rr = R * (0.8 + 0.25 * Math.sin(i * 2.3 + h.seed * 20));
    const px = h.x + Math.cos(a) * rr, py = h.y + Math.sin(a) * rr * 0.75;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(140,98,58,.8)';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(h.x + Math.cos(i * 1.7 + h.seed) * R * 0.45, h.y + Math.sin(i * 2.1) * R * 0.3, 7, 4, 0, 0, TAU); ctx.fill(); }
}
export function drawRubble(ctx, h, halfW) {
  const n = 7;
  shadow(ctx, h.x, h.y, halfW * 0.55, 12, 0.25);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) - 0.5;
    const px = h.x + Math.cos(h.a) * u * halfW * 0.9 + Math.sin(i * 3.1 + h.seed * 10) * 5;
    const py = h.y - Math.sin(h.a) * u * halfW * 0.9 + Math.cos(i * 2.3) * 4;
    const r = 9 + ((i * 7 + h.seed * 13) % 6);
    ctx.beginPath(); ctx.moveTo(px - r, py); ctx.lineTo(px - r * 0.6, py - r * 1.1); ctx.lineTo(px + r * 0.4, py - r * 1.3); ctx.lineTo(px + r, py - r * 0.4); ctx.lineTo(px + r * 0.8, py); ctx.closePath();
    blob(ctx, i % 2 ? '#9C8F80' : '#B4A897', 2);
  }
}
export function drawGoat(ctx, x, y, t, face, hitT = 0) {
  const bob = Math.abs(Math.sin(t * 9)) * 2;
  shadow(ctx, x, y, 13, 4);
  ctx.save(); ctx.translate(x, y - bob); if (face < 0) ctx.scale(-1, 1);
  if (hitT > 0) ctx.rotate(Math.sin(hitT * 30) * 0.4);
  for (const lx of [-8, -3, 4, 9]) line(ctx, [[lx, -4], [lx + Math.sin(t * 14 + lx) * 2, 2]], 1.6, '#EDE6DA');
  ctx.beginPath(); ctx.ellipse(0, -11, 13, 8, 0, 0, TAU); blob(ctx, '#F2ECE2', 2);
  ctx.beginPath(); ctx.ellipse(3, -13, 5, 3, 0, 0, TAU); ctx.fillStyle = '#A97C50'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(14, -19, 6, 5, 0.3, 0, TAU); blob(ctx, '#F2ECE2', 2);
  line(ctx, [[12, -23], [9, -29]], 1.4, '#7A6650'); line(ctx, [[16, -23], [16, -29]], 1.4, '#7A6650');
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(16, -20, 1.2, 0, TAU); ctx.fill();
  ctx.restore();
}
export function drawDog(ctx, d, t) {
  const x = d.x, y = d.y;
  if (d.state === 'sleep') {
    shadow(ctx, x, y, 14, 4);
    ctx.beginPath(); ctx.ellipse(x, y - 6, 14, 7, 0, 0, TAU); blob(ctx, '#C8874A', 2);
    ctx.beginPath(); ctx.ellipse(x + 10, y - 8, 6, 5, 0, 0, TAU); blob(ctx, '#C8874A', 2);
    ctx.fillStyle = INK; ctx.font = '900 11px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    const z = (t * 0.8) % 1;
    ctx.globalAlpha = 1 - z; ctx.fillText('z', x + 14 + z * 6, y - 18 - z * 14); ctx.globalAlpha = 1;
    return;
  }
  const run = d.state === 'chase';
  const bob = run ? Math.abs(Math.sin(t * 16)) * 3 : 0;
  shadow(ctx, x, y, 13, 4);
  ctx.save(); ctx.translate(x, y - bob); if ((d.face || 1) < 0) ctx.scale(-1, 1);
  for (const lx of [-8, -3, 5, 9]) line(ctx, [[lx, -4], [lx + (run ? Math.sin(t * 22 + lx) * 4 : 0), 3]], 2, '#C8874A');
  ctx.beginPath(); ctx.ellipse(0, -10, 12, 7, 0, 0, TAU); blob(ctx, '#C8874A', 2);
  ctx.beginPath(); ctx.ellipse(12, -16, 7, 6, 0, 0, TAU); blob(ctx, '#C8874A', 2);
  ctx.beginPath(); ctx.ellipse(10, -22, 3, 5, -0.4, 0, TAU); blob(ctx, '#8B5A2E', 1.5);
  line(ctx, [[-11, -12], [-17, -18 + Math.sin(t * 20) * 3]], 2, '#C8874A');
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(15, -17, 1.3, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(19, -15, 1.8, 0, TAU); ctx.fill();
  ctx.restore();
}
export function drawChicken(ctx, x, y, z, t, flap, face = 1) {
  shadow(ctx, x, y, 8, 3);
  ctx.save(); ctx.translate(x, y - z * TILT); if (face < 0) ctx.scale(-1, 1);
  const b = flap ? 0 : Math.abs(Math.sin(t * 14)) * 2;
  line(ctx, [[-2, -2], [-2, 2]], 1.4, '#F0A030'); line(ctx, [[3, -2], [3, 2]], 1.4, '#F0A030');
  ctx.beginPath(); ctx.ellipse(0, -9 - b, 9, 7, 0, 0, TAU); blob(ctx, '#FFFFFF', 2);
  const wa = flap ? Math.sin(t * 40) * 0.9 : 0.2;
  ctx.save(); ctx.translate(-2, -10 - b); ctx.rotate(-wa); ctx.beginPath(); ctx.ellipse(-5, 0, 6, 3.5, 0, 0, TAU); blob(ctx, '#F4F0E8', 1.6); ctx.restore();
  ctx.beginPath(); ctx.arc(7, -16 - b, 4.5, 0, TAU); blob(ctx, '#FFFFFF', 2);
  ctx.fillStyle = '#E2412E'; ctx.beginPath(); ctx.arc(7, -21.5 - b, 2.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(9.5, -20.5 - b, 2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#F0A030'; ctx.beginPath(); ctx.moveTo(11, -17 - b); ctx.lineTo(15, -15.5 - b); ctx.lineTo(11, -14 - b); ctx.fill();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(8.5, -17 - b, 1.1, 0, TAU); ctx.fill();
  ctx.restore();
}
export function drawMonkey(ctx, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.ellipse(0, 0, 8, 9, 0, 0, TAU); blob(ctx, '#8B5A2E', 2);
  line(ctx, [[6, 2], [14 + Math.sin(t * 8) * 3, -6]], 2, '#8B5A2E');
  ctx.beginPath(); ctx.arc(0, -12, 7, 0, TAU); blob(ctx, '#8B5A2E', 2);
  ctx.beginPath(); ctx.ellipse(0, -10.5, 5, 4, 0, 0, TAU); ctx.fillStyle = '#E6C29A'; ctx.fill();
  circ(ctx, -7, -14, 2.6, '#E6C29A', 1.5); circ(ctx, 7, -14, 2.6, '#E6C29A', 1.5);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-2, -12, 1.1, 0, TAU); ctx.arc(2, -12, 1.1, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---------------- cargo (drawn upright from a base point) ----------------
export function drawCargo(ctx, type, left, total, opts = {}) {
  const slide = opts.slide || 0;
  switch (type) {
    case 'eggs': {
      ctx.beginPath(); ctx.rect(-15, -12, 30, 12); blob(ctx, '#C98B4B', 2);
      ctx.strokeStyle = 'rgba(58,42,28,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-15, -6); ctx.lineTo(15, -6); ctx.stroke();
      for (let i = 0; i < Math.min(left, 12); i++) {
        const row = Math.floor(i / 6), col = i % 6;
        ctx.beginPath(); ctx.ellipse(-12.5 + col * 5, -14 - row * 4.5 + (row ? 0 : 0), 2.6, 3.4, 0, 0, TAU);
        ctx.fillStyle = '#FFF8EC'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.stroke();
      }
      break;
    }
    case 'chicken': {
      ctx.beginPath(); ctx.moveTo(-13, -10); ctx.lineTo(13, -10); ctx.lineTo(10, 0); ctx.lineTo(-10, 0); ctx.closePath(); blob(ctx, '#D8A657', 2);
      if (left > 0) { ctx.save(); ctx.translate(-2, -2); drawChicken(ctx, 0, 0, 0, opts.t || 0, (opts.wobble || 0) > 70, 1); ctx.restore(); }
      break;
    }
    case 'rice': {
      const k = 0.6 + 0.4 * (left / total);
      ctx.save(); ctx.scale(k, k);
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(-17, -14, -10, -24); ctx.lineTo(10, -24); ctx.quadraticCurveTo(17, -14, 14, 0); ctx.closePath();
      blob(ctx, '#E9D3A3', 2);
      ctx.beginPath(); ctx.moveTo(-10, -24); ctx.lineTo(-7, -29); ctx.lineTo(7, -29); ctx.lineTo(10, -24); blob(ctx, '#E9D3A3', 2);
      ctx.strokeStyle = '#B5532F'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(9, -12); ctx.stroke();
      ctx.restore();
      break;
    }
    case 'cake': {
      const tiers = [[16, 9, '#FFF1F4'], [12, 8, '#FFD6E2'], [8, 7, '#FFF1F4']];
      let yy = 0;
      for (let i = 0; i < Math.min(left, 3); i++) {
        const [w, h, c] = tiers[i];
        const off = i === left - 1 ? slide * 9 : 0;
        ctx.beginPath(); ctx.rect(-w + off, yy - h, w * 2, h); blob(ctx, c, 2);
        ctx.fillStyle = '#E2412E'; ctx.beginPath(); ctx.arc(off, yy - h - 1, 1.6, 0, TAU); ctx.fill();
        yy -= h;
      }
      break;
    }
  }
}

export function drawCargoIcon(ctx, type, size) {
  ctx.clearRect(0, 0, size, size);
  ctx.save(); ctx.translate(size / 2, size * 0.8); const k = size / 40; ctx.scale(k, k);
  drawCargo(ctx, type, CARGO_TOTAL[type], CARGO_TOTAL[type], { t: 0 });
  ctx.restore();
}
const CARGO_TOTAL = { eggs: 12, chicken: 1, rice: 10, cake: 3 };

// ---------------- helmets ----------------
function drawHelmet(ctx, hx, hy, r, kind, color = '#E2412E') {
  switch (kind) {
    case 'pot':
      ctx.beginPath(); ctx.rect(hx - r - 1, hy - r - 5, r * 2 + 2, 8); blob(ctx, '#A8B0B8', 2);
      line(ctx, [[hx + r + 1, hy - r - 2], [hx + r + 8, hy - r - 4]], 2, '#4A4A4A');
      break;
    case 'melon':
      ctx.beginPath(); ctx.arc(hx, hy - 2, r + 1.5, Math.PI, 0); ctx.closePath(); blob(ctx, '#3BA55C', 2);
      ctx.strokeStyle = '#2A7A3F'; ctx.lineWidth = 1.5;
      for (const dx of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(hx + dx, hy - 2); ctx.lineTo(hx + dx * 0.6, hy - r - 2); ctx.stroke(); }
      ctx.fillStyle = '#E2412E'; ctx.fillRect(hx - r - 1, hy - 3, r * 2 + 2, 2.4);
      break;
    case 'cone':
      ctx.beginPath(); ctx.moveTo(hx - r - 3, hy - 3); ctx.lineTo(hx, hy - r - 16); ctx.lineTo(hx + r + 3, hy - 3); ctx.closePath(); blob(ctx, '#F28C28', 2);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(hx - r * 0.55, hy - r - 4, r * 1.1, 3);
      break;
    default:
      ctx.beginPath(); ctx.arc(hx, hy - 1, r + 1.5, Math.PI * 1.02, -0.02); ctx.closePath(); blob(ctx, color, 2);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(hx - 3, hy - r + 1, 3, 1.6, -0.4, 0, TAU); ctx.fill();
  }
}

// ---------------- bike + rider ----------------
// b: {x,y,z,phi,lean,squash,pedal}; look: {bike, helmet, cargo:{type,left,total}, wobble, slide, t, monkey}
export function drawRiderBike(ctx, b, look) {
  const fx = Math.sin(b.phi), fy = Math.cos(b.phi), rx = Math.cos(b.phi), ry = -Math.sin(b.phi);
  const L = b.lean || 0, sq = 1 - (b.squash || 0);
  const P = (f, r, h) => [b.x + fx * f + rx * (r + h * L), b.y + fy * f + ry * (r + h * L) - (h * sq + (b.z || 0)) * TILT];
  const bk = look.bike;
  shadow(ctx, b.x, b.y, 14 + Math.abs(fy) * 3, 6 + Math.abs(fx) * 6, Math.max(0.08, 0.25 - (b.z || 0) * 0.002));

  const wheel = fc => () => {
    const pts = [];
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU; pts.push(P(fc + Math.cos(a) * 9, 0, 9 + Math.sin(a) * 9)); }
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.lineWidth = 4.5; ctx.strokeStyle = '#2A2420'; ctx.stroke();
    ctx.lineWidth = 1.2; ctx.strokeStyle = '#8C8C8C'; ctx.stroke();
    const hub = P(fc, 0, 9); circ(ctx, hub[0], hub[1], 1.8, '#CFCFCF', 1);
  };
  const frame = () => {
    const ra = P(-13, 0, 9), fa = P(13, 0, 9), seat = P(-4, 0, 22), bb = P(0, 0, 10), head = P(9, 0, 23), bar = P(11, 0, 27);
    line(ctx, [ra, seat, bb, ra], 2.6, bk.color);
    line(ctx, [seat, head, bb], 2.6, bk.color);
    line(ctx, [head, fa], 2.4, bk.color2 || bk.color);
    line(ctx, [head, bar], 2, '#555');
    line(ctx, [P(11, -8, 27), P(11, 8, 27)], 2, '#555');
    line(ctx, [P(-17, 0, 20), P(-6, 0, 20)], 2, '#6A6A6A'); // rack
    const sp = P(-5, 0, 23); ctx.beginPath(); ctx.ellipse(sp[0], sp[1], 4, 2.5, 0, 0, TAU); blob(ctx, '#2A2420', 1.5);
  };
  const cargo = () => {
    if (!look.cargo) return;
    const base = P(-12, 0, 21);
    const w = (look.wobble || 0) / 100;
    const sway = Math.sin(look.t * 13) * w * 0.32 + L * 0.5 + (look.jolt || 0);
    ctx.save(); ctx.translate(base[0], base[1]); ctx.rotate(sway);
    drawCargo(ctx, look.cargo.type, look.cargo.left, look.cargo.total, { slide: look.slide, t: look.t, wobble: look.wobble });
    if (look.monkey) drawMonkey(ctx, 0, -18, look.t);
    ctx.restore();
  };
  const rider = () => {
    const p = b.pedal || 0;
    const pel = P(-3, 0, 26), sh = P(4, 0, 40), hd = P(5, 0, 50);
    for (const sd of [-1, 1]) {
      const pa = p + (sd > 0 ? Math.PI : 0);
      const foot = P(Math.cos(pa) * 5, sd * 5, 10 + Math.sin(pa) * 5);
      const knee = P(4 + Math.sin(pa) * 2, sd * 6, 22 + Math.cos(pa) * 2);
      line(ctx, [P(-3, sd * 3, 26), knee, foot], 3.4, '#2F6FD6');
      circ(ctx, foot[0], foot[1], 2.2, '#2A2420', 1);
    }
    line(ctx, [pel, sh], 7, '#FFC93C');
    for (const sd of [-1, 1]) line(ctx, [P(3, sd * 4, 39), P(8, sd * 6, 31), P(11, sd * 7, 27)], 2.6, '#E0A878');
    const face = fy; // >0 means riding toward the viewer
    circ(ctx, hd[0], hd[1], 6.5, '#E0A878', 2);
    if (face > -0.2) {
      const ex = hd[0] + fx * 2.5, ey = hd[1] + 1 + face * 1.2;
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex - 2.2, ey, 1, 0, TAU); ctx.arc(ex + 2.2, ey, 1, 0, TAU); ctx.fill();
      ctx.lineWidth = 1.3; ctx.strokeStyle = INK; ctx.beginPath();
      if ((look.wobble || 0) > 70) ctx.ellipse(ex, ey + 3, 1.6, 1.8, 0, 0, TAU); else ctx.arc(ex, ey + 2, 1.8, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
    drawHelmet(ctx, hd[0], hd[1], 6.5, look.helmet);
  };
  const parts = [
    { d: -fy * 13, f: wheel(-13) }, { d: -fy * 12 + 0.1, f: cargo }, { d: 0, f: frame }, { d: 0.1, f: rider }, { d: fy * 13, f: wheel(13) },
  ];
  // the far wheel is drawn first; when riding toward the viewer the cargo hides behind the rider
  parts.sort((a, c) => a.d - c.d).forEach(p => p.f());
}

// ragdoll rider after a crash (points carry x,y,z)
export function drawRagdoll(ctx, rd, look) {
  const P = q => [q.x, q.y - q.z * TILT];
  const [pel, ch, hd, hl, hr, fl, fr] = rd.pts;
  shadow(ctx, pel.x, pel.y, 14, 5, 0.2);
  line(ctx, [P(pel), P(fl)], 3.4, '#2F6FD6');
  line(ctx, [P(pel), P(fr)], 3.4, '#2F6FD6');
  line(ctx, [P(pel), P(ch)], 7, '#FFC93C');
  line(ctx, [P(ch), P(hl)], 2.6, '#E0A878');
  line(ctx, [P(ch), P(hr)], 2.6, '#E0A878');
  const h = P(hd);
  circ(ctx, h[0], h[1], 6.5, '#E0A878', 2);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
  for (const dx of [-2.3, 2.3]) { ctx.beginPath(); ctx.moveTo(h[0] + dx - 1.2, h[1] - 1.2); ctx.lineTo(h[0] + dx + 1.2, h[1] + 1.2); ctx.moveTo(h[0] + dx + 1.2, h[1] - 1.2); ctx.lineTo(h[0] + dx - 1.2, h[1] + 1.2); ctx.stroke(); }
  drawHelmet(ctx, h[0], h[1], 6.5, look.helmet);
}

// the rider sitting up after a crash, dusting off, thumbs up
export function drawSitting(ctx, x, y, t, look) {
  shadow(ctx, x, y, 16, 5);
  line(ctx, [[x - 3, y - 4], [x + 10, y - 2], [x + 14, y + 2]], 3.4, '#2F6FD6');
  line(ctx, [[x + 3, y - 4], [x + 12, y + 1], [x + 17, y + 4]], 3.4, '#2F6FD6');
  line(ctx, [[x, y - 6], [x - 1, y - 20]], 7, '#FFC93C');
  line(ctx, [[x - 2, y - 18], [x - 9, y - 12]], 2.6, '#E0A878');
  const wave = Math.min(1, t * 2);
  const hx = x + 9, hy = y - 22 - 6 * wave;
  line(ctx, [[x + 1, y - 18], [x + 7, y - 17 - 3 * wave], [hx, hy]], 2.6, '#E0A878');
  circ(ctx, hx, hy, 2.8, '#E0A878', 1.5);
  line(ctx, [[hx, hy - 2], [hx, hy - 6]], 1.6, '#E0A878'); // thumb
  const hdx = x - 1, hdy = y - 28;
  circ(ctx, hdx, hdy, 6.5, '#E0A878', 2);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hdx - 2.2, hdy + 0.5, 1, 0, TAU); ctx.arc(hdx + 2.2, hdy + 0.5, 1, 0, TAU); ctx.fill();
  ctx.lineWidth = 1.3; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(hdx, hdy + 2.2, 2.2, 0.2, Math.PI - 0.2); ctx.stroke();
  drawHelmet(ctx, hdx, hdy, 6.5, look.helmet);
  // cartoon dizzy stars
  for (let i = 0; i < 3; i++) {
    const a = t * 4 + (i * TAU) / 3;
    starShape(ctx, hdx + Math.cos(a) * 11, hdy - 12 + Math.sin(a) * 3.5, 3.2, '#FFC93C');
  }
}
export function starShape(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = INK; ctx.stroke();
}

// tumbling bike after a crash, seen side-on and rotating
export function drawWreck(ctx, w, bk) {
  shadow(ctx, w.x, w.y, 16, 5, 0.18);
  ctx.save(); ctx.translate(w.x, w.y - w.z * TILT - 9); ctx.rotate(w.rot);
  for (const wx of [-13, 13]) { ctx.beginPath(); ctx.arc(wx, 0, 9, 0, TAU); ctx.lineWidth = 4.5; ctx.strokeStyle = '#2A2420'; ctx.stroke(); }
  line(ctx, [[-13, 0], [-4, -13], [0, -1], [-13, 0]], 2.6, bk.color);
  line(ctx, [[-4, -13], [9, -14], [0, -1]], 2.6, bk.color);
  line(ctx, [[9, -14], [13, 0]], 2.4, bk.color2 || bk.color);
  ctx.restore();
}

// ---------------- customers ----------------
// mood: 3 cheering, 2 pleased, 1 unsure, 0 long stare
export function drawCustomer(ctx, cx, cy, size, c, mood, t, small = false) {
  const k = size / 40;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  const lw = small ? 3 : 2.5;
  const bounce = mood === 3 ? Math.abs(Math.sin(t * 8)) * -3 : 0;
  ctx.translate(0, bounce);
  // shoulders
  ctx.beginPath(); ctx.moveTo(-30, 40); ctx.quadraticCurveTo(-28, 14, 0, 12); ctx.quadraticCurveTo(28, 14, 30, 40); ctx.closePath(); blob(ctx, c.shirt, lw);
  if (mood === 3) { // arms up
    line(ctx, [[-22, 22], [-32, 0], [-30, -14]], 6, c.skin);
    line(ctx, [[22, 22], [32, 0], [30, -14]], 6, c.skin);
  }
  // hair behind
  if (c.hairStyle === 'long') { ctx.beginPath(); ctx.ellipse(0, -2, 22, 26, 0, 0, TAU); blob(ctx, c.hair, lw); }
  if (c.hairStyle === 'pigtails') { circ(ctx, -21, -6, 7, c.hair, lw); circ(ctx, 21, -6, 7, c.hair, lw); }
  // head
  ctx.beginPath(); ctx.ellipse(0, -6, 18, 20, 0, 0, TAU); blob(ctx, c.skin, lw);
  // hair on top
  ctx.fillStyle = c.hair; ctx.strokeStyle = INK; ctx.lineWidth = lw;
  switch (c.hairStyle) {
    case 'bun': ctx.beginPath(); ctx.arc(0, -10, 18.5, Math.PI * 1.05, -0.05); ctx.closePath(); ctx.fill(); ctx.stroke(); circ(ctx, 0, -30, 7, c.hair, lw); break;
    case 'cap': ctx.beginPath(); ctx.arc(0, -10, 18.5, Math.PI, 0); ctx.closePath(); blob(ctx, '#2F6FD6', lw); ctx.beginPath(); ctx.rect(-2, -14, 26, 5); blob(ctx, '#2F6FD6', lw); break;
    case 'chef': ctx.beginPath(); ctx.rect(-15, -36, 30, 14); blob(ctx, '#FFFFFF', lw); circ(ctx, -8, -38, 8, '#FFFFFF', lw); circ(ctx, 8, -38, 8, '#FFFFFF', lw); circ(ctx, 0, -42, 9, '#FFFFFF', lw); break;
    case 'pigtails': case 'long': ctx.beginPath(); ctx.arc(0, -10, 18.5, Math.PI * 1.05, -0.05); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
    case 'bald': ctx.beginPath(); ctx.arc(-17, -6, 5, Math.PI * 0.5, Math.PI * 1.5); ctx.fill(); ctx.beginPath(); ctx.arc(17, -6, 5, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill(); break;
  }
  // face
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  const ey = -6;
  if (mood === 3) {
    for (const ex of [-7, 7]) { ctx.beginPath(); ctx.arc(ex, ey + 1, 3.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, 4, 7, 0.1, Math.PI - 0.1); ctx.closePath(); ctx.fillStyle = '#7A2A20'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(226,65,46,.35)'; ctx.beginPath(); ctx.arc(-12, 3, 3.5, 0, TAU); ctx.arc(12, 3, 3.5, 0, TAU); ctx.fill();
  } else if (mood === 2) {
    for (const ex of [-7, 7]) { ctx.beginPath(); ctx.arc(ex, ey, 2.2, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, 4, 5, 0.3, Math.PI - 0.3); ctx.stroke();
  } else if (mood === 1) {
    for (const ex of [-7, 7]) { ctx.beginPath(); ctx.arc(ex, ey, 2.2, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-10, ey - 7); ctx.lineTo(-4, ey - 6); ctx.moveTo(4, ey - 8); ctx.lineTo(10, ey - 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, 7); ctx.quadraticCurveTo(0, 5, 5, 8); ctx.stroke();
  } else { // the long stare: half-closed eyes, flat mouth
    for (const ex of [-7, 7]) { ctx.beginPath(); ctx.arc(ex, ey, 3.5, 0, Math.PI); ctx.closePath(); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex, ey + 1.5, 1.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(ex - 4, ey); ctx.lineTo(ex + 4, ey); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-6, 7); ctx.lineTo(6, 7); ctx.stroke();
  }
  if (c.glasses) {
    ctx.lineWidth = 1.8; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.arc(-7, ey, 5, 0, TAU); ctx.moveTo(12, ey); ctx.arc(7, ey, 5, 0, TAU); ctx.moveTo(-2, ey); ctx.lineTo(2, ey); ctx.stroke();
  }
  ctx.restore();
}

// shop previews
export function drawBikePreview(ctx, w, h, bike, helmet) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#E8F4E0'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#C9B79A'; ctx.fillRect(0, h * 0.72, w, h * 0.28);
  ctx.save(); ctx.translate(w / 2, h * 0.8); const k = h / 70; ctx.scale(k, k);
  drawRiderBike(ctx, { x: 0, y: 0, z: 0, phi: Math.PI / 2, lean: 0, pedal: 0.6 }, { bike, helmet, t: 0 });
  ctx.restore();
}
export function drawHelmetPreview(ctx, w, h, kind) {
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#E8F4E0'; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.translate(w / 2, h * 0.62); const k = h / 34; ctx.scale(k, k);
  circ(ctx, 0, 0, 6.5, '#E0A878', 2);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-2.2, 1, 1, 0, TAU); ctx.arc(2.2, 1, 1, 0, TAU); ctx.fill();
  drawHelmet(ctx, 0, 0, 6.5, kind);
  ctx.restore();
}
export function drawTrailPreview(ctx, w, h, kind, t = 0) {
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#837A82'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) {
    const x = w * 0.1 + i * w * 0.1, y = h * 0.5 + Math.sin(i * 0.9) * h * 0.18;
    if (kind === 'flowers') drawFlower(ctx, x, y, 5 + (i % 3), i);
    else starShape(ctx, x, y, 4 + (i % 3) * 1.5, ['#FFFFFF', '#FFC93C', '#9ED7F0'][i % 3]);
  }
}
export function drawFlower(ctx, x, y, r, i) {
  const col = ['#FFFFFF', '#FFC93C', '#F2A7BF', '#E2412E'][i % 4];
  ctx.fillStyle = col;
  for (let p = 0; p < 5; p++) { const a = (p / 5) * TAU + i; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#FFC93C'; ctx.beginPath(); ctx.arc(x, y, r * 0.35, 0, TAU); ctx.fill();
}
