/**
 * Custom hook for managing battle room state and tournament logic
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { BattleRoomState, BattleRoomConfig, BattlePlayer, BattleMatch } from '../types/game';
import * as battleService from '../services/battleService';
import { useWallet } from '../contexts/WalletContext';

/**
 * Calculate number of rounds needed for tournament
 * @param playerCount - Number of players
 * @returns Number of rounds
 */
function calculateRounds(playerCount: number): number {
  return Math.ceil(Math.log2(playerCount));
}

/**
 * Generate tournament bracket matches (1v1)
 * @param players - List of active players
 * @param round - Current round number
 * @returns List of matches and bye player (if any)
 */
function generateMatches(players: BattlePlayer[], round: number): {
  matches: BattleMatch[];
  byePlayer: string | null;
} {
  const activePlayers = players.filter(p => !p.eliminated);

  if (activePlayers.length < 2) {
    return { matches: [], byePlayer: null };
  }

  const matches: BattleMatch[] = [];
  let byePlayer: string | null = null;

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
 * Get opponent for current player in current round
 * @param roomState - Current room state
 * @param playerAddress - Player address
 * @returns Opponent address or null (null means player has bye)
 */
function getCurrentOpponent(roomState: BattleRoomState, playerAddress: string): string | null {
  const { matches } = generateMatches(roomState.players, roomState.currentRound);
  const match = matches.find(
    m => m.player1 === playerAddress || m.player2 === playerAddress
  );

  if (!match) return null;

  return match.player1 === playerAddress ? match.player2 : match.player1;
}

/**
 * Check if player has bye in current round
 * @param roomState - Current room state
 * @param playerAddress - Player address
 * @returns True if player has bye
 */
function checkPlayerHasBye(roomState: BattleRoomState, playerAddress: string): boolean {
  const { byePlayer } = generateMatches(roomState.players, roomState.currentRound);
  return byePlayer === playerAddress;
}

interface UseBattleRoomReturn {
  /** Current room state */
  roomState: BattleRoomState | null;
  /** Whether room is loading */
  loading: boolean;
  /** Error message if any */
  error: string | null;
  /** Create a new battle room */
  createRoom: (config: BattleRoomConfig) => Promise<void>;
  /** Join an existing room */
  joinRoom: (roomId: string) => Promise<void>;
  /** Refresh room state */
  refreshRoom: () => Promise<void>;
  /** Mark player as paid */
  markPaid: (transactionSignature: string) => Promise<void>;
  /** Submit player score */
  submitScore: (score: number) => Promise<void>;
  /** Cancel room / Leave room */
  cancelRoom: () => Promise<{ success: boolean; message?: string; refunds?: any[] }>;
  /** Claim prize */
  claimPrize: () => Promise<{ success: boolean; error?: string }>;
  /** Get current opponent */
  getOpponent: () => string | null;
  /** Check if player is in current round */
  isInCurrentRound: () => boolean;
}

/**
 * Custom hook for battle room management
 * @returns Battle room state and control functions
 */
export function useBattleRoom(): UseBattleRoomReturn {
  const { publicKey } = useWallet();
  const [roomState, setRoomState] = useState<BattleRoomState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  /**
   * Clear refresh interval
   */
  const clearRefreshInterval = useCallback(() => {
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
      refreshIntervalRef.current = null;
    }
  }, []);

  /**
   * Start auto-refresh for room state
   */
  const startAutoRefresh = useCallback(() => {
    clearRefreshInterval();

    if (!roomState || roomState.finished) {
      return;
    }

    refreshIntervalRef.current = setInterval(async () => {
      try {
        const updatedState = await battleService.getRoomState(roomState.roomId);
        setRoomState(updatedState);
      } catch (err: any) {
        console.error('[useBattleRoom] Auto-refresh error:', err);
      }
    }, 2000);
  }, [roomState, clearRefreshInterval]);

  /**
   * Create a new battle room
   * @param config - Room configuration
   */
  const createRoom = useCallback(async (config: BattleRoomConfig) => {
    if (!publicKey) {
      throw new Error('Wallet not connected');
    }

    setLoading(true);
    setError(null);

    try {
      const newRoom = await battleService.createBattleRoom(config, publicKey.toBase58());
      setRoomState(newRoom);
      startAutoRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to create room');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [publicKey, startAutoRefresh]);

  /**
   * Join an existing room
   * @param roomId - Room ID to join
   */
  const joinRoom = useCallback(async (roomId: string) => {
    if (!publicKey) {
      throw new Error('Wallet not connected');
    }

    setLoading(true);
    setError(null);

    try {
      const joinedRoom = await battleService.joinBattleRoom(roomId, publicKey.toBase58());
      setRoomState(joinedRoom);
      startAutoRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to join room');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [publicKey, startAutoRefresh]);

  /**
   * Refresh room state
   */
  const refreshRoom = useCallback(async () => {
    if (!roomState) return;

    try {
      const updatedState = await battleService.getRoomState(roomState.roomId);
      setRoomState(updatedState);
    } catch (err: any) {
      setError(err.message || 'Failed to refresh room');
    }
  }, [roomState]);

  /**
   * Mark player as paid
   * @param transactionSignature - Payment transaction signature
   */
  const markPaid = useCallback(async (transactionSignature: string) => {
    if (!roomState || !publicKey) {
      throw new Error('Room not initialized or wallet not connected');
    }

    try {
      const updatedState = await battleService.markPlayerPaid(
        roomState.roomId,
        publicKey.toBase58(),
        transactionSignature
      );
      setRoomState(updatedState);
    } catch (err: any) {
      setError(err.message || 'Failed to mark as paid');
      throw err;
    }
  }, [roomState, publicKey]);

  /**
   * Submit player score
   * @param score - Player score
   */
  const submitScore = useCallback(async (score: number) => {
    if (!roomState || !publicKey) {
      throw new Error('Room not initialized or wallet not connected');
    }

    try {
      const updatedState = await battleService.submitScore(
        roomState.roomId,
        publicKey.toBase58(),
        score,
        roomState.currentRound
      );
      setRoomState(updatedState);
    } catch (err: any) {
      setError(err.message || 'Failed to submit score');
      throw err;
    }
  }, [roomState, publicKey]);

  /**
   * Cancel battle room (leave room)
   * @returns Promise resolving to cancel result
   */
  const cancelRoom = useCallback(async (): Promise<{ success: boolean; message?: string; refunds?: any[] }> => {
    if (!roomState || !publicKey) {
      return { success: false, message: 'Room not initialized or wallet not connected' };
    }

    try {
      const result = await battleService.cancelBattleRoom(roomState.roomId, publicKey.toBase58());

      // If we cancelled successfully, we should clear local state
      if (result.success) {
        setRoomState(null);
        clearRefreshInterval();
      }

      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to cancel room');
      return { success: false, message: err.message || 'Failed to cancel room' };
    }
  }, [roomState, publicKey, clearRefreshInterval]);

  /**
   * Claim prize
   * @returns Promise resolving to claim result
   */
  const claimPrize = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    if (!roomState || !publicKey) {
      return { success: false, error: 'Room not initialized or wallet not connected' };
    }

    try {
      const result = await battleService.claimPrize(roomState.roomId, publicKey.toBase58());
      if (result.success) {
        await refreshRoom();
      }
      return result;
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to claim prize' };
    }
  }, [roomState, publicKey, refreshRoom]);

  /**
   * Get current opponent
   * @returns Opponent address or null
   */
  const getOpponent = useCallback((): string | null => {
    if (!roomState || !publicKey) return null;
    return getCurrentOpponent(roomState, publicKey.toBase58());
  }, [roomState, publicKey]);

  /**
   * Check if player is in current round
   * @returns True if player is active in current round
   */
  const isInCurrentRound = useCallback((): boolean => {
    if (!roomState || !publicKey) return false;

    const player = roomState.players.find(p => p.address === publicKey.toBase58());
    if (!player) return false;

    return !player.eliminated && player.round === roomState.currentRound;
  }, [roomState, publicKey]);

  /**
   * Check if player has bye in current round
   * @returns True if player has bye
   */
  const hasBye = useCallback((): boolean => {
    if (!roomState || !publicKey) return false;
    return checkPlayerHasBye(roomState, publicKey.toBase58());
  }, [roomState, publicKey]);

  useEffect(() => {
    startAutoRefresh();
    return () => clearRefreshInterval();
  }, [startAutoRefresh, clearRefreshInterval]);

  return {
    roomState,
    loading,
    error,
    createRoom,
    joinRoom,
    refreshRoom,
    markPaid,
    submitScore,
    cancelRoom,
    claimPrize,
    getOpponent,
    isInCurrentRound,
  };
}

