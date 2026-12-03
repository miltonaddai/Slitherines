import cors from 'cors';
import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { GameWorld } from './game/GameWorld.js';
import type { ClientMessage, ServerMessage } from './shared/types.js';

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001;

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', players: gameWorld.snakes.size });
});

const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const gameWorld = new GameWorld();

interface PlayerConnection {
  ws: WebSocket;
  snakeId: string | null;
}

const connections = new Map<WebSocket, PlayerConnection>();

function send(ws: WebSocket, message: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function broadcastState(state: ReturnType<GameWorld['getState']>): void {
  const message: ServerMessage = { type: 'state', state };
  const payload = JSON.stringify(message);

  for (const { ws } of connections.values()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

gameWorld.start(broadcastState);

wss.on('connection', (ws) => {
  const conn: PlayerConnection = { ws, snakeId: null };
  connections.set(ws, conn);

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString()) as ClientMessage;

      switch (msg.type) {
        case 'join': {
          if (!msg.name?.trim() || !msg.skinId) {
            send(ws, { type: 'error', reason: 'Name and skin are required' });
            return;
          }
          if (conn.snakeId) {
            send(ws, { type: 'error', reason: 'Already joined' });
            return;
          }
          const snake = gameWorld.addPlayer(msg.name.trim().slice(0, 20), msg.skinId);
          conn.snakeId = snake.id;
          send(ws, { type: 'welcome', playerId: snake.id });
          break;
        }

        case 'input': {
          if (!conn.snakeId || msg.angle === undefined) return;
          gameWorld.setPlayerInput(conn.snakeId, msg.angle, msg.boosting ?? false);
          break;
        }

        case 'boost': {
          if (!conn.snakeId) return;
          const snake = gameWorld.snakes.get(conn.snakeId);
          if (snake) snake.setBoosting(msg.boosting ?? false);
          break;
        }
      }
    } catch {
      send(ws, { type: 'error', reason: 'Invalid message' });
    }
  });

  ws.on('close', () => {
    const conn = connections.get(ws);
    if (conn?.snakeId) {
      const snake = gameWorld.snakes.get(conn.snakeId);
      if (snake) {
        snake.alive = false;
        gameWorld.removePlayer(conn.snakeId);
      }
    }
    connections.delete(ws);
  });
});

// Check for dead players and notify them
setInterval(() => {
  for (const { ws, snakeId } of connections.values()) {
    if (!snakeId) continue;
    const snake = gameWorld.snakes.get(snakeId);
    if (snake && !snake.alive) {
      const leaderboard = gameWorld.getLeaderboard();
      const rank = leaderboard.findIndex((e) => e.name === snake.name) + 1;
      send(ws, {
        type: 'died',
        reason: 'Your snake was eliminated!',
        rank: rank || leaderboard.length + 1,
        survivalMs: snake.survivalMs,
      });
      gameWorld.removePlayer(snakeId);
      const conn = connections.get(ws);
      if (conn) conn.snakeId = null;
    }
  }
}, 500);

server.listen(PORT, () => {
  console.log(`🐍 Snake multiplayer server running on http://localhost:${PORT}`);
  console.log(`   WebSocket: ws://localhost:${PORT}/ws`);
  console.log(`   Bot snakes: ${gameWorld.getBotCount()}`);
});
