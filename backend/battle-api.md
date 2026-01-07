# Battle Royale Backend API Specification

## Base URL
```
{EXPO_PUBLIC_BACKEND_URL}/api/battle
```

**Note:** Configure `EXPO_PUBLIC_BACKEND_URL` in `.env.local`

## Endpoints

### 1. Create Battle Room
**POST** `/create-room`

**Request Body:**
```json
{
  "size": 4,
  "entryFee": 0.0015,
  "playerAddress": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
}
```

**Response:**
```json
{
  "roomId": "room_abc123",
  "config": {
    "size": 4,
    "entryFee": 0.0015,
    "prizePool": 0.0048
  },
  "players": [
    {
      "address": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
      "nickname": null,
      "score": 0,
      "eliminated": false,
      "paid": false,
      "round": 1
    }
  ],
  "currentRound": 1,
  "isFull": false,
  "allPaid": false,
  "started": false,
  "finished": false,
  "winner": null
}
```

### 2. Join Battle Room
**POST** `/join-room`

**Request Body:**
```json
{
  "roomId": "room_abc123",
  "playerAddress": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
}
```

**Response:** Same as Create Room

### 3. Get Room State
**GET** `/room/:roomId`

**Response:** Same as Create Room

### 4. Mark Player Paid
**POST** `/mark-paid`

**Request Body:**
```json
{
  "roomId": "room_abc123",
  "playerAddress": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  "transactionSignature": "5j7s8K9L0M1N2O3P4Q5R6S7T8U9V0W1X2Y3Z4A5B6C7D8E9F0G1H2I3J4K5L6M7N8O9P0"
}
```

**Response:** Updated room state

### 5. Submit Score
**POST** `/submit-score`

**Request Body:**
```json
{
  "roomId": "room_abc123",
  "playerAddress": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  "score": 12500,
  "round": 1
}
```

**Response:** Updated room state with:
- Scores updated
- Winners determined (1v1 comparison)
- Eliminated players marked
- Next round started if applicable
- Room finished if final round completed

**Tournament Logic:**
- Battle 2: 1 match, winner determined
- Battle 4: Round 1 (2 matches) → Round 2 (1 match) → Winner
- Battle 6: Round 1 (3 matches, 1 bye) → Round 2 (2 matches, 1 bye) → Round 3 (1 match) → Winner
- Battle 8: Round 1 (4 matches) → Round 2 (2 matches) → Round 3 (1 match) → Winner
- Battle 10: Round 1 (5 matches) → Round 2 (2 matches, 1 bye) → Round 3 (1 match, 1 bye) → Round 4 (1 match) → Winner

### 6. Claim Prize
**POST** `/claim-prize`

**Request Body:**
```json
{
  "roomId": "room_abc123",
  "playerAddress": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
}
```

**Response:**
```json
{
  "success": true,
  "signature": "actual_solana_transaction_signature",
  "amount": 0.0048,
  "message": "Prize of 0.0048 SOL sent to winner"
}
```

**Note:** Prize is automatically sent from escrow wallet to winner. Requires `ESCROW_WALLET_PRIVATE_KEY` in environment variables.

### 7. Cancel Battle Room
**POST** `/cancel`

**Request Body:**
```json
{
  "roomId": "room_abc123",
  "playerAddress": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Refund 0.0015 SOL to 3 player(s) from escrow",
  "refunds": [
    {
      "playerAddress": "player1...",
      "amount": 0.0015,
      "escrowWallet": "escrow_wallet_address",
      "signature": "actual_solana_transaction_signature",
      "success": true
    }
  ],
  "roomState": { ... }
}
```

**Note:** 
- Only works if player hasn't paid yet. If player already paid, use disconnect endpoint.
- Refunds are automatically sent from escrow wallet. Requires `ESCROW_WALLET_PRIVATE_KEY` in environment variables.

### 8. Disconnect Player
**POST** `/disconnect`

**Request Body:**
```json
{
  "roomId": "room_abc123",
  "playerAddress": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
}
```

**Response:** Updated room state with disconnected player eliminated

**Note:** If player already paid and game started, opponent automatically wins the match.

## Tournament Bracket Logic

### Round Progression
1. **Round 1**: All active players paired 1v1
   - If odd number: Random player gets bye
   - Winners advance, losers eliminated
2. **Next Rounds**: Repeat until 1 winner remains
   - Bye players automatically advance
   - Wait in waiting room until next round starts

### Bye Selection
- Random selection from active players
- Bye player marked with special flag
- Automatically advances to next round
- Must wait in waiting room for other matches to complete

