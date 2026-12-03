import { useCallback, useEffect, useRef, useState } from 'react';
import { GameWorld } from '../game/engine/GameWorld';
import type { GameState } from '../types/game';

interface UseLocalGameOptions {
  name: string;
  skinId: string;
  onDied?: (score: number, survivalMs: number, reason: string) => void;
  paused?: boolean;
}

/** Runs the game simulation locally in the browser (single player, no server). */
export function useLocalGame({ name, skinId, onDied, paused = false }: UseLocalGameOptions) {
  const worldRef = useRef<GameWorld | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const angleRef = useRef(0);
  const boostingRef = useRef(false);
  const onDiedRef = useRef(onDied);
  onDiedRef.current = onDied;

  const setAngle = useCallback((angle: number) => {
    angleRef.current = angle;
  }, []);

  const setBoosting = useCallback((boosting: boolean) => {
    boostingRef.current = boosting;
  }, []);

  useEffect(() => {
    const world = new GameWorld();
    worldRef.current = world;
    const player = world.addPlayer(name.trim().slice(0, 20), skinId);
    angleRef.current = player.angle;
    let playerAlive = true;

    world.start((state) => {
      setGameState(state);
      if (!playerAlive) return;

      if (!player.alive) {
        playerAlive = false;
        const survivalMs = player.survivalMs;
        world.removePlayer(player.id);
        setPlayerId(null);
        onDiedRef.current?.(player.score, survivalMs, 'Your snake was eliminated!');
        return;
      }

      // Apply latest input for the next tick
      world.setPlayerInput(player.id, angleRef.current, boostingRef.current);
    });

    setPlayerId(player.id);
    setGameState(world.getState());

    return () => {
      world.stop();
      worldRef.current = null;
    };
  }, [name, skinId]);

  useEffect(() => {
    const world = worldRef.current;
    if (!world) return;
    if (paused) world.pause();
    else world.resume();
  }, [paused]);

  return { playerId, gameState, setAngle, setBoosting };
}
