// The damage claim as a picture to save or send: the same pink form as the results screen, photo first.

const INK = '#1B2333', PEN = '#1F3FB5', RED = '#D6202C', S = 1080;
const POSTER = '"Bowlby One", Impact, sans-serif', FORM = 'Archivo, Arial, sans-serif', HAND = 'Kalam, cursive';

// r: what the results screen shows; photo: a canvas with the worst hit (or null); returns a canvas
export function claimCard(r, photo, where = '') {
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), text = (s, x, y, font, col = INK, align = 'left') => { g.font = font; g.fillStyle = col; g.textAlign = align; g.fillText(s, x, y); };
  // the largest size up to `size` at which s fits in w
  const fit = (s, w, size, font) => { while (size > 14) { g.font = font.replace('$', size); if (g.measureText(s).width <= w) break; size -= 2; } return font.replace('$', size); };
  const rule = (y, w = 4) => { g.fillStyle = INK; g.fillRect(100, y, S - 200, w); };
  g.fillStyle = '#F9BFCB'; g.fillRect(0, 0, S, S);
  // tractor-feed edges
  g.fillStyle = INK; for (const x of [36, S - 36]) for (let y = 36; y < S; y += 48) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(27,35,51,.4)'; g.fillRect(71, 0, 2, S); g.fillRect(S - 73, 0, 2, S);

  text('Damage claim', 100, 122, `62px ${POSTER}`); rule(150);
  text(r.cause, 100, 212, fit(r.cause, S - 200, 44, `700 $px ${HAND}`), PEN); rule(238);

  // the photo, clipped on at an angle
  if (photo) {
    g.save(); g.translate(S / 2, 505); g.rotate(-0.035);
    g.shadowColor = 'rgba(27,35,51,.4)'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.fillStyle = '#fff'; g.fillRect(-335, -232, 670, 486);
    g.shadowColor = 'transparent'; g.drawImage(photo, -315, -212, 630, 420);
    text('Exhibit A', 0, 243, `700 34px ${HAND}`, PEN, 'center');
    g.strokeStyle = '#7C8794'; g.lineWidth = 7; g.beginPath(); g.roundRect(-270, -272, 32, 96, 16); g.stroke();
    g.restore();
  }
  // the stamp
  g.save(); g.translate(842, photo ? 338 : 480); g.rotate(-0.12); g.font = `40px ${POSTER}`;
  const w = g.measureText(r.stamp).width + 56; g.fillStyle = 'rgba(249,191,203,.88)'; g.strokeStyle = RED; g.lineWidth = 7;
  g.beginPath(); g.roundRect(-w / 2, -40, w, 80, 10); g.fill(); g.stroke(); g.lineWidth = 2; g.beginPath(); g.roundRect(-w / 2 - 9, -49, w + 18, 98, 14); g.stroke();
  text(r.stamp, 0, 15, `40px ${POSTER}`, RED, 'center'); g.restore();

  rule(786); text('Total damage', 100, 840, `700 34px ${FORM}`);
  text(r.total.toLocaleString('en-US'), 100, 942, `104px ${POSTER}`, RED);
  const bones = r.parts.filter((p) => p.broken).length;
  const facts = [['Biggest hit', r.best.toLocaleString('en-US')], ['Limbs broken', `${bones} of 4`], ['Speed', `${r.kmh} km/h`]];
  facts.forEach(([k, v], i) => { const y = 838 + i * 50; text(k, 640, y, `600 30px ${FORM}`); text(v, S - 100, y, `800 30px ${FORM}`, INK, 'right'); });
  rule(976); text('Brakes Optional', 100, 1032, `36px ${POSTER}`); if (where) text(where, S - 100, 1030, `600 27px ${FORM}`, INK, 'right');
  return c;
}
