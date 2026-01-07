# Battle Royale Backend

Backend API server for Battle Royale game mode.

## Installation

```bash
cd backend
npm install
```

## Running the Server

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

The server will run on the port specified by `PORT` environment variable (default: 3000).

**Note:** Configure `EXPO_PUBLIC_BACKEND_URL` in `.env.local` to match your server URL.

## Environment Variables

Set `PORT` environment variable to change the port:

```bash
PORT=3001 npm start
```

## API Endpoints

See `battle-api.md` for full API documentation.

## Tournament Logic

### 1v1 Match System
- All battles use 1v1 matches (not 2v2)
- Players are randomly paired each round
- Higher score wins the match

### Bye System
- When there's an odd number of players, one random player gets a "bye"
- Bye player automatically advances to the next round
- Bye player waits in waiting room for other matches to complete

### Tournament Structure
- **Battle 2**: 1 match → Winner
- **Battle 4**: Round 1 (2 matches) → Round 2 (1 match) → Winner
- **Battle 6**: Round 1 (3 matches, 1 bye) → Round 2 (2 matches, 1 bye) → Round 3 (1 match) → Winner
- **Battle 8**: Round 1 (4 matches) → Round 2 (2 matches) → Round 3 (1 match) → Winner
- **Battle 10**: Round 1 (5 matches) → Round 2 (2 matches, 1 bye) → Round 3 (1 match, 1 bye) → Round 4 (1 match) → Winner

## Environment Variables

Create a `.env` file in the backend directory with:

```env
EXPO_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
EXPO_PUBLIC_ESCROW_WALLET=your_escrow_wallet_address
ESCROW_WALLET_PRIVATE_KEY=your_escrow_wallet_private_key_base58
```

**Important:**
- `EXPO_PUBLIC_ESCROW_WALLET`: Public address of escrow wallet
- `ESCROW_WALLET_PRIVATE_KEY`: Private key in base58 format (REQUIRED for automatic transactions)
- The escrow wallet is used to:
  - Automatically refund players when someone cancels before payment
  - Automatically send prize to winner when they claim
- Make sure escrow wallet has sufficient SOL balance for refunds and prizes

## Player Cancellation & Disconnect Logic

### Cancellation (Before Payment)
- Player can cancel before paying entry fee
- Other players who already paid will receive refunds from escrow wallet
- Cancelled player is marked as eliminated

### Disconnect (After Payment)
- If player disconnects after payment but game hasn't started: Player marked as disconnected, game continues
- If player disconnects after game started: Opponent automatically wins the match
- Disconnected player is eliminated and score set to 0

## Notes

- Room state is stored in memory (Map)
- For production, use a database (Redis, MongoDB, etc.)
- Add authentication/authorization as needed
- Add rate limiting for production
- Escrow wallet must have sufficient balance for refunds

