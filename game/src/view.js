// Everything the player sees: the camera, the painted island, the traveler and their rides, the
// lamps, the HUD (clock, lanterns, objective arrow, messages) and the small map.

import { COLORS, DELIVERIES, MAP_H, MAP_W, TILE } from './constants.js';
import { BOAT, BIKE, FOOT } from './travelers.js';
import { DEEP, FOREST, GRASS, ROCK, ROAD, SAND, SHALLOW } from './terrain.js';
import { WON, DUSK } from './quests.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TILE_COLORS = {
  [DEEP]: '#12384f',
  [SHALLOW]: '#1d5f7d',
  [SAND]: '#d9c48a',
  [GRASS]: '#4f7d3f',
  [FOREST]: '#2f4f2a',
  [ROCK]: '#6f6f73',
  [ROAD]: '#a08a62',
};

const MARK_STYLE = {
  harbor: { color: '#e8b04c', icon: 'anchor' },
  lighthouse: { color: '#f2e6c9', icon: 'light' },
  market: { color: '#d8604c', icon: 'tent' },
  ruins: { color: '#9a8c7a', icon: 'stone' },
  bridge: { color: '#b0a898', icon: 'bridge' },
  orchard: { color: '#c97a3c', icon: 'tree' },
};

function shade(hex, amount) {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

export function createView(canvas) {
  const ctx = canvas.getContext('2d');
  const cam = { x: 0, y: 0 };
  let width = 0;
  let height = 0;
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function centerOn(wx, wy) {
    const worldW = MAP_W * TILE;
    const worldH = MAP_H * TILE;
    cam.x = Math.max(0, Math.min(worldW - width, wx - width / 2));
    cam.y = Math.max(0, Math.min(worldH - height, wy - height / 2));
    if (worldW < width) cam.x = (worldW - width) / 2;
    if (worldH < height) cam.y = (worldH - height) / 2;
  }

  function drawTerrain(terrain) {
    const x0 = Math.max(0, Math.floor(cam.x / TILE));
    const y0 = Math.max(0, Math.floor(cam.y / TILE));
    const x1 = Math.min(MAP_W - 1, Math.ceil((cam.x + width) / TILE));
    const y1 = Math.min(MAP_H - 1, Math.ceil((cam.y + height) / TILE));
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const t = terrain.tiles[ty * MAP_W + tx];
        const px = tx * TILE - cam.x;
        const py = ty * TILE - cam.y;
        ctx.fillStyle = TILE_COLORS[t] ?? '#000';
        ctx.fillRect(px, py, TILE + 1, TILE + 1);
        if (t === SHALLOW || t === DEEP) {
          // a little wave line on water
          ctx.strokeStyle = 'rgba(255,255,255,0.06)';
          ctx.beginPath();
          ctx.moveTo(px + 4, py + 10 + ((tx * 7 + ty * 13) % 14));
          ctx.lineTo(px + 16, py + 8 + ((tx * 7 + ty * 13) % 14));
          ctx.stroke();
        } else if (t === FOREST) {
          ctx.fillStyle = '#233d20';
          ctx.beginPath();
          ctx.arc(px + 11, py + 12, 7, 0, Math.PI * 2);
          ctx.arc(px + 21, py + 21, 6, 0, Math.PI * 2);
          ctx.fill();
        } else if (t === ROAD) {
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(px, py, TILE, 2);
        } else if (t === SAND) {
          ctx.fillStyle = 'rgba(0,0,0,0.05)';
          ctx.fillRect(px + 3, py + 5, 3, 2);
        }
      }
    }
  }

  function drawMark(mark, lit, next) {
    const px = mark.x * TILE + TILE / 2 - cam.x;
    const py = mark.y * TILE + TILE / 2 - cam.y;
    if (px < -80 || py < -80 || px > width + 80 || py > height + 80) return;
    const style = MARK_STYLE[mark.id] ?? { color: '#ccc', icon: 'stone' };
    ctx.save();
    ctx.translate(px, py);
    // base shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (lit) {
      const glow = ctx.createRadialGradient(0, -6, 2, 0, -6, 46);
      glow.addColorStop(0, 'rgba(255,214,120,0.65)');
      glow.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -6, 46, 0, Math.PI * 2);
      ctx.fill();
    }
    if (mark.id === 'lighthouse') {
      ctx.fillStyle = lit ? '#f7f2e6' : '#8d8d8d';
      ctx.beginPath();
      ctx.moveTo(-9, 12);
      ctx.lineTo(-5, -20);
      ctx.lineTo(5, -20);
      ctx.lineTo(9, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = lit ? '#ffd45e' : '#5a5a5a';
      ctx.fillRect(-6, -28, 12, 9);
    } else if (mark.id === 'harbor') {
      ctx.strokeStyle = style.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.moveTo(0, -5);
      ctx.lineTo(0, 12);
      ctx.moveTo(-8, 4);
      ctx.lineTo(8, 4);
      ctx.stroke();
    } else if (mark.id === 'market') {
      ctx.fillStyle = style.color;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(0, -14);
      ctx.lineTo(14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f0e0c0';
      ctx.fillRect(-10, 0, 20, 12);
    } else if (mark.id === 'ruins') {
      ctx.fillStyle = style.color;
      ctx.fillRect(-12, -10, 6, 22);
      ctx.fillRect(2, -16, 6, 28);
      ctx.fillRect(-14, 10, 24, 4);
    } else if (mark.id === 'bridge') {
      ctx.strokeStyle = style.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 14, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#877f70';
      ctx.fillRect(-16, 0, 32, 5);
    } else if (mark.id === 'orchard') {
      ctx.fillStyle = '#3f6b32';
      ctx.beginPath();
      ctx.arc(-6, -4, 9, 0, Math.PI * 2);
      ctx.arc(6, -8, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = style.color;
      ctx.beginPath();
      ctx.arc(-3, 2, 3, 0, Math.PI * 2);
      ctx.arc(7, -3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (next) {
      const bob = Math.sin(performance.now() / 300) * 3;
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      ctx.moveTo(0, -38 + bob);
      ctx.lineTo(-7, -50 + bob);
      ctx.lineTo(7, -50 + bob);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = lit ? '#ffe9b0' : 'rgba(255,255,255,0.8)';
    ctx.fillText(mark.name, px, py + 34);
  }

  function drawVehicle(v) {
    const px = v.x - cam.x;
    const py = v.y - cam.y;
    ctx.save();
    ctx.translate(px, py);
    if (v.kind === BIKE) {
      ctx.strokeStyle = '#e0e0e0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-7, 5, 5, 0, Math.PI * 2);
      ctx.arc(7, 5, 5, 0, Math.PI * 2);
      ctx.moveTo(-7, 5);
      ctx.lineTo(0, -4);
      ctx.lineTo(7, 5);
      ctx.moveTo(0, -4);
      ctx.lineTo(-3, -8);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#c96a3f';
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(0, -7);
      ctx.lineTo(14, 0);
      ctx.lineTo(14, 6);
      ctx.lineTo(-12, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f0e6d0';
      ctx.fillRect(-4, -14, 2, 8);
    }
    ctx.restore();
  }

  function drawShells(pickups) {
    if (!pickups) return;
    const t = performance.now() / 400;
    for (const s of pickups.shells) {
      if (s.taken) continue;
      const px = s.x - cam.x;
      const py = s.y - cam.y;
      if (px < -20 || py < -20 || px > width + 20 || py > height + 20) continue;
      const bob = Math.sin(t + s.x * 0.05) * 1.5;
      ctx.fillStyle = '#f6e7d8';
      ctx.beginPath();
      ctx.arc(px, py + bob, 4, 0.2, Math.PI * 1.6);
      ctx.arc(px, py + bob, 2.2, Math.PI * 1.6, 0.2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(200,160,140,0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py + bob, 3, 0.2, Math.PI * 1.6);
      ctx.stroke();
    }
  }

  function drawTraveler(traveler, t) {
    const s = traveler.state;
    const px = s.x - cam.x;
    const py = s.y - cam.y;
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (s.mode === BOAT) {
      const bob = Math.sin(s.rideBobbing) * 2;
      ctx.fillStyle = '#7a5233';
      ctx.beginPath();
      ctx.moveTo(-16, 2 + bob);
      ctx.lineTo(16, 2 + bob);
      ctx.lineTo(10, 12 + bob);
      ctx.lineTo(-10, 12 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8d9b8';
      ctx.beginPath();
      ctx.arc(0, -6 + bob, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.mode === BIKE) {
      const spin = t * 10;
      ctx.strokeStyle = '#dfe6ea';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-8, 6, 5, spin, spin + Math.PI * 2);
      ctx.arc(8, 6, 5, spin, spin + Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e8b04c';
      ctx.beginPath();
      ctx.arc(0, -10, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const step = s.moving ? Math.sin(t * 12) * 3 : 0;
      ctx.fillStyle = '#2f5d8a';
      ctx.beginPath();
      ctx.arc(0, -12, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8b04c';
      ctx.fillRect(-4, -7, 8, 11);
      ctx.strokeStyle = '#e8b04c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.lineTo(-4 - step, 11);
      ctx.moveTo(4, 4);
      ctx.lineTo(4 + step, 11);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMinimap(terrain, traveler, marks, lit) {
    const size = 150;
    const x = width - size - 18;
    const y = 18;
    const scale = size / (MAP_W * TILE);
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#081018';
    ctx.fillRect(x, y, size, Math.round(MAP_H * TILE * scale));
    const steps = 3;
    for (let ty = 0; ty < MAP_H; ty += steps) {
      for (let tx = 0; tx < MAP_W; tx += steps) {
        const t = terrain.tiles[ty * MAP_W + tx];
        ctx.fillStyle = TILE_COLORS[t] ?? '#000';
        ctx.fillRect(x + tx * TILE * scale, y + ty * TILE * scale, TILE * scale * steps + 1, TILE * scale * steps + 1);
      }
    }
    for (const m of marks) {
      ctx.fillStyle = lit.has(m.id) ? '#ffe08a' : '#f0f0f0';
      ctx.beginPath();
      ctx.arc(x + m.x * TILE * scale, y + m.y * TILE * scale, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff6b4a';
    ctx.beginPath();
    ctx.arc(x + traveler.state.x * scale, y + traveler.state.y * scale, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPanel(x, y, w, h, alpha = 0.6) {
    ctx.fillStyle = `rgba(8, 16, 24, ${alpha})`;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(255, 224, 138, 0.35)';
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function drawHud(terrain, traveler, quests) {
    const s = traveler.state;
    drawPanel(18, 18, 300, 96);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f4e6c8';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`⏳ ${quests.clock()} left`, 32, 48);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#ffe08a';
    ctx.fillText(`🏮 ${quests.state.lit.size}/${quests.total} lanterns`, 32, 74);
    ctx.fillStyle = '#cfe3ea';
    ctx.fillText(`${s.mode === FOOT ? '🚶 walking' : s.mode === BIKE ? '🚲 riding' : '⛵ sailing'} · ${s.shells} shells`, 32, 98);

    const remaining = quests.remaining();
    const next = remaining[0];
    const mark = next ? terrain.markById.get(next) : null;
    if (mark) {
      drawPanel(18, 126, 300, 44);
      ctx.fillStyle = '#f4e6c8';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(`next: light the ${mark.name}`, 32, 153);
      // arrow toward the next landmark
      const ang = Math.atan2(mark.y * TILE - s.y, mark.x * TILE - s.x);
      const cx = width / 2;
      const cy = height / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      ctx.moveTo(120, 0);
      ctx.lineTo(96, -12);
      ctx.lineTo(96, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    for (const [i, m] of quests.state.messages.entries()) {
      if (m.age > 4) continue;
      ctx.globalAlpha = Math.max(0.15, 1 - m.age / 4);
      ctx.fillStyle = '#f4e6c8';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(m.text, 32, height - 90 - i * 22);
      ctx.globalAlpha = 1;
    }

    drawMinimap(terrain, traveler, terrain.marks, quests.state.lit);

    ctx.fillStyle = 'rgba(244,230,200,0.65)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('WASD move · E ride / light / take oil · M map · P pause', 20, height - 22);
  }

  function drawTitle(terrain) {
    ctx.fillStyle = 'rgba(6, 12, 18, 0.55)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe08a';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('Lantern Coast', width / 2, height / 2 - 40);
    ctx.fillStyle = '#f4e6c8';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Light every landmark before dusk. Walk, ride, sail.', width / 2, height / 2 + 2);
    ctx.fillText('Press Space to begin', width / 2, height / 2 + 44);
    void terrain;
  }

  function drawOver(quests) {
    ctx.fillStyle = 'rgba(6, 12, 18, 0.7)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    const won = quests.state.status === WON;
    ctx.fillStyle = won ? '#ffe08a' : '#f0a35e';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText(won ? 'The coast is lit!' : 'Dusk fell', width / 2, height / 2 - 30);
    ctx.fillStyle = '#f4e6c8';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(won ? 'Every lantern burns. The islands are safe for the night.' : 'Some lanterns never lit. Try another route.', width / 2, height / 2 + 10);
    ctx.fillText('Press Space to play again', width / 2, height / 2 + 48);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(6, 12, 18, 0.55)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4e6c8';
    ctx.font = 'bold 36px Georgia, serif';
    ctx.fillText('Paused', width / 2, height / 2);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press P or Space to continue', width / 2, height / 2 + 34);
  }

  function drawFullMap(terrain, traveler, lit) {
    ctx.fillStyle = 'rgba(4, 8, 12, 0.9)';
    ctx.fillRect(0, 0, width, height);
    const scale = Math.min((width - 120) / (MAP_W * TILE), (height - 160) / (MAP_H * TILE));
    const ox = (width - MAP_W * TILE * scale) / 2;
    const oy = (height - MAP_H * TILE * scale) / 2;
    for (let ty = 0; ty < MAP_H; ty++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        const t = terrain.tiles[ty * MAP_W + tx];
        ctx.fillStyle = TILE_COLORS[t] ?? '#000';
        ctx.fillRect(ox + tx * TILE * scale, oy + ty * TILE * scale, TILE * scale + 1, TILE * scale + 1);
      }
    }
    ctx.textAlign = 'center';
    ctx.font = '13px system-ui, sans-serif';
    for (const m of terrain.marks) {
      ctx.fillStyle = lit.has(m.id) ? '#ffe08a' : '#ffffff';
      ctx.beginPath();
      ctx.arc(ox + m.x * TILE * scale, oy + m.y * TILE * scale, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f4e6c8';
      ctx.fillText(m.name, ox + m.x * TILE * scale, oy + m.y * TILE * scale - 9);
    }
    ctx.fillStyle = '#ff6b4a';
    ctx.beginPath();
    ctx.arc(ox + traveler.state.x * scale, oy + traveler.state.y * scale, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4e6c8';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('M closes the map', width / 2, height - 30);
  }

  /** One frame: world first, then overlays. */
  function draw({ terrain, traveler, quests, pickups, screen, showMap, time }) {
    centerOn(traveler.state.x, traveler.state.y);
    ctx.clearRect(0, 0, width, height);
    drawTerrain(terrain);
    for (const v of traveler.vehicles) if (!v.taken) drawVehicle(v);
    drawShells(pickups);
    const next = quests.remaining()[0];
    for (const m of terrain.marks) drawMark(m, quests.state.lit.has(m.id), m.id === next);
    drawTraveler(traveler, time);
    // dusk creeps in as the clock runs down
    const dusk = Math.min(1, Math.max(0, 1 - quests.state.time / 90));
    if (dusk > 0) {
      ctx.fillStyle = `rgba(28, 16, 40, ${dusk * 0.45})`;
      ctx.fillRect(0, 0, width, height);
    }
    if (screen === SCREEN_TITLE) drawTitle(terrain);
    else if (screen !== SCREEN_OVER) drawHud(terrain, traveler, quests);
    if (screen === SCREEN_PAUSED && showMap) drawFullMap(terrain, traveler, quests.state.lit);
    else if (screen === SCREEN_PAUSED) drawPaused();
    if (quests.state.status !== 0 && screen !== SCREEN_TITLE) {
      if (quests.state.status === WON || quests.state.status === DUSK) drawOver(quests);
    }
  }

  return { draw, resize, cam };
}
