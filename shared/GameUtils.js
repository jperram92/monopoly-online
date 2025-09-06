class GameUtils {
  static generateRoomId() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  static generatePlayerId() {
    return `player_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
  }

  static movePlayer(player, diceSum, board) {
    const newPosition = (player.position + diceSum) % board.length;
    
    // Check if player passed GO
    if (player.position + diceSum >= board.length) {
      player.money += 200; // Collect $200 for passing GO
    }
    
    player.position = newPosition;
    return {
      newPosition,
      passedGo: player.position + diceSum >= board.length
    };
  }

  static calculateRent(property, ownerProperties) {
    if (!property.owner || property.type !== 'property') {
      return 0;
    }

    // Basic rent calculation - simplified for now
    const baseRent = Math.floor(property.price * 0.1);
    
    // Check for monopoly (owns all properties of same color)
    const colorGroup = ownerProperties.filter(p => p.color === property.color);
    const monopolyMultiplier = this.hasMonopoly(property.color, ownerProperties) ? 2 : 1;
    
    // Add house/hotel multipliers
    let rentMultiplier = 1;
    if (property.hotel) {
      rentMultiplier = 5;
    } else if (property.houses > 0) {
      rentMultiplier = property.houses;
    }
    
    return baseRent * monopolyMultiplier * rentMultiplier;
  }

  static hasMonopoly(color, playerProperties) {
    const colorCounts = {
      'brown': 2, 'light-blue': 3, 'pink': 3, 'orange': 3,
      'red': 3, 'yellow': 3, 'green': 3, 'blue': 2
    };
    
    const ownedInColor = playerProperties.filter(p => p.color === color).length;
    return ownedInColor === colorCounts[color];
  }

  static canBuyProperty(player, property) {
    return !property.owner && 
           property.type === 'property' && 
           player.money >= property.price;
  }

  static buyProperty(player, property, gameState) {
    if (!this.canBuyProperty(player, property)) {
      throw new Error('Cannot buy this property');
    }
    
    player.money -= property.price;
    player.properties.push(property.position);
    property.owner = player.id;
    
    return {
      success: true,
      message: `${player.name} bought ${property.name} for $${property.price}`
    };
  }

  static handleSpecialSpace(player, space, gameState) {
    const actions = [];
    
    switch (space.type) {
      case 'tax':
        player.money -= space.amount;
        actions.push(`${player.name} paid $${space.amount} in ${space.name}`);
        break;
        
      case 'special':
        if (space.name === 'Go to Jail') {
          player.position = 10; // Jail position
          player.inJail = true;
          player.jailTurns = 0;
          actions.push(`${player.name} was sent to jail`);
        } else if (space.name === 'GO') {
          actions.push(`${player.name} is on GO`);
        }
        break;
        
      case 'card':
        // Simplified - in a full implementation, this would draw from card decks
        actions.push(`${player.name} drew a ${space.name} card`);
        break;
    }
    
    return actions;
  }

  static isValidPlayerName(name) {
    return name && 
           typeof name === 'string' && 
           name.trim().length > 0 && 
           name.trim().length <= 20;
  }

  static sanitizeMessage(message) {
    return message
      .trim()
      .substring(0, 200) // Limit message length
      .replace(/[<>]/g, ''); // Basic XSS prevention
  }

  static getPlayerStats(player, gameState) {
    const playerProperties = gameState.board.filter(space => space.owner === player.id);
    const netWorth = player.money + playerProperties.reduce((sum, prop) => sum + prop.price, 0);
    
    return {
      money: player.money,
      properties: playerProperties.length,
      netWorth,
      position: player.position
    };
  }
}

module.exports = GameUtils;
