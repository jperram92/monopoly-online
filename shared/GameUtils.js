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
           (property.type === 'property' || property.type === 'railroad' || property.type === 'utility') && 
           property.price && 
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
        const cardResult = this.drawCard(player, space.name, gameState);
        actions.push(cardResult.message);
        if (cardResult.actions) {
          actions.push(...cardResult.actions);
        }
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

  static drawCard(player, cardType, gameState) {
    const chanceCards = [
      { text: "Advance to GO (Collect $200)", action: () => { player.position = 0; player.money += 200; } },
      { text: "Advance to Illinois Avenue", action: () => { player.position = 24; } },
      { text: "Advance to St. Charles Place", action: () => { player.position = 11; } },
      { text: "Advance token to nearest Utility", action: () => { 
        const utilities = [12, 28];
        const nearest = utilities.find(pos => pos > player.position) || utilities[0];
        player.position = nearest;
      }},
      { text: "Advance token to nearest Railroad", action: () => { 
        const railroads = [5, 15, 25, 35];
        const nearest = railroads.find(pos => pos > player.position) || railroads[0];
        player.position = nearest;
      }},
      { text: "Bank pays you dividend of $50", action: () => { player.money += 50; } },
      { text: "Get Out of Jail Free", action: () => { /* Implement get out of jail card */ } },
      { text: "Go Back 3 Spaces", action: () => { player.position = Math.max(0, player.position - 3); } },
      { text: "Go to Jail", action: () => { player.position = 10; player.inJail = true; } },
      { text: "Pay poor tax of $15", action: () => { player.money = Math.max(0, player.money - 15); } },
      { text: "Take a trip to Reading Railroad", action: () => { player.position = 5; } },
      { text: "Take a walk on the Boardwalk", action: () => { player.position = 39; } },
      { text: "You have been elected Chairman of the Board. Pay each player $50", action: () => {
        gameState.players.forEach(p => {
          if (p.id !== player.id) {
            p.money += 50;
            player.money = Math.max(0, player.money - 50);
          }
        });
      }},
      { text: "Your building loan matures. Collect $150", action: () => { player.money += 150; } },
      { text: "You have won a crossword competition. Collect $100", action: () => { player.money += 100; } }
    ];

    const communityChestCards = [
      { text: "Advance to GO (Collect $200)", action: () => { player.position = 0; player.money += 200; } },
      { text: "Bank error in your favor. Collect $200", action: () => { player.money += 200; } },
      { text: "Doctor's fee. Pay $50", action: () => { player.money = Math.max(0, player.money - 50); } },
      { text: "From sale of stock you get $50", action: () => { player.money += 50; } },
      { text: "Get Out of Jail Free", action: () => { /* Implement get out of jail card */ } },
      { text: "Go to Jail", action: () => { player.position = 10; player.inJail = true; } },
      { text: "Holiday fund matures. Receive $100", action: () => { player.money += 100; } },
      { text: "Income tax refund. Collect $20", action: () => { player.money += 20; } },
      { text: "It is your birthday. Collect $10 from every player", action: () => {
        gameState.players.forEach(p => {
          if (p.id !== player.id) {
            p.money = Math.max(0, p.money - 10);
            player.money += 10;
          }
        });
      }},
      { text: "Life insurance matures. Collect $100", action: () => { player.money += 100; } },
      { text: "Pay hospital fees of $100", action: () => { player.money = Math.max(0, player.money - 100); } },
      { text: "Pay school fees of $50", action: () => { player.money = Math.max(0, player.money - 50); } },
      { text: "Receive $25 consultancy fee", action: () => { player.money += 25; } },
      { text: "You have won second prize in a beauty contest. Collect $10", action: () => { player.money += 10; } },
      { text: "You inherit $100", action: () => { player.money += 100; } }
    ];

    const cards = cardType === "Chance" ? chanceCards : communityChestCards;
    const card = cards[Math.floor(Math.random() * cards.length)];
    
    // Execute the card action
    card.action();
    
    return {
      message: `${player.name} drew: "${card.text}"`,
      actions: []
    };
  }
}

module.exports = GameUtils;
