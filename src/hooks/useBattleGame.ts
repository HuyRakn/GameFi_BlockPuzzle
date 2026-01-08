/**
 * Custom hook for managing battle game flow
 * Handles: Waiting Room → Payment → Countdown → Game → Results
 */

import { useState, useEffect, useCallback } from 'react';
import { BattleRoomConfig } from '../types/game';
import { useBattleRoom } from './useBattleRoom';
import { useWallet } from '../contexts/WalletContext';
import { useGameTransactions } from './useGameTransactions';

export type BattleGameState =
  | 'WAITING_ROOM'
  | 'PAYMENT'
  | 'COUNTDOWN'
  | 'PLAYING'
  | 'RESULTS';

interface UseBattleGameReturn {
  /** Current battle game state */
  gameState: BattleGameState;
  /** Current room state */
  roomState: import('../types/game').BattleRoomState | null;
  /** Whether waiting room is visible */
  showWaitingRoom: boolean;
  /** Whether payment modal is visible */
  showPayment: boolean;
  /** Whether countdown is visible */
  showCountdown: boolean;
  /** Whether results modal is visible */
  showResults: boolean;
  /** Initialize battle game with room config */
  initializeBattle: (config: BattleRoomConfig) => Promise<void>;
  /** Join an existing room */
  joinRoom: (roomId: string) => Promise<void>;
  /** Handle payment completion */
  handlePaymentComplete: (transactionSignature: string) => Promise<void>;
  /** Start countdown */
  startCountdown: () => void;
  /** Start game after countdown */
  startGame: () => void;
  /** Submit final score */
  submitFinalScore: (score: number) => Promise<void>;
  /** Claim prize */
  claimPrize: () => Promise<{ success: boolean; error?: string }>;
  /** Cancel/Leave room */
  cancelRoom: () => Promise<{ success: boolean; message?: string; refunds?: any[] }>;
}

/**
 * Custom hook for battle game flow management
 * @returns Battle game state and control functions
 */
export function useBattleGame(): UseBattleGameReturn {
  const { publicKey } = useWallet();
  const battleRoom = useBattleRoom();

  const [gameState, setGameState] = useState<BattleGameState>('WAITING_ROOM');

  /**
   * Initialize battle game
   * @param config - Battle room configuration
   */
  const initializeBattle = useCallback(async (config: BattleRoomConfig) => {
    if (!publicKey) {
      throw new Error('Wallet not connected');
    }

    setGameState('WAITING_ROOM');

    try {
      await battleRoom.createRoom(config);
    } catch (error: any) {
      console.error('[useBattleGame] Failed to create room:', error);
      throw error;
    }
  }, [publicKey, battleRoom]);

  /**
   * Join existing battle game
   * @param roomId - Room ID
   */
  const joinRoom = useCallback(async (roomId: string) => {
    if (!publicKey) {
      throw new Error('Wallet not connected');
    }

    setGameState('WAITING_ROOM');

    try {
      await battleRoom.joinRoom(roomId);
    } catch (error: any) {
      console.error('[useBattleGame] Failed to join room:', error);
      throw error;
    }
  }, [publicKey, battleRoom]);

  /**
   * Check if all players have paid and room is ready
   */
  useEffect(() => {
    if (gameState === 'WAITING_ROOM' && battleRoom.roomState) {
      if (battleRoom.roomState.isFull && !battleRoom.roomState.allPaid) {
        setGameState('PAYMENT');
      }
    }
    // If we are in PAYMENT but everyone has paid, move to COUNTDOWN
    if (gameState === 'PAYMENT' && battleRoom.roomState?.allPaid) {
      setGameState('COUNTDOWN');
    }
  }, [battleRoom.roomState, gameState]);

  /**
   * Handle payment completion
   * @param transactionSignature - Payment transaction signature
   */
  const handlePaymentComplete = useCallback(async (transactionSignature: string) => {
    try {
      await battleRoom.markPaid(transactionSignature);
      await battleRoom.refreshRoom();

      if (battleRoom.roomState?.allPaid) {
        setGameState('COUNTDOWN');
      }
    } catch (error: any) {
      console.error('[useBattleGame] Failed to mark paid:', error);
      throw error;
    }
  }, [battleRoom]);

  /**
   * Start countdown
   */
  const startCountdown = useCallback(() => {
    setGameState('COUNTDOWN');
  }, []);

  /**
   * Start game after countdown
   */
  const startGame = useCallback(() => {
    setGameState('PLAYING');
  }, []);

  /**
   * Submit final score
   * @param score - Final player score
   */
  const submitFinalScore = useCallback(async (score: number) => {
    try {
      await battleRoom.submitScore(score);
      await battleRoom.refreshRoom();

      if (battleRoom.roomState?.finished) {
        setGameState('RESULTS');
      } else {
        setGameState('WAITING_ROOM');
      }
    } catch (error: any) {
      console.error('[useBattleGame] Failed to submit score:', error);
      throw error;
    }
  }, [battleRoom]);

  /**
   * Claim prize
   * @returns Promise resolving to claim result
   */
  const claimPrize = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    return await battleRoom.claimPrize();
  }, [battleRoom]);

  /**
   * Cancel/Leave room
   */
  const cancelRoom = useCallback(async () => {
    const result = await battleRoom.cancelRoom();
    if (result.success) {
      setGameState('WAITING_ROOM'); // Reset state if needed, though room state will be null
    }
    return result;
  }, [battleRoom]);

  return {
    gameState,
    showWaitingRoom: gameState === 'WAITING_ROOM' || gameState === 'PAYMENT',
    showPayment: gameState === 'PAYMENT',
    showCountdown: gameState === 'COUNTDOWN',
    showResults: gameState === 'RESULTS',
    roomState: battleRoom.roomState,
    initializeBattle,
    joinRoom,
    handlePaymentComplete,
    startCountdown,
    startGame,
    submitFinalScore,
    claimPrize,
    cancelRoom,
  };
}

