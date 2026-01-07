/**
 * Battle Royale Backend Server
 * Express.js server for battle room management
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env.local') });
const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  sendAndConfirmTransaction,
} = require('@solana/web3.js');
const bs58 = require('bs58');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const rooms = new Map();

/**
 * Get Solana connection
 * @returns Solana Connection instance
 * @throws Error if EXPO_PUBLIC_SOLANA_RPC_URL is not configured
 */
function getConnection() {
  const rpcUrl = process.env.EXPO_PUBLIC_SOLANA_RPC_URL;
  if (!rpcUrl) {
    throw new Error('EXPO_PUBLIC_SOLANA_RPC_URL is not configured in environment variables');
  }
  return new Connection(rpcUrl, 'confirmed');
}

/**
 * Get escrow wallet keypair from private key
 * @returns Keypair or null if not configured
 */
function getEscrowKeypair() {
  const privateKeyBase58 = process.env.ESCROW_WALLET_PRIVATE_KEY;
  if (!privateKeyBase58) {
    return null;
  }
  try {
    const privateKeyBytes = bs58.decode(privateKeyBase58);
    return Keypair.fromSecretKey(privateKeyBytes);
  } catch (error) {
    console.error('[Get Escrow Keypair Error]:', error);
    return null;
  }
}

/**
 * Get environment variable
 * @param key - Environment variable key
 * @param defaultValue - Default value if not set
 * @returns Environment variable value or default
 */
function getEnv(key, defaultValue = null) {
  return process.env[key] || defaultValue;
}

/**
 * Get escrow wallet address
 * @returns Escrow wallet address
 */
function getEscrowWallet() {
  const escrow = getEnv('EXPO_PUBLIC_ESCROW_WALLET');
  if (!escrow) {
    console.warn('EXPO_PUBLIC_ESCROW_WALLET not configured');
  }
  return escrow;
}

/**
 * Send SOL from escrow wallet to recipient
 * @param recipientAddress - Recipient wallet address
 * @param amountSol - Amount in SOL
 * @returns Transaction signature
 */
async function sendSolFromEscrow(recipientAddress, amountSol) {
  const escrowKeypair = getEscrowKeypair();
  if (!escrowKeypair) {
    throw new Error('Escrow wallet private key not configured');
  }

  const connection = getConnection();
  const recipientPubkey = new PublicKey(recipientAddress);
  const amountLamports = amountSol * LAMPORTS_PER_SOL;

  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: escrowKeypair.publicKey,
      toPubkey: recipientPubkey,
      lamports: amountLamports,
    })
  );

  const signature = await sendAndConfirmTransaction(
    connection,
    transaction,
    [escrowKeypair],
    { commitment: 'confirmed' }
  );

  return signature;
}

/**
 * Refund players from escrow wallet
 * @param refunds - Array of refund info { playerAddress, amount }
 * @returns Array of transaction signatures
 */
async function processRefunds(refunds) {
  const signatures = [];
  for (const refund of refunds) {
    try {
      const signature = await sendSolFromEscrow(refund.playerAddress, refund.amount);
      signatures.push({
        playerAddress: refund.playerAddress,
        amount: refund.amount,
        signature,
        success: true,
      });
    } catch (error) {
      console.error(`[Refund Error for ${refund.playerAddress}]:`, error);
      signatures.push({
        playerAddress: refund.playerAddress,
        amount: refund.amount,
        success: false,
        error: error.message,
      });
    }
  }
  return signatures;
}

/**
 * Send prize to winner from escrow wallet
 * @param winnerAddress - Winner wallet address
 * @param prizeAmount - Prize amount in SOL
 * @returns Transaction signature
 */
async function sendPrizeToWinner(winnerAddress, prizeAmount) {
  return await sendSolFromEscrow(winnerAddress, prizeAmount);
}

/**
 * Generate tournament bracket matches (1v1)
 * @param players - List of active players
 * @param round - Current round number
 * @returns Matches and bye player
 */
function generateMatches(players, round) {
  const activePlayers = players.filter(p => !p.eliminated);
  
  if (activePlayers.length < 2) {
    return { matches: [], byePlayer: null };
  }

  const matches = [];
  let byePlayer = null;

  if (activePlayers.length % 2 === 1) {
    const randomIndex = Math.floor(Math.random() * activePlayers.length);
    byePlayer = activePlayers[randomIndex].address;
    const playersForMatches = activePlayers.filter(p => p.address !== byePlayer);
    
    for (let i = 0; i < playersForMatches.length; i += 2) {
      if (i + 1 < playersForMatches.length) {
        matches.push({
          matchId: `round-${round}-match-${Math.floor(i / 2) + 1}`,
          player1: playersForMatches[i].address,
          player2: playersForMatches[i + 1].address,
          round,
          matchNumber: Math.floor(i / 2) + 1,
        });
      }
    }
  } else {
    for (let i = 0; i < activePlayers.length; i += 2) {
      matches.push({
        matchId: `round-${round}-match-${Math.floor(i / 2) + 1}`,
        player1: activePlayers[i].address,
        player2: activePlayers[i + 1].address,
        round,
        matchNumber: Math.floor(i / 2) + 1,
      });
    }
  }

  return { matches, byePlayer };
}

