export default function InferenceLog({ logs }) {
  if (!logs || logs.length === 0) return null;

  const iconMap = {
    observe: '👁️', classify: '🧠', decide: '💡',
    grab: '💰', climb: '🪜', shoot: '🏹',
  };

  return (
    <div className="glass-card">
      <div className="card-header">
        <div className="card-icon purple">🧠</div>
        <span className="card-title">Inference Log — KB Reasoning</span>
      </div>
      <div className="inference-log">
        {logs.map((entry, i) => (
          <div key={i} className={`inference-entry ${entry.action}`}>
            <span className="inference-icon">{iconMap[entry.action] || '📝'}</span>
            <div className="inference-content">
              <span className="inference-action">{entry.action.toUpperCase()}</span>
              <span className="inference-detail">{entry.details}</span>
              {entry.safe && (
                <span className="inference-extra">
                  Safe: [{entry.safe.map(c => `(${c})`).join(', ') || 'none'}] |
                  Unknown: [{entry.unknown?.map(c => `(${c})`).join(', ') || 'none'}] |
                  Dangerous: [{entry.dangerous?.map(c => `(${c})`).join(', ') || 'none'}]
                </span>
              )}
              {entry.inference_steps > 0 && (
                <span className="inference-steps-badge">{entry.inference_steps} resolution steps</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
