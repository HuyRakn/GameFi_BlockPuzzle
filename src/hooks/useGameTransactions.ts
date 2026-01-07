/**
 * Custom hook for handling game-related on-chain transactions
 * Handles payment for Survival Mode, Battle Royale, and Daily Challenges
 */

import { useCallback, useState } from 'react';
import {
  Transaction,
  TransactionInstruction,
  SystemProgram,
  PublicKey,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import { useConnection } from './useConnection';
import { useAuthorization } from './useAuthorization';
import { useWallet } from '../contexts/WalletContext';
import { GameMode } from '../types/game';

const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');

/**
 * Creates a memo instruction for transaction details
 * @param memo - Memo text to include in transaction
 * @param feePayer - Public key of the fee payer
 * @returns Transaction instruction for memo program
 */
function createMemoInstruction(memo: string, feePayer: PublicKey): TransactionInstruction {
  return new TransactionInstruction({
    programId: MEMO_PROGRAM_ID,
    keys: [
      {
        pubkey: feePayer,
        isSigner: true,
        isWritable: false,
      },
    ],
    data: Buffer.from(memo, 'utf8'),
  });
}

/**
 * Formats transaction details for memo
 * @param transactionType - Type of transaction
 * @param mode - Game mode
 * @param amountSol - Amount in SOL
 * @returns Formatted memo string
 */
function formatTransactionMemo(
  transactionType: 'survival_fee' | 'battle_royale_entry' | 'daily_challenge_stake',
  mode: GameMode,
  amountSol: number
): string {
  const modeLabels: Record<GameMode, string> = {
    CLASSIC: 'Classic',
    SURVIVAL: 'Survival',
    BATTLE_ROYALE: 'Battle Royale',
    DAILY_CHALLENGE: 'Daily Challenge',
  };

  const typeLabels: Record<string, string> = {
    survival_fee: 'Survival Mode Fee',
    battle_royale_entry: 'Battle Royale Entry',
    daily_challenge_stake: 'Daily Challenge Stake',
  };

  return `Block Puzzle - ${typeLabels[transactionType]} - ${modeLabels[mode]} - ${amountSol} SOL`;
}

/**
 * Gets treasury wallet address from environment variables
 * @returns Treasury wallet public key
 * @throws Error if TREASURY_WALLET is not configured or invalid
 */
const getTreasuryWallet = (): PublicKey => {
  const treasuryAddress = process.env.EXPO_PUBLIC_TREASURY_WALLET;
  if (!treasuryAddress) {
    throw new Error('EXPO_PUBLIC_TREASURY_WALLET is not configured in .env.local');
  }
  try {
    return new PublicKey(treasuryAddress);
  } catch (error) {
    throw new Error(`Invalid EXPO_PUBLIC_TREASURY_WALLET address: ${treasuryAddress}`);
  }
};

/**
 * Gets dev wallet address from environment variables
 * @returns Dev wallet public key or null if not configured
 */
const getDevWallet = (): PublicKey | null => {
  const devAddress = process.env.EXPO_PUBLIC_DEV_WALLET;
  if (!devAddress) {
    return null;
  }
  try {
    return new PublicKey(devAddress);
  } catch (error) {
    return null;
  }
};

/**
 * Gets backend API URL from environment variables
 * @returns Backend URL string
 * @throws Error if EXPO_PUBLIC_BACKEND_URL is not configured
 */
const getBackendUrl = (): string => {
  const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('EXPO_PUBLIC_BACKEND_URL is not configured in .env.local');
  }
  return backendUrl;
};

/**
 * Calculate survival mode fee for a given level
 * Fee structure: Level 6 = 0.0001 SOL, then every 3 levels (10, 13, 16...)
 * @param level - Current level (1-based)
 * @returns Fee in SOL, 0 if no fee required
 */
export function calculateSurvivalFee(level: number): number {
  if (level <= 5) {
    return 0;
  }
  if (level === 6) {
    return 0.0001;
  }
  if ((level - 6) % 3 === 1 && level > 6) {
    return 0.0001;
  }
  return 0;
}

/**
 * Calculate classic mode fee for a given level
 * Free until level 7, then requires payment to continue
 * @param level - Current level (1-based)
 * @returns Fee in SOL, 0 if no fee required
 */
export function calculateClassicFee(level: number): number {
  if (level <= 7) {
    return 0;
  }
  return 0.0001;
}

/**
 * Get battle royale entry fee
 * @returns Entry fee in SOL
 */
export function getBattleRoyaleEntryFee(): number {
  return 0.0015;
}

/**
 * Get daily challenge stake amount
 * @returns Stake amount in SOL
 */
