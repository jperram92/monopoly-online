class MonopolyClient {
    constructor() {
        this.socket = io();
        this.currentPlayer = null;
        this.gameState = null;
        this.roomId = null;
        this.playerColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#FFB6C1'];
        
        this.initializeEventListeners();
        this.setupSocketEvents();
    }

    initializeEventListeners() {
        // Main menu
        document.getElementById('createRoomBtn').addEventListener('click', () => this.createRoom());
        document.getElementById('joinRoomBtn').addEventListener('click', () => this.joinRoom());
        
        // Lobby
        document.getElementById('startGameBtn').addEventListener('click', () => this.startGame());
        document.getElementById('leaveLobbyBtn').addEventListener('click', () => this.leaveLobby());
        
        // Game
        document.getElementById('rollDiceBtn').addEventListener('click', () => this.rollDice());
        document.getElementById('buyPropertyBtn').addEventListener('click', () => this.buyProperty());
        document.getElementById('endTurnBtn').addEventListener('click', () => this.endTurn());
        
        // Chat
        document.getElementById('sendChatBtn').addEventListener('click', () => this.sendChatMessage());
        document.getElementById('chatInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendChatMessage();
        });
        
        // Enter key handling for inputs
        document.getElementById('playerNameInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.createRoom();
        });
        
        document.getElementById('roomIdInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.joinRoom();
        });
    }

    setupSocketEvents() {
        this.socket.on('roomCreated', (data) => {
            this.roomId = data.roomId;
            this.currentPlayer = data.player;
            this.gameState = data.gameState;
            this.showLobby();
        });

        this.socket.on('roomJoined', (data) => {
            this.roomId = data.roomId;
            this.currentPlayer = data.player;
            this.gameState = data.gameState;
            this.showLobby();
        });

        this.socket.on('playerJoined', (data) => {
            this.gameState = data.gameState;
            this.updateLobby();
            this.showMessage(`${data.player.name} joined the game!`, 'info');
        });

        this.socket.on('playerLeft', (data) => {
            this.gameState = data.gameState;
            this.updateLobby();
            this.showMessage(`${data.playerName} left the game`, 'info');
        });

        this.socket.on('gameStarted', (data) => {
            this.gameState = data.gameState;
            this.showGameBoard();
        });

        this.socket.on('diceRolled', (data) => {
            this.gameState = data.gameState;
            this.updateGameUI();
            this.showDiceResult(data.dice, data.specialActions);
            
            // Add system message to chat
            const playerName = this.gameState.players.find(p => p.id === data.playerId)?.name || 'Player';
            this.addSystemMessage(`🎲 ${playerName} rolled ${data.dice[0]} + ${data.dice[1]} = ${data.dice[0] + data.dice[1]}`);
            
            if (data.specialActions && data.specialActions.length > 0) {
                data.specialActions.forEach(action => {
                    this.addSystemMessage(action);
                });
            }
        });

        this.socket.on('turnEnded', (data) => {
            this.gameState = data.gameState;
            this.updateGameUI();
        });

        this.socket.on('propertyBought', (data) => {
            this.gameState = data.gameState;
            this.updateGameUI();
            this.showMessage(data.result.message, 'success');
            
            // Add system message to chat
            this.addSystemMessage(`🏠 ${data.result.message}`);
        });

        this.socket.on('newChatMessage', (message) => {
            this.addChatMessage(message);
        });

        this.socket.on('error', (data) => {
            this.showMessage(data.message, 'error');
        });
    }

    createRoom() {
        const playerName = document.getElementById('playerNameInput').value.trim();
        if (!playerName) {
            this.showMessage('Please enter your name', 'error');
            return;
        }
        
        this.socket.emit('createRoom', { playerName });
    }

    joinRoom() {
        const playerName = document.getElementById('playerNameInput').value.trim();
        const roomId = document.getElementById('roomIdInput').value.trim();
        
        if (!playerName) {
            this.showMessage('Please enter your name', 'error');
            return;
        }
        
        if (!roomId) {
            this.showMessage('Please enter room code', 'error');
            return;
        }
        
        this.socket.emit('joinRoom', { roomId, playerName });
    }

    startGame() {
        this.socket.emit('startGame');
    }

    leaveLobby() {
        this.showScreen('mainMenu');
        this.socket.disconnect();
        this.socket.connect();
    }

    rollDice() {
        this.socket.emit('rollDice');
    }

    buyProperty() {
        this.socket.emit('buyProperty');
    }

    endTurn() {
        this.socket.emit('endTurn');
    }

    sendChatMessage() {
        const input = document.getElementById('chatInput');
        const message = input.value.trim();
        
        if (!message) return;
        
        this.socket.emit('chatMessage', { message });
        input.value = '';
    }

    showScreen(screenName) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenName).classList.add('active');
    }

    showLobby() {
        this.showScreen('gameLobby');
        document.getElementById('roomCode').textContent = this.roomId;
        this.updateLobby();
    }

    updateLobby() {
        const playersList = document.getElementById('playersList');
        const playerCount = document.getElementById('playerCount');
        const startGameBtn = document.getElementById('startGameBtn');
        
        playerCount.textContent = this.gameState.players.length;
        
        playersList.innerHTML = '';
        this.gameState.players.forEach((player, index) => {
            const playerDiv = document.createElement('div');
            playerDiv.className = 'player-item';
            playerDiv.innerHTML = `
                <span>${player.name}</span>
                ${index === 0 ? ' <small>(Host)</small>' : ''}
            `;
            playersList.appendChild(playerDiv);
        });
        
        // Enable start button if this player is host and there are at least 2 players
        const isHost = this.gameState.players[0]?.id === this.socket.id;
        startGameBtn.disabled = !isHost || this.gameState.players.length < 2;
    }

    showGameBoard() {
        this.showScreen('gameBoard');
        this.createBoard();
        this.updateGameUI();
    }

    createBoard() {
        const board = document.getElementById('monopolyBoard');
        board.innerHTML = '';
        
        // Add Monopoly logo to center
        const centerLogo = document.createElement('div');
        centerLogo.className = 'board-center';
        centerLogo.innerHTML = `
            <div class="monopoly-logo">
                <h2>MONOPOLY</h2>
                <div class="subtitle">The Fast-Dealing<br>Property Trading Game</div>
            </div>
        `;
        centerLogo.style.gridArea = '2 / 2 / 11 / 11';
        board.appendChild(centerLogo);
        
        // Create board layout (11x11 grid)
        const positions = this.getBoardPositions();
        
        this.gameState.board.forEach((space, index) => {
            const spaceDiv = document.createElement('div');
            let spaceClasses = `board-space ${space.type}`;
            
            // Add specific class for railroads and utilities
            if (space.type === 'railroad') {
                spaceClasses += ' railroad';
            } else if (space.type === 'utility') {
                spaceClasses += ' utility';
            }
            
            spaceDiv.className = spaceClasses;
            spaceDiv.style.gridArea = positions[index];
            spaceDiv.dataset.position = index;
            
            if (space.color) {
                spaceDiv.dataset.color = space.color;
            }
            
            if (space.type === 'special' && [0, 10, 20, 30].includes(index)) {
                spaceDiv.classList.add('corner');
            }
            
            if (space.owner) {
                spaceDiv.classList.add('owned');
            }
            
            spaceDiv.innerHTML = `
                <div class="space-name">${space.name}</div>
                ${space.price ? `<div class="space-price">$${space.price}</div>` : ''}
                ${space.type === 'tax' ? `<div class="space-price">$${space.amount}</div>` : ''}
            `;
            
            spaceDiv.addEventListener('click', () => this.showPropertyInfo(space));
            
            board.appendChild(spaceDiv);
        });
        
        this.updatePlayerPositions();
    }

    getBoardPositions() {
        // Define grid positions for each space (40 spaces total)
        const positions = [];
        
        // Bottom row (right to left): positions 0-10
        for (let i = 0; i <= 10; i++) {
            positions[i] = `11 / ${12 - i}`;
        }
        
        // Right column (bottom to top): positions 11-19  
        for (let i = 11; i <= 19; i++) {
            positions[i] = `${21 - i} / 12`;
        }
        
        // Top row (right to left): positions 20-30
        for (let i = 20; i <= 30; i++) {
            positions[i] = `1 / ${32 - i}`;
        }
        
        // Left column (top to bottom): positions 31-39
        for (let i = 31; i <= 39; i++) {
            positions[i] = `${i - 29} / 1`;
        }
        
        return positions;
    }

    updatePlayerPositions() {
        // Remove existing tokens
        document.querySelectorAll('.player-token').forEach(token => token.remove());
        
        // Add player tokens
        this.gameState.players.forEach((player, index) => {
            const spaceDiv = document.querySelector(`[data-position="${player.position}"]`);
            if (spaceDiv) {
                const token = document.createElement('div');
                token.className = 'player-token';
                token.style.backgroundColor = this.playerColors[index % this.playerColors.length];
                token.style.top = `${Math.floor(index / 4) * 20 + 5}px`;
                token.style.left = `${(index % 4) * 16 + 5}px`;
                token.textContent = player.name.charAt(0).toUpperCase();
                token.title = player.name;
                
                spaceDiv.appendChild(token);
            }
        });
    }

    updateGameUI() {
        const currentPlayer = this.gameState.players[this.gameState.currentPlayerIndex];
        const isMyTurn = currentPlayer?.id === this.socket.id;
        
        // Update current player name
        document.getElementById('currentPlayerName').textContent = 
            isMyTurn ? "Your Turn" : `${currentPlayer?.name || 'Unknown'}'s Turn`;
        
        // Update action buttons
        const rollDiceBtn = document.getElementById('rollDiceBtn');
        const buyPropertyBtn = document.getElementById('buyPropertyBtn');
        const endTurnBtn = document.getElementById('endTurnBtn');
        
        rollDiceBtn.disabled = !isMyTurn || this.gameState.lastRoll;
        endTurnBtn.disabled = !isMyTurn || !this.gameState.lastRoll;
        
        // Check if current space is buyable
        if (isMyTurn && currentPlayer) {
            const currentSpace = this.gameState.board[currentPlayer.position];
            const canBuy = currentSpace && 
                          (currentSpace.type === 'property' || currentSpace.type === 'railroad' || currentSpace.type === 'utility') && 
                          !currentSpace.owner && 
                          currentSpace.price && 
                          currentPlayer.money >= currentSpace.price;
            buyPropertyBtn.disabled = !canBuy;
        } else {
            buyPropertyBtn.disabled = true;
        }
        
        // Update player stats
        this.updatePlayerStats();
        
        // Update player positions
        this.updatePlayerPositions();
    }

    updatePlayerStats() {
        const statsContainer = document.getElementById('playersStats');
        statsContainer.innerHTML = '';
        
        this.gameState.players.forEach((player, index) => {
            const isCurrent = index === this.gameState.currentPlayerIndex;
            const statDiv = document.createElement('div');
            statDiv.className = `player-stat ${isCurrent ? 'current' : ''}`;
            statDiv.innerHTML = `
                <span>${player.name}</span>
                <span>$${player.money}</span>
            `;
            statsContainer.appendChild(statDiv);
        });
    }

    showPropertyInfo(space) {
        const propertyDetails = document.getElementById('propertyDetails');
        
        if (space.type !== 'property') {
            propertyDetails.innerHTML = `
                <h5>${space.name}</h5>
                <p>Type: ${space.type}</p>
                ${space.type === 'tax' ? `<p>Tax: $${space.amount}</p>` : ''}
            `;
            return;
        }
        
        const owner = space.owner ? this.gameState.players.find(p => p.id === space.owner) : null;
        
        propertyDetails.innerHTML = `
            <h5>${space.name}</h5>
            <p>Price: $${space.price}</p>
            <p>Color: ${space.color}</p>
            <p>Owner: ${owner ? owner.name : 'None'}</p>
            <p>Houses: ${space.houses}</p>
            <p>Hotel: ${space.hotel ? 'Yes' : 'No'}</p>
        `;
    }

    showDiceResult(dice, specialActions) {
        const diceResult = document.getElementById('diceResult');
        diceResult.innerHTML = `
            <div>🎲 Rolled: ${dice[0]} + ${dice[1]} = ${dice[0] + dice[1]}</div>
            ${specialActions.length > 0 ? `<div class="special-actions">${specialActions.join('<br>')}</div>` : ''}
        `;
    }

    addChatMessage(message) {
        const chatMessages = document.getElementById('chatMessages');
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message';
        
        const time = new Date(message.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        messageDiv.innerHTML = `
            <div class="chat-message-header">
                <span class="sender">${message.playerName}</span>
                <span class="time">${time}</span>
            </div>
            <div class="message-text">${message.message}</div>
        `;
        
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        
        // Auto-scroll animation
        messageDiv.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }

    addSystemMessage(message) {
        const chatMessages = document.getElementById('chatMessages');
        const messageDiv = document.createElement('div');
        messageDiv.className = 'chat-message system-message';
        
        const time = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        messageDiv.innerHTML = `
            <div class="chat-message-header">
                <span class="sender">System</span>
                <span class="time">${time}</span>
            </div>
            <div class="message-text">${message}</div>
        `;
        
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        messageDiv.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }

    showMessage(text, type = 'info') {
        const container = document.getElementById('messageContainer');
        const message = document.createElement('div');
        message.className = `message ${type}`;
        message.textContent = text;
        
        container.appendChild(message);
        
        setTimeout(() => {
            message.remove();
        }, 5000);
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new MonopolyClient();
});