/**
 * Process round results and determine winners
 * @param room - Room state
 * @returns Updated room state
 */
function processRoundResults(room) {
  const activePlayers = room.players.filter(p => !p.eliminated);
  const { matches, byePlayer } = generateMatches(room.players, room.currentRound);
  
  const roundScores = new Map();
  activePlayers.forEach(player => {
    if (player.round === room.currentRound) {
      roundScores.set(player.address, player.score);
    }
  });

  matches.forEach(match => {
    const score1 = roundScores.get(match.player1) || 0;
    const score2 = roundScores.get(match.player2) || 0;
    
    if (score1 > score2) {
      const loser = room.players.find(p => p.address === match.player2);
      if (loser) loser.eliminated = true;
    } else if (score2 > score1) {
      const loser = room.players.find(p => p.address === match.player1);
      if (loser) loser.eliminated = true;
    } else {
      const loser = room.players.find(p => p.address === match.player2);
      if (loser) loser.eliminated = true;
    }
  });

  if (byePlayer) {
    const byePlayerObj = room.players.find(p => p.address === byePlayer);
    if (byePlayerObj && !byePlayerObj.eliminated) {
      byePlayerObj.hasBye = true;
    }
  }

  const remainingPlayers = room.players.filter(p => !p.eliminated);
  
  if (remainingPlayers.length === 1) {
    room.finished = true;
    room.winner = remainingPlayers[0].address;
    room.started = false;
  } else if (remainingPlayers.length > 1) {
    room.currentRound++;
    remainingPlayers.forEach(player => {
      player.round = room.currentRound;
      player.score = 0;
      player.hasBye = false;
    });
    room.started = false;
  }

  return room;
}

/**
 * Handle player disconnect - auto-win for opponent if player already paid
 * @param room - Room state
 * @param playerAddress - Disconnected player address
 */
function handlePlayerDisconnect(room, playerAddress) {
  const player = room.players.find(p => p.address === playerAddress);
  if (!player || player.eliminated || player.disconnected) {
    return;
  }

  if (player.paid) {
    player.disconnected = true;
    
    if (room.started) {
      const { matches } = generateMatches(room.players, room.currentRound);
      const match = matches.find(
        m => m.player1 === playerAddress || m.player2 === playerAddress
      );

      if (match) {
        const opponentAddress = match.player1 === playerAddress 
          ? match.player2 
          : match.player1;
        
        const opponent = room.players.find(p => p.address === opponentAddress);
        if (opponent && !opponent.eliminated && !opponent.disconnected) {
          player.eliminated = true;
          player.score = 0;
          
          const allPlayersSubmitted = room.players
            .filter(p => !p.eliminated && p.round === room.currentRound && !p.hasBye)
            .every(p => p.score > 0 || p.disconnected);
          
          if (allPlayersSubmitted) {
            processRoundResults(room);
          }
        }
      }
    }
  }
}

/**
 * Handle player cancel - refund other players from escrow
 * @param room - Room state
 * @param playerAddress - Cancelled player address
 * @returns Refund information with transaction signatures
 */
async function handlePlayerCancel(room, playerAddress) {
  const player = room.players.find(p => p.address === playerAddress);
  if (!player) {
    return { success: false, message: 'Player not found' };
  }

  if (player.paid) {
    return { success: false, message: 'Cannot cancel after payment' };
  }

  if (room.started) {
    return { success: false, message: 'Cannot cancel after game started' };
  }

  player.cancelled = true;
  player.eliminated = true;

  const otherPlayers = room.players.filter(
    p => p.address !== playerAddress && p.paid && !p.cancelled
  );

  if (otherPlayers.length > 0) {
    const refundAmount = room.config.entryFee;
    const escrowWallet = getEscrowWallet();
    
    const refunds = otherPlayers.map(p => ({
      playerAddress: p.address,
      amount: refundAmount,
      escrowWallet,
    }));

    try {
      const refundResults = await processRefunds(refunds);
      return {
        success: true,
        refunds: refundResults,
        message: `Refund ${refundAmount} SOL to ${otherPlayers.length} player(s) from escrow`,
      };
    } catch (error) {
      console.error('[Process Refunds Error]:', error);
      return {
        success: false,
        message: `Failed to process refunds: ${error.message}`,
        refunds: refunds.map(r => ({ ...r, success: false, error: error.message })),
      };
    }
  }

  return { success: true, message: 'Player cancelled, no refunds needed' };
}

/**
 * Create battle room
 */