export function getDailyChallengeStake(): number {
  return 0.0005;
}

export interface TransactionResult {
  success: boolean;
  signature?: string;
  error?: string;
}

export interface UseGameTransactionsReturn {
  paySurvivalFee: (level: number) => Promise<TransactionResult>;
  payClassicFee: (level: number) => Promise<TransactionResult>;
  payBattleRoyaleEntry: () => Promise<TransactionResult>;
  stakeDailyChallenge: () => Promise<TransactionResult>;
  isProcessing: boolean;
}

let transact: any;

try {
  const mwa = require('@solana-mobile/mobile-wallet-adapter-protocol-web3js');
  transact = mwa.transact;
} catch (error) {
  console.warn('Failed to load Solana Mobile Wallet Adapter:', error);
}

/**
 * Custom hook for game transactions
 * Provides functions to pay fees for different game modes
 */
export function useGameTransactions(): UseGameTransactionsReturn {
  const { connection } = useConnection();
  const { authorizeSession } = useAuthorization();
  const [isProcessing, setIsProcessing] = useState(false);
  
  let refreshBalance: (() => Promise<void>) | undefined;
  try {
    const wallet = useWallet();
    refreshBalance = wallet.refreshBalance;
  } catch (error: any) {
    refreshBalance = undefined;
  }

  /**
   * Creates and sends a transfer transaction
   * @param amountLamports - Total amount the user pays in lamports
   * @param transactionType - Type of transaction for backend verification
   * @param mode - Game mode
   * @returns Promise resolving to transaction result
   * 
   * Fee split rules:
   * - survival_fee: 70% to treasury, 30% to dev wallet
   * - battle_royale_entry: 80% to treasury (pot), 20% to dev wallet
   * - daily_challenge_stake: 100% to treasury (escrow)
   */
  const sendTransferTransaction = useCallback(
    async (
      amountLamports: number,
      transactionType: 'survival_fee' | 'battle_royale_entry' | 'daily_challenge_stake',
      mode: GameMode
    ): Promise<TransactionResult> => {
      console.log('[useGameTransactions] sendTransferTransaction called', {
        amountLamports,
        transactionType,
        mode,
      });

      if (!transact) {
        console.error('[useGameTransactions] transact is not available');
        setIsProcessing(false);
        return {
          success: false,
          error: 'Solana Mobile Wallet Adapter is not available. Make sure you are using a development build.',
        };
      }

      console.log('[useGameTransactions] Starting transaction...');
      setIsProcessing(true);

      try {
        const treasuryWallet = getTreasuryWallet();
        const devWallet = getDevWallet();
        let userPublicKey: PublicKey | null = null;
        let signature: string | null = null;

        await transact(async (wallet: any) => {
          const authorizationResult = await authorizeSession(wallet);
          if (!authorizationResult) {
            throw new Error('Failed to authorize wallet session');
          }

          const publicKey = new PublicKey(authorizationResult.publicKey);
          userPublicKey = publicKey;

          const balance = await connection.getBalance(userPublicKey);
          if (balance < amountLamports) {
            throw new Error(`Insufficient balance. Have: ${balance / LAMPORTS_PER_SOL} SOL, Need: ${amountLamports / LAMPORTS_PER_SOL} SOL`);
          }

          const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');

          const transaction = new Transaction({
            feePayer: userPublicKey,
            recentBlockhash: blockhash,
          });

          let potShareLamports = amountLamports;
          let devShareLamports = 0;

          if (transactionType === 'survival_fee') {
            potShareLamports = Math.floor(amountLamports * 0.7);
            devShareLamports = amountLamports - potShareLamports;
          } else if (transactionType === 'battle_royale_entry') {
            potShareLamports = Math.floor(amountLamports * 0.8);
            devShareLamports = amountLamports - potShareLamports;
          } else if (transactionType === 'daily_challenge_stake') {
            potShareLamports = amountLamports;
            devShareLamports = 0;
          }

          if (!devWallet) {
            potShareLamports = amountLamports;
            devShareLamports = 0;
          }

          if (potShareLamports > 0) {
            transaction.add(
              SystemProgram.transfer({
                fromPubkey: userPublicKey,
                toPubkey: treasuryWallet,
                lamports: potShareLamports,
              })
            );
          }

          if (devWallet && devShareLamports > 0) {
            transaction.add(
              SystemProgram.transfer({
                fromPubkey: userPublicKey,
                toPubkey: devWallet,
                lamports: devShareLamports,
              })
            );
          }

          const amountSol = amountLamports / LAMPORTS_PER_SOL;
          const memoText = formatTransactionMemo(transactionType, mode, amountSol);
          const memoInstruction = createMemoInstruction(memoText, userPublicKey);
          transaction.add(memoInstruction);

          const signedTransactions = await wallet.signTransactions({
            transactions: [transaction],
          });

          const signedTx = signedTransactions[0];

          if (!signedTx.signature) {
            throw new Error('Transaction was not signed by wallet');
          }

          signature = await connection.sendRawTransaction(
            signedTx.serialize({ requireAllSignatures: true }),
            {
              skipPreflight: false,
              maxRetries: 3,
            }
          );

          const confirmation = await connection.confirmTransaction(
            {
              signature,
              blockhash,
              lastValidBlockHeight,
            },
            'confirmed'
          );

          if (confirmation.value.err) {
            throw new Error(`Transaction failed: ${JSON.stringify(confirmation.value.err)}`);
          }

          return signature;
        });

        if (!signature) {
          throw new Error('Transaction signature not received');
        }

        if (!userPublicKey) {
          throw new Error('User public key not available');
        }

        try {
          const backendUrl = getBackendUrl();
          const verifyResponse = await fetch(`${backendUrl}/game/verify-payment`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              signature,
              transactionType,
              amount: amountLamports,
              publicKey: userPublicKey.toBase58(),
              mode,
            }),
          });

          if (!verifyResponse.ok) {
            console.warn('Backend verification failed, but transaction was successful on-chain');
          }
        } catch (backendError) {
          console.warn('Backend verification error:', backendError);
        }

        if (refreshBalance) {
          try {
            await refreshBalance();
          } catch (balanceError) {
            console.warn('[Game Transactions] Failed to refresh balance:', balanceError);
          }
        }

        setIsProcessing(false);
        return {
          success: true,
          signature,
        };
      } catch (error: any) {
        setIsProcessing(false);

        let errorMessage = 'Transaction failed';
        if (error?.message?.includes('User rejected') || error?.message?.includes('rejected')) {
          errorMessage = 'User rejected the transaction';
        } else if (error?.message?.includes('Insufficient balance') || error?.message?.includes('insufficient funds')) {
          errorMessage = 'Insufficient balance';
        } else if (error?.message) {
          errorMessage = error.message;
        }

        return {
          success: false,
          error: errorMessage,
        };
      }
    },
    [connection, authorizeSession, refreshBalance]
  );

  /**
   * Pays survival mode fee for a specific level
   * @param level - Current level
   * @returns Promise resolving to transaction result
   */
  const paySurvivalFee = useCallback(async (level: number): Promise<TransactionResult> => {
    const feeSol = calculateSurvivalFee(level);
    if (feeSol === 0) {
      return {
        success: true,
      };
    }
    const amountLamports = feeSol * LAMPORTS_PER_SOL;
    return sendTransferTransaction(amountLamports, 'survival_fee', 'SURVIVAL');
  }, [sendTransferTransaction]);

  /**
   * Pays classic mode fee for a specific level (after level 7)
   * @param level - Current level
   * @returns Promise resolving to transaction result
   */
  const payClassicFee = useCallback(async (level: number): Promise<TransactionResult> => {
    const feeSol = calculateClassicFee(level);
    if (feeSol === 0) {
      return {
        success: true,
      };
    }
    const amountLamports = feeSol * LAMPORTS_PER_SOL;
    return sendTransferTransaction(amountLamports, 'classic_fee', 'CLASSIC');
  }, [sendTransferTransaction]);

  /**
   * Pays battle royale entry fee
   * @param entryFee - Entry fee in SOL (optional, defaults to standard fee)
   * @returns Promise resolving to transaction result
   */
  const payBattleRoyaleEntry = useCallback(async (entryFee?: number): Promise<TransactionResult> => {
    const fee = entryFee || getBattleRoyaleEntryFee();
    const amountLamports = fee * LAMPORTS_PER_SOL;
    return sendTransferTransaction(amountLamports, 'battle_royale_entry', 'BATTLE_ROYALE');
  }, [sendTransferTransaction]);

  /**
   * Stakes SOL for daily challenge
   * @returns Promise resolving to transaction result
   */
  const stakeDailyChallenge = useCallback(async (): Promise<TransactionResult> => {
    const stakeAmount = getDailyChallengeStake();
    const amountLamports = stakeAmount * LAMPORTS_PER_SOL;
    return sendTransferTransaction(amountLamports, 'daily_challenge_stake', 'DAILY_CHALLENGE');
  }, [sendTransferTransaction]);

  return {
    paySurvivalFee,
    payClassicFee,
    payBattleRoyaleEntry,
    stakeDailyChallenge,
    isProcessing,
  };
}

