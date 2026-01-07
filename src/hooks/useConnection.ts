/**
 * Custom hook to manage Solana Connection
 * Provides a singleton Connection instance
 */

import { useMemo } from 'react';
import { Connection } from '@solana/web3.js';
import { getRpcUrl } from '../utils/getCluster';

/**
 * Hook to get Solana Connection instance
 * Uses memoization to prevent recreating connection on every render
 * @returns Connection instance
 * @throws Error if EXPO_PUBLIC_SOLANA_RPC_URL is not configured
 */
export function useConnection(): { connection: Connection } {
  const connection = useMemo(() => {
    const rpcUrl = getRpcUrl();
    return new Connection(rpcUrl, 'confirmed');
  }, []);

  return { connection };
}



