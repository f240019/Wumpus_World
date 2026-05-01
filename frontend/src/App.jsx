import { useState, useCallback, useRef, useEffect } from 'react';
import axios from 'axios';
import GridCanvas from './components/GridCanvas';
import MetricsDashboard from './components/MetricsDashboard';
import GameControls from './components/GameControls';
import GameOverlay from './components/GameOverlay';
import InferenceLog from './components/InferenceLog';
import SFX from './components/SoundEngine';

const API = 'https://moeezabdul.pythonanywhere.com';

export default function App() {
  const [rows, setRows] = useState(4);
  const [cols, setCols] = useState(4);
  const [difficulty, setDifficulty] = useState('medium');
  const [gridState, setGridState] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const [speed, setSpeed] = useState(500);
  const [moveLog, setMoveLog] = useState([]);
  const [inferenceLog, setInferenceLog] = useState([]);
  const autoRef = useRef(null);
  const audioInitRef = useRef(false);

  useEffect(() => {
    const initAudio = () => {
      if (!audioInitRef.current) {
        audioInitRef.current = true;
        // Start ambient sound, which unlocks the AudioContext
        SFX.startAmbient();
      }
      document.removeEventListener('click', initAudio);
      document.removeEventListener('keydown', initAudio);
    };

    document.addEventListener('click', initAudio);
    document.addEventListener('keydown', initAudio);

    return () => {
      document.removeEventListener('click', initAudio);
      document.removeEventListener('keydown', initAudio);
    };
  }, []);

  const [metrics, setMetrics] = useState({
    inferenceSteps: 0, totalInferenceSteps: 0, kbSize: 0,
    visitedCount: 0, totalCells: 0, percepts: null,
    status: 'idle', message: 'Configure and start a new game!',
    score: 0, moveCount: 0, hasArrow: true, wumpusAlive: true,
  });

  const updateMetrics = (d, extra = {}) => {
    setMetrics(prev => ({
      ...prev,
      inferenceSteps: d.inference_steps ?? 0,
      totalInferenceSteps: d.total_inference_steps ?? prev.totalInferenceSteps,
      kbSize: d.kb_size ?? prev.kbSize,
      visitedCount: d.grid_state?.visited_count ?? prev.visitedCount,
      totalCells: d.grid_state?.total_cells ?? prev.totalCells,
      percepts: d.percepts ?? prev.percepts,
      status: d.status ?? prev.status,
      message: d.message ?? prev.message,
      score: d.score ?? d.grid_state?.score ?? prev.score,
      moveCount: d.move_count ?? d.grid_state?.move_count ?? prev.moveCount,
      hasArrow: d.has_arrow ?? d.grid_state?.has_arrow ?? prev.hasArrow,
      wumpusAlive: d.grid_state?.wumpus_alive ?? prev.wumpusAlive,
      ...extra,
    }));
  };

  const playSounds = (d) => {
    const p = d.percepts;
    if (d.status === 'dead') SFX.deathLoop();
    else if (d.status === 'won') SFX.victoryLoop();
    else {
      if (p?.bump || d.success === false) SFX.bump();
      else SFX.move();
      if (p?.breeze) setTimeout(() => SFX.breeze(), 150);
      if (p?.stench) setTimeout(() => SFX.stench(), 200);
      if (p?.glitter) setTimeout(() => SFX.gold(), 150);
      if (p?.scream) setTimeout(() => SFX.scream(), 100);
    }
  };

  const addLog = (text, type) => setMoveLog(prev => [...prev, { text, type }]);

  const handleNewGame = useCallback(async () => {
    stopAuto();
    SFX.stopLoops();
    SFX.startAmbient();
    setIsLoading(true);
    setMoveLog([]);
    setInferenceLog([]);
    setShowOverlay(false);
    try {
      const res = await axios.post(`${API}/new_game`, { rows, cols, difficulty });
      setGridState(res.data.grid_state);
      setIsPlaying(true);
      setGameOver(false);
      updateMetrics(res.data, { score: 0, moveCount: 0, hasArrow: true });
      if (res.data.inference_log) setInferenceLog(res.data.inference_log);
    } catch (err) {
      setMetrics(prev => ({ ...prev, status: 'idle', message: `❌ ${err.response?.data?.error || 'Backend not running?'}` }));
    } finally { setIsLoading(false); }
  }, [rows, cols, difficulty]);

  const processResult = (d, label) => {
    setGridState(d.grid_state);
    updateMetrics(d);
    playSounds(d);
    if (d.inference_log) setInferenceLog(prev => [...prev, ...d.inference_log].slice(-20));
    const type = d.status === 'dead' ? 'danger' : d.status === 'won' ? 'safe' : 'info';
    addLog(`${label}: ${d.message}`, type);
    if (d.status === 'won' || d.status === 'dead') {
      setGameOver(true);
      setTimeout(() => setShowOverlay(true), 800);
    }
  };

  const handleMove = useCallback(async (dir) => {
    if (!isPlaying || isLoading || gameOver || isAutoPlaying) return;
    setIsLoading(true);
    try {
      const res = await axios.post(`${API}/move`, { direction: dir });
      processResult(res.data, `MOVE ${dir.toUpperCase()}`);
    } catch (err) {
      setMetrics(prev => ({ ...prev, message: `❌ Move failed` }));
    } finally { setIsLoading(false); }
  }, [isPlaying, isLoading, gameOver, isAutoPlaying]);

  const handleShoot = useCallback(async (dir) => {
    if (!isPlaying || isLoading || gameOver || isAutoPlaying) return;
    setIsLoading(true);
    try {
      const res = await axios.post(`${API}/shoot`, { direction: dir });
      SFX.shoot();
      if (res.data.killed) setTimeout(() => SFX.scream(), 300);
      processResult(res.data, `SHOOT ${dir.toUpperCase()}`);
    } catch (err) {
      setMetrics(prev => ({ ...prev, message: `❌ Shoot failed` }));
    } finally { setIsLoading(false); }
  }, [isPlaying, isLoading, gameOver, isAutoPlaying]);

  const handleAutoPlay = useCallback(async () => {
    if (!isPlaying || isLoading || gameOver) return;
    setIsLoading(true);
    try {
      const res = await axios.post(`${API}/auto_play`);
      const d = res.data;
      setGridState(d.grid_state);
      setGameOver(true);
      if (d.inference_log) setInferenceLog(prev => [...prev, ...d.inference_log].slice(-20));
      const newLogs = d.moves.map(m => ({
        text: `${(m.action||'MOVE').toUpperCase()} ${m.direction?m.direction.toUpperCase():''}: ${m.message}`,
        type: m.status === 'dead' ? 'danger' : m.status === 'won' ? 'safe' : 'info',
      }));
      setMoveLog(prev => [...prev, ...newLogs]);
      const icon = d.result === 'won' ? '🏆' : d.result === 'dead' ? '💀' : '🔒';
      updateMetrics({ ...d, status: d.result,
        message: `${icon} ${d.result.toUpperCase()} — ${d.total_moves} moves`,
        score: d.grid_state?.score, move_count: d.grid_state?.move_count,
      });
      if (d.result === 'won') SFX.victoryLoop(); else if (d.result === 'dead') SFX.deathLoop();
      setTimeout(() => setShowOverlay(true), 600);
    } catch (err) {
      setMetrics(prev => ({ ...prev, message: `❌ Auto play failed` }));
    } finally { setIsLoading(false); }
  }, [isPlaying, isLoading, gameOver]);

  const stepOnce = useCallback(async () => {
    try {
      const res = await axios.post(`${API}/step`);
      const d = res.data;
      if (d.done) {
        setIsAutoPlaying(false);
        setGameOver(true);
        setGridState(d.grid_state);
        if (d.inference_log) setInferenceLog(prev => [...prev, ...d.inference_log].slice(-20));
        updateMetrics({ ...d, status: d.result, message: `Done: ${d.result}` });
        if (d.result === 'won') SFX.victoryLoop(); else if (d.result === 'dead') SFX.deathLoop();
        setTimeout(() => setShowOverlay(true), 600);
        return false;
      }
      setGridState(d.grid_state);
      updateMetrics(d);
      playSounds(d);
      if (d.inference_log) setInferenceLog(prev => [...prev, ...d.inference_log].slice(-20));
      const act = d.message?.includes('Shot') ? 'SHOOT' : 'MOVE';
      addLog(`${act}: ${d.message}`, d.status === 'dead' ? 'danger' : d.status === 'won' ? 'safe' : 'info');
      if (d.status === 'won' || d.status === 'dead') {
        setIsAutoPlaying(false);
        setGameOver(true);
        setTimeout(() => setShowOverlay(true), 600);
        return false;
      }
      return true;
    } catch { setIsAutoPlaying(false); return false; }
  }, []);

  const handleStepPlay = useCallback(() => {
    if (!isPlaying || gameOver) return;
    setIsAutoPlaying(true);
    const loop = async () => {
      const cont = await stepOnce();
      if (cont) autoRef.current = setTimeout(loop, speed);
    };
    loop();
  }, [isPlaying, gameOver, speed, stepOnce]);

  const stopAuto = () => {
    setIsAutoPlaying(false);
    if (autoRef.current) { clearTimeout(autoRef.current); autoRef.current = null; }
  };

  return (
    <div className="app-wrapper">
      <div className="app-container">
        <header className="app-header">
        <h1 className="app-title">Wumpus World AI</h1>
        <p className="app-subtitle">
          Propositional Logic Agent —
          <span className="tag">Resolution Refutation</span>
          <span className="tag">{difficulty}</span>
        </p>
      </header>

      <GameControls
        rows={rows} setRows={setRows} cols={cols} setCols={setCols}
        difficulty={difficulty} setDifficulty={setDifficulty}
        onNewGame={handleNewGame} onMove={handleMove} onShoot={handleShoot}
        onAutoPlay={handleAutoPlay} onStepPlay={handleStepPlay} onStopAuto={stopAuto}
        speed={speed} setSpeed={setSpeed}
        isPlaying={isPlaying} isLoading={isLoading}
        gameOver={gameOver} isAutoPlaying={isAutoPlaying}
        hasArrow={metrics.hasArrow} percepts={metrics.percepts}
      />

      <div className="game-layout-3col">
        {/* Left Column: Percepts, History, Inference */}
        <div className="side-panel left-panel">
          {/* Percepts */}
          <div className="glass-card">
            <div className="card-header">
              <div className="card-icon cyan">👁️</div>
              <span className="card-title">Percepts</span>
            </div>
            <div className="percept-row">
              {metrics.percepts ? (
                <>
                  <span className={`percept-chip breeze ${metrics.percepts.breeze ? 'on' : 'off'}`}>
                    💨 {metrics.percepts.breeze ? 'Breeze!' : 'Clear'}
                  </span>
                  <span className={`percept-chip stench ${metrics.percepts.stench ? 'on' : 'off'}`}>
                    🦨 {metrics.percepts.stench ? 'Stench!' : 'Clear'}
                  </span>
                  <span className={`percept-chip glitter ${metrics.percepts.glitter ? 'on' : 'off'}`}>
                    ✨ {metrics.percepts.glitter ? 'GOLD!' : 'None'}
                  </span>
                  {metrics.percepts.scream && <span className="percept-chip stench on">😱 Scream!</span>}
                </>
              ) : (
                <span className="percept-chip off">Start a game</span>
              )}
            </div>
          </div>

          {/* Percepts end */}

          {moveLog.length > 0 && (
            <div className="glass-card">
              <div className="card-header">
                <div className="card-icon green">📋</div>
                <span className="card-title">Move History ({moveLog.length})</span>
              </div>
              <div className="move-log">
                {moveLog.map((log, i) => (
                  <div key={i} className={`log-entry ${log.type}`}>#{i+1} — {log.text}</div>
                ))}
              </div>
            </div>
          )}

          <InferenceLog logs={inferenceLog} />
        </div>

        {/* Center Column: Game Grid */}
        <div className="center-panel">
          {gridState ? (
            <GridCanvas gridState={gridState} />
          ) : (
            <div className="empty-state">
              <div className="icon">🗺️</div>
              <p className="text">Set size & difficulty, then click <strong>New Game</strong></p>
            </div>
          )}
        </div>

        {/* Right Column: Metrics, Legend & Status */}
        <div className="side-panel right-panel">
          <MetricsDashboard metrics={metrics} />
          {/* Legend */}
          <div className="glass-card">
            <div className="card-header">
              <div className="card-icon purple">🗺️</div>
              <span className="card-title">Legend</span>
            </div>
            <div className="legend-row">
              <div className="legend-item"><div className="legend-dot" style={{background:'#312e81',borderColor:'#818cf8'}}></div> 🤖 Agent</div>
              <div className="legend-item"><div className="legend-dot" style={{background:'#1e3a8a',borderColor:'#6366f1'}}></div> Path</div>
              <div className="legend-item"><div className="legend-dot" style={{background:'#064e3b',borderColor:'#10b981'}}></div> Visited</div>
              <div className="legend-item"><div className="legend-dot" style={{background:'#450a0a',borderColor:'#ef4444'}}></div> 🕳️ Pit</div>
              <div className="legend-item"><div className="legend-dot" style={{background:'#451a03',borderColor:'#f59e0b'}}></div> 👹 Wumpus</div>
              <div className="legend-item"><div className="legend-dot" style={{background:'#422006',borderColor:'#eab308'}}></div> 💰 Gold</div>
            </div>
          </div>
        </div>
      </div>

      {showOverlay && (
        <GameOverlay
          status={metrics.status} score={metrics.score} moves={metrics.moveCount}
          moveLog={moveLog}
          onNewGame={() => { setShowOverlay(false); handleNewGame(); }}
          onDismiss={() => { setShowOverlay(false); SFX.stopLoops(); }}
        />
        )}
      </div>
    </div>
  );
}
