const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const GameState = require('../shared/GameState');
const GameUtils = require('../shared/GameUtils');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Store active game rooms
const gameRooms = new Map();

// Serve static files from client directory
app.use(express.static(path.join(__dirname, '../client')));

// API endpoints
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', rooms: gameRooms.size });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);
  
  socket.on('createRoom', ({ playerName }) => {
    try {
      if (!GameUtils.isValidPlayerName(playerName)) {
        socket.emit('error', { message: 'Invalid player name' });
        return;
      }

      const roomId = GameUtils.generateRoomId();
      const gameState = new GameState(roomId);
      const player = gameState.addPlayer(socket.id, playerName.trim());
      
      gameRooms.set(roomId, gameState);
      socket.join(roomId);
      socket.playerName = playerName.trim();
      socket.roomId = roomId;
      
      socket.emit('roomCreated', {
        roomId,
        player,
        gameState: gameState.getState()
      });
      
      console.log(`Room created: ${roomId} by ${playerName}`);
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('joinRoom', ({ roomId, playerName }) => {
    try {
      if (!GameUtils.isValidPlayerName(playerName)) {
        socket.emit('error', { message: 'Invalid player name' });
        return;
      }

      const gameState = gameRooms.get(roomId.toUpperCase());
      if (!gameState) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const player = gameState.addPlayer(socket.id, playerName.trim());
      socket.join(roomId.toUpperCase());
      socket.playerName = playerName.trim();
      socket.roomId = roomId.toUpperCase();
      
      socket.emit('roomJoined', {
        roomId: roomId.toUpperCase(),
        player,
        gameState: gameState.getState()
      });
      
      // Notify other players
      socket.to(roomId.toUpperCase()).emit('playerJoined', {
        player,
        gameState: gameState.getState()
      });
      
      console.log(`${playerName} joined room: ${roomId.toUpperCase()}`);
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('startGame', () => {
    try {
      const gameState = gameRooms.get(socket.roomId);
      if (!gameState) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      gameState.startGame();
      
      io.to(socket.roomId).emit('gameStarted', {
        gameState: gameState.getState()
      });
      
      console.log(`Game started in room: ${socket.roomId}`);
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('rollDice', () => {
    try {
      const gameState = gameRooms.get(socket.roomId);
      if (!gameState) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const currentPlayer = gameState.getCurrentPlayer();
      if (currentPlayer.id !== socket.id) {
        socket.emit('error', { message: 'Not your turn' });
        return;
      }

      const dice = gameState.rollDice();
      const diceSum = dice[0] + dice[1];
      
      // Move player
      const moveResult = GameUtils.movePlayer(currentPlayer, diceSum, gameState.board);
      const currentSpace = gameState.board[currentPlayer.position];
      
      // Handle special spaces
      const specialActions = GameUtils.handleSpecialSpace(currentPlayer, currentSpace, gameState);
      
      io.to(socket.roomId).emit('diceRolled', {
        playerId: socket.id,
        dice,
        moveResult,
        currentSpace,
        specialActions,
        gameState: gameState.getState()
      });
      
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('endTurn', () => {
    try {
      const gameState = gameRooms.get(socket.roomId);
      if (!gameState) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const currentPlayer = gameState.getCurrentPlayer();
      if (currentPlayer.id !== socket.id) {
        socket.emit('error', { message: 'Not your turn' });
        return;
      }

      gameState.nextTurn();
      
      io.to(socket.roomId).emit('turnEnded', {
        gameState: gameState.getState()
      });
      
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('buyProperty', () => {
    try {
      const gameState = gameRooms.get(socket.roomId);
      if (!gameState) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const currentPlayer = gameState.getCurrentPlayer();
      if (currentPlayer.id !== socket.id) {
        socket.emit('error', { message: 'Not your turn' });
        return;
      }

      const currentSpace = gameState.board[currentPlayer.position];
      const result = GameUtils.buyProperty(currentPlayer, currentSpace, gameState);
      
      io.to(socket.roomId).emit('propertyBought', {
        playerId: socket.id,
        property: currentSpace,
        result,
        gameState: gameState.getState()
      });
      
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('chatMessage', ({ message }) => {
    try {
      const gameState = gameRooms.get(socket.roomId);
      if (!gameState) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const sanitizedMessage = GameUtils.sanitizeMessage(message);
      if (!sanitizedMessage) return;

      const chatMessage = gameState.addChatMessage(socket.id, sanitizedMessage);
      
      io.to(socket.roomId).emit('newChatMessage', chatMessage);
      
    } catch (error) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    
    if (socket.roomId) {
      const gameState = gameRooms.get(socket.roomId);
      if (gameState) {
        gameState.removePlayer(socket.id);
        
        // If no players left, remove the room
        if (gameState.players.length === 0) {
          gameRooms.delete(socket.roomId);
          console.log(`Room ${socket.roomId} deleted (no players left)`);
        } else {
          // Notify other players
          socket.to(socket.roomId).emit('playerLeft', {
            playerId: socket.id,
            playerName: socket.playerName,
            gameState: gameState.getState()
          });
        }
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Visit http://localhost:${PORT} to play!`);
});
