class GameState {
  constructor(roomId) {
    this.roomId = roomId;
    this.players = [];
    this.currentPlayerIndex = 0;
    this.gamePhase = 'waiting'; // waiting, playing, finished
    this.board = this.initializeBoard();
    this.dice = [0, 0];
    this.lastRoll = null;
    this.chatMessages = [];
    this.createdAt = new Date();
  }

  initializeBoard() {
    // Standard Monopoly board with 40 spaces
    const board = [];
    const properties = [
      { name: "GO", type: "special", position: 0 },
      { name: "Mediterranean Avenue", type: "property", color: "brown", price: 60, position: 1 },
      { name: "Community Chest", type: "card", position: 2 },
      { name: "Baltic Avenue", type: "property", color: "brown", price: 60, position: 3 },
      { name: "Income Tax", type: "tax", amount: 200, position: 4 },
      { name: "Reading Railroad", type: "railroad", price: 200, position: 5 },
      { name: "Oriental Avenue", type: "property", color: "light-blue", price: 100, position: 6 },
      { name: "Chance", type: "card", position: 7 },
      { name: "Vermont Avenue", type: "property", color: "light-blue", price: 100, position: 8 },
      { name: "Connecticut Avenue", type: "property", color: "light-blue", price: 120, position: 9 },
      { name: "Jail", type: "special", position: 10 },
      { name: "St. Charles Place", type: "property", color: "pink", price: 140, position: 11 },
      { name: "Electric Company", type: "utility", price: 150, position: 12 },
      { name: "States Avenue", type: "property", color: "pink", price: 140, position: 13 },
      { name: "Virginia Avenue", type: "property", color: "pink", price: 160, position: 14 },
      { name: "Pennsylvania Railroad", type: "railroad", price: 200, position: 15 },
      { name: "St. James Place", type: "property", color: "orange", price: 180, position: 16 },
      { name: "Community Chest", type: "card", position: 17 },
      { name: "Tennessee Avenue", type: "property", color: "orange", price: 180, position: 18 },
      { name: "New York Avenue", type: "property", color: "orange", price: 200, position: 19 },
      { name: "Free Parking", type: "special", position: 20 },
      { name: "Kentucky Avenue", type: "property", color: "red", price: 220, position: 21 },
      { name: "Chance", type: "card", position: 22 },
      { name: "Indiana Avenue", type: "property", color: "red", price: 220, position: 23 },
      { name: "Illinois Avenue", type: "property", color: "red", price: 240, position: 24 },
      { name: "B&O Railroad", type: "railroad", price: 200, position: 25 },
      { name: "Atlantic Avenue", type: "property", color: "yellow", price: 260, position: 26 },
      { name: "Ventnor Avenue", type: "property", color: "yellow", price: 260, position: 27 },
      { name: "Water Works", type: "utility", price: 150, position: 28 },
      { name: "Marvin Gardens", type: "property", color: "yellow", price: 280, position: 29 },
      { name: "Go to Jail", type: "special", position: 30 },
      { name: "Pacific Avenue", type: "property", color: "green", price: 300, position: 31 },
      { name: "North Carolina Avenue", type: "property", color: "green", price: 300, position: 32 },
      { name: "Community Chest", type: "card", position: 33 },
      { name: "Pennsylvania Avenue", type: "property", color: "green", price: 320, position: 34 },
      { name: "Short Line", type: "railroad", price: 200, position: 35 },
      { name: "Chance", type: "card", position: 36 },
      { name: "Park Place", type: "property", color: "blue", price: 350, position: 37 },
      { name: "Luxury Tax", type: "tax", amount: 75, position: 38 },
      { name: "Boardwalk", type: "property", color: "blue", price: 400, position: 39 }
    ];
    
    return properties.map(prop => ({
      ...prop,
      owner: null,
      houses: 0,
      hotel: false
    }));
  }

  addPlayer(playerId, playerName) {
    if (this.players.length >= 8) {
      throw new Error('Game is full');
    }
    
    if (this.gamePhase !== 'waiting') {
      throw new Error('Game has already started');
    }

    const newPlayer = {
      id: playerId,
      name: playerName,
      position: 0,
      money: 1500,
      properties: [],
      inJail: false,
      jailTurns: 0,
      isActive: true
    };

    this.players.push(newPlayer);
    return newPlayer;
  }

  removePlayer(playerId) {
    const playerIndex = this.players.findIndex(p => p.id === playerId);
    if (playerIndex !== -1) {
      this.players.splice(playerIndex, 1);
      if (this.currentPlayerIndex >= playerIndex && this.currentPlayerIndex > 0) {
        this.currentPlayerIndex--;
      }
    }
  }

  startGame() {
    if (this.players.length < 2) {
      throw new Error('Need at least 2 players to start');
    }
    this.gamePhase = 'playing';
    this.currentPlayerIndex = 0;
  }

  rollDice() {
    this.dice = [
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1
    ];
    this.lastRoll = Date.now();
    return this.dice;
  }

  getCurrentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  nextTurn() {
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    this.lastRoll = null; // Reset roll state for next player
  }

  addChatMessage(playerId, message) {
    const player = this.players.find(p => p.id === playerId);
    const chatMessage = {
      id: Date.now().toString(),
      playerId,
      playerName: player ? player.name : 'Unknown',
      message,
      timestamp: new Date()
    };
    
    this.chatMessages.push(chatMessage);
    
    // Keep only last 100 messages
    if (this.chatMessages.length > 100) {
      this.chatMessages = this.chatMessages.slice(-100);
    }
    
    return chatMessage;
  }

  getState() {
    return {
      roomId: this.roomId,
      players: this.players,
      currentPlayerIndex: this.currentPlayerIndex,
      gamePhase: this.gamePhase,
      board: this.board,
      dice: this.dice,
      lastRoll: this.lastRoll,
      chatMessages: this.chatMessages.slice(-20) // Only send last 20 messages
    };
  }
}

module.exports = GameState;
