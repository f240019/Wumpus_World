export default function GameOverlay({ status, score, moves, moveLog, onNewGame, onDismiss }) {
  if (status !== 'won' && status !== 'dead' && status !== 'stuck') return null;

  const config = {
    won:   { icon: '🏆', title: 'VICTORY', sub: 'You found the gold!', accent: '#22c55e', bg1: '#052e16', bg2: '#064e3b' },
    dead:  { icon: '💀', title: 'DEFEATED', sub: 'The cave claims another soul...', accent: '#ef4444', bg1: '#1c0606', bg2: '#3b0f0f' },
    stuck: { icon: '🔒', title: 'STUCK', sub: 'No safe moves remaining.', accent: '#f59e0b', bg1: '#1a1000', bg2: '#3b2a08' },
  };
  const c = config[status];

  return (
    <div className="overlay-backdrop" onClick={onDismiss}>
      <div className={`overlay-card ${status === 'won' ? 'won' : ''}`} onClick={e => e.stopPropagation()}
        style={{ borderColor: c.accent + '30', background: `linear-gradient(170deg, ${c.bg1}, ${c.bg2})` }}>

        {/* Animated particles */}
        <div className="particles">
          {status === 'won' && Array.from({length: 60}).map((_, i) => (
            <span key={i} className="particle confetti" style={{
              left: `${Math.random()*100}%`,
              animationDelay: `${Math.random()*3}s`,
              animationDuration: `${2+Math.random()*3}s`,
              color: ['#22c55e','#3b82f6','#eab308','#a855f7','#06b6d4'][i%5],
              fontSize: `${8+Math.random()*10}px`,
            }}>{'●◆★▲♦'[i%5]}</span>
          ))}
          {status === 'dead' && Array.from({length: 15}).map((_, i) => (
            <span key={i} className="particle smoke" style={{
              left: `${10+Math.random()*80}%`,
              animationDelay: `${Math.random()*2}s`,
              opacity: 0.3,
            }}>💨</span>
          ))}
        </div>

        {/* Result badge */}
        <div className="overlay-badge" style={{ background: c.accent + '20', borderColor: c.accent + '40' }}>
          <span className="overlay-badge-icon">{c.icon}</span>
        </div>

        <h2 className="overlay-title" style={{ color: c.accent }}>{c.title}</h2>
        <p className="overlay-subtitle">{c.sub}</p>

        {/* Stats row */}
        <div className="overlay-stats">
          <div className="overlay-stat">
            <span className="overlay-stat-val" style={{ color: c.accent }}>{score >= 0 ? '+' : ''}{score}</span>
            <span className="overlay-stat-label">Score</span>
          </div>
          <div className="overlay-divider" style={{ background: c.accent + '20' }}/>
          <div className="overlay-stat">
            <span className="overlay-stat-val" style={{ color: c.accent }}>{moves}</span>
            <span className="overlay-stat-label">Moves</span>
          </div>
        </div>

        {/* Move history */}
        {moveLog && moveLog.length > 0 && (
          <div className="overlay-history">
            <div className="overlay-history-title">📋 Move History</div>
            <div className="overlay-history-list">
              {moveLog.slice(-12).map((log, i) => (
                <div key={i} className={`overlay-log ${log.type}`}>
                  <span className="overlay-log-num">#{i+1}</span>
                  <span className="overlay-log-text">{log.text}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <button className="overlay-play-btn" onClick={onNewGame}
          style={{ background: `linear-gradient(135deg, ${c.accent}, ${c.accent}cc)` }}>
          🎲 Play Again
        </button>
      </div>
    </div>
  );
}
