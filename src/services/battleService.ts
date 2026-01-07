/**
 * Battle Service
 * Handles all battle-related API calls
 */

import { BattleRoomState, BattleRoomConfig, BattlePlayer } from '../types/game';

/**
 * Get backend URL from environment variables
 * @returns Backend URL string
 * @throws Error if EXPO_PUBLIC_BACKEND_URL is not configured
 */
function getBackendUrl(): string {
  const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
  if (!backendUrl) {
    throw new Error('EXPO_PUBLIC_BACKEND_URL is not configured in .env.local');
  }
  return backendUrl;
}

/**
 * Create a new battle room
 * @param config - Room configuration
 * @param playerAddress - Player wallet address
 * @returns Promise resolving to room state
 */
export async function createBattleRoom(
  config: BattleRoomConfig,
  playerAddress: string
): Promise<BattleRoomState> {
  const response = await fetch(`${getBackendUrl()}/api/battle/create-room`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      size: config.size,
      entryFee: config.entryFee,
      playerAddress,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to create battle room');
  }

  return response.json();
}

/**
 * Join an existing battle room
 * @param roomId - Room ID to join
 * @param playerAddress - Player wallet address
 * @returns Promise resolving to room state
 */
export async function joinBattleRoom(
  roomId: string,
  playerAddress: string
): Promise<BattleRoomState> {
  const response = await fetch(`${getBackendUrl()}/api/battle/join-room`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      roomId,
      playerAddress,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to join battle room');
  }

  return response.json();
}

/**
 * Get current room state
 * @param roomId - Room ID
 * @returns Promise resolving to room state
 */
export async function getRoomState(roomId: string): Promise<BattleRoomState> {
  const response = await fetch(`${getBackendUrl()}/api/battle/room/${roomId}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to get room state');
  }

  return response.json();
}

/**
 * Mark player as paid in room
 * @param roomId - Room ID
 * @param playerAddress - Player wallet address
 * @param transactionSignature - Payment transaction signature
 * @returns Promise resolving to updated room state
 */
export async function markPlayerPaid(
  roomId: string,
  playerAddress: string,
  transactionSignature: string
): Promise<BattleRoomState> {
  const response = await fetch(`${getBackendUrl()}/api/battle/mark-paid`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      roomId,
      playerAddress,
      transactionSignature,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to mark player as paid');
  }

  return response.json();
}

/**
 * Submit player score for current round
 * @param roomId - Room ID
 * @param playerAddress - Player wallet address
 * @param score - Player score
 * @param round - Current round number
 * @returns Promise resolving to updated room state
 */
export async function submitScore(
  roomId: string,
  playerAddress: string,
  score: number,
  round: number
): Promise<BattleRoomState> {
  const response = await fetch(`${getBackendUrl()}/api/battle/submit-score`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      roomId,
      playerAddress,
      score,
      round,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to submit score');
  }

  return response.json();
}

/**
 * Claim battle prize
 * @param roomId - Room ID
 * @param playerAddress - Player wallet address
 * @returns Promise resolving to claim transaction signature
 */
export async function claimPrize(
  roomId: string,
  playerAddress: string
): Promise<{ success: boolean; signature?: string; error?: string }> {
  const response = await fetch(`${getBackendUrl()}/api/battle/claim-prize`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      roomId,
      playerAddress,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    return {
      success: false,
      error: error.message || 'Failed to claim prize',
    };
  }

  const data = await response.json();
  return {
    success: true,
    signature: data.signature,
  };
}

/**
 * Cancel battle room (before payment)
 * @param roomId - Room ID
 * @param playerAddress - Player wallet address
 * @returns Promise resolving to cancel result with refund info
 */
export async function cancelBattleRoom(
  roomId: string,
  playerAddress: string
): Promise<{
  success: boolean;
  message?: string;
  refunds?: Array<{ playerAddress: string; amount: number; escrowWallet: string }>;
  roomState?: BattleRoomState;
}> {
  const response = await fetch(`${getBackendUrl()}/api/battle/cancel`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      roomId,
      playerAddress,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    return {
      success: false,
      message: error.message || 'Failed to cancel battle room',
    };
  }

  return response.json();
}

/**
 * Handle player disconnect (after payment)
 * @param roomId - Room ID
 * @param playerAddress - Disconnected player wallet address
 * @returns Promise resolving to updated room state
 */
export async function disconnectPlayer(
  roomId: string,
  playerAddress: string
): Promise<BattleRoomState> {
  const response = await fetch(`${getBackendUrl()}/api/battle/disconnect`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      roomId,
      playerAddress,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to disconnect player');
  }

  return response.json();
}

