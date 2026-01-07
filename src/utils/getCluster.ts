/**
 * Utility to detect Solana cluster from RPC URL
 * Supports mainnet, devnet, testnet, and custom RPC URLs
 */

/**
 * Detect cluster from RPC URL
 * @param rpcUrl - Solana RPC URL
 * @returns Cluster name ('mainnet-beta', 'devnet', 'testnet', or 'custom')
 */
export function getClusterFromRpcUrl(rpcUrl: string): string {
  if (!rpcUrl) {
    return 'devnet';
  }

  const url = rpcUrl.toLowerCase();

  if (url.includes('mainnet') || url.includes('api.mainnet-beta.solana.com')) {
    return 'mainnet-beta';
  }

  if (url.includes('devnet') || url.includes('api.devnet.solana.com')) {
    return 'devnet';
  }

  if (url.includes('testnet') || url.includes('api.testnet.solana.com')) {
    return 'testnet';
  }

  return 'mainnet-beta';
}

/**
 * Get RPC URL from environment variables
 * @returns RPC URL string
 * @throws Error if EXPO_PUBLIC_SOLANA_RPC_URL is not configured
 */
export function getRpcUrl(): string {
  const rpcUrl = process.env.EXPO_PUBLIC_SOLANA_RPC_URL;
  if (!rpcUrl) {
    throw new Error('EXPO_PUBLIC_SOLANA_RPC_URL is not configured in .env.local');
  }
  return rpcUrl;
}

/**
 * Get current cluster based on environment RPC URL
 * @returns Cluster name
 */
export function getCurrentCluster(): string {
  const rpcUrl = getRpcUrl();
  return getClusterFromRpcUrl(rpcUrl);
}



