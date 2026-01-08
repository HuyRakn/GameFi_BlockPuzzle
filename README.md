# Block Puzzle Battle Royale 🏆

A competitive, blockchain-integrated Block Puzzle game built with React Native (Expo) and Solana. Players compete in real-time battles, wagering SOL to enter rooms and winning prize pools stored safely in an escrow-based backend.

## ✨ Features

- **P2E Battle Royale Mode**: Join 1v1 or Multiplayer (up to 10 players) rooms.
- **Solana Integration**: Connect Phantom/Solflare wallets, pay entry fees in SOL.
- **Secure Escrow System**: Entry fees are held in a secure backend wallet and released automatically to winners.
- **On-Chain Verification**: Backend validates all transactions directly on the Solana blockchain to prevent fraud.
- **Real-Time Gameplay**: Fast-paced block puzzle logic with competitive scoring.
- **Survival Mode**: Endless single-player mode to practice skills.
- **Cross-Platform**: Optimized for Android & iOS.

## 🛠 Tech Stack

- **Frontend**: React Native, Expo, TypeScript
- **Backend**: Node.js, Express.js
- **Database**: MongoDB (via Mongoose)
- **Blockchain**: @solana/web3.js
- **State Management**: React Hooks (Custom hooks for game logic)

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- npm or yarn
- Expo CLI
- MongoDB Cluster (Compass/Atlas)
- Solana Wallet (Phantom/Solflare)

### Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/your-repo/block-puzzle.git
    cd block-puzzle
    ```

2.  **Install Frontend Dependencies**:
    ```bash
    npm install
    ```

3.  **Install Backend Dependencies**:
    ```bash
    cd backend
    npm install
    ```

### Configuration

Create a `.env.local` file in the root directory:

```env
# Solana Configuration
EXPO_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
EXPO_PUBLIC_TREASURY_WALLET=YOUR_TREASURY_WALLET_ADDRESS
EXPO_PUBLIC_ESCROW_WALLET=YOUR_ESCROW_WALLET_ADDRESS
ESCROW_WALLET_PRIVATE_KEY=YOUR_ESCROW_PRIVATE_KEY_BASE58

# Backend Configuration
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/dbname
PORT=3000
```

*Note: Never commit your private keys to Git!*

### Running the App

1.  **Start the Backend**:
    ```bash
    cd backend
    node server.js
    ```

2.  **Start the Frontend (in a new terminal)**:
    ```bash
    npm run android
    # or
    npm run ios
    ```

## 📦 Building for Release (Android APK)

We use EAS (Expo Application Services) or local Gradle builds.

**Option 1: Local Build (Recommended for testing)**
```bash
npm run build:apk
```
*Output: `android/app/build/outputs/apk/release/app-release.apk`*

**Option 2: EAS Cloud Build**
```bash
eas build -p android --profile preview
```

## 🛡 Security Architecture

- **Transaction Verification**: The backend (`verifyTransaction`) independently verifies every "Payment Sent" claim by querying the Solana blockchain.
- **Escrow Wallet**: Funds are not held by clients. The backend controls the distribution of prizes.
- **Replay Protection**: Transaction signatures are stored in MongoDB to prevent replay attacks.
- **Auto-Refund**: A Cron job (`node-cron`) runs hourly to refund players in stale/cancelled rooms to ensure no funds are lost.

## 📄 License

This project is licensed under the MIT License.