app.post('/api/battle/create-room', (req, res) => {
  try {
    const { size, entryFee, playerAddress } = req.body;
    
    if (!size || !entryFee || !playerAddress) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const roomId = `room_${uuidv4().substring(0, 8)}`;
    const prizePool = entryFee * size * 0.8;

    const room = {
      roomId,
      config: {
        size,
        entryFee,
        prizePool,
      },
      players: [
        {
          address: playerAddress,
          nickname: null,
          score: 0,
          eliminated: false,
          paid: false,
          round: 1,
          hasBye: false,
        },
      ],
      currentRound: 1,
      isFull: false,
      allPaid: false,
      started: false,
      finished: false,
      winner: null,
    };

    rooms.set(roomId, room);
    res.json(room);
  } catch (error) {
    console.error('[Create Room Error]:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

/**
 * Join battle room
 */
app.post('/api/battle/join-room', (req, res) => {
  try {
    const { roomId, playerAddress } = req.body;
    
    if (!roomId || !playerAddress) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const room = rooms.get(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    if (room.isFull) {
      return res.status(400).json({ message: 'Room is full' });
    }

    if (room.players.some(p => p.address === playerAddress)) {
      return res.status(400).json({ message: 'Player already in room' });
    }

    room.players.push({
      address: playerAddress,
      nickname: null,
      score: 0,
      eliminated: false,
      paid: false,
      round: 1,
      hasBye: false,
    });

    room.isFull = room.players.length >= room.config.size;

    res.json(room);
  } catch (error) {
    console.error('[Join Room Error]:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

/**
 * Get room state
 */
app.get('/api/battle/room/:roomId', (req, res) => {
  try {
    const { roomId } = req.params;
    const room = rooms.get(roomId);
    
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    res.json(room);
  } catch (error) {
    console.error('[Get Room Error]:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

/**
 * Mark player as paid
 */
app.post('/api/battle/mark-paid', (req, res) => {
  try {
    const { roomId, playerAddress, transactionSignature } = req.body;
    
    if (!roomId || !playerAddress || !transactionSignature) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const room = rooms.get(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const player = room.players.find(p => p.address === playerAddress);
    if (!player) {
      return res.status(404).json({ message: 'Player not found in room' });
    }

    player.paid = true;
    room.allPaid = room.players.every(p => p.paid);

    if (room.allPaid && room.isFull) {
      room.started = true;
    }

    res.json(room);
  } catch (error) {
    console.error('[Mark Paid Error]:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

/**
 * Submit score
 */
app.post('/api/battle/submit-score', (req, res) => {
  try {
    const { roomId, playerAddress, score, round } = req.body;
    
    if (!roomId || !playerAddress || score === undefined || !round) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const room = rooms.get(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const player = room.players.find(p => p.address === playerAddress);
    if (!player) {
      return res.status(404).json({ message: 'Player not found in room' });
    }

    if (player.round !== round) {
      return res.status(400).json({ message: 'Round mismatch' });
    }

    player.score = score;

    const allPlayersSubmitted = room.players
      .filter(p => !p.eliminated && p.round === round && !p.hasBye)
      .every(p => p.score > 0 || p.disconnected);

    if (allPlayersSubmitted) {
      processRoundResults(room);
    }

    res.json(room);
  } catch (error) {
    console.error('[Submit Score Error]:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

/**
 * Claim prize
 * Sends prize from escrow wallet to winner
 */
app.post('/api/battle/claim-prize', async (req, res) => {
  try {
    const { roomId, playerAddress } = req.body;
    
    if (!roomId || !playerAddress) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const room = rooms.get(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    if (!room.finished || room.winner !== playerAddress) {
      return res.status(400).json({ message: 'Player is not the winner' });
    }

    const prizeAmount = room.config.prizePool;
    
    try {
      const signature = await sendPrizeToWinner(playerAddress, prizeAmount);
      res.json({ 
        success: true, 
        signature,
        amount: prizeAmount,
        message: `Prize of ${prizeAmount} SOL sent to winner`,
      });
    } catch (error) {
      console.error('[Send Prize Error]:', error);
      res.status(500).json({ 
        success: false,
        message: `Failed to send prize: ${error.message}`,
      });
    }
  } catch (error) {
    console.error('[Claim Prize Error]:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

/**
 * Cancel battle room (before payment)
 * Refunds other players from escrow wallet
 */
app.post('/api/battle/cancel', async (req, res) => {
  try {
    const { roomId, playerAddress } = req.body;
    
    if (!roomId || !playerAddress) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const room = rooms.get(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const result = await handlePlayerCancel(room, playerAddress);
    
    if (!result.success) {
      return res.status(400).json({ message: result.message });
    }

    res.json({
      ...result,
      roomState: room,
    });
  } catch (error) {
    console.error('[Cancel Battle Error]:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

/**
 * Handle player disconnect (after payment)
 * Auto-win for opponent if player already paid
 */
app.post('/api/battle/disconnect', (req, res) => {
  try {
    const { roomId, playerAddress } = req.body;
    
    if (!roomId || !playerAddress) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const room = rooms.get(roomId);
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    handlePlayerDisconnect(room, playerAddress);

    res.json(room);
  } catch (error) {
    console.error('[Disconnect Player Error]:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Battle Royale API server running on port ${PORT}`);
  console.log(`📡 API Base URL: http://localhost:${PORT}/api/battle`);
});

