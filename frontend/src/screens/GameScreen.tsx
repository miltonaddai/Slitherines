import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'react-feather';
import { GameRenderer } from '../game/renderer';
import { useLocalGame } from '../hooks/useLocalGame';
import type { GameState, PlayerProfile } from '../types/game';

interface GameScreenProps {
  profile: PlayerProfile;
  onDeath: (score: number, survivalMs: number) => void;
  onQuit: () => void;
}

function formatTime(ms: number): string {
  const sec = Math.floor(ms / 1000);
  const min = Math.floor(sec / 60);
  const s = sec % 60;
  return `${min}:${s.toString().padStart(2, '0')}`;
}

export function GameScreen({ profile, onDeath, onQuit }: GameScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<GameRenderer | null>(null);
  const frozenStateRef = useRef<GameState | null>(null);
  const gameStateRef = useRef<GameState | null>(null);
  const pausedRef = useRef(false);

  const [paused, setPaused] = useState(false);
  const [deathOverlay, setDeathOverlay] = useState<{
    score: number;
    survivalMs: number;
    reason: string;
  } | null>(null);

  pausedRef.current = paused;

  const handleDied = useCallback(
    (score: number, survivalMs: number, reason: string) => {
      setPaused(false);
      setDeathOverlay({ score, survivalMs, reason });
    },
    []
  );

  const { playerId, gameState, setAngle, setBoosting } = useLocalGame({
    name: profile.name,
    skinId: profile.skinId,
    onDied: handleDied,
    paused,
  });

  gameStateRef.current = gameState;

  const togglePause = useCallback(() => {
    if (deathOverlay) return;
    setPaused((isPaused) => {
      if (!isPaused && gameStateRef.current) {
        frozenStateRef.current = gameStateRef.current;
        setBoosting(false);
      }
      return !isPaused;
    });
  }, [deathOverlay, setBoosting]);

  const resume = () => setPaused(false);

  // Canvas setup & render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      rendererRef.current?.resize(canvas.width, canvas.height);
    };

    resize();
    window.addEventListener('resize', resize);

    if (!rendererRef.current) {
      rendererRef.current = new GameRenderer(canvas);
    }

    let animId: number;
    const loop = () => {
      const state = pausedRef.current ? frozenStateRef.current : gameStateRef.current;
      if (state && rendererRef.current) {
        rendererRef.current.render(state, playerId);
      }
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animId);
    };
  }, [playerId]);

  // Mouse steering
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (pausedRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas || !gameStateRef.current || !playerId) return;

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const angle = Math.atan2(e.clientY - centerY, e.clientX - centerX);
      setAngle(angle);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [playerId, setAngle]);

  // Boost controls
  useEffect(() => {
    const startBoost = () => {
      if (!pausedRef.current) setBoosting(true);
    };
    const stopBoost = () => setBoosting(false);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (e.code === 'Space' && !pausedRef.current) {
        e.preventDefault();
        startBoost();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') stopBoost();
    });
    window.addEventListener('mousedown', startBoost);
    window.addEventListener('mouseup', stopBoost);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', stopBoost);
      window.removeEventListener('mousedown', startBoost);
      window.removeEventListener('mouseup', stopBoost);
    };
  }, [setBoosting, togglePause]);

  const handlePlayAgain = () => {
    setDeathOverlay(null);
    onDeath(deathOverlay?.score ?? 0, deathOverlay?.survivalMs ?? 0);
  };

  const showPauseControl = playerId && !deathOverlay;

  return (
    <div className={`game-screen ${paused ? 'game-screen--paused' : ''}`}>
      <div className="gradient-bg" aria-hidden />
      <canvas ref={canvasRef} className="game-canvas" />

      {paused && !deathOverlay && (
        <div className="game-overlay pause-overlay">
          <div className="pause-card">
            <h2>PAUSED</h2>
            <p className="pause-hint">
              Press Esc or tap the button to resume.
            </p>
            <div className="pause-actions">
              <button className="btn-primary" onClick={resume} type="button">
                Resume
              </button>
              <button className="btn-secondary" onClick={onQuit} type="button">
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {deathOverlay && (
        <div className="game-overlay death-overlay">
          <div className="death-card">
            <h2>ELIMINATED</h2>
            <p className="death-reason">{deathOverlay.reason}</p>
            <div className="death-stats">
              <div className="stat">
                <span className="stat-label">Survived</span>
                <span className="stat-value">{formatTime(deathOverlay.survivalMs)}</span>
              </div>
              <div className="stat">
                <span className="stat-label">Score</span>
                <span className="stat-value">{deathOverlay.score}</span>
              </div>
            </div>
            <div className="death-actions">
              <button className="btn-primary" onClick={handlePlayAgain}>
                Play Again
              </button>
              <button className="btn-secondary" onClick={onQuit}>
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {showPauseControl && (
        <button
          className="btn-pause btn-outset"
          onClick={togglePause}
          type="button"
          aria-label={paused ? 'Resume game' : 'Pause game'}
        >
          {paused ? (
            <Play size={20} strokeWidth={2.5} aria-hidden />
          ) : (
            <Pause size={20} strokeWidth={2.5} aria-hidden />
          )}
        </button>
      )}
    </div>
  );
}
