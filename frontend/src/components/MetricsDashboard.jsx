export default function MetricsDashboard({ metrics }) {
  const {
    inferenceSteps = 0, totalInferenceSteps = 0, kbSize = 0,
    visitedCount = 0, totalCells = 0,
    status = 'idle', message = 'Start a new game.',
    score = 0, moveCount = 0,
    hasArrow = true, wumpusAlive = true,
  } = metrics;

  const statusLabels = {
    idle: '⏸️  Waiting to Start',
    playing: '🎮  Exploring...',
    won: '🏆  Gold Found!',
    dead: '💀  Game Over',
    stuck: '🔒  Agent Stuck',
  };

  return (
    <div className="sidebar">
      <div className={`status-bar ${status}`}>
        {statusLabels[status] || status}
      </div>

      {message && <div className="msg-bar">{message}</div>}

      {/* Agent Status */}
      <div className="glass-card">
        <div className="card-header">
          <div className="card-icon cyan">🎒</div>
          <span className="card-title">Agent Status</span>
        </div>
        <div className="inventory-row">
          <div className={`inv-item ${hasArrow ? 'active' : 'inactive'}`}>
            🏹 {hasArrow ? '1 Arrow' : 'Used'}
          </div>
          <div className={`inv-item ${wumpusAlive ? 'danger' : 'safe'}`}>
            👹 {wumpusAlive ? 'Alive' : 'Dead'}
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="glass-card">
        <div className="card-header">
          <div className="card-icon amber">📊</div>
          <span className="card-title">Metrics</span>
        </div>
        <div className="metric-grid">
          <div className="metric-card amber">
            <div className="metric-val amber">{score}</div>
            <div className="metric-label">Score</div>
          </div>
          <div className="metric-card purple">
            <div className="metric-val purple">{moveCount}</div>
            <div className="metric-label">Moves</div>
          </div>
          <div className="metric-card indigo">
            <div className="metric-val indigo">{totalInferenceSteps}</div>
            <div className="metric-label">Inferences</div>
          </div>
          <div className="metric-card cyan">
            <div className="metric-val cyan">{kbSize}</div>
            <div className="metric-label">KB Clauses</div>
          </div>
          <div className="metric-card green full">
            <div className="metric-val green">{visitedCount} / {totalCells}</div>
            <div className="metric-label">Cells Explored</div>
          </div>
        </div>
      </div>
    </div>
  );
}
