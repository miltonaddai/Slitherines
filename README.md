# Snake Me — Snake Game

A single-player snake game built with **React + Vite + TypeScript**. The game runs entirely in the browser; there is no server.

> Multiplayer (Express + WebSocket backend) and bot snakes have been removed for now. The old backend is kept in `_archive/backend-multiplayer/` for reference.

See [CHANGELOG.md](./CHANGELOG.md) for a full history of features, fixes, and UI updates.

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- [Yarn](https://yarnpkg.com/) 1.x (`npm install -g yarn`)

## Run Locally

From the project root (`snake-multiplayer/`):

```bash
yarn install
yarn dev
```

Open http://localhost:5173, enter your snake name, pick a skin and click **Start Playing**.

## Production Build

```bash
yarn build      # outputs frontend/dist
yarn preview    # serve the build locally
```

Serve `frontend/dist` with any static file host.

## Controls

| Input               | Action               |
|---------------------|----------------------|
| Mouse               | Steer your snake     |
| Space / mouse click | Boost (costs length) |
| Esc                 | Pause / resume       |

## Project Structure

```
snake-multiplayer/
├── frontend/                 # React + Vite app (UI + canvas)
│   └── src/game/engine/      # Local game simulation (world, snake)
├── _archive/                 # Old multiplayer backend (not built or run)
└── package.json              # Yarn workspaces root
```
