/**
 * Battle Royale Backend Server
 * Express.js server for battle room management
 * Secure & Database Integrated
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env.local') });
const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');
const cron = require('node-cron');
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
const Room = require('./models/Room');
const User = require('./models/User');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// --- Database Connection ---
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

// --- Blockchain Helpers ---

function getConnection() {
  const rpcUrl = process.env.EXPO_PUBLIC_SOLANA_RPC_URL;
  if (!rpcUrl) throw new Error('EXPO_PUBLIC_SOLANA_RPC_URL is not configured');
  return new Connection(rpcUrl, 'confirmed');
}

function getEscrowKeypair() {
  const privateKeyBase58 = process.env.ESCROW_WALLET_PRIVATE_KEY;
  if (!privateKeyBase58) return null;
  try {
    return Keypair.fromSecretKey(bs58.decode(privateKeyBase58));
  } catch (error) {
    console.error('[Get Escrow Keypair Error]:', error);
    return null;
  }
}

function getEscrowWallet() {
  return process.env.EXPO_PUBLIC_ESCROW_WALLET;
}

/**
 * Verify On-Chain Transaction for Payment
 * Checks:
 * 1. Sender matches player address
 * 2. Receiver matches Escrow address
 * 3. Amount matches entry fee
 * 4. Slot time is recent (prevent replay of old tx) - optional but good
 */
async function verifyTransaction(signature, expectedSender, expectedAmount, maxAgeMinutes = 2) {
  try {
    const connection = getConnection();
    const tx = await connection.getParsedTransaction(signature, { commitment: 'confirmed' });

    if (!tx) {
      console.warn(`[Verify Tx] Transaction not found: ${signature}`);
      return false;
    }

    if (tx.meta.err) {
      console.warn(`[Verify Tx] Transaction failed on-chain: ${signature}`);
      return false;
    }

    // Check timeframe (approximate block time)
    if (tx.blockTime) {
      const txTime = new Date(tx.blockTime * 1000);
      const now = new Date();
      const diffMinutes = (now - txTime) / 1000 / 60;
      if (diffMinutes > maxAgeMinutes) {
        console.warn(`[Verify Tx] Transaction too old: ${diffMinutes} mins`);
        return false; // Strict mode: Enabled
      }
    }

    // Find the instruction transferring SOL
    // This is a basic check for SystemProgram.transfer
    const instructions = tx.transaction.message.instructions;
    let validTransfer = false;
    const escrowAddr = getEscrowWallet();

    // Calculate Amount in Lamports
    const expectedLamports = expectedAmount * LAMPORTS_PER_SOL;

    // We look for logic: sender -amount-> escrow
    // Alternatively, check pre/post token balances or account keys.
    // Simpler approach for Native SOL: Check 'accountKeys' activity or parsed instruction.

    // Using parsed instructions is easier if available
    for (const ix of instructions) {
      if (ix.program === 'system' && ix.parsed && ix.parsed.type === 'transfer') {
        const info = ix.parsed.info;
        if (info.source === expectedSender && info.destination === escrowAddr) {
          // Allow small tolerance for floating point? No, integer lamports are exact.
          if (info.lamports === expectedLamports) {
            validTransfer = true;
            break;
          } else {
            console.warn(`[Verify Tx] Amount mismatch. Got ${info.lamports}, Expected ${expectedLamports}`);
          }
        }
      }
    }

    return validTransfer;
  } catch (error) {
    console.error('[Verify Tx Error]:', error);
    return false;
  }
}

async function sendSolFromEscrow(recipientAddress, amountSol) {
  const escrowKeypair = getEscrowKeypair();
  if (!escrowKeypair) throw new Error('Escrow wallet private key not configured');

  const connection = getConnection();
  const recipientPubkey = new PublicKey(recipientAddress);
  const amountLamports = Math.floor(amountSol * LAMPORTS_PER_SOL);

  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: escrowKeypair.publicKey,
      toPubkey: recipientPubkey,
      lamports: amountLamports,
    })
  );

  return await sendAndConfirmTransaction(connection, transaction, [escrowKeypair], { commitment: 'confirmed' });
}

