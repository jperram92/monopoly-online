# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Development Commands

### Start Development
```bash
npm run dev
```
Starts the Node.js server with nodemon for auto-reload on file changes. Server runs on port 3000.

### Client Development
```bash
npm run client
```
Starts a Python HTTP server for the client on port 8080 (useful for separate client development).

### Production Start
```bash
npm start
```
Starts the production server without auto-reload.

### Testing
```bash
npm test
```
Runs Jest test suite (no tests currently implemented).

### Access Application
- Server: `http://localhost:3000`
- Client (separate): `http://localhost:8080` (when using `npm run client`)

## Architecture Overview

This is a **real-time multiplayer web application** built with Socket.IO for WebSocket communication. The architecture follows a **client-server-shared pattern**:

### Core Components

1. **Server (`server/index.js`)**
   - Express.js HTTP server serving static client files
   - Socket.IO server handling real-time game events
   - In-memory game state management using Map for active rooms
   - Event-driven architecture for game actions (rollDice, buyProperty, endTurn, etc.)

2. **Client (`client/`)**
   - Vanilla JavaScript SPA with screen-based navigation
   - Socket.IO client for real-time communication
   - CSS Grid-based Monopoly board layout (11x11 grid for 40 spaces)
   - Responsive UI with multiple screens: main menu, lobby, game board

3. **Shared Logic (`shared/`)**
   - `GameState.js`: Central game state management class
   - `GameUtils.js`: Pure utility functions for game mechanics
   - Shared between client and server to ensure consistency

### Game Flow Architecture

1. **Room Management**: Players create/join rooms using 6-character uppercase codes
2. **Lobby System**: Host-controlled game start, supports 2-8 players
3. **Turn-Based Gameplay**: Server validates all actions, broadcasts state updates
4. **Real-Time Chat**: Integrated chat system with message sanitization

### Data Flow

```
Client Action → Socket Event → Server Validation → Game State Update → Broadcast to All Clients
```

All game state is managed server-side. Clients receive read-only state snapshots and send action requests.

### Key Design Patterns

- **Event-Driven**: Socket.IO events for all client-server communication
- **State Synchronization**: Server is source of truth, clients receive state updates
- **Error Handling**: Server validates all actions, sends error events for invalid requests
- **Turn Management**: Strict turn validation prevents out-of-turn actions

### Socket Events

**Client → Server**:
- `createRoom`, `joinRoom`, `startGame`
- `rollDice`, `buyProperty`, `endTurn`
- `chatMessage`

**Server → Client**:
- `roomCreated`, `roomJoined`, `playerJoined`, `playerLeft`
- `gameStarted`, `diceRolled`, `turnEnded`, `propertyBought`
- `newChatMessage`, `error`

### Board Implementation

The Monopoly board uses CSS Grid with specific grid positions for each of the 40 spaces:
- Corner spaces (GO, Jail, Free Parking, Go to Jail) are larger
- Properties are color-coded and support ownership states
- Player tokens are positioned dynamically with collision handling

### State Management

Game state includes:
- `players[]`: Array of player objects with money, properties, position
- `currentPlayerIndex`: Active player index
- `gamePhase`: 'waiting' | 'playing' | 'finished'
- `board[]`: 40-space board with property details and ownership
- `chatMessages[]`: Recent chat history (limited to 100, sends last 20)

The server maintains game rooms in memory using a Map, with automatic cleanup when rooms are empty.
