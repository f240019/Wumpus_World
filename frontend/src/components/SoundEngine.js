// Web Audio API synthesized sounds — no external files needed
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let ctx = null;

function getCtx() {
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

let activeLoops = [];
let isLoopingState = false;
let ambientInterval = null;

function stopAllLoops() {
  isLoopingState = false;
  activeLoops.forEach(s => {
    try { s.stop(); } catch(e){}
  });
  activeLoops = [];
  if (ambientInterval) {
    clearInterval(ambientInterval);
    ambientInterval = null;
  }
}

function playTone(freq, duration, type = 'sine', vol = 0.5, typeVol = 'exp') {
  try {
    const c = getCtx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(vol, c.currentTime + 0.05);
    
    if (typeVol === 'exp') {
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    } else {
      g.gain.linearRampToValueAtTime(0, c.currentTime + duration);
    }

    o.connect(g).connect(c.destination);
    o.start(); o.stop(c.currentTime + duration);
  } catch(e) {}
}

function playNoise(duration, vol = 0.3) {
  try {
    const c = getCtx();
    const buf = c.createBuffer(1, c.sampleRate * duration, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1);
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    const filt = c.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 1000;
    src.connect(filt).connect(g).connect(c.destination);
    src.start(); src.stop(c.currentTime + duration);
  } catch(e) {}
}

function playContinuousTone(freq, type = 'sine', vol = 0.1) {
  try {
    const c = getCtx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(vol, c.currentTime + 1.0); // slow fade in
    
    o.connect(g).connect(c.destination);
    o.start();
    
    const loopObj = {
      stop: () => {
        try {
          g.gain.linearRampToValueAtTime(0, c.currentTime + 0.5);
          o.stop(c.currentTime + 0.6);
        } catch(e) {}
      }
    };
    activeLoops.push(loopObj);
    return loopObj;
  } catch(e) { return { stop: () => {} }; }
}

const SFX = {
  stopLoops() {
    stopAllLoops();
  },
  
  // Ambient background sound while playing the game
  startAmbient() {
    stopAllLoops();
    isLoopingState = true;
    // Play a continuous very low spooky hum
    playContinuousTone(55, 'sine', 0.08); // Low A
    playContinuousTone(65, 'triangle', 0.04);
    
    // Add random drops of water/echoes every few seconds
    ambientInterval = setInterval(() => {
      if (!isLoopingState) return;
      if (Math.random() > 0.6) {
        playTone(300 + Math.random() * 400, 0.4, 'sine', 0.05, 'exp');
        setTimeout(() => playTone(300 + Math.random() * 400, 0.6, 'sine', 0.02, 'exp'), 300); // echo
      }
    }, 3000);
  },

  // Loud horror death loop
  deathLoop() {
    stopAllLoops();
    isLoopingState = true;
    
    // Initial impact
    playTone(440, 1.5, 'sawtooth', 0.7);
    playTone(466.16, 1.5, 'square', 0.7);
    setTimeout(() => playTone(50, 2.0, 'square', 0.8), 200);
    setTimeout(() => playNoise(1.5, 0.6), 200);

    // Continuous dreadful drone
    playContinuousTone(40, 'sawtooth', 0.5);
    playContinuousTone(43, 'square', 0.4);
    
    // Periodic heartbeat / alarm
    ambientInterval = setInterval(() => {
      if (!isLoopingState) return;
      playTone(60, 0.4, 'square', 0.6, 'linear');
      setTimeout(() => playTone(60, 0.6, 'square', 0.5, 'exp'), 400);
    }, 1500);
  },

  // Loud happiness victory loop
  victoryLoop() {
    stopAllLoops();
    isLoopingState = true;
    
    // Initial triumphant arpeggio
    const vol = 0.6;
    playTone(523.25, 0.2, 'sine', vol); 
    setTimeout(() => playTone(659.25, 0.2, 'sine', vol), 150); 
    setTimeout(() => playTone(783.99, 0.2, 'sine', vol), 300); 
    setTimeout(() => playTone(1046.50, 0.2, 'sine', vol), 450); 
    setTimeout(() => playTone(1318.51, 1.0, 'sine', vol + 0.2), 600);
    setTimeout(() => playTone(523.25, 1.0, 'triangle', vol), 600);
    
    // Continuous happy major chord hum
    playContinuousTone(261.63, 'sine', 0.2); // C4
    playContinuousTone(329.63, 'sine', 0.15); // E4
    playContinuousTone(392.00, 'sine', 0.15); // G4
    
    // Periodic happy chimes
    ambientInterval = setInterval(() => {
      if (!isLoopingState) return;
      playTone(1046.50 + (Math.random() * 500), 0.3, 'sine', 0.2, 'exp');
      setTimeout(() => playTone(1318.51 + (Math.random() * 500), 0.4, 'sine', 0.15, 'exp'), 200);
    }, 2000);
  },

  // Individual Actions
  move() { 
    playTone(400, 0.05, 'sine', 0.2, 'linear'); 
    playTone(600, 0.1, 'triangle', 0.1, 'exp'); 
  },
  breeze() { 
    playNoise(1.2, 0.15); 
    playTone(300, 1.0, 'sine', 0.1, 'linear'); 
  },
  stench() { 
    playTone(60, 1.5, 'sawtooth', 0.2); 
    playTone(65, 1.4, 'square', 0.15); 
  },
  gold() {
    playTone(1046.50, 0.2, 'sine', 0.3);
    setTimeout(() => playTone(1318.51, 0.2, 'sine', 0.3), 100);
    setTimeout(() => playTone(1567.98, 0.4, 'sine', 0.4), 200);
    setTimeout(() => playTone(2093.00, 0.6, 'sine', 0.5), 350);
  },
  shoot() { 
    playNoise(0.5, 0.4); 
    playTone(200, 0.2, 'square', 0.3); 
  },
  scream() {
    playTone(800, 0.2, 'sawtooth', 0.4);
    setTimeout(() => playTone(600, 0.3, 'sawtooth', 0.5), 100);
    setTimeout(() => playTone(400, 0.5, 'sawtooth', 0.6), 250);
  },
  bump() { 
    playTone(150, 0.2, 'square', 0.3); 
    playNoise(0.2, 0.2);
  },
};

export default SFX;