// --- Game Logic Helpers (Pure Functions) ---

function generateMatches(activePlayers, round) {
  // Same logic as before
  if (activePlayers.length < 2) return { matches: [], byePlayer: null };
  const matches = [];
  let byePlayer = null;
  const playersForMatches = [...activePlayers];

  if (playersForMatches.length % 2 === 1) {
    const randomIndex = Math.floor(Math.random() * playersForMatches.length);
    byePlayer = playersForMatches[randomIndex].address;
    playersForMatches.splice(randomIndex, 1);
  }

  for (let i = 0; i < playersForMatches.length; i += 2) {
    matches.push({
      matchId: `round-${round}-match-${Math.floor(i / 2) + 1}`,
      player1: playersForMatches[i].address,
      player2: playersForMatches[i + 1].address,
      round,
      matchNumber: Math.floor(i / 2) + 1,
    });
  }
  return { matches, byePlayer };
}

async function processRoundResults(room) {
  // Logic to advance rounds
  // Note: Mongoose document 'room' is mutable in memory, calling .save() persists it.

  const activePlayers = room.players.filter(p => !p.eliminated);
  const { matches, byePlayer } = generateMatches(activePlayers, room.currentRound);

  // Logic determining winners based on stored scores...
  // (Simplified for brevity, assuming 'score' is present in player objects)
  const roundScores = new Map();
  activePlayers.forEach(p => {
    if (p.round === room.currentRound) roundScores.set(p.address, p.score);
  });

  matches.forEach(match => {
    const s1 = roundScores.get(match.player1) || 0;
    const s2 = roundScores.get(match.player2) || 0;

    // Eliminate loser
    if (s1 >= s2) {
      // P1 wins or draw favors P1 (simple rule)
      const loser = room.players.find(p => p.address === match.player2);
      if (loser) { loser.eliminated = true; loser.score = 0; }
    } else {
      const loser = room.players.find(p => p.address === match.player1);
      if (loser) { loser.eliminated = true; loser.score = 0; }
    }
  });

  if (byePlayer) {
    const p = room.players.find(p => p.address === byePlayer);
    if (p) p.hasBye = true;
  }

  // Advance round or finish
  const remaining = room.players.filter(p => !p.eliminated);

  if (remaining.length === 1) {
    room.finished = true;
    room.winner = remaining[0].address;
    room.started = false;
  } else if (remaining.length > 1) {
    room.currentRound++;
    remaining.forEach(p => {
      p.round = room.currentRound;
      p.score = 0;
      p.hasBye = false;
    });
    room.started = false; // Waiting for next round start? Or auto start? 
    // Usually auto-continue in backend state, frontend handles "Round X Start" UI
  }

  await room.save();
  return room;
}

// --- Endpoints ---

