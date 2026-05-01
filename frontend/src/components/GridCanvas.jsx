import { useRef, useEffect } from 'react';

const CELL = 90;
const GAP = 4;
const PAD = 50;
const R = 12;

const ARROWS = { up: '↑', down: '↓', left: '←', right: '→' };

function getDir(from, to) {
  const dr = to[0] - from[0], dc = to[1] - from[1];
  if (dr === -1) return 'up'; if (dr === 1) return 'down';
  if (dc === -1) return 'left'; if (dc === 1) return 'right';
  return null;
}

export default function GridCanvas({ gridState }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!gridState || !ref.current) return;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const { rows, cols, grid, path } = gridState;

    const totalW = PAD + cols * (CELL + GAP) - GAP + PAD;
    const totalH = PAD + rows * (CELL + GAP) - GAP + PAD;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = totalW * dpr;
    canvas.height = totalH * dpr;
    canvas.style.width = `${totalW}px`;
    canvas.style.height = `${totalH}px`;
    ctx.scale(dpr, dpr);

    // Background - Deep Slate
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, totalW, totalH);

    // Labels
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#64748b';
    for (let c = 0; c < cols; c++) ctx.fillText(`C${c}`, PAD + c * (CELL + GAP) + CELL / 2, PAD / 2 - 4);
    for (let r = 0; r < rows; r++) ctx.fillText(`R${r}`, PAD / 2 - 4, PAD + r * (CELL + GAP) + CELL / 2);

    // Build path set for quick lookup
    const pathSet = new Set();
    if (path) path.forEach(p => pathSet.add(`${p[0]},${p[1]}`));

    // Draw path trail FIRST (behind cells)
    if (path && path.length > 1) {
      ctx.strokeStyle = 'rgba(129,140,248,0.5)';
      ctx.lineWidth = 5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      for (let i = 0; i < path.length; i++) {
        const x = PAD + path[i][1] * (CELL + GAP) + CELL / 2;
        const y = PAD + path[i][0] * (CELL + GAP) + CELL / 2;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw cells
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        const x = PAD + c * (CELL + GAP);
        const y = PAD + r * (CELL + GAP);
        const isOnPath = pathSet.has(`${r},${c}`);
        drawCell(ctx, x, y, cell, isOnPath, path);
      }
    }

    // Draw direction arrows on path
    if (path && path.length > 1) {
      for (let i = 0; i < path.length - 1; i++) {
        const dir = getDir(path[i], path[i + 1]);
        if (!dir) continue;
        const x = PAD + path[i][1] * (CELL + GAP) + CELL / 2;
        const y = PAD + path[i][0] * (CELL + GAP) + CELL / 2;
        // Small arrow indicator at edge of cell
        const arrow = ARROWS[dir];
        ctx.font = '800 20px "JetBrains Mono"';
        ctx.fillStyle = 'rgba(165,180,252,0.9)';
        const ox = dir === 'right' ? 34 : dir === 'left' ? -34 : 0;
        const oy = dir === 'down' ? 34 : dir === 'up' ? -34 : 0;
        if (!grid[path[i][0]][path[i][1]].is_agent) {
          ctx.fillText(arrow, x + ox, y + oy);
        }
      }
    }
  }, [gridState]);

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawCell(ctx, x, y, cell, isOnPath, path) {
    const { visited, is_agent, content, percepts } = cell;

    // Colors - Tuned for Slate theme
    const colors = {
      agent:   { fill: '#312e81', stroke: '#818cf8', glow: 'rgba(99,102,241,0.5)' },
      pit:     { fill: '#450a0a', stroke: '#ef4444' },
      wumpus:  { fill: '#451a03', stroke: '#f59e0b' },
      gold:    { fill: '#422006', stroke: '#eab308', glow: 'rgba(234,179,8,0.4)' },
      visited: { fill: '#064e3b', stroke: '#10b981' },
      onPath:  { fill: '#1e3a8a', stroke: '#6366f1' },
      unknown: { fill: '#1e293b', stroke: '#475569' },
    };

    let style;
    if (is_agent) style = colors.agent;
    else if (content === 'P') style = colors.pit;
    else if (content === 'W') style = colors.wumpus;
    else if (content === 'G') style = colors.gold;
    else if (visited && isOnPath) style = colors.onPath;
    else if (visited) style = colors.visited;
    else style = colors.unknown;

    // Glow
    if (style.glow) { ctx.shadowColor = style.glow; ctx.shadowBlur = 25; }

    // Cell body
    roundRect(ctx, x, y, CELL, CELL, R);
    ctx.fillStyle = style.fill;
    ctx.fill();
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = is_agent || content === 'G' ? 3 : 2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Top highlight
    const grad = ctx.createLinearGradient(x, y, x, y + 8);
    grad.addColorStop(0, 'rgba(255,255,255,0.15)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    roundRect(ctx, x + 2, y + 2, CELL - 4, 6, R - 2);
    ctx.fillStyle = grad;
    ctx.fill();

    const cx = x + CELL / 2, cy = y + CELL / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Content
    if (is_agent) {
      ctx.font = '48px serif';
      ctx.fillText('🤖', cx, cy - 4);
    } else if (content === 'P') {
      ctx.font = '42px serif';
      ctx.fillText('🕳️', cx, cy - 6);
      ctx.font = '800 14px "JetBrains Mono"';
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('PIT', cx, y + CELL - 16);
    } else if (content === 'W') {
      ctx.font = '42px serif';
      ctx.fillText('👹', cx, cy - 6);
      ctx.font = '800 14px "JetBrains Mono"';
      ctx.fillStyle = '#fcd34d';
      ctx.fillText('WUMPUS', cx, y + CELL - 16);
    } else if (content === 'G') {
      ctx.font = '42px serif';
      ctx.fillText('💰', cx, cy - 6);
      ctx.font = '800 14px "JetBrains Mono"';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('GOLD', cx, y + CELL - 16);
    } else if (content === 'unknown') {
      ctx.font = '600 32px "JetBrains Mono"';
      ctx.fillStyle = '#64748b';
      ctx.fillText('?', cx, cy);
    } else if (visited) {
      // Path step number
      if (isOnPath && path) {
        const idx = path.findIndex(p => p[0] === cell.row && p[1] === cell.col);
        if (idx >= 0) {
          ctx.font = '800 24px "JetBrains Mono"';
          ctx.fillStyle = '#a5b4fc';
          ctx.fillText(`${idx}`, cx, cy);
        }
      } else {
        ctx.font = '32px serif';
        ctx.fillStyle = '#34d399';
        ctx.fillText('✓', cx, cy);
      }
    }

    // Percept indicators
    if (percepts && (visited || is_agent)) {
      let px = x + 10;
      const py = y + CELL - 16;
      ctx.font = '800 16px "JetBrains Mono"';
      if (percepts.breeze) { ctx.fillStyle = '#67e8f9'; ctx.fillText('B', px, py); px += 20; }
      if (percepts.stench) { ctx.fillStyle = '#fcd34d'; ctx.fillText('S', px, py); px += 20; }
      if (percepts.glitter) { ctx.fillStyle = '#fde047'; ctx.fillText('G', px, py); }
    }
  }

  if (!gridState) return null;
  const totalW = PAD + gridState.cols * (CELL + GAP) - GAP + PAD;
  const totalH = PAD + gridState.rows * (CELL + GAP) - GAP + PAD;

  return (
    <div className="canvas-wrapper">
      <canvas ref={ref} className="grid-canvas" style={{ width: totalW, height: totalH }} />
    </div>
  );
}
