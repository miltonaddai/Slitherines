# Changelog

All notable changes to **Snake Me** (snake-multiplayer) are documented here.

## [Unreleased]

### Removed

- **Multiplayer** — the Express + WebSocket backend is no longer part of the workspace (moved to `_archive/backend-multiplayer/`). The game simulation now runs locally in the browser (`frontend/src/game/engine/`, `useLocalGame` hook).
- **Bot snakes** — `BotController` and all bot spawning/respawn logic removed; the arena has a single snake (the player).
- **Snake-vs-snake collisions and spawn invincibility** — no longer applicable with one snake.

### Changed

- **Pause** now freezes the simulation; paused time doesn't count toward survival time or the shrink timer.
- **Death screen** shows score instead of rank.

### Added

- **Monorepo project** — Yarn workspaces with `frontend` (React + Vite + TypeScript) and `backend` (Express + WebSocket + TypeScript).
- **Three-screen flow**
  - Welcome — enter snake name (`SNAKE ME` branding)
  - Skin select — carousel with 8 premade skins
  - Game — HTML5 canvas multiplayer arena
- **Real-time multiplayer** via WebSockets; shared game state broadcast at 20 ticks/sec.
- **Game mechanics (server-authoritative)**
  - Eat food to grow; shrink 5% per minute without eating
  - Block rivals by cutting in front of them (head hits body)
  - Killed snakes scatter food proportional to size
  - Boost (Space / click) — faster movement, costs length
  - World bounds collision
- **8 skins** — Neon Viper, Cyber Serpent, Plasma Fang, Solar Coil, Void Striker, Inferno Scale, Arctic Ghost, Toxic Slither (solid / striped / dotted patterns).
- **Animated skin previews** on the select screen (`AnimatedSkinPreview` canvas).
- **Welcome screen snake animation** (`SnakeAnimation` component).
- **Pause (client-side)** — bottom-right pause button (Feather icons), Esc to toggle, overlay with Resume / Main Menu. View and input freeze locally; arena keeps simulating for other players.
- **Shared snake face helper** — `snakeFace.ts` (eyes, dot nose) used in preview, welcome animation, and game canvas.
- **Shared skin helpers** — `skinUtils.ts` (`segmentFill`, `segmentRadius`, `headScale`, `headRadii`) keeps preview and gameplay visuals aligned.
- **react-feather** icons for navigation and UI buttons.
- **Google Font** — ADLaM Display across UI and canvas labels.
- **README** — local setup, controls, env vars, troubleshooting.
- **Bot snakes** — 20–40 AI-controlled snakes per server (`BotController.ts`); 50% aggressive hunters that chase smaller snakes (including the player).
- **Variable bot sizes** — bots spawn small, medium, large, or huge (8–116 segments).
- **Minimap** — bottom-left corner shows full arena, snake positions, player highlight, and current viewport.
- **Spawn invincibility** — 2.5s grace period after any snake spawns; no instant collision deaths.

### Changed

- **UI design** (per mockups) — cyan gradient background, inset glassmorphism panels, outset black action buttons, skin carousel with arrow navigation.
- **Welcome START PLAYING button** — inset glass when disabled; outset black + white text when a name is entered.
- **Back / carousel / start buttons** — black outset style with white Feather icons.
- **Game canvas aesthetic** — darker glassmorphic play area over the cyan gradient; frosted arena surface with soft rim highlight; vignette outside world bounds.
- **Game screen backdrop** — matches welcome/skin screens (`gradient-bg` behind canvas).
- **HUD bar** — transparent `--btn-dark` glass nav (matches pause button); white stat text.
- **Skin colors in gameplay** — all snakes render with selected skin head/body/pattern (player was previously forced gray).
- **Snake proportions** — body uses same `segmentRadius()` as previews (~10–14px); head ellipse scales gently with length (capped ~1.38×).
- **Name tags** — white (`#ffffff`) for contrast on the darker arena.
- **Segment spacing** — increased from 12px to 16px on the server for less visual crowding.
- **Pause overlay copy** — notes that the arena keeps running while paused.
- **Food economy** — 650 pellets; weighted value tiers (1–12) with larger visual radius and faster growth (~65% of pellet value).
- **Bot respawn** — 2.5s delay after death; respawns in least-active grid cells, away from death location.
- **Canvas render performance** — level-of-detail body circles (skip segments on long/distant snakes with overlap compensation); viewport culling; lighter food/minimap draws.

### Fixed

- **Snake growing without eating** — each tick added a head but rarely trimmed the tail. Introduced `targetSegmentCount`; length only increases when eating.
- **Tail bunching on curves** — replaced forced exact-spacing with pull-only-when-stretched follow logic.
- **Crammed / ribbed body rendering** — removed double-draw (thick path + per-segment circles); unified per-segment circles with skin pattern colors.
- **Eye line artifact** — eyes stroked in separate paths so a line no longer connects them.
- **Eye direction** — pupils face forward (movement direction), not backward at the body.
- **Nose / mouth** — single dot nose at snout; mouth removed for now (pending design).
- **Pause sending input** — boost and steering stop while paused on the client.
- **Random / unfair deaths** — spawn checks now validate full snake body (not just head); larger clearance for players; bots no longer respawn instantly on top of fights.
- **Broken body rendering after perf pass** — reverted path-based tails; kept circle style matching skin previews with LOD skipping only.

### Removed

- **Server-side pause** — briefly added then reverted; multiplayer arena should keep simulating for all players. Pause remains client-only (frozen view, no input).

### Known limitations

- Pausing does not stop your snake on the server — you can still be eliminated while paused. Resume quickly in active multiplayer sessions.
- Mouth expression not yet implemented on snake face.
- Very long snakes with many bots on screen may still dip in frame rate on lower-end hardware.

---

## Initial release (project bootstrap)

- Express server on port `3001`, WebSocket path `/ws`
- Vite dev server on port `5173`
- `yarn dev` runs both via `concurrently`
- Health check: `GET /health`