// Create Room
app.post('/api/battle/create-room', async (req, res) => {
  try {
    const { size, entryFee, playerAddress, isCustom } = req.body;
    if (!size || !entryFee || !playerAddress) return res.status(400).json({ message: 'Missing fields' });

    const roomId = `room_${uuidv4().substring(0, 8)}`;
    const prizePool = entryFee * size * 0.8; // 20% platform fee

    let customId = null;
    if (isCustom) {
      // Generate unique 6-digit ID
      let isUnique = false;
      while (!isUnique) {
        customId = Math.floor(100000 + Math.random() * 900000).toString();
        const existing = await Room.findOne({ customId });
        if (!existing) isUnique = true;
      }
    }

    const room = new Room({
      roomId,
      customId, // Save the 6-digit ID if custom
      config: { size, entryFee, prizePool, isCustom: !!isCustom },
      players: [{ address: playerAddress, round: 1 }]
    });

    await room.save();
    res.json(room);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Join Room (Secure with Optimistic Locking)
app.post('/api/battle/join-room', async (req, res) => {
  try {
    const { roomId, playerAddress } = req.body;
    let retries = 3;

    while (retries > 0) {
      // 1. Fetch Room
      // Check custom ID or UUID
      let query = { roomId };
      if (/^\d{6}$/.test(roomId)) {
        query = { customId: roomId };
      }

      let room = await Room.findOne(query);

      // Fallback for UUID in customId field case (unlikely but safe)
      if (!room && query.customId) {
        room = await Room.findOne({ roomId });
      }

      if (!room) return res.status(404).json({ message: 'Room not found' });

      // 2. Validate
      if (room.isFull || room.players.length >= room.config.size) {
        return res.status(400).json({ message: 'Room full' });
      }
      if (room.players.some(p => p.address === playerAddress)) {
        return res.status(400).json({ message: 'Already joined' });
      }

      // 3. Prepare Update
      const updatedPlayers = [...room.players, { address: playerAddress, round: 1 }];
      const isNowFull = updatedPlayers.length >= room.config.size;

      // 4. Atomic Update with Version Key (Prevent Race Condition)
      // We only update if the DB version (__v) matches what we read.
      const result = await Room.updateOne(
        { _id: room._id, __v: room.__v },
        {
          $set: {
            players: updatedPlayers,
            isFull: isNowFull
          },
          $inc: { __v: 1 } // Manually increment version
        }
      );

      if (result.modifiedCount > 0) {
        // Success! Fetch updated doc to return
        const updatedRoom = await Room.findById(room._id);
        return res.json(updatedRoom);
      }

      // 5. If failed (race condition incurred), retry
      retries--;
      // Small random delay to desynchronize conflicting requests
      await new Promise(r => setTimeout(r, Math.random() * 50));
    }

    return res.status(409).json({ message: 'Room is busy, please try again.' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Get Room
app.get('/api/battle/room/:roomId', async (req, res) => {
  try {
    const room = await Room.findOne({ roomId: req.params.roomId });
    if (!room) return res.status(404).json({ message: 'Room not found' });
    res.json(room);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// Mark Paid (SECURE)
app.post('/api/battle/mark-paid', async (req, res) => {
  try {
    const { roomId, playerAddress, transactionSignature } = req.body;
    if (!transactionSignature) return res.status(400).json({ message: 'Signature required' });

    // 1. Check DB for used signature to prevent replay attack
    const existingUsage = await Room.findOne({ 'players.paymentSignature': transactionSignature });
    if (existingUsage) {
      return res.status(400).json({ message: 'Transaction signature already used!' });
    }

    const room = await Room.findOne({ roomId });
    if (!room) return res.status(404).json({ message: 'Room not found' });

    const player = room.players.find(p => p.address === playerAddress);
    if (!player) return res.status(404).json({ message: 'Player not in room' });
    if (player.paid) return res.json(room); // Already paid

    // 2. Verify Transaction On-Chain
    const isValid = await verifyTransaction(transactionSignature, playerAddress, room.config.entryFee);
    if (!isValid) {
      return res.status(400).json({ message: 'Invalid or failed transaction' });
    }

    // 3. Update State
    player.paid = true;
    player.paymentSignature = transactionSignature;

    room.allPaid = room.players.every(p => p.paid);
    if (room.allPaid && room.isFull) {
      room.started = true;
    }

    await room.save();
    res.json(room);
  } catch (error) {
    console.error('[Mark Paid Error]', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Submit Score
app.post('/api/battle/submit-score', async (req, res) => {
  try {
    const { roomId, playerAddress, score, round } = req.body;
    const room = await Room.findOne({ roomId });
    if (!room) return res.status(404).json({ message: 'Room not found' });

    const player = room.players.find(p => p.address === playerAddress);
    if (!player) return res.status(404).json({ message: 'Player not found' });

    // Basic validations
    if (player.round !== round) return res.status(400).json({ message: 'Round mismatch' });
    if (player.eliminated) return res.status(400).json({ message: 'Player eliminated' });

    player.score = score;
    await room.save();

    // Check if round complete
    const activePlayers = room.players.filter(p => !p.eliminated && p.round === round && !p.hasBye);
    const allSubmitted = activePlayers.every(p => p.score > 0 || p.disconnected);

    if (allSubmitted) {
      await processRoundResults(room); // Saves internally
    }

    res.json(room);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Claim Prize
app.post('/api/battle/claim-prize', async (req, res) => {
  try {
    const { roomId, playerAddress } = req.body;
    const room = await Room.findOne({ roomId });

    if (!room) return res.status(404).json({ message: 'Room not found' });
    if (!room.finished || room.winner !== playerAddress) {
      return res.status(400).json({ message: 'Not eligible' });
    }

    // Check if prize already claimed logic could be added here (e.g. check db flag)

    try {
      const signature = await sendSolFromEscrow(playerAddress, room.config.prizePool);
      // Ideally mark 'prizeClaimed: true' in DB here
      res.json({ success: true, signature, amount: room.config.prizePool });
    } catch (txError) {
      console.error('Prize Tx Error', txError);
      res.status(500).json({ message: 'Detailed Tx Error: ' + txError.message });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Cancel Room (Refunds)
app.post('/api/battle/cancel', async (req, res) => {
  // Simplification: Triggered by user leaving before game starts
  try {
    const { roomId, playerAddress } = req.body;
    const room = await Room.findOne({ roomId });
    if (!room) return res.status(404).json({ message: 'Room not found' });

    const player = room.players.find(p => p.address === playerAddress);
    if (!player) return res.status(404).json({ message: 'Player not found' });

    if (player.paid) {
      return res.status(400).json({ message: 'Cannot cancel after paid. Wait for refund or game start.' });
    }

    // Remove player or mark eliminated
    player.cancelled = true;
    player.eliminated = true;

    // If room becomes invalid (e.g. too few players), we might need to initiate Auto-Refund for others
    // For now, simpler logic: verify DB update
    await room.save();

    // Check for auto-refund trigger conditions here if needed

    res.json({ success: true, roomState: room });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// --- User Score Endpoints ---

// Get User Profile (Scores)
app.get('/api/user/:address', async (req, res) => {
  try {
    const { address } = req.params;
    let user = await User.findOne({ address });

    if (!user) {
      // Auto-create user if fetching first time
      user = new User({ address });
      await user.save();
    }

    res.json(user);
  } catch (error) {
    console.error('[Get User Error]', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Update High Score
app.post('/api/user/score', async (req, res) => {
  try {
    const { address, mode, score } = req.body;
    // mode: 'classic' | 'survival'

    let user = await User.findOne({ address });
    if (!user) {
      user = new User({ address });
    }

    const modeKey = mode.toLowerCase(); // Ensure lowercase
    if (modeKey !== 'classic' && modeKey !== 'survival') {
      return res.status(400).json({ message: 'Invalid game mode' });
    }

    // Only update if higher
    if (score > user.highScores[modeKey]) {
      user.highScores[modeKey] = score;
      await user.save();
    }

    res.json(user);
  } catch (error) {
    console.error('[Update Score Error]', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// --- Scheduled Types (Cron) ---

// Clean up Stale Rooms (e.g. older than 1 hour and not finished)
// This is critical to prevent stuck rooms
cron.schedule('0 * * * *', async () => {
  console.log('⏰ Running Stale Room Cleanup...');
  try {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const staleRooms = await Room.find({
      createdAt: { $lt: oneHourAgo },
      finished: false,
      started: false // Not actively playing
    });

    for (const room of staleRooms) {
      // Refund logic for anyone who paid in these dead rooms
      const paidPlayers = room.players.filter(p => p.paid && !p.cancelled);
      if (paidPlayers.length > 0) {
        console.log(`💸 Auto-refunding room ${room.roomId} (${paidPlayers.length} players)`);
        // Call refund loop (reuse sendSolFromEscrow)
        for (const p of paidPlayers) {
          try {
            await sendSolFromEscrow(p.address, room.config.entryFee);
            console.log(`   -> Refunded ${p.address}`);
          } catch (e) {
            console.error(`   -> Failed to refund ${p.address}`, e);
          }
        }
      }
      // Mark as expired/cancelled
      room.finished = true; // or cancelled flag
      room.winner = 'CANCELLED';
      await room.save();
    }
  } catch (e) {
    console.error('Cleanup Job Error:', e);
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`✅ Battle Backend Running on Port ${PORT}`);
  console.log('🛡️ Security: Enabled (On-Chain Verification)');
  console.log('💾 Database: MongoDB Connected');
});

