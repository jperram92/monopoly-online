# Monopoly Online

A web-based multiplayer Monopoly game with real-time chat functionality. Play the classic board game with friends over the internet!

## Features

- 🎲 Classic Monopoly gameplay
- 👥 Multiplayer support (2-8 players)
- 💬 Real-time chat system
- 🌐 Web-based interface (no downloads required)
- ⚡ Real-time game updates using WebSockets

## Project Structure

```
monopoly-online/
├── client/          # Frontend HTML/CSS/JS
├── server/          # Node.js backend with Socket.IO
├── shared/          # Shared game logic and utilities
└── docs/           # Game rules and documentation
```

## Setup

### Prerequisites
- Node.js (v16 or higher)
- A modern web browser

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd monopoly-online
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:3000`

## How to Play

1. Create or join a game room
2. Invite friends using the room code
3. Wait for players to join
4. Start the game and enjoy!

## Development

- `npm run dev` - Start development server with auto-reload
- `npm run client` - Start client development server
- `npm test` - Run tests

## License

MIT License - see LICENSE file for details.
