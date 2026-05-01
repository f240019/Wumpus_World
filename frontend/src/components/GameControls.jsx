import { useEffect, useState } from 'react';

export default function GameControls({
  rows, setRows, cols, setCols,
  difficulty, setDifficulty,
  onNewGame, onMove, onShoot,
  onAutoPlay, onStepPlay, onStopAuto,
  speed, setSpeed,
  isPlaying, isLoading, gameOver, isAutoPlaying,
  hasArrow, percepts,
}) {
  const canMove = isPlaying && !isLoading && !gameOver && !isAutoPlaying;
  const [shootMode, setShootMode] = useState(false);

  useEffect(() => {
    function handleKey(e) {
      if (!canMove) return;
      const map = {
        ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right',
        w:'up', s:'down', a:'left', d:'right', W:'up', S:'down', A:'left', D:'right',
      };
      const dir = map[e.key];
      if (dir) {
        e.preventDefault();
        if (shootMode) { onShoot(dir); setShootMode(false); }
        else onMove(dir);
      }
      if (e.key === 'f' || e.key === 'F') { e.preventDefault(); setShootMode(!shootMode); }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [canMove, shootMode, onMove, onShoot]);

  const handleDirClick = (dir) => {
    if (shootMode) { onShoot(dir); setShootMode(false); }
    else onMove(dir);
  };

  return (
    <div className="glass-card">
      <div className="card-header">
        <div className="card-icon indigo">🎮</div>
        <span className="card-title">Game Controls</span>
      </div>
      <div className="controls-bar">
        <div className="control-group">
          <span className="control-label">Size</span>
          <input type="number" className="input-field" min="2" max="10" value={rows}
            onChange={e => setRows(Math.min(10, Math.max(2, parseInt(e.target.value) || 2)))} />
          <span style={{color:'#3a4558'}}>×</span>
          <input type="number" className="input-field" min="2" max="10" value={cols}
            onChange={e => setCols(Math.min(10, Math.max(2, parseInt(e.target.value) || 2)))} />
        </div>

        <div className="control-group">
          <span className="control-label">Mode</span>
          <div className="diff-pills">
            {['easy','medium','hard'].map(d => (
              <button key={d} className={`diff-pill ${difficulty === d ? 'active' : ''} ${d}`}
                onClick={() => setDifficulty(d)}>{d}</button>
            ))}
          </div>
        </div>

        <div className="controls-divider" />

        <button className="btn btn-primary" onClick={onNewGame} disabled={isLoading && !isAutoPlaying}>
          {isLoading && !isAutoPlaying ? <span className="spinner" /> : '🎲'} New Game
        </button>

        <div className="controls-divider" />

        <div className="control-group">
          <button className="btn btn-cyan" onClick={onStepPlay} disabled={!canMove}>⏯️ Step Play</button>
          {isAutoPlaying ? (
            <button className="btn btn-danger-ghost" onClick={onStopAuto}>⏹ Stop</button>
          ) : (
            <button className="btn btn-ghost" onClick={onAutoPlay} disabled={!canMove}>⏩ Instant</button>
          )}
        </div>

        <div className="control-group speed-group">
          <span className="control-label">Speed</span>
          <input type="range" className="speed-slider" min="50" max="2000" step="50"
            value={2050 - speed} onChange={e => setSpeed(2050 - parseInt(e.target.value))} />
          <span className="speed-val">{speed}ms</span>
        </div>

        <div className="controls-divider" />

        {/* D-Pad + Shoot */}
        <div className="dpad-wrapper">
          <div className="dpad">
            <button className="dpad-btn up" onClick={() => handleDirClick('up')} disabled={!canMove}>↑</button>
            <button className="dpad-btn left" onClick={() => handleDirClick('left')} disabled={!canMove}>←</button>
            <div className={`dpad-center ${shootMode ? 'shoot-mode' : ''}`}
              onClick={() => hasArrow && setShootMode(!shootMode)}>
              {shootMode ? '🏹' : '🤖'}
            </div>
            <button className="dpad-btn right" onClick={() => handleDirClick('right')} disabled={!canMove}>→</button>
            <button className="dpad-btn down" onClick={() => handleDirClick('down')} disabled={!canMove}>↓</button>
          </div>
        </div>

        <button className={`btn ${shootMode ? 'btn-active-shoot' : 'btn-ghost'}`}
          onClick={() => setShootMode(!shootMode)}
          disabled={!canMove || !hasArrow}>
          🏹 {hasArrow ? 'Shoot' : 'Used'}
        </button>
      </div>

      <div className="kbd-hint">
        <span className="kbd">↑↓←→</span> Move &nbsp;
        <span className="kbd">F</span> Shoot mode
      </div>

      {shootMode && (
        <div className="shoot-hint">🏹 SHOOT MODE — Press direction to fire arrow!</div>
      )}
    </div>
  );
}
